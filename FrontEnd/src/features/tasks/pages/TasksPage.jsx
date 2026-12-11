import { useCallback, useEffect, useRef, useState } from 'react';
import { IntegrationNotice } from '../../../shared/components/IntegrationNotice';
import { PageHeader } from '../../../shared/components/PageHeader';
import { TaskForm } from '../components/TaskForm';
import { TaskList } from '../components/TaskList';
import { useTasks } from '../hooks/useTasks';
import { api } from '../../../shared/api/api';

export function TasksPage({ devApi = null, taskClient = api }) {
  const mockMode = import.meta.env.DEV && !!devApi;
  const service = mockMode ? devApi : taskClient;
  const allowCollaboratorSelection = typeof service?.collaborators === 'function';
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [draftResetVersion, setDraftResetVersion] = useState(0);
  const formDirtyRef = useRef(false);
  const {
    tasks,
    collaborators,
    loading,
    collaboratorsLoading,
    error,
    collaboratorsError,
    mutation,
    mutationBusy,
    mutationError,
    mutationNeedsRefresh,
    mutationSuccess,
    load,
    retryCollaborators,
    createTask,
    updateTask,
    deleteTask,
  } = useTasks(service, { demo: mockMode });
  const editingTask = tasks.find((task) => task.id === editingTaskId) || null;
  const editTrigger = useRef(null);
  const onDirtyChange = useCallback((dirty) => {
    formDirtyRef.current = dirty;
  }, []);

  function confirmDiscardDraft(message = 'Há alterações não salvas. Deseja descartá-las?') {
    if (!formDirtyRef.current) return true;
    return window.confirm(message);
  }

  useEffect(() => {
    if (loading || error) return;
    if (selectedTaskId && !tasks.some((task) => task.id === selectedTaskId)) {
      setSelectedTaskId('');
    }
    if (editingTaskId && !tasks.some((task) => task.id === editingTaskId)) {
      setEditingTaskId(null);
    }
  }, [editingTaskId, error, loading, selectedTaskId, tasks]);

  async function saveTask(payload) {
    const saved = editingTask
      ? await updateTask(editingTask.id, payload)
      : await createTask(payload);
    if (saved) {
      const wasEditing = Boolean(editingTask);
      setEditingTaskId(null);
      if (wasEditing) {
        requestAnimationFrame(() => {
          if (editTrigger.current?.isConnected) editTrigger.current.focus();
        });
      }
    }
    return saved;
  }

  async function removeTask(task) {
    const discardDraft = formDirtyRef.current;
    if (!confirmDiscardDraft()) return false;
    const removed = await deleteTask(task.id);
    if (removed) {
      if (discardDraft) {
        onDirtyChange(false);
        setEditingTaskId(null);
        setDraftResetVersion((version) => version + 1);
      }
      if (selectedTaskId === task.id) setSelectedTaskId('');
      if (editingTaskId === task.id) setEditingTaskId(null);
    }
    return removed;
  }

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Organize as atividades da equipe e consulte as atribuições."
      />
      {mockMode ? (
        <IntegrationNotice title="Demonstração isolada de desenvolvimento">
          Estas operações alteram somente dados em memória fornecidos pelos mocks. Elas não criam
          Tasks no Backend, não atribuem trabalho real e não iniciam nem controlam o monitoramento
          pelo Agent.
        </IntegrationNotice>
      ) : service && allowCollaboratorSelection ? (
        <IntegrationNotice title="Atribuição restrita à equipe do gestor">
          A lista vem de `GET /users/` com o token do gestor, e o Backend valida cada UUID ao salvar
          as atribuições. A seleção organiza a Task; não inicia nem controla o monitoramento pelo
          Agent.
        </IntegrationNotice>
      ) : service ? (
        <IntegrationNotice title="Atribuição de colaboradores indisponível">
          Este cliente não oferece uma consulta autenticada da equipe. Para evitar atribuições fora
          do escopo do gestor, a seleção permanece bloqueada; Tasks sem colaboradores continuam
          disponíveis.
        </IntegrationNotice>
      ) : (
        <IntegrationNotice title="API de Tasks indisponível">
          Não foi possível configurar um cliente para a API. Nenhuma operação de Task será enviada.
        </IntegrationNotice>
      )}

      {mutationSuccess && (
        <p
          className="my-4 text-sm font-semibold text-emerald-700 dark:text-emerald-300"
          role="status"
        >
          {mutationSuccess}
        </p>
      )}

      <TaskForm
        key={`${editingTask?.id || 'new-task'}:${draftResetVersion}`}
        task={editingTask}
        collaborators={collaborators}
        collaboratorsLoading={collaboratorsLoading}
        collaboratorsError={collaboratorsError}
        onRetryCollaborators={retryCollaborators}
        allowCollaboratorSelection={allowCollaboratorSelection}
        onDirtyChange={onDirtyChange}
        onSubmit={saveTask}
        onCancel={() => {
          onDirtyChange(false);
          setEditingTaskId(null);
          requestAnimationFrame(() => {
            if (editTrigger.current?.isConnected) editTrigger.current.focus();
          });
        }}
        saving={mutationBusy}
        disabled={!service}
        error={mutationError}
        mutationNeedsRefresh={mutationNeedsRefresh}
        onRefresh={load}
      />

      {mockMode && collaboratorsError && !mutationError && (
        <p className="sr-only" role="status">
          Não foi possível carregar a lista demonstrativa de colaboradores.
        </p>
      )}

      <TaskList
        tasks={tasks}
        loading={loading}
        error={error}
        onRetry={load}
        selectedTaskId={selectedTaskId}
        onSelectTask={setSelectedTaskId}
        onEditTask={(task, event) => {
          if (task.id === editingTaskId) return;
          if (
            !confirmDiscardDraft(
              'Há alterações não salvas. Deseja descartá-las e abrir outra Task?',
            )
          ) {
            return;
          }
          editTrigger.current = event.currentTarget;
          onDirtyChange(false);
          setEditingTaskId(task.id);
        }}
        onDeleteTask={removeTask}
        mutationBusy={mutationBusy}
        disabled={!service}
      />
      {mockMode && mutation && (
        <p className="sr-only" role="status">
          {mutation === 'delete' ? 'Excluindo Task…' : 'Salvando Task…'}
        </p>
      )}
    </>
  );
}
