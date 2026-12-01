import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DashboardPage } from './DashboardPage';
import { useDashboardData } from '../hooks/useDashboardData';
import { todayIso } from '../../../shared/lib/date';

vi.mock('../hooks/useDashboardData', () => ({ useDashboardData: vi.fn() }));

const dashboardData = {
  summary: { date: todayIso(), users: [] },
  users: [],
  realtime: [],
  availability: { summary: true, users: true, realtime: true },
};

beforeEach(() => vi.clearAllMocks());

describe('Dashboard manual refresh', () => {
  it('refreshes attendance data when the Dashboard refresh button is clicked', async () => {
    const devApi = {
      attendance: vi.fn().mockResolvedValue({
        date: todayIso(),
        timezone: 'America/Sao_Paulo',
        as_of: new Date().toISOString(),
        users: [],
      }),
      tasks: vi.fn().mockResolvedValue([]),
      taskSummary: vi.fn().mockResolvedValue({
        date: todayIso(),
        timezone: 'America/Sao_Paulo',
        tasks: [],
      }),
    };
    useDashboardData.mockReturnValue({
      data: dashboardData,
      loading: false,
      refreshing: false,
      refresh: vi.fn(),
    });

    render(<DashboardPage devApi={devApi} />);
    await waitFor(() => expect(devApi.attendance).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar' }));
    await waitFor(() => expect(devApi.attendance).toHaveBeenCalledTimes(2));
  });
});
