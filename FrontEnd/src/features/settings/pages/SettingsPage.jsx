import { PageHeader } from '../../../shared/components/PageHeader';
import { SettingsForm } from '../components/SettingsForm';
import { useSettings } from '../hooks/useSettings';

export function SettingsPage() {
  const settings = useSettings();
  return (
    <>
      <PageHeader
        title="Configurações"
        description="Parâmetros globais fornecidos pela API atual."
      />
      <SettingsForm {...settings} />
    </>
  );
}
