import { describe, expect, it } from 'vitest';
import { analyticsPath } from './analyticsCandidate';

const taskId = '550e8400-e29b-41d4-a716-446655440000';

describe('contratos candidatos de analytics', () => {
  it('omite filtros vazios', () => {
    expect(analyticsPath('attendance', '2026-11-30')).toBe('/dashboard/attendance?date=2026-11-30');
  });

  it('codifica colaborador e task', () => {
    const url = new URL(
      analyticsPath('tasks-summary', '2026-11-30', 'João & Maria', taskId),
      'https://example.test',
    );
    expect(url.searchParams.get('username')).toBe('João & Maria');
    expect(url.searchParams.get('task_id')).toBe(taskId);
  });

  it('rejeita datas e IDs inválidos', () => {
    expect(() => analyticsPath('attendance', '2026-02-30')).toThrow();
    expect(() => analyticsPath('tasks-summary', '2026-11-30', '', 'invalid')).toThrow();
    expect(() => analyticsPath('attendance', '2026-11-30', '', taskId)).toThrow();
  });
});
