import { IntegrationNotice } from '../../../../shared/components/IntegrationNotice';

export function DashboardStatusNotice() {
  return (
    <div className="mb-5">
      <IntegrationNotice>
        As consultas de colaboradores, atividade recente e resumo diário utilizam o token do gestor
        e devem retornar somente sua equipe. Os estados Online, Ausente e Offline são calculados
        pela API a partir das capturas. Offline não confirma que o Agent perdeu conexão com o
        servidor.
      </IntegrationNotice>
    </div>
  );
}
