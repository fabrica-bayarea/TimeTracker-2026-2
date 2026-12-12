import { authService } from './services/auth';
import { dashboardService } from './services/dashboard';
import { reportsService } from './services/reports';
import { settingsService } from './services/settings';
import { tasksService } from './services/tasks';
import { usersService } from './services/users';

export {
  ApiError,
  isMixedContentApiUrl,
  requestNoContent,
  requestValidated,
  resolveApiBaseUrl,
} from './core/httpClient';

/** @type {import('./contracts').ApiClient} */
export const api = {
  ...usersService,
  ...dashboardService,
  ...reportsService,
  ...settingsService,
  ...authService,
  ...tasksService,
};
