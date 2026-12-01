import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { DashboardStatusNotice } from './DashboardStatusNotice';

it('explica o escopo autenticado e que leitura recente não confirma desconexão do Agent', () => {
  render(<DashboardStatusNotice />);
  expect(screen.getByText(/devem retornar somente sua equipe/)).toBeInTheDocument();
  expect(screen.getByText(/Offline não confirma que o Agent perdeu conexão/)).toBeInTheDocument();
});
