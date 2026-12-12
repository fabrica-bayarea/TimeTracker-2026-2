import { afterEach, expect, it, vi } from 'vitest';
import {
  allowRouteLeaveTo,
  canLeaveRoute,
  canLeaveRouteTo,
  registerRouteLeaveGuard,
} from './routeLeaveGuard';

let cleanup;
afterEach(() => cleanup?.());

it('permite sair sem guarda e respeita uma decisão negativa', () => {
  expect(canLeaveRoute()).toBe(true);
  const guard = vi.fn(() => false);
  cleanup = registerRouteLeaveGuard(guard);
  expect(canLeaveRoute()).toBe(false);
  expect(guard).toHaveBeenCalledOnce();
  cleanup();
  expect(canLeaveRoute()).toBe(true);
});

it('mantém o guarda mais recente ao remover um registro antigo', () => {
  const removeOld = registerRouteLeaveGuard(() => false);
  cleanup = registerRouteLeaveGuard(() => true);
  removeOld();
  expect(canLeaveRoute()).toBe(true);
  cleanup();
  expect(canLeaveRoute()).toBe(true);
});

it('permite invalidar a sessão sem aprovar outros destinos protegidos pelo rascunho', () => {
  cleanup = registerRouteLeaveGuard(() => false);
  allowRouteLeaveTo('login');

  expect(canLeaveRouteTo('login')).toBe(true);
  expect(canLeaveRouteTo('login')).toBe(false);
  expect(canLeaveRouteTo('painel')).toBe(false);
  cleanup();
});
