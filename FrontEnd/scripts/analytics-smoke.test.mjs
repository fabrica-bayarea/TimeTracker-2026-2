import assert from 'node:assert/strict';
import test, { after, before } from 'node:test';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const date = '2026-11-30';
const taskId = '550e8400-e29b-41d4-a716-446655440000';
const attendance = {
  date,
  timezone: 'America/Sao_Paulo',
  as_of: '2026-11-30T20:00:00Z',
  users: [
    {
      username: 'ana',
      first_activity_at: '2026-11-30T11:00:00Z',
      last_activity_at: '2026-11-30T19:00:00Z',
    },
  ],
};
const summary = {
  date,
  timezone: 'America/Sao_Paulo',
  tasks: [{ task_id: taskId, title: 'Relatório', total_seconds: 5400, collaborators: [] }],
};
const storage = new Map();
const window = new EventTarget();
window.sessionStorage = {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, v) => storage.set(key, v),
  removeItem: (key) => storage.delete(key),
};
window.location = { href: 'http://localhost:5173/' };
const key = 'timetracker.manager.access-token';
const calls = [];
let responseMode = 'normal';
let release;
let arrived;
const server = createServer(async (req, res) => {
  const mode = responseMode;
  const url = new URL(req.url, 'http://localhost');
  calls.push({ url, authorization: req.headers.authorization });
  if (mode === 'delayed401' || mode === 'delayed200') {
    arrived?.();
    await new Promise((resolve) => {
      release = resolve;
    });
  }
  if (res.destroyed) return;
  const data = url.pathname.endsWith('attendance')
    ? attendance
    : url.pathname.endsWith('tasks-summary')
      ? summary
      : [];
  const body =
    mode === 'invalid'
      ? { ...summary, tasks: [{ ...summary.tasks[0], total_seconds: null }] }
      : mode === 'empty'
        ? { ...summary, tasks: [] }
        : mode === 'wrongDate'
          ? { ...data, date: '2026-11-29' }
          : data;
  res.writeHead(
    mode === '404'
      ? 404
      : mode === 'delayed401' || mode === '401'
        ? 401
        : mode === '403'
          ? 403
          : 200,
    { 'content-type': 'application/json' },
  );
  res.end(JSON.stringify(body));
});
let api, fmt, timezoneFmt, makeSource, moduleEnv;
function loadModules(base) {
  const ctx = vm.createContext({
    window,
    Event,
    Headers,
    AbortController,
    URL,
    URLSearchParams,
    setTimeout,
    clearTimeout,
    fetch,
    console,
    TypeError,
    Error,
    SyntaxError,
    Intl,
  });
  const modules = new Map();
  function mod(file) {
    file = path.resolve(file);
    if (modules.has(file)) return modules.get(file);
    const m = new vm.SourceTextModule(readFileSync(file, 'utf8'), {
      identifier: file,
      context: ctx,
      initializeImportMeta(meta) {
        meta.env = { DEV: false, VITE_API_URL: base };
      },
    });
    modules.set(file, m);
    return m;
  }
  async function load(file) {
    const m = mod(file);
    if (m.status === 'unlinked')
      await m.link((specifier, ref) => {
        let resolved = path.resolve(path.dirname(ref.identifier), specifier);
        if (!path.extname(resolved)) resolved += '.js';
        return mod(resolved);
      });
    if (m.status === 'linked') await m.evaluate();
    return m.namespace;
  }
  return load;
}
before(async () => {
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  moduleEnv = loadModules(base);
  api = (await moduleEnv('src/shared/api/api.js')).api;
  fmt = (await moduleEnv('src/shared/lib/duration.js')).fmtDuration;
  timezoneFmt = (await moduleEnv('src/features/dashboard/lib/attendance.js')).formatAttendanceTime;
  makeSource = (await moduleEnv('src/features/dashboard/services/taskAnalyticsSource.js'))
    .createTaskAnalyticsSource;
});
after(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});
function reset(mode = 'normal') {
  responseMode = mode;
  calls.length = 0;
  storage.set(key, 'token-A');
}

