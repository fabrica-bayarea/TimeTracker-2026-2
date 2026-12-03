import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TaskSummaryCard } from './TaskSummaryCard';

describe('TaskSummaryCard external text rendering', () => {
  it('renders task titles and collaborator names as text, not HTML', () => {
    const unsafeTitle = '<img src=x onerror=alert(1)> & Task';
    const unsafeName = '<svg onload=alert(1)> Collaborator';
    render(
      <TaskSummaryCard
        summary={{
          date: '2026-11-30',
          timezone: 'America/Sao_Paulo',
          tasks: [
            {
              task_id: '6e7b94da-5651-46a0-bf28-fcb8f4f14c04',
              title: unsafeTitle,
              total_seconds: 5400,
              collaborators: [
                {
                  id: 'd94a4d6c-8542-4c3e-889b-89db302ef4cc',
                  username: 'person',
                  full_name: unsafeName,
                },
              ],
            },
          ],
        }}
      />,
    );

    expect(screen.getByText(unsafeTitle)).toBeInTheDocument();
    expect(screen.getByText((content) => content.includes(unsafeName))).toBeInTheDocument();
    expect(document.querySelector('img, svg, script')).toBeNull();
  });
});
