import { useEffect, useState } from 'react';
import { useDashboardData } from '../hooks/useDashboardData';
import { DashboardFilters } from '../components/DashboardFilters';
import { DashboardMetrics } from '../components/overview/DashboardMetrics';
import { LastActivityTable } from '../components/LastActivityTable';
import { CategorySummary } from '../components/overview/CategorySummary';
import { ErrorNotice } from '../../../shared/components/AsyncFeedback';
import { PageHeader } from '../../../shared/components/PageHeader';
import { todayIso } from '../../../shared/lib/date';
import { deriveTeam, filterRealtimePeople } from '../../../shared/lib/team';
import { categoryTotals, totalSeconds } from '../lib/summary';
import { AttendanceSummary } from '../components/AttendanceSummary';
import {
  filterPeopleByProcess,
  getRealtimeProcessOptions,
} from '../../../shared/lib/processFilter';
import { useTaskAnalytics } from '../hooks/useTaskAnalytics';
import { TaskSummaryCard } from '../components/analytics/TaskSummaryCard';
import { TaskProductivityCard } from '../components/analytics/TaskProductivityCard';
import { TaskActivityTimeline } from '../components/analytics/TaskActivityTimeline';
import { AssociationCodeCard } from '../components/AssociationCodeCard';
import { useAssociationCode } from '../hooks/useAssociationCode';

const EMPTY_USERS = [];

