import assert from 'node:assert/strict';
import test from 'node:test';
import {
  realApiConfig,
  relativeApiPath,
  validateRealApiTestArgs,
} from '../e2e/real-api-config.mjs';

const authorized = {
  RUN_REAL_API: '1',
  REAL_API_AUTHORIZED: '1',
  VITE_API_URL: 'https://api.example.test/api/',
  REAL_API_EMAIL: 'test@example.test',
  REAL_API_PASSWORD: 'test-only',
};

test('real opt-in requires literal 1', () => {
  for (const value of [undefined, '', '0', 'false']) {
    assert.equal(realApiConfig({ ...authorized, RUN_REAL_API: value }), null);
  }
});

test('requires authorization, URL and disposable credentials', () => {
  for (const key of [
    'REAL_API_AUTHORIZED',
    'VITE_API_URL',
    'REAL_API_EMAIL',
    'REAL_API_PASSWORD',
  ]) {
    assert.throws(() => realApiConfig({ ...authorized, [key]: '' }));
  }
});

test('rejects unsafe targets without exposing configuration values', () => {
  for (const url of [
    'http://api.example.test',
    '//api.example.test',
    'https://user:secret@api.example.test',
    'https://api.example.test?secret=1',
    'https://api.example.test#secret',
  ]) {
    assert.throws(
      () => realApiConfig({ ...authorized, VITE_API_URL: url }),
      (error) => !error.message.includes(url),
    );
  }
});

test('allows explicitly authorized HTTPS and loopback HTTP', () => {
  assert.equal(realApiConfig(authorized).base, 'https://api.example.test/api');
  assert.equal(
    realApiConfig({ ...authorized, VITE_API_URL: 'http://127.0.0.1:8000' }).base,
    'http://127.0.0.1:8000',
  );
});

test('matches only the configured origin and exact path prefix', () => {
  const base = realApiConfig(authorized).base;
  assert.equal(relativeApiPath(base, 'https://api.example.test/api/users/?x=1'), '/users/');
  assert.equal(relativeApiPath(base, 'https://other.example.test/api/users/'), null);
  assert.equal(relativeApiPath(base, 'https://api.example.test/api2/users/'), null);
  assert.equal(relativeApiPath(base, 'https://api.example.test/apix/users/'), null);
});

test('real runner allows only its spec and safe Playwright options', () => {
  assert.doesNotThrow(() =>
    validateRealApiTestArgs([
      'e2e/real-api.spec.js',
      '--grep',
      'Bearer',
      '--workers=1',
      '--project',
      'chromium',
      '--list',
    ]),
  );
});

test('real runner rejects extra suites, alternate selectors and unsafe options', () => {
  for (const args of [
    [],
    ['e2e/app.spec.js'],
    ['e2e/real-api.spec.js', 'e2e/app.spec.js'],
    ['e2e/real-api.spec.js', '--config', 'other.config.js'],
    ['e2e/real-api.spec.js', '--test-dir', 'e2e'],
    ['e2e/real-api.spec.js', '--output', '../outside'],
    ['e2e/real-api.spec.js', '--update-snapshots'],
  ]) {
    assert.throws(() => validateRealApiTestArgs(args));
  }
});
