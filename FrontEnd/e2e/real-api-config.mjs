// Centraliza as precondições da homologação; nenhuma credencial entra no bundle Vite.
import { resolve } from 'node:path';

const realApiSpecPath = resolve('e2e/real-api.spec.js');
const valueOptions = new Map([
  ['--grep', (value) => value.length > 0],
  ['-g', (value) => value.length > 0],
  ['--grep-invert', (value) => value.length > 0],
  ['--project', (value) => value === 'chromium'],
  ['--workers', (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0],
  ['--timeout', (value) => Number.isSafeInteger(Number(value)) && Number(value) > 0],
  ['--retries', (value) => Number.isSafeInteger(Number(value)) && Number(value) >= 0],
]);
const booleanOptions = new Set(['--headed', '--list']);

export function isRealApiSpecArgument(argument) {
  try {
    return resolve(argument) === realApiSpecPath;
  } catch {
    return false;
  }
}

export function validateRealApiTestArgs(args) {
  let hasRealApiSpec = false;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (isRealApiSpecArgument(argument)) {
      if (hasRealApiSpec) throw new Error('Real API accepts only one test file.');
      hasRealApiSpec = true;
      continue;
    }

    const separator = argument.indexOf('=');
    const option = separator < 0 ? argument : argument.slice(0, separator);
    if (booleanOptions.has(option) && separator < 0) continue;

    const validateValue = valueOptions.get(option);
    if (!validateValue) throw new Error('Real API received a disallowed test argument.');
    const value = separator < 0 ? args[++index] : argument.slice(separator + 1);
    if (typeof value !== 'string' || !validateValue(value)) {
      throw new Error('Real API received an invalid test option.');
    }
  }

  if (!hasRealApiSpec) throw new Error('Real API requires only e2e/real-api.spec.js.');
}

export function realApiConfig(env = process.env) {
  if (env.RUN_REAL_API !== '1') return null;
  let url;
  try {
    url = new URL(env.VITE_API_URL || '');
  } catch {
    throw new Error('API real exige VITE_API_URL absoluta e explícita.');
  }
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    env.VITE_API_URL.includes('?') ||
    env.VITE_API_URL.includes('#') ||
    (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) ||
    env.REAL_API_AUTHORIZED !== '1' ||
    !env.REAL_API_EMAIL?.trim() ||
    !env.REAL_API_PASSWORD
  ) {
    throw new Error(
      'API real exige HTTPS (ou HTTP loopback), contas descartáveis e REAL_API_AUTHORIZED=1.',
    );
  }
  return {
    base: url.href.replace(/\/+$/, ''),
    email: env.REAL_API_EMAIL,
    password: env.REAL_API_PASSWORD,
  };
}

export function relativeApiPath(base, requestUrl) {
  const origin = new URL(base);
  const target = new URL(requestUrl);
  const prefix = origin.pathname.replace(/\/+$/, '');
  if (target.origin !== origin.origin || (prefix && !target.pathname.startsWith(`${prefix}/`))) {
    return null;
  }
  return target.pathname.slice(prefix.length);
}
