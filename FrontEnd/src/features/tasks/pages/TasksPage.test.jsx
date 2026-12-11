import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TasksPage } from './TasksPage';
import { canLeaveRoute } from '../../../shared/lib/routeLeaveGuard';

const ana = {
  id: 'd94a4d6c-8542-4c3e-889b-89db302ef4cc',
  username: 'ana',
  full_name: 'Ana Souza',
};
const bruno = {
  id: '52ba0ef0-0c95-4cbf-b5a8-897b0b93ef27',
  username: 'bruno',
  full_name: 'Bruno Lima',
};
const task = {
  id: '6e7b94da-5651-46a0-bf28-fcb8f4f14c04',
  title: 'Relatório trimestral',
  description: 'Revisar o relatório do trimestre',
  collaborators: [ana],
  created_at: '2026-10-13T14:20:00Z',
  updated_at: '2026-10-13T14:20:00Z',
};
const secondTask = {
  ...task,
  id: '7e7b94da-5651-46a0-bf28-fcb8f4f14c04',
  title: 'Criar orçamento',
  description: 'Preparar orçamento anual',
  collaborators: [bruno],
  created_at: '2026-10-14T14:20:00Z',
};

afterEach(() => vi.restoreAllMocks());

function mockService(overrides = {}) {
  return {
    tasks: vi.fn().mockResolvedValue([]),
    collaborators: vi.fn().mockResolvedValue([ana, bruno]),
    createTask: vi.fn().mockResolvedValue(task),
    updateTask: vi.fn().mockResolvedValue({ ...task, title: 'Relatório final' }),
    deleteTask: vi.fn().mockResolvedValue(task),
    ...overrides,
  };
}

