import assert from 'node:assert/strict';
import test from 'node:test';
import { findDevMockArtifacts } from './verify-production-bundle.mjs';

test('detecta arquivos e referências de mocks dentro do bundle', () => {
  const findings = findDevMockArtifacts(
    ['assets/client.js', 'mockServiceWorker.js'],
    [
      { file: 'assets/client.js', text: 'fetch("/dashboard/task-hours")' },
      { file: 'assets/worker.js', text: 'setupWorker()' },
    ],
  );
  assert.equal(findings.length, 3);
});

test('aceita bundle sem worker, handlers ou rotas exclusivas de mocks', () => {
  assert.deepEqual(
    findDevMockArtifacts(
      ['index.html', 'assets/index.js'],
      [
        { file: 'index.html', text: '<div id="root"></div>' },
        { file: 'assets/index.js', text: 'React.createElement("main")' },
      ],
    ),
    [],
  );
});

test('permite referências aos contratos reais candidatos sem autorizar mocks', () => {
  assert.deepEqual(
    findDevMockArtifacts(
      [],
      [{ file: 'assets/api.js', text: '/dashboard/attendance /dashboard/tasks-summary' }],
    ),
    [],
  );
});

test('detecta componentes de interface exclusivos dos mocks', () => {
  assert.deepEqual(
    findDevMockArtifacts(
      ['assets/tasks.js'],
      [{ file: 'assets/tasks.js', text: '<section data-mock-only="true">' }],
    ),
    ['assets/tasks.js: data-mock-only="true"'],
  );
});

test('permite somente a referência ao worker usada pelo cleanup seguro', () => {
  assert.deepEqual(
    findDevMockArtifacts(
      [],
      [
        {
          file: 'assets/cleanup.js',
          text: 'cleanupMockServiceWorkers("/mockServiceWorker.js")',
        },
      ],
    ),
    [],
  );
  assert.deepEqual(
    findDevMockArtifacts([], [{ file: 'assets/app.js', text: 'mockServiceWorker.js worker code' }]),
    ['assets/app.js: mockServiceWorker.js'],
  );
});

test('detecta o bloqueio local de rotas sem mock', () => {
  assert.deepEqual(
    findDevMockArtifacts([], [{ file: 'assets/api.js', text: 'chamada real bloqueada' }]),
    ['assets/api.js: chamada real bloqueada'],
  );
});
