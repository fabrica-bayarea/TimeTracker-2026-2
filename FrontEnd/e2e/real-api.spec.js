import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { realApiConfig, relativeApiPath } from './real-api-config.mjs';
import { fmtDuration } from '../src/shared/lib/duration.js';
import { formatAttendanceTime } from '../src/features/dashboard/lib/attendance.js';
import { resolveBusinessTimezone } from '../src/shared/lib/date.js';

const config = realApiConfig();
const expectedTimezone = resolveBusinessTimezone(process.env.VITE_BUSINESS_TIMEZONE);
const browserTimezone = expectedTimezone === 'UTC' ? 'Pacific/Honolulu' : 'UTC';
test.skip(!config, 'Requer API de homologação, RUN_REAL_API=1 e autorização explícita.');
test.use({ trace: 'off', screenshot: 'off', video: 'off', timezoneId: browserTimezone });

async function signIn(page, credentials = config) {
  await page.goto('/#/login');
  await page.getByLabel('E-mail').fill(credentials.email);
  await page.getByLabel('Senha').fill(credentials.password);
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page.getByRole('heading', { name: 'Visão geral' })).toBeVisible();
}

function apiResponse(page, path, method = 'GET', predicate = () => true) {
  return page.waitForResponse(
    (response) =>
      relativeApiPath(config.base, response.url()) === path &&
      response.request().method() === method &&
      predicate(new URL(response.url())),
  );
}

async function verifyBearer(response) {
  expect(response.status()).toBe(200);
  const headers = await response.request().allHeaders();
  // Não registrar o token em evidências ou mensagens de erro.
  expect(/^Bearer\s+\S+$/i.test(headers.authorization || '')).toBe(true);
}

async function navigate(page, name) {
  await page
    .getByRole('navigation', { name: 'Menu principal' })
    .getByRole('link', { name })
    .click();
}