describe('TasksPage', () => {
  it('mantém operações desativadas quando nenhum cliente de API é fornecido', () => {
    render(<TasksPage taskClient={null} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Tasks' })).toBeInTheDocument();
    expect(screen.getByText('API de Tasks indisponível')).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toBeDisabled();
    expect(screen.getByLabelText('Descrição')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Criar Task' })).toBeDisabled();
    expect(screen.getByText('Nenhuma Task cadastrada.')).toBeInTheDocument();
  });

  it('mantém atribuições bloqueadas se o cliente não oferece uma consulta autenticada da equipe', async () => {
    const user = userEvent.setup();
    const created = { ...task, description: null, collaborators: [] };
    const taskClient = mockService({
      tasks: vi.fn().mockResolvedValue([]),
      createTask: vi.fn().mockResolvedValue(created),
    });
    delete taskClient.collaborators;
    render(<TasksPage taskClient={taskClient} />);

    expect(await screen.findByText('Atribuição de colaboradores indisponível')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Título'), 'Task sem atribuição');
    await user.click(screen.getByRole('button', { name: 'Criar Task' }));

    expect(await screen.findByText('Task criada.')).toBeInTheDocument();
    expect(taskClient.createTask).toHaveBeenCalledWith(
      { title: 'Task sem atribuição', description: null, collaborator_ids: [] },
      expect.any(AbortSignal),
    );
    expect(taskClient).not.toHaveProperty('collaborators');
    expect(
      screen.getByRole('button', { name: 'Ver detalhes da Task: Relatório trimestral' }),
    ).toBeInTheDocument();
  });

  it('permite atribuir colaboradores retornados pela consulta autenticada da equipe', async () => {
    const user = userEvent.setup();
    const created = { ...task, collaborators: [ana] };
    const taskClient = mockService({
      tasks: vi.fn().mockResolvedValue([]),
      collaborators: vi.fn().mockResolvedValue([ana, bruno]),
      createTask: vi.fn().mockResolvedValue(created),
    });
    render(<TasksPage taskClient={taskClient} />);

    expect(await screen.findByText('Atribuição restrita à equipe do gestor')).toBeInTheDocument();
    expect(taskClient.collaborators).toHaveBeenCalledWith(expect.any(AbortSignal));
    await user.type(screen.getByLabelText('Título'), 'Task da equipe');
    await user.click(screen.getByRole('checkbox', { name: /Ana Souza/ }));
    await user.click(screen.getByRole('button', { name: 'Criar Task' }));

    expect(await screen.findByText('Task criada.')).toBeInTheDocument();
    expect(taskClient.createTask).toHaveBeenCalledWith(
      { title: 'Task da equipe', description: null, collaborator_ids: [ana.id] },
      expect.any(AbortSignal),
    );
  });

  it('permite criar sem atribuição quando a equipe autenticada está vazia', async () => {
    const user = userEvent.setup();
    const created = { ...task, collaborators: [] };
    const taskClient = mockService({
      tasks: vi.fn().mockResolvedValue([]),
      collaborators: vi.fn().mockResolvedValue([]),
      createTask: vi.fn().mockResolvedValue(created),
    });
    render(<TasksPage taskClient={taskClient} />);

    expect(await screen.findByText(/Nenhum colaborador disponível/)).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Título'), 'Task sem equipe');
    await user.click(screen.getByRole('button', { name: 'Criar Task' }));

    expect(taskClient.createTask).toHaveBeenCalledWith(
      { title: 'Task sem equipe', description: null, collaborator_ids: [] },
      expect.any(AbortSignal),
    );
  });

  it('edita os campos da Task sem substituir colaboradores existentes', async () => {
    const user = userEvent.setup();
    const taskClient = mockService({
      tasks: vi.fn().mockResolvedValue([task]),
      updateTask: vi.fn().mockResolvedValue({ ...task, title: 'Relatório revisado' }),
    });
    delete taskClient.collaborators;
    render(<TasksPage taskClient={taskClient} />);

    await user.click(
      await screen.findByRole('button', { name: 'Editar Task: Relatório trimestral' }),
    );
    expect(screen.getByText('Ana Souza')).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Título'));
    await user.type(screen.getByLabelText('Título'), 'Relatório revisado');
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));

    expect(await screen.findByText('Task atualizada.')).toBeInTheDocument();
    expect(canLeaveRoute()).toBe(true);
    expect(taskClient.updateTask).toHaveBeenCalledWith(
      task.id,
      { title: 'Relatório revisado', description: task.description },
      expect.any(AbortSignal),
    );
  });

  it('valida os campos e cria uma Task com seleção múltipla nos mocks', async () => {
    const service = mockService();
    const user = userEvent.setup();
    render(<TasksPage devApi={service} />);
    expect(await screen.findByText('Nenhuma Task cadastrada.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Criar Task' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Informe o título');
    expect(service.createTask).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('Título'), '  Revisão do produto  ');
    await user.type(screen.getByLabelText('Descrição'), '  Conferir as entregas da sprint  ');
    await user.click(screen.getByLabelText(/Ana Souza/));
    await user.click(screen.getByLabelText(/Bruno Lima/));
    await user.click(screen.getByRole('button', { name: 'Criar Task' }));

    expect(await screen.findByText('Task criada nos dados simulados.')).toBeInTheDocument();
    expect(service.createTask).toHaveBeenCalledWith(
      {
        title: 'Revisão do produto',
        description: 'Conferir as entregas da sprint',
        collaborator_ids: [ana.id, bruno.id],
      },
      expect.any(AbortSignal),
    );
    expect(screen.getByLabelText('Título')).toHaveValue('');
    expect(screen.getByLabelText('Descrição')).toHaveValue('');
    expect(screen.getByLabelText(/Ana Souza/)).not.toBeChecked();
    expect(screen.getByLabelText(/Bruno Lima/)).not.toBeChecked();
  });

  it('permite criar Task sem colaboradores conforme o contrato do Backend', async () => {
    let finish;
    const service = mockService({
      tasks: vi.fn(
        () =>
          new Promise((resolve) => {
            finish = resolve;
          }),
      ),
    });
    render(<TasksPage devApi={service} />);
    expect(screen.getByRole('status', { name: 'Carregando Tasks…' })).toBeInTheDocument();
    await waitFor(() => expect(finish).toBeDefined());
    await act(async () => finish([]));

    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Task válida' } });
    await userEvent.click(screen.getByRole('button', { name: 'Criar Task' }));
    expect(await screen.findByText('Task criada nos dados simulados.')).toBeInTheDocument();
    expect(service.createTask).toHaveBeenCalledWith(
      { title: 'Task válida', description: null, collaborator_ids: [] },
      expect.any(AbortSignal),
    );
  });

  it('impede submissão enquanto os colaboradores estão sendo atualizados', async () => {
    let finish;
    const service = mockService({
      collaborators: vi
        .fn()
        .mockRejectedValueOnce(new Error('Equipe indisponível'))
        .mockImplementationOnce(
          () =>
            new Promise((resolve) => {
              finish = resolve;
            }),
        ),
    });
    const user = userEvent.setup();
    render(<TasksPage devApi={service} />);

    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Task válida' } });
    fireEvent.change(screen.getByLabelText('Descrição'), { target: { value: 'Descrição válida' } });
    await user.click(
      await screen.findByRole('button', { name: 'Tentar carregar colaboradores novamente' }),
    );
    expect(screen.getByText('Carregando colaboradores…')).toHaveAttribute('role', 'status');
    expect(screen.getByRole('button', { name: 'Criar Task' })).toBeDisabled();
    fireEvent.submit(
      screen.getByRole('heading', { name: 'Criar Task' }).closest('section').querySelector('form'),
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Aguarde o carregamento');
    expect(service.createTask).not.toHaveBeenCalled();

    await act(async () => finish([ana, bruno]));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Criar Task' })).toBeEnabled());
  });

  it('pesquisa por título/descrição, ordena, seleciona detalhes e edita atribuições', async () => {
    const user = userEvent.setup();
    const service = mockService({
      tasks: vi.fn().mockResolvedValue([task, secondTask]),
      updateTask: vi.fn().mockResolvedValue({
        ...task,
        title: 'Relatório final',
        collaborators: [ana, bruno],
      }),
    });
    render(<TasksPage devApi={service} />);
    expect(await screen.findByText('2 resultados')).toBeInTheDocument();

    await user.type(
      screen.getByRole('searchbox', { name: 'Pesquisar por título ou descrição' }),
      'ORÇAMENTO',
    );
    expect(
      screen.getByRole('button', { name: 'Ver detalhes da Task: Criar orçamento' }),
    ).toBeInTheDocument();
    await user.clear(screen.getByRole('searchbox', { name: 'Pesquisar por título ou descrição' }));

    await user.selectOptions(screen.getByLabelText('Ordenar Tasks'), 'title-asc');
    const list = screen.getByRole('list', { name: 'Tasks da equipe' });
    expect(
      within(list)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Ver detalhes da Task: Criar orçamento',
      'Editar Task: Criar orçamento',
      'Excluir Task: Criar orçamento',
      'Ver detalhes da Task: Relatório trimestral',
      'Editar Task: Relatório trimestral',
      'Excluir Task: Relatório trimestral',
    ]);

    await user.click(
      screen.getByRole('button', { name: 'Ver detalhes da Task: Relatório trimestral' }),
    );
    expect(
      screen.getByRole('heading', { name: 'Task selecionada para consulta' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Colaboradores: Ana Souza')).toBeInTheDocument();
    expect(screen.getByText(/Não inicia nem associa monitoramento/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Editar Task: Relatório trimestral' }));
    expect(screen.getByRole('heading', { name: 'Editar Task' })).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('Relatório trimestral');
    await user.click(screen.getByLabelText(/Bruno Lima/));
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Task atualizada nos dados simulados.')).toBeInTheDocument();
    expect(service.updateTask).toHaveBeenCalledWith(
      task.id,
      {
        title: task.title,
        description: task.description,
        collaborator_ids: [ana.id, bruno.id],
      },
      expect.any(AbortSignal),
    );
  });

  it('confirma exclusão antes de chamar o serviço e atualiza a lista', async () => {
    const user = userEvent.setup();
    const service = mockService({ tasks: vi.fn().mockResolvedValue([task]) });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    render(<TasksPage devApi={service} />);
    await screen.findByRole('button', { name: 'Excluir Task: Relatório trimestral' });

    await user.click(screen.getByRole('button', { name: 'Excluir Task: Relatório trimestral' }));
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining('Relatório trimestral'));
    expect(service.deleteTask).not.toHaveBeenCalled();

    confirm.mockReturnValue(true);
    await user.click(screen.getByRole('button', { name: 'Excluir Task: Relatório trimestral' }));
    expect(await screen.findByText('Task excluída dos dados simulados.')).toBeInTheDocument();
    expect(service.deleteTask).toHaveBeenCalledWith(task.id, expect.any(AbortSignal));
    expect(await screen.findByText('Nenhuma Task cadastrada.')).toBeInTheDocument();
  });

  it('preserva o rascunho e sua proteção quando a exclusão falha', async () => {
    const user = userEvent.setup();
    const service = mockService({
      tasks: vi.fn().mockResolvedValue([task, secondTask]),
      deleteTask: vi.fn().mockRejectedValue(new Error('Task em execução')),
    });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<TasksPage devApi={service} />);

    await user.click(
      await screen.findByRole('button', { name: 'Editar Task: Relatório trimestral' }),
    );
    await user.clear(screen.getByLabelText('Título'));
    await user.type(screen.getByLabelText('Título'), 'Rascunho mantido');
    await user.click(screen.getByRole('button', { name: 'Excluir Task: Criar orçamento' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Task em execução');
    expect(screen.getByLabelText('Título')).toHaveValue('Rascunho mantido');
    expect(screen.getByRole('heading', { name: 'Editar Task' })).toBeInTheDocument();
    confirm.mockReturnValue(false);
    expect(canLeaveRoute()).toBe(false);
    expect(
      screen.getByRole('button', { name: 'Editar Task: Criar orçamento' }),
    ).toBeInTheDocument();
  });

  it('descarta o rascunho confirmado somente depois da exclusão bem-sucedida', async () => {
    const user = userEvent.setup();
    const service = mockService({ tasks: vi.fn().mockResolvedValue([task, secondTask]) });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<TasksPage devApi={service} />);

    await user.click(
      await screen.findByRole('button', { name: 'Editar Task: Relatório trimestral' }),
    );
    await user.clear(screen.getByLabelText('Título'));
    await user.type(screen.getByLabelText('Título'), 'Rascunho descartado');
    await user.click(screen.getByRole('button', { name: 'Excluir Task: Criar orçamento' }));

    expect(await screen.findByText('Task excluída dos dados simulados.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Criar Task' })).toBeInTheDocument();
    expect(screen.getByLabelText('Título')).toHaveValue('');
    expect(canLeaveRoute()).toBe(true);
    expect(screen.queryByRole('button', { name: 'Editar Task: Criar orçamento' })).toBeNull();
  });

  it('protege navegação, cancelamento e troca de Task enquanto o formulário está sujo', async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const service = mockService({ tasks: vi.fn().mockResolvedValue([task, secondTask]) });
    render(<TasksPage devApi={service} />);

    await user.click(
      await screen.findByRole('button', { name: 'Editar Task: Relatório trimestral' }),
    );
    await user.clear(screen.getByLabelText('Título'));
    await user.type(screen.getByLabelText('Título'), 'Rascunho local');
    expect(canLeaveRoute()).toBe(false);

    const beforeUnload = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(beforeUnload);
    expect(beforeUnload.defaultPrevented).toBe(true);

    await user.click(screen.getByRole('button', { name: 'Cancelar edição' }));
    expect(screen.getByLabelText('Título')).toHaveValue('Rascunho local');

    await user.click(screen.getByRole('button', { name: 'Editar Task: Criar orçamento' }));
    expect(screen.getByLabelText('Título')).toHaveValue('Rascunho local');
    confirm.mockReturnValue(true);
    await user.click(screen.getByRole('button', { name: 'Editar Task: Criar orçamento' }));
    expect(screen.getByLabelText('Título')).toHaveValue('Criar orçamento');
    expect(canLeaveRoute()).toBe(true);
  });

  it('mostra erro ao falhar a lista e oferece retry', async () => {
    const service = mockService({
      tasks: vi
        .fn()
        .mockRejectedValueOnce(new Error('Serviço indisponível'))
        .mockResolvedValue([task]),
    });
    render(<TasksPage devApi={service} />);
    expect(await screen.findByText('Serviço indisponível')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Ver detalhes da Task: Relatório trimestral' }),
      ).toBeInTheDocument(),
    );
    expect(service.tasks).toHaveBeenCalledTimes(2);
  });

  it('mantém os dados e mostra erro quando uma alteração falha', async () => {
    const user = userEvent.setup();
    const service = mockService({
      tasks: vi.fn().mockResolvedValue([task]),
      updateTask: vi.fn().mockRejectedValue(new Error('Task em execução')),
    });
    render(<TasksPage devApi={service} />);
    await user.click(
      await screen.findByRole('button', { name: 'Editar Task: Relatório trimestral' }),
    );
    await user.clear(screen.getByLabelText('Título'));
    await user.type(screen.getByLabelText('Título'), 'Rascunho local');
    await user.click(screen.getByLabelText(/Bruno Lima/));
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Task em execução');
    expect(screen.getByLabelText('Título')).toHaveValue('Rascunho local');
    expect(screen.getByLabelText(/Ana Souza/)).toBeChecked();
    expect(screen.getByLabelText(/Bruno Lima/)).toBeChecked();
    expect(
      screen.getByRole('button', { name: 'Editar Task: Relatório trimestral' }),
    ).toBeInTheDocument();
  });

  it('sincroniza dados externos da mesma Task somente enquanto o formulário está limpo', async () => {
    const user = userEvent.setup();
    const service = mockService({ tasks: vi.fn().mockResolvedValue([task]) });
    const { rerender } = render(<TasksPage devApi={service} />);
    await user.click(
      await screen.findByRole('button', { name: 'Editar Task: Relatório trimestral' }),
    );

    const remotelyUpdated = { ...task, title: 'Título atualizado em outra tela' };
    const refreshedService = mockService({ tasks: vi.fn().mockResolvedValue([remotelyUpdated]) });
    rerender(<TasksPage devApi={refreshedService} />);
    await waitFor(() =>
      expect(screen.getByLabelText('Título')).toHaveValue('Título atualizado em outra tela'),
    );

    await user.clear(screen.getByLabelText('Título'));
    await user.type(screen.getByLabelText('Título'), 'Rascunho digitado');
    const laterUpdate = { ...remotelyUpdated, title: 'Outra atualização externa' };
    const laterService = mockService({ tasks: vi.fn().mockResolvedValue([laterUpdate]) });
    rerender(<TasksPage devApi={laterService} />);
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Editar Task: Outra atualização externa' }),
      ).toBeInTheDocument(),
    );
    expect(screen.getByLabelText('Título')).toHaveValue('Rascunho digitado');
  });

  it('remove do formulário uma atribuição desconhecida e não a envia como válida', async () => {
    const user = userEvent.setup();
    const service = mockService({
      tasks: vi.fn().mockResolvedValue([task]),
      collaborators: vi.fn().mockResolvedValue([bruno]),
    });
    render(<TasksPage devApi={service} />);
    await user.click(
      await screen.findByRole('button', { name: 'Editar Task: Relatório trimestral' }),
    );

    expect(
      screen.getByText(new RegExp(`Colaborador indisponível · ID ${ana.id}`)),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('atribuições de colaboradores');
    expect(service.updateTask).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Remover atribuição' }));
    await user.click(screen.getByLabelText(/Bruno Lima/));
    await user.click(screen.getByRole('button', { name: 'Salvar alterações' }));
    expect(await screen.findByText('Task atualizada nos dados simulados.')).toBeInTheDocument();
    expect(service.updateTask).toHaveBeenCalledWith(
      task.id,
      { title: task.title, description: task.description, collaborator_ids: [bruno.id] },
      expect.any(AbortSignal),
    );
  });

  it('cancela e reabre a edição com os valores atuais da Task', async () => {
    const user = userEvent.setup();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const service = mockService({ tasks: vi.fn().mockResolvedValue([task]) });
    render(<TasksPage devApi={service} />);

    await user.click(
      await screen.findByRole('button', { name: 'Editar Task: Relatório trimestral' }),
    );
    await user.clear(screen.getByLabelText('Título'));
    await user.type(screen.getByLabelText('Título'), 'Alteração descartada');
    await user.click(screen.getByRole('button', { name: 'Cancelar edição' }));
    await user.click(screen.getByRole('button', { name: 'Editar Task: Relatório trimestral' }));
    expect(screen.getByLabelText('Título')).toHaveValue(task.title);
  });

  it('oferece atualizar a lista após resultado de exclusão ambíguo', async () => {
    const user = userEvent.setup();
    const timeout = Object.assign(new Error('Tempo esgotado'), { type: 'timeout' });
    const service = mockService({
      tasks: vi.fn().mockResolvedValue([task]),
      deleteTask: vi.fn().mockRejectedValue(timeout),
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<TasksPage devApi={service} />);

    await user.click(
      await screen.findByRole('button', { name: 'Excluir Task: Relatório trimestral' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('ela pode ter sido processada');
    await user.click(screen.getByRole('button', { name: 'Atualizar lista de Tasks' }));
    await waitFor(() => expect(service.tasks).toHaveBeenCalledTimes(2));
    expect(
      screen.getByRole('button', { name: 'Excluir Task: Relatório trimestral' }),
    ).toBeInTheDocument();
  });

  it('limpa seleção e edição quando uma atualização do catálogo remove a Task', async () => {
    const user = userEvent.setup();
    const service = mockService({ tasks: vi.fn().mockResolvedValue([task]) });
    const { rerender } = render(<TasksPage devApi={service} />);
    await user.click(
      await screen.findByRole('button', { name: 'Ver detalhes da Task: Relatório trimestral' }),
    );
    await user.click(screen.getByRole('button', { name: 'Editar Task: Relatório trimestral' }));

    const refreshedService = mockService({ tasks: vi.fn().mockResolvedValue([]) });
    rerender(<TasksPage devApi={refreshedService} />);
    expect(await screen.findByText('Nenhuma Task cadastrada.')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Editar Task' })).not.toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Task selecionada para consulta' }),
    ).not.toBeInTheDocument();
  });
});
