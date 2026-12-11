import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { todayIso } from '../../../shared/lib/date';
import { DashboardFilters } from './DashboardFilters';

const base = {
  date: '2026-09-20',
  username: 'ana',
  users: [{ username: 'ana', full_name: 'Ana' }],
  usersAvailable: true,
  updatedAt: null,
  refreshing: false,
};

it('altera data e usuário, limpa a seleção e volta para hoje', () => {
  const onDateChange = vi.fn();
  const onUsernameChange = vi.fn();
  render(
    <DashboardFilters {...base} onDateChange={onDateChange} onUsernameChange={onUsernameChange} />,
  );
  fireEvent.change(screen.getByLabelText('Data do resumo'), { target: { value: '2026-09-19' } });
  fireEvent.change(screen.getByLabelText('Usuário'), { target: { value: '' } });
  fireEvent.click(screen.getByRole('button', { name: 'Limpar usuário' }));
  fireEvent.click(screen.getByRole('button', { name: 'Hoje' }));
  expect(onDateChange).toHaveBeenCalledWith('2026-09-19');
  expect(onDateChange).toHaveBeenCalledWith(todayIso());
  expect(onUsernameChange).toHaveBeenCalledWith('');
  expect(screen.getByText('Filtro ativo')).toBeInTheDocument();
});

it('mantém usuário selecionado visível quando a lista fica indisponível', () => {
  render(
    <DashboardFilters
      {...base}
      users={[]}
      usersAvailable={false}
      onDateChange={vi.fn()}
      onUsernameChange={vi.fn()}
    />,
  );
  expect(screen.getByLabelText('Usuário')).toBeDisabled();
  expect(screen.getByRole('option', { name: 'ana (selecionado)' })).toBeInTheDocument();
});

it('combina seleção de Task com filtros sem oferecê-la quando a lista está indisponível', () => {
  const taskId = '6e7b94da-5651-46a0-bf28-fcb8f4f14c04';
  const onTaskChange = vi.fn();
  const { rerender } = render(
    <DashboardFilters
      {...base}
      tasks={[]}
      tasksAvailable={false}
      summaryAvailable
      taskId=""
      onTaskChange={onTaskChange}
      onDateChange={vi.fn()}
      onUsernameChange={vi.fn()}
    />,
  );
  expect(screen.getByLabelText(/Task \(resumo por Task\)/)).toBeDisabled();
  expect(screen.getByRole('option', { name: 'Nenhuma Task disponível' })).toBeInTheDocument();

  rerender(
    <DashboardFilters
      {...base}
      tasks={[{ id: taskId, title: 'Relatório mensal' }]}
      tasksAvailable
      summaryAvailable
      taskId=""
      onTaskChange={onTaskChange}
      onDateChange={vi.fn()}
      onUsernameChange={vi.fn()}
    />,
  );
  fireEvent.change(screen.getByLabelText(/Task \(resumo por Task\)/), {
    target: { value: taskId },
  });
  expect(onTaskChange).toHaveBeenCalledWith(taskId);
  rerender(
    <DashboardFilters
      {...base}
      tasks={[{ id: taskId, title: 'Relatório mensal' }]}
      tasksAvailable
      summaryAvailable
      taskId={taskId}
      onTaskChange={onTaskChange}
      onDateChange={vi.fn()}
      onUsernameChange={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Limpar Task' }));
  expect(onTaskChange).toHaveBeenLastCalledWith('');
  expect(screen.getByText(/Não altera os indicadores gerais/)).toBeInTheDocument();
});

it('preserva a seleção durante falha transitória do catálogo', () => {
  const taskId = '6e7b94da-5651-46a0-bf28-fcb8f4f14c04';
  const { rerender } = render(
    <DashboardFilters
      {...base}
      tasks={[]}
      tasksAvailable={false}
      summaryAvailable
      tasksError="Catálogo indisponível"
      taskId={taskId}
      onTaskChange={vi.fn()}
      onDateChange={vi.fn()}
      onUsernameChange={vi.fn()}
    />,
  );

  expect(screen.getByRole('option', { name: 'Lista de Tasks indisponível' })).toBeInTheDocument();
  expect(screen.getByRole('option', { name: 'Task selecionada (mantida)' })).toHaveValue(taskId);
  expect(screen.getByLabelText(/Task \(resumo por Task\)/)).toHaveValue(taskId);

  rerender(
    <DashboardFilters
      {...base}
      tasks={[{ id: taskId, title: 'Relatório mensal' }]}
      tasksAvailable
      summaryAvailable
      taskId={taskId}
      onTaskChange={vi.fn()}
      onDateChange={vi.fn()}
      onUsernameChange={vi.fn()}
    />,
  );
  expect(screen.getByLabelText(/Task \(resumo por Task\)/)).toBeEnabled();
  expect(screen.getByLabelText(/Task \(resumo por Task\)/)).toHaveValue(taskId);
});

it.each([
  ['real habilitado', 'api', true, true],
  ['modo demonstrativo autorizado', 'demo', true, true],
  ['real desabilitado', 'api', false, false],
])(
  '%s respeita a disponibilidade da fonte analítica e do catálogo',
  (_, summaryMode, summaryAvailable, enabled) => {
    render(
      <DashboardFilters
        {...base}
        tasks={[{ id: '6e7b94da-5651-46a0-bf28-fcb8f4f14c04', title: 'Relatório mensal' }]}
        tasksAvailable
        summaryAvailable={summaryAvailable}
        summaryMode={summaryMode}
        onTaskChange={vi.fn()}
        onDateChange={vi.fn()}
        onUsernameChange={vi.fn()}
      />,
    );

    const filter = screen.getByLabelText(/Task \(resumo por Task\)/);
    if (enabled) expect(filter).toBeEnabled();
    else expect(filter).toBeDisabled();
    if (summaryMode === 'demo')
      expect(screen.getByText(/resumo simulado por Task/)).toBeInTheDocument();
    if (!summaryAvailable)
      expect(screen.getByText(/fonte analítica não está habilitada/)).toBeInTheDocument();
  },
);

it('mantém indisponível o filtro quando o catálogo válido está vazio', () => {
  render(
    <DashboardFilters
      {...base}
      tasks={[]}
      tasksAvailable
      summaryAvailable
      onTaskChange={vi.fn()}
      onDateChange={vi.fn()}
      onUsernameChange={vi.fn()}
    />,
  );

  expect(screen.getByLabelText(/Task \(resumo por Task\)/)).toBeDisabled();
  expect(screen.getByRole('option', { name: 'Nenhuma Task disponível' })).toBeInTheDocument();
});

it('identifica o fuso local usado para exibir o horário da consulta', () => {
  const localTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  render(
    <DashboardFilters
      {...base}
      updatedAt={new Date('2026-10-16T12:00:00Z')}
      onDateChange={vi.fn()}
      onUsernameChange={vi.fn()}
    />,
  );

  expect(screen.getByText(/horário local da consulta:/)).toHaveTextContent(localTimezone);
});
