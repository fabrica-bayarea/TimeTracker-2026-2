import { TASK_COLLABORATOR_MAX } from '../../../shared/api/validators';
import { ErrorNotice } from '../../../shared/components/AsyncFeedback';

export function TaskCollaboratorSelector({
  id,
  task,
  collaborators = [],
  collaboratorsLoading = false,
  collaboratorsError,
  onRetryCollaborators,
  allowCollaboratorSelection = false,
  disabled = false,
  saving = false,
  selectedIds = [],
  unavailableIds = [],
  collaboratorLimitReached = false,
  fieldsetRef,
  validationError,
  onToggle,
}) {
  if (!allowCollaboratorSelection) {
    return (
      <section
        className="rounded-lg border border-line p-3 dark:border-slate-700"
        aria-labelledby={`${id}-collaborators-title`}
      >
        <h3 id={`${id}-collaborators-title`} className="text-sm font-semibold">
          Colaboradores atribuídos
        </h3>
        <p className="mt-1 text-xs muted">
          Este cliente não oferece uma consulta autenticada da equipe do gestor. Esta Task pode
          ficar sem colaboradores.
        </p>
        {task?.collaborators?.length ? (
          <ul className="mt-2 list-inside list-disc text-sm">
            {task.collaborators.map((person) => (
              <li key={person.id}>{person.full_name || person.username}</li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm muted">Nenhum colaborador atribuído.</p>
        )}
      </section>
    );
  }

  return (
    <fieldset
      ref={fieldsetRef}
      className="rounded-lg border border-line p-3 dark:border-slate-700"
      disabled={disabled || saving || collaboratorsLoading}
      aria-describedby={`${id}-collaborators-help${validationError?.field === 'collaborators' ? ` ${id}-collaborators-error` : ''}`}
      aria-invalid={validationError?.field === 'collaborators' ? 'true' : undefined}
      tabIndex={-1}
    >
      <legend className="px-1 text-sm font-semibold">Colaboradores atribuídos</legend>
      <p id={`${id}-collaborators-help`} className="mb-2 text-xs muted">
        Atribuição opcional. Selecione até {TASK_COLLABORATOR_MAX} pessoas disponíveis para esta
        Task. {selectedIds.length}/{TASK_COLLABORATOR_MAX}
      </p>
      {collaboratorsLoading ? (
        <p className="text-sm muted" role="status">
          Carregando colaboradores…
        </p>
      ) : collaboratorsError ? (
        <div>
          <ErrorNotice>{collaboratorsError}</ErrorNotice>
          <button
            type="button"
            className="secondary-button mt-2"
            onClick={onRetryCollaborators}
            disabled={disabled || saving}
          >
            Tentar carregar colaboradores novamente
          </button>
        </div>
      ) : collaborators.length === 0 ? (
        <p className="text-sm muted">
          Nenhum colaborador disponível; a Task pode ficar sem atribuição.
        </p>
      ) : (
        <>
          <ul className="grid gap-2 sm:grid-cols-2">
            {collaborators.map((person) => {
              const checkboxId = `${id}-collaborator-${person.id}`;
              return (
                <li key={person.id}>
                  <label
                    htmlFor={checkboxId}
                    className="flex min-h-11 items-center gap-2 rounded-md px-2 py-1 text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <input
                      id={checkboxId}
                      type="checkbox"
                      value={person.id}
                      checked={selectedIds.includes(person.id)}
                      onChange={() => onToggle(person.id)}
                      disabled={!selectedIds.includes(person.id) && collaboratorLimitReached}
                    />
                    <span>{person.full_name || person.username}</span>
                    {person.full_name && <span className="text-xs muted">({person.username})</span>}
                  </label>
                </li>
              );
            })}
          </ul>
          {unavailableIds.length > 0 && (
            <div className="mt-3 rounded-md border border-amber-500/50 p-3">
              <p className="text-sm font-semibold">
                Algumas atribuições não existem na lista atual de colaboradores.
              </p>
              <ul className="mt-2 space-y-2">
                {unavailableIds.map((personId) => (
                  <li key={personId} className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="break-all">Colaborador indisponível · ID {personId}</span>
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => onToggle(personId)}
                    >
                      Remover atribuição
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </fieldset>
  );
}
