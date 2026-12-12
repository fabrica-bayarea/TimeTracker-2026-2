import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const criticalThreshold = { statements: 90, branches: 85, functions: 90, lines: 90 };
// Os diretórios têm mínimos agregados; os arquivos listados também têm mínimos individuais.
const criticalFiles = [
  'src/shared/api/core/httpClient.js',
  'src/shared/api/errorMessage.js',
  'src/shared/api/services/auth.js',
  'src/shared/api/services/dashboard.js',
  'src/shared/api/services/reports.js',
  'src/shared/api/services/settings.js',
  'src/shared/api/services/tasks.js',
  'src/shared/api/services/users.js',
  'src/shared/api/validators/analytics.js',
  'src/shared/api/validators/auth.js',
  'src/shared/api/validators/dashboard.js',
  'src/shared/api/validators/primitives.js',
  'src/shared/api/validators/settings.js',
  'src/shared/api/validators/tasks.js',
  'src/shared/api/validators/users.js',
  'src/shared/lib/activityStatus.js',
  'src/shared/lib/requestFailure.js',
  'src/shared/lib/routeLeaveGuard.js',
  'src/features/dashboard/hooks/useDashboardData.js',
  'src/shared/hooks/useAutoRefresh.js',
  'src/features/reports/hooks/useReportExport.js',
];

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{js,jsx}'],
    setupFiles: ['./src/testing/setup.js'],
    globals: true,
    css: true,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{js,jsx}'],
      exclude: ['src/testing/**', 'src/shared/api/contracts.js'],
      thresholds: {
        statements: 85,
        branches: 80,
        functions: 85,
        lines: 85,
        'src/shared/api/**': criticalThreshold,
        'src/shared/lib/**': criticalThreshold,
        'src/shared/hooks/**': criticalThreshold,
        'src/features/dashboard/hooks/**': criticalThreshold,
        'src/features/reports/hooks/**': criticalThreshold,
        ...Object.fromEntries(criticalFiles.map((file) => [file, criticalThreshold])),
      },
    },
  },
});