export function DashboardPage({
  dark,
  toggleTheme,
  devApi = null,
  manager = null,
  associationClient,
}) {
  const [date, setDate] = useState(todayIso());
  const [username, setUsername] = useState('');
  const [selectedProcess, setSelectedProcess] = useState('');
  const [taskId, setTaskId] = useState('');
  const [filterNotice, setFilterNotice] = useState('');
  const [attendanceRefreshVersion, setAttendanceRefreshVersion] = useState(0);
  const scopeKey = manager?.id || '';
  const analyticsEnabled = Boolean(scopeKey && import.meta.env.VITE_ENABLE_TASK_ANALYTICS === '1');
  const attendanceEnabled = Boolean(scopeKey && import.meta.env.VITE_ENABLE_ATTENDANCE === '1');
  const { data, loading, refreshing, error, updatedAt, refresh } = useDashboardData(
    date,
    username,
    manager?.id || '',
    Boolean(manager?.id),
  );
  const taskAnalytics = useTaskAnalytics(devApi, date, username, taskId, {
    scopeKey,
    enabled: Boolean(manager?.id || devApi),
    analyticsEnabled,
  });
  const associationCode = useAssociationCode(manager, associationClient);
  useEffect(() => {
    if (
      taskAnalytics.tasksAvailable &&
      taskId &&
      !taskAnalytics.tasks.some((task) => task.id === taskId)
    ) {
      setTaskId('');
      setFilterNotice('A Task selecionada não está mais disponível; o filtro foi limpo.');
    }
  }, [taskAnalytics.tasks, taskAnalytics.tasksAvailable, taskId]);
  const availability = data?.availability || {};
  const users = data?.users ?? EMPTY_USERS;
  useEffect(() => {
    if (username && availability.usersFresh && !users?.some((user) => user.username === username)) {
      setUsername('');
      setFilterNotice('O colaborador selecionado não está mais disponível; o filtro foi limpo.');
    }
  }, [availability.usersFresh, username, users]);
  const teamMembers =
    availability.users && availability.realtime ? deriveTeam(users || [], data.realtime) : [];
  const filteredTeam = filterRealtimePeople(teamMembers, username);
  const processOptions = getRealtimeProcessOptions(teamMembers);
  const filteredActivity = filterPeopleByProcess(filteredTeam, selectedProcess);

  return (
    <>
      <PageHeader
        title="Visão geral"
        description="Resumo diário e última atividade dos usuários cadastrados na API."
        actions={
          <div className="flex flex-wrap gap-2">
            <button className="secondary-button" onClick={toggleTheme}>
              {dark ? 'Tema claro' : 'Tema escuro'}
            </button>
            <button
              className="secondary-button"
              onClick={() => {
                refresh();
                taskAnalytics.retry();
                setAttendanceRefreshVersion((version) => version + 1);
              }}
              disabled={loading || refreshing}
            >
              {refreshing ? 'Atualizando…' : 'Atualizar'}
            </button>
          </div>
        }
      />
      {manager?.id && (
        <AssociationCodeCard
          key={manager.id}
          code={associationCode.code}
          loading={associationCode.loading}
          pending={associationCode.pending}
          error={associationCode.error}
          onRetry={associationCode.retry}
        />
      )}
      <DashboardFilters
        date={date}
        onDateChange={setDate}
        username={username}
        onUsernameChange={(value) => {
          setUsername(value);
          setFilterNotice('');
        }}
        users={users}
        usersAvailable={availability.users}
        tasks={taskAnalytics.tasks}
        tasksAvailable={taskAnalytics.tasksAvailable}
        summaryAvailable={taskAnalytics.summaryAvailable}
        summaryMode={taskAnalytics.summaryMode}
        tasksLoading={taskAnalytics.tasksLoading}
        tasksError={taskAnalytics.tasksError}
        taskId={taskId}
        onTaskChange={(value) => {
          setTaskId(value);
          setFilterNotice('');
        }}
        updatedAt={updatedAt}
        refreshing={refreshing}
      />
      {filterNotice && (
        <p className="mb-4 text-sm muted" role="status">
          {filterNotice}
        </p>
      )}
      {error && (
        <ErrorNotice className="mb-5" onRetry={refresh}>
          {error}
        </ErrorNotice>
      )}
      <DashboardMetrics
        loading={loading}
        available={availability}
        filtered={filteredTeam}
        summary={data?.summary}
        users={users}
        username={username}
      />
      <section className="mt-5 grid gap-5 xl:grid-cols-2">
        <AttendanceSummary
          devApi={devApi}
          date={date}
          username={username}
          scopeKey={scopeKey}
          analyticsEnabled={attendanceEnabled}
          refreshVersion={attendanceRefreshVersion}
        />
        <LastActivityTable
          people={filteredActivity}
          totalPeople={filteredTeam.length}
          loading={loading}
          available={availability.users && availability.realtime}
          processOptions={processOptions}
          selectedProcess={selectedProcess}
          onProcessChange={setSelectedProcess}
        />
        <CategorySummary
          categories={availability.summary ? categoryTotals(data.summary) : []}
          totalSeconds={availability.summary ? totalSeconds(data.summary) : 0}
          loading={loading}
          available={availability.summary}
        />
        <TaskSummaryCard
          demo={taskAnalytics.summaryMode === 'demo'}
          date={date}
          selectedTaskId={taskId}
          summary={taskAnalytics.summary}
          loading={taskAnalytics.summaryLoading}
          error={taskAnalytics.summaryError}
          onRetry={taskAnalytics.retry}
        />
        <TaskProductivityCard
          metrics={taskAnalytics.productivity}
          available={taskAnalytics.productivityAvailable}
          loading={taskAnalytics.productivityLoading}
          error={taskAnalytics.productivityError}
          selectedTaskId={taskId}
          selectedTaskTitle={taskAnalytics.tasks.find((task) => task.id === taskId)?.title || ''}
          onRetry={taskAnalytics.retryProductivity}
        />
        <TaskActivityTimeline
          data={taskAnalytics.timeline}
          available={taskAnalytics.timelineAvailable}
          loading={taskAnalytics.timelineLoading}
          error={taskAnalytics.timelineError}
          selectedTaskId={taskId}
          selectedTaskTitle={taskAnalytics.tasks.find((task) => task.id === taskId)?.title || ''}
          date={date}
          username={username}
          onRetry={taskAnalytics.retryTimeline}
        />
      </section>
      {taskAnalytics.tasksError && (
        <ErrorNotice className="mt-5" onRetry={taskAnalytics.retry}>
          Lista de Tasks indisponivel. {taskAnalytics.tasksError}
        </ErrorNotice>
      )}
      <p className="mt-5 text-sm muted">
        Atividades por Task e horas extras só serão exibidas quando houver registros vinculados na
        API; estados de atividade/inatividade não comprovam monitoramento em uma Task.
      </p>
    </>
  );
}
