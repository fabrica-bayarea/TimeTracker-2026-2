import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './app/App';
import { ErrorBoundary } from './app/errors/ErrorBoundary';
import './app/styles/index.css';
import { resolveBusinessTimezone } from './shared/lib/date';

const root = ReactDOM.createRoot(document.getElementById('root'));
const mocksEnabled = import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === 'true';

async function startApplication() {
  try {
    resolveBusinessTimezone();
  } catch (cause) {
    const error = new Error(cause.message);
    error.name = 'BusinessTimezoneConfigError';
    throw error;
  }
  let devApi = null;

  if (mocksEnabled) {
    const [{ startDevMocks }, { devApi: mockApi }] = await Promise.all([
      import('./dev-mocks/start.js'),
      import('./dev-mocks/client.js'),
    ]);
    await startDevMocks();
    devApi = mockApi;
  } else {
    try {
      const { cleanupMockServiceWorkers } = await import('./dev-mocks/cleanup.js');
      if (!(await cleanupMockServiceWorkers())) return;
    } catch {
      const error = new Error(
        'Não foi possível remover o Service Worker demonstrativo com segurança.',
      );
      error.name = 'MockWorkerCleanupError';
      throw error;
    }
  }

  root.render(
    <React.StrictMode>
      <ErrorBoundary>
        <App mocksEnabled={mocksEnabled} devApi={devApi} />
      </ErrorBoundary>
    </React.StrictMode>,
  );
}

function renderStartupError(error) {
  if (import.meta.env.DEV) console.error('[TimeTracker] Application startup failed.', error);

  root.render(
    <main className="mx-auto max-w-2xl p-8" role="alert">
      <h1 className="text-2xl font-bold">Falha ao iniciar a aplicação</h1>
      <p className="mt-3">
        {error?.name === 'BusinessTimezoneConfigError'
          ? `${error.message} Nenhuma consulta à API foi iniciada.`
          : mocksEnabled
            ? 'Os mocks foram solicitados, mas não iniciaram. Dados reais não serão usados.'
            : error?.name === 'MockWorkerCleanupError'
              ? `${error.message} Nenhuma consulta à API foi iniciada.`
              : 'Não foi possível iniciar o TimeTracker. Atualize a página.'}
      </p>
      {mocksEnabled && (
        <p className="mt-2">Verifique o Service Worker e a configuração VITE_USE_MOCKS.</p>
      )}
      <button
        className="primary-button mt-5"
        type="button"
        onClick={() => void startApplication().catch(renderStartupError)}
      >
        Tentar novamente
      </button>
    </main>,
  );
}

void startApplication().catch(renderStartupError);
