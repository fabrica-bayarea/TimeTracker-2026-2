import { useEffect, useId, useRef, useState } from 'react';
import {
  canAssignAnotherCollaborator,
  TASK_COLLABORATOR_MAX,
  validTaskDescription,
  validTaskTitle,
} from '../../../shared/api/validators';
import { ErrorNotice } from '../../../shared/components/AsyncFeedback';
import { registerRouteLeaveGuard } from '../../../shared/lib/routeLeaveGuard';
import { TaskCollaboratorSelector } from './TaskCollaboratorSelector';

const noOp = () => {};

function draftFromTask(task) {
  return {
    title: task?.title || '',
    description: task?.description || '',
    collaboratorIds: task?.collaborators?.map((person) => person.id) || [],
  };
}

export function TaskForm({
  task = null,
  collaborators = [],
  collaboratorsLoading = false,
  collaboratorsError,
  onRetryCollaborators,
  allowCollaboratorSelection = false,
  onDirtyChange = noOp,
  onSubmit,
  onCancel,
  onRefresh,
  saving = false,
  disabled = false,
  error = null,
  mutationNeedsRefresh = false,
}) {
  const id = useId();
  const [draft, setDraft] = useState(() => draftFromTask(task));
  const [dirty, setDirty] = useState(false);
  const [validationError, setValidationError] = useState(null);
  const previousTask = useRef(task);
  const submitting = useRef(false);
  const titleInput = useRef(null);
  const descriptionInput = useRef(null);
  const collaboratorsFieldset = useRef(null);
  const headingId = `${id}-heading`;
  const availableIds = new Set(collaborators.map((person) => person.id));
  const unavailableIds = draft.collaboratorIds.filter((personId) => !availableIds.has(personId));
  const collaboratorLimitReached = !canAssignAnotherCollaborator(draft.collaboratorIds.length);

  useEffect(() => {
    onDirtyChange(dirty);
    if (!dirty) return undefined;
    const unregister = registerRouteLeaveGuard(() =>
      window.confirm('Há alterações não salvas. Deseja sair sem salvar?'),
    );
    const onBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      unregister();
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    const previous = previousTask.current;
    if (previous === task) return;

    previousTask.current = task;
    const changedTask = previous?.id !== task?.id;
    if (changedTask || !dirty) {
      setDraft(draftFromTask(task));
      setDirty(false);
      setValidationError(null);
    }
  }, [dirty, task]);

  function updateDraft(update) {
    setDraft((current) => ({ ...current, ...update }));
    setDirty(true);
    onDirtyChange(true);
    setValidationError(null);
  }

  function toggleCollaborator(personId) {
    if (
      !draft.collaboratorIds.includes(personId) &&
      !canAssignAnotherCollaborator(draft.collaboratorIds.length)
    ) {
      setValidationError({
        field: 'collaborators',
        message: `Uma Task pode ter no máximo ${TASK_COLLABORATOR_MAX} colaboradores atribuídos.`,
      });
      collaboratorsFieldset.current?.focus();
      return;
    }
    updateDraft({
      collaboratorIds: draft.collaboratorIds.includes(personId)
        ? draft.collaboratorIds.filter((value) => value !== personId)
        : [...draft.collaboratorIds, personId],
    });
  }

  function focusInvalidField(field) {
    const target =
      field === 'title'
        ? titleInput.current
        : field === 'description'
          ? descriptionInput.current
          : collaboratorsFieldset.current;
    target?.focus();
  }

  async function submit(event) {
    event.preventDefault();
    if (submitting.current || saving || disabled) return;

    let field = 'title';
    let message = null;
    if (!validTaskTitle(draft.title)) {
      message = 'Informe o título da Task.';
    } else if (!validTaskDescription(draft.description)) {
      field = 'description';
      message = 'A descrição deve ter no máximo 5.000 caracteres.';
    } else if (allowCollaboratorSelection && collaboratorsLoading) {
      field = 'collaborators';
      message = 'Aguarde o carregamento dos colaboradores antes de salvar.';
    } else if (allowCollaboratorSelection && collaboratorsError) {
      field = 'collaborators';
      message = 'Carregue os colaboradores antes de salvar a Task.';
    } else if (allowCollaboratorSelection && unavailableIds.length > 0) {
      field = 'collaborators';
      message = 'Remova ou atualize as atribuições de colaboradores indisponíveis.';
    } else if (draft.collaboratorIds.length > TASK_COLLABORATOR_MAX) {
      field = 'collaborators';
      message = `Uma Task pode ter no máximo ${TASK_COLLABORATOR_MAX} colaboradores atribuídos.`;
    }

    setValidationError(message ? { field, message } : null);
    if (message) {
      focusInvalidField(field);
      return;
    }

    submitting.current = true;
    try {
      const payload = {
        title: draft.title.trim(),
        description: draft.description.trim() || null,
      };
      if (allowCollaboratorSelection) payload.collaborator_ids = draft.collaboratorIds;
      else if (!task) payload.collaborator_ids = [];
      const saved = await onSubmit(payload);
      if (saved) {
        setDirty(false);
        onDirtyChange(false);
        setValidationError(null);
        if (!task) {
          setDraft({ title: '', description: '', collaboratorIds: [] });
          setDirty(false);
          requestAnimationFrame(() => titleInput.current?.focus());
        }
      }
    } finally {
      submitting.current = false;
    }
  }

  function cancel() {
    if (dirty && !window.confirm('Há alterações não salvas. Deseja descartá-las?')) return;
    setDirty(false);
    onDirtyChange(false);
    onCancel?.();
  }

  return (
    <section className="card mt-5 max-w-3xl" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-lg font-bold">
        {task ? 'Editar Task' : 'Criar Task'}
      </h2>
      <form className="mt-4 space-y-4" onSubmit={submit} noValidate>
        <div>
          <label htmlFor={`${id}-title`} className="block text-sm font-semibold">
            Título
          </label>
          <input
            ref={titleInput}
            id={`${id}-title`}
            className="form-field mt-1"
            value={draft.title}
            onChange={(event) => updateDraft({ title: event.target.value })}
            required
            maxLength={200}
            disabled={disabled || saving}
            aria-invalid={validationError?.field === 'title' ? 'true' : undefined}
            aria-describedby={validationError?.field === 'title' ? `${id}-title-error` : undefined}
          />
        </div>

        <div>
          <label htmlFor={`${id}-description`} className="block text-sm font-semibold">
            Descrição
          </label>
          <textarea
            ref={descriptionInput}
            id={`${id}-description`}
            className="form-field mt-1 min-h-24 resize-y"
            value={draft.description}
            onChange={(event) => updateDraft({ description: event.target.value })}
            maxLength={5000}
            disabled={disabled || saving}
            aria-describedby={`${id}-description-help${validationError?.field === 'description' ? ` ${id}-description-error` : ''}`}
            aria-invalid={validationError?.field === 'description' ? 'true' : undefined}
          />
          <p id={`${id}-description-help`} className="mt-1 text-xs muted">
            Opcional. Até 5.000 caracteres.
          </p>
        </div>

        <TaskCollaboratorSelector
          id={id}
          task={task}
          collaborators={collaborators}
          collaboratorsLoading={collaboratorsLoading}
          collaboratorsError={collaboratorsError}
          onRetryCollaborators={onRetryCollaborators}
          allowCollaboratorSelection={allowCollaboratorSelection}
          disabled={disabled}
          saving={saving}
          selectedIds={draft.collaboratorIds}
          unavailableIds={unavailableIds}
          collaboratorLimitReached={collaboratorLimitReached}
          fieldsetRef={collaboratorsFieldset}
          validationError={validationError}
          onToggle={toggleCollaborator}
        />
        {validationError && (
          <p
            id={`${id}-${validationError.field}-error`}
            role="alert"
            className="text-sm text-red-700 dark:text-red-300"
          >
            {validationError.message}
          </p>
        )}
        {error && <ErrorNotice>{error}</ErrorNotice>}
        {mutationNeedsRefresh && (
          <div>
            <p className="text-sm text-amber-800 dark:text-amber-200">
              Atualize a lista para confirmar o resultado antes de tentar novamente.
            </p>
            <button type="button" className="secondary-button mt-2" onClick={onRefresh}>
              Atualizar lista de Tasks
            </button>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            className="primary-button"
            disabled={
              disabled ||
              saving ||
              (allowCollaboratorSelection && collaboratorsLoading) ||
              (allowCollaboratorSelection && !!collaboratorsError)
            }
          >
            {saving ? 'Salvando…' : task ? 'Salvar alterações' : 'Criar Task'}
          </button>
          {task && (
            <button type="button" className="secondary-button" onClick={cancel} disabled={saving}>
              Cancelar edição
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