test('attendance: HTTP real local, Bearer, filtro e horários', async () => {
  reset();
  const result = await api.attendance(date, 'ana');
  assert.deepEqual(result, attendance);
  assert.equal(calls[0].url.pathname, '/api/dashboard/attendance');
  assert.equal(calls[0].url.searchParams.get('username'), 'ana');
  assert.equal(calls[0].authorization, 'Bearer token-A');
  assert.equal(timezoneFmt(result.users[0].first_activity_at, result.timezone), '08:00');
  assert.equal(timezoneFmt(result.users[0].last_activity_at, result.timezone), '16:00');
});
test('summary: HTTP local, task_id e duração intacta', async () => {
  reset();
  const result = await api.taskSummary(date, 'João & Maria', taskId);
  assert.deepEqual(result, summary);
  assert.equal(calls[0].url.searchParams.get('username'), 'João & Maria');
  assert.equal(calls[0].url.searchParams.get('task_id'), taskId);
  assert.equal(calls[0].authorization, 'Bearer token-A');
  assert.equal(fmt(result.tasks[0].total_seconds), '1h 30min');
});
test('invalid date/UUID: no network', async () => {
  reset();
  await assert.rejects(api.attendance('2026-02-30'));
  await assert.rejects(api.taskSummary(date, '', 'invalid'));
  assert.equal(calls.length, 0);
});
test('absence of token: 401 before network', async () => {
  reset();
  storage.delete(key);
  await assert.rejects(api.attendance(date), { status: 401 });
  assert.equal(calls.length, 0);
});
test('invalid total: reject null duration', async () => {
  reset('invalid');
  await assert.rejects(api.taskSummary(date), { type: 'invalid-response' });
});
test('wrong date: reject mismatched response', async () => {
  reset('wrongDate');
  await assert.rejects(api.attendance(date), { type: 'invalid-response' });
});
test('wrong user/task: reject mismatch', async () => {
  reset();
  await assert.rejects(api.attendance(date, 'bruno'), { type: 'invalid-response' });
  await assert.rejects(api.taskSummary(date, '', '123e4567-e89b-42d3-a456-426614174000'), {
    type: 'invalid-response',
  });
});
test('missing endpoint 404 is not empty data', async () => {
  reset('404');
  await assert.rejects(api.taskSummary(date), { status: 404 });
  reset('empty');
  assert.deepEqual(await api.taskSummary(date), { ...summary, tasks: [] });
});
test('401 old request does not invalidate new session', async () => {
  reset('delayed401');
  let count = 0;
  const handler = () => count++;
  window.addEventListener('timetracker:auth-required', handler);
  try {
    const seen = new Promise((resolve) => {
      arrived = resolve;
    });
    const pending = api.users();
    await seen;
    storage.set(key, 'token-B');
    release();
    await assert.rejects(pending, { status: 401 });
    assert.equal(count, 0);
    assert.equal(storage.get(key), 'token-B');
  } finally {
    window.removeEventListener('timetracker:auth-required', handler);
  }
});
test('401 current request notifies auth', async () => {
  reset('401');
  let count = 0;
  const handler = () => count++;
  window.addEventListener('timetracker:auth-required', handler);
  try {
    await assert.rejects(api.users(), { status: 401 });
    assert.equal(count, 1);
  } finally {
    window.removeEventListener('timetracker:auth-required', handler);
  }
});
test('403 preserves session', async () => {
  reset('403');
  let count = 0;
  const handler = () => count++;
  window.addEventListener('timetracker:auth-required', handler);
  try {
    await assert.rejects(api.users(), { status: 403 });
    assert.equal(count, 0);
    assert.equal(storage.get(key), 'token-A');
  } finally {
    window.removeEventListener('timetracker:auth-required', handler);
  }
});
test('200 from prior session is discarded', async () => {
  reset('delayed200');
  const seen = new Promise((resolve) => {
    arrived = resolve;
  });
  const pending = api.users();
  await seen;
  storage.set(key, 'token-B');
  release();
  await assert.rejects(pending, { type: 'canceled' });
});
test('external abort stops request before network', async () => {
  reset();
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(api.taskSummary(date, '', '', controller.signal), { type: 'canceled' });
  assert.equal(calls.length, 0);
});
test('production source disabled by default, calls only when explicitly enabled', async () => {
  reset();
  assert.equal(makeSource().summary, null);
  assert.equal(calls.length, 0);
  const source = makeSource({ analyticsEnabled: true });
  assert.equal(source.mode, 'api');
  assert.deepEqual(await source.summary(date, 'ana', taskId), summary);
});
test('duration regression and 24h+ totals', () => {
  for (const [value, expected] of [
    [null, '—'],
    ['', '—'],
    ['   ', '—'],
    [false, '—'],
    [true, '—'],
    [[], '—'],
    [0, '0h 00min'],
    [59, '59s'],
    [60, '0h 01min'],
    [5400, '1h 30min'],
    [86400, '24h 00min'],
    [90000, '25h 00min'],
    [172800, '48h 00min'],
    [-1, '—'],
    [Infinity, '—'],
    [NaN, '—'],
  ])
    assert.equal(fmt(value), expected);
});
