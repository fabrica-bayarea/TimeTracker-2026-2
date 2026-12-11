import { resolveLocalTimezone, todayIso } from '../../../shared/lib/date';
import { formatQueryTime } from '../../../shared/lib/relativeTime';

export function DashboardFilters({
  date,
  onDateChange,
  username,
  onUsernameChange,
  users,
  usersAvailable,
  tasks = [],
  tasksAvailable = false,
  summaryAvailable = false,
  summaryMode = 'api',
  tasksLoading = false,
  tasksError = null,
  taskId = '',
  onTaskChange,
  updatedAt,
  refreshing,
}) {
  const taskFilterAvailable = summaryAvailable && tasksAvailable;
  const localTimezone = resolveLocalTimezone();
  return (
    <section
      className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5"
      aria-label="Filtros do resumo"
    >
      <label className="text-xs font-semibold muted">
        Data do resumo
        <input
          className="form-field mt-1"
          type="date"
          value={date}
          max={todayIso()}
          onChange={(event) => event.target.value && onDateChange(event.target.value)}
        />
      </label>
      <label className="text-xs font-semibold muted">
        Usuário
        <select
          className="form-field mt-1"
          value={username}
          onChange={(event) => onUsernameChange(event.target.value)}
          disabled={!usersAvailable}
        >
          <option value="">Todos os usuários</option>
          {username && !users.some((user) => user.username === username) && (
            <option value={username}>{username} (selecionado)</option>
          )}
          {users.map((user) => (
            <option key={user.username} value={user.username}>
              {user.full_name || user.username}
            </option>
          ))}
        </select>
      </label>
      <label className="text-xs font-semibold muted">
        Task (resumo por Task)
        <select
          className="form-field mt-1"
          value={taskId}
          onChange={(event) => onTaskChange(event.target.value)}
          disabled={!taskFilterAvailable || tasksLoading || tasks.length === 0}
          aria-describedby="task-filter-help"
        >
          <option value="">
            {tasksLoading
              ? 'Carregando Tasks…'
              : tasksError
                ? 'Lista de Tasks indisponível'
                : tasks.length === 0
                  ? 'Nenhuma Task disponível'
                  : 'Todas as Tasks'}
          </option>
          {taskId && !tasks.some((task) => task.id === taskId) && (
            <option value={taskId}>
              {tasksAvailable ? 'Task indisponível' : 'Task selecionada (mantida)'}
            </option>
          )}
          {tasksAvailable &&
            tasks.map((task) => (
              <option key={task.id} value={task.id}>
                {task.title}
              </option>
            ))}
        </select>
        <span id="task-filter-help" className="mt-1 block text-xs font-normal muted">
          {taskFilterAvailable
            ? summaryMode === 'demo'
              ? 'No modo demonstrativo, filtra somente o resumo simulado por Task; os indicadores gerais permanecem iguais.'
              : 'Não altera os indicadores gerais; filtra o resumo por Task solicitado à API.'
            : 'O filtro por Task está indisponível porque a fonte analítica não está habilitada ou o catálogo ainda não é válido.'}
        </span>
      </label>
      <div className="flex flex-wrap items-end gap-2 sm:col-span-2">
        <button
          type="button"
          className="secondary-button"
          onClick={() => onDateChange(todayIso())}
          disabled={date === todayIso()}
        >
          Hoje
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => onUsernameChange('')}
          disabled={!username}
        >
          Limpar usuário
        </button>
        <button
          type="button"
          className="secondary-button"
          onClick={() => onTaskChange('')}
          disabled={!taskId}
        >
          Limpar Task
        </button>
        {(username || date !== todayIso() || taskId) && (
          <span className="self-center text-xs font-semibold text-brand">Filtro ativo</span>
        )}
        <p className="self-center text-xs muted">
          {updatedAt
            ? `Atualizado às ${formatQueryTime(updatedAt, localTimezone)} (horário local da consulta: ${localTimezone})`
            : 'Aguardando primeira atualização'}
          {refreshing && ' · atualizando'}
        </p>
      </div>
    </section>
  );
}
