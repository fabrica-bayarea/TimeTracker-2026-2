import { useEffect, useState } from 'react';
import { todayIso } from '../../../shared/lib/date';
import { PageHeader } from '../../../shared/components/PageHeader';
import { IntegrationNotice } from '../../../shared/components/IntegrationNotice';
import { ReportFilters } from '../components/ReportFilters';
import { ReportUsersState } from '../components/ReportUsersState';
import { ExportActions } from '../components/ExportActions';
import { useReportExport } from '../hooks/useReportExport';
import { useReportUsers } from '../hooks/useReportUsers';

export function ReportsPage() {
  const [date, setDate] = useState(todayIso());
  const [username, setUsername] = useState('');
  const [filterNotice, setFilterNotice] = useState('');
  const { users, loadingUsers, usersError, loadUsers } = useReportUsers();
  const { exporting, error, success, download, clearFeedback, dismissSuccess } = useReportExport(
    date,
    username,
  );

  useEffect(() => {
    if (
      !loadingUsers &&
      !usersError &&
      username &&
      Array.isArray(users) &&
      !users.some((user) => user.username === username)
    ) {
      setUsername('');
      setFilterNotice('O colaborador selecionado não está mais disponível; o filtro foi limpo.');
      clearFeedback();
    }
  }, [clearFeedback, loadingUsers, username, users, usersError]);

  const changeDate = (value) => {
    setDate(value);
    setFilterNotice('');
    clearFeedback();
  };
  const changeUsername = (value) => {
    setUsername(value);
    setFilterNotice('');
    clearFeedback();
  };

  return (
    <>
      <PageHeader
        title="Relatórios"
        description="Exportação do resumo diário disponível na API."
        actions={
          <button
            type="button"
            className="secondary-button"
            onClick={() => void loadUsers()}
            disabled={loadingUsers || !!exporting}
          >
            Atualizar lista de usuários
          </button>
        }
      />
      <IntegrationNotice title="Escopo parcial do RF-24/RF-25">
        O arquivo contém usuário, categoria e tempo registrado de um dia. Período, task, jornada,
        horas extras e classificação por escopo precisam de novos contratos no backend. A API
        restringe a lista de usuários, o resumo e a exportação à equipe do gestor autenticado.
      </IntegrationNotice>
      <section className="card mt-5" aria-busy={!!exporting}>
        <h2 className="font-bold">Filtros disponíveis</h2>
        <ReportFilters
          date={date}
          onDateChange={changeDate}
          username={username}
          onUsernameChange={changeUsername}
          users={users}
          loadingUsers={loadingUsers}
          exporting={exporting}
        />
        <ReportUsersState
          loading={loadingUsers}
          users={users}
          error={usersError}
          onRetry={loadUsers}
        />
        {filterNotice && (
          <p className="mt-2 text-sm muted" role="status">
            {filterNotice}
          </p>
        )}
        <ExportActions
          date={date}
          exporting={exporting}
          error={error}
          success={success}
          onDownload={download}
          onDismiss={dismissSuccess}
        />
      </section>
    </>
  );
}