// Requisições pelo navegador, preservando a aplicação das regras CORS.
async function browserGet(page, path) {
  return page.evaluate(
    async ({ base, path }) => {
      const token = sessionStorage.getItem('timetracker.manager.access-token');
      const response = await fetch(`${base}${path}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return { status: response.status, data: response.ok ? await response.json() : null };
    },
    { base: config.base, path },
  );
}

test('consulta a API real pelo navegador, confirma Bearer e valida logout', async ({ page }) => {
  const errors = [];
  page.on('pageerror', () => errors.push('Erro JavaScript no navegador'));
  const paths = ['/auth/me', '/users/', '/activities/realtime', '/dashboard/summary', '/tasks/'];
  const pending = paths.map((path) => apiResponse(page, path));
  const [, ...responses] = await Promise.all([signIn(page), ...pending]);
  for (const response of responses) await verifyBearer(response);
  const profile = await responses[0].json();
  expect(/^\d{6}$/.test(profile.association_code)).toBe(true);
  await expect(page.getByText(profile.association_code, { exact: true })).toBeVisible();
  await expect(page.getByText('Aguardando primeira atualização')).toHaveCount(0);
  await expect(page.getByRole('alert')).toHaveCount(0);
  const settingsPromise = apiResponse(page, '/config/');
  await navigate(page, 'Configurações');
  await verifyBearer(await settingsPromise);
  await expect(page.getByLabel('Intervalo de captura (segundos)')).toBeVisible();
  expect(errors).toEqual([]);
  await page.getByRole('button', { name: 'Sair', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
  expect(
    await page.evaluate(() => sessionStorage.getItem('timetracker.manager.access-token') === null),
  ).toBe(true);
  await page.goto('/#/painel');
  await expect(page.getByRole('button', { name: 'Entrar', exact: true })).toBeVisible();
});

test('baixa CSV e PDF reais com tipo e conteúdo básico válidos', async ({ page }) => {
  await signIn(page);
  await navigate(page, 'Relatórios');
  await expect(page.getByRole('combobox')).toBeEnabled();

  for (const [format, mime] of [
    ['CSV', 'text/csv'],
    ['PDF', 'application/pdf'],
  ]) {
    const responsePromise = apiResponse(page, `/dashboard/export/${format.toLowerCase()}`);
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: `Exportar ${format}` }).click();
    const [response, download] = await Promise.all([responsePromise, downloadPromise]);
    await verifyBearer(response);
    expect(response.headers()['content-type']?.split(';')[0]).toBe(mime);
    const bytes = await readFile(await download.path());
    expect(bytes.length).toBeGreaterThan(0);
    if (format === 'CSV') {
      expect(bytes.toString('utf8')).toContain('username,category,total_seconds');
    } else {
      expect(bytes.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    }
    await download.delete();
  }
});

test('carrega o catálogo real de Tasks e confere o que a interface apresenta', async ({ page }) => {
  const initial = apiResponse(page, '/tasks/');
  await signIn(page);
  await verifyBearer(await initial);
  const taskList = apiResponse(page, '/tasks/');
  await navigate(page, 'Tasks');
  const response = await taskList;
  await verifyBearer(response);
  const tasks = await response.json();
  expect(Array.isArray(tasks)).toBe(true);
  await expect(page.getByRole('heading', { name: 'Tasks', exact: true })).toBeVisible();
  for (const task of tasks) {
    await expect(
      page.getByRole('button', { name: `Editar Task: ${task.title}`, exact: true }),
    ).toBeVisible();
  }
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('CRUD real com dados descartáveis e limpeza da Task criada', async ({ page }) => {
  test.skip(
    process.env.REAL_API_ALLOW_WRITES !== '1',
    'Exige autorização explícita para gravar no ambiente descartável.',
  );
  await signIn(page);
  const title = `E2E-${crypto.randomUUID()}`;
  let createdId = null;
  let currentTitle = title;
  try {
    await navigate(page, 'Tasks');
    await page.getByLabel('Título', { exact: true }).fill(title);
    await expect(page.getByRole('button', { name: 'Criar Task', exact: true })).toBeEnabled();
    const collaborators = page.getByRole('checkbox');
    await expect(collaborators.first()).toBeVisible();
    const collaboratorId = await collaborators.first().getAttribute('value');
    await collaborators.first().check();
    const create = apiResponse(page, '/tasks/', 'POST');
    await page.getByRole('button', { name: 'Criar Task', exact: true }).click();
    const response = await create;
    expect(response.status()).toBe(201);
    const task = await response.json();
    createdId = task.id;
    expect(task.collaborators.some((person) => person.id === collaboratorId)).toBe(true);
    await expect(
      page.getByRole('button', { name: `Editar Task: ${title}`, exact: true }),
    ).toBeVisible();
    await page.getByRole('button', { name: `Editar Task: ${title}`, exact: true }).click();
    const edited = `${title}-editada`;
    await page.getByLabel('Título', { exact: true }).fill(edited);
    const update = apiResponse(page, `/tasks/${task.id}`, 'PUT');
    await page.getByRole('button', { name: 'Salvar alterações' }).click();
    const updated = await update;
    expect(updated.status()).toBe(200);
    currentTitle = edited;
    await expect(
      page.getByRole('button', { name: `Editar Task: ${edited}`, exact: true }),
    ).toBeVisible();
    const detail = await browserGet(page, `/tasks/${task.id}`);
    expect(detail.status).toBe(200);
    expect(detail.data.title).toBe(edited);
  } finally {
    if (createdId) {
      const deleteButton = page.getByRole('button', {
        name: `Excluir Task: ${currentTitle}`,
        exact: true,
      });
      if (await deleteButton.isVisible()) {
        page.once('dialog', (dialog) => dialog.accept());
        const deletion = apiResponse(page, `/tasks/${createdId}`, 'DELETE');
        await deleteButton.click();
        expect((await deletion).status()).toBe(204);
        await expect(
          page.getByRole('button', { name: `Editar Task: ${currentTitle}`, exact: true }),
        ).toHaveCount(0);
      } else {
        // Cleanup fallback: remove somente o identificador criado nesta execução.
        const status = await page.evaluate(
          async ({ base, id }) => {
            const token = sessionStorage.getItem('timetracker.manager.access-token');
            const response = await fetch(`${base}/tasks/${id}`, {
              method: 'DELETE',
              headers: { Authorization: `Bearer ${token}` },
            });
            return response.status;
          },
          { base: config.base, id: createdId },
        );
        expect([204, 404]).toContain(status);
      }
    }
  }
});

test('dois gestores não acessam Tasks um do outro', async ({ page, browser }) => {
  const email = process.env.REAL_API_SECOND_EMAIL;
  const password = process.env.REAL_API_SECOND_PASSWORD;
  test.skip(!email || !password, 'Exige segundo gestor descartável com Task própria.');
  expect(email).not.toBe(config.email);
  await signIn(page);
  const second = await browser.newContext({
    baseURL: new URL(page.url()).origin,
    timezoneId: browserTimezone,
  });
  try {
    const other = await second.newPage();
    await signIn(other, { email, password });
    const a = await browserGet(page, '/tasks/');
    const b = await browserGet(other, '/tasks/');
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(a.data.length).toBeGreaterThan(0);
    expect(b.data.length).toBeGreaterThan(0);
    expect(a.data.some((task) => b.data.some((item) => item.id === task.id))).toBe(false);
    expect([401, 403, 404]).toContain((await browserGet(page, `/tasks/${b.data[0].id}`)).status);
    expect([401, 403, 404]).toContain((await browserGet(other, `/tasks/${a.data[0].id}`)).status);
  } finally {
    await second.close();
  }
});

test('compara horas por Task retornadas pela API com a exibição real', async ({ page }) => {
  const date = process.env.REAL_API_ANALYTICS_DATE;
  test.skip(
    process.env.VITE_ENABLE_TASK_ANALYTICS !== '1' || !date,
    'Exige endpoint confirmado e data com registros de teste.',
  );
  await signIn(page);
  const initial = apiResponse(
    page,
    '/dashboard/tasks-summary',
    'GET',
    (url) => url.searchParams.get('date') === date && !url.searchParams.has('task_id'),
  );
  if ((await page.getByLabel('Data do resumo').inputValue()) === date) await page.reload();
  else await page.getByLabel('Data do resumo').fill(date);
  const response = await initial;
  await verifyBearer(response);
  const data = await response.json();
  expect(data).toMatchObject({ date, timezone: expectedTimezone, tasks: expect.any(Array) });
  const entry = data.tasks.find((item) => item.task_id && item.total_seconds > 0);
  expect(Boolean(entry)).toBe(true);
  const filtered = apiResponse(
    page,
    '/dashboard/tasks-summary',
    'GET',
    (url) =>
      url.searchParams.get('task_id') === entry.task_id && url.searchParams.get('date') === date,
  );
  const filter = page.getByLabel(/Task \(resumo por Task\)/);
  await expect(filter).toBeEnabled();
  await filter.selectOption(entry.task_id);
  const filteredResponse = await filtered;
  await verifyBearer(filteredResponse);
  const filteredData = await filteredResponse.json();
  expect(filteredData).toMatchObject({
    date,
    timezone: expectedTimezone,
    tasks: expect.any(Array),
  });
  expect(filteredData.tasks.length).toBe(1);
  expect(filteredData.tasks[0].task_id).toBe(entry.task_id);
  expect(filteredData.tasks[0].total_seconds).toBe(entry.total_seconds);
  const list = page.getByRole('list', { name: 'Horas por Task', exact: true });
  await expect(list.getByRole('listitem')).toHaveCount(1);
  await expect(list.getByRole('heading', { name: entry.title, exact: true })).toBeVisible();
  await expect(list.getByText(fmtDuration(entry.total_seconds), { exact: true })).toBeVisible();
});

test('compara primeiro e último registro real com a exibição no fuso de negócio', async ({
  page,
}) => {
  const date = process.env.REAL_API_ANALYTICS_DATE;
  test.skip(
    process.env.VITE_ENABLE_ATTENDANCE !== '1' || !date,
    'Exige endpoint confirmado e data com registros de teste.',
  );
  await signIn(page);
  const pending = apiResponse(
    page,
    '/dashboard/attendance',
    'GET',
    (url) => url.searchParams.get('date') === date,
  );
  // A consulta inicial é disparada pelo filtro; se já for a data atual, recarregar a página.
  if ((await page.getByLabel('Data do resumo').inputValue()) === date) await page.reload();
  else await page.getByLabel('Data do resumo').fill(date);
  const response = await pending;
  await verifyBearer(response);
  const data = await response.json();
  expect(data).toMatchObject({ date, timezone: expectedTimezone, users: expect.any(Array) });
  expect(data.users.some((user) => user.first_activity_at && user.last_activity_at)).toBe(true);
  const section = page.getByRole('region', { name: 'Entrada e último registro' });
  for (const user of data.users) {
    const row = section
      .getByRole('row')
      .filter({ has: section.getByRole('rowheader', { name: user.username, exact: true }) });
    await expect(row).toContainText(formatAttendanceTime(user.first_activity_at, data.timezone));
    await expect(row).toContainText(formatAttendanceTime(user.last_activity_at, data.timezone));
  }
});
