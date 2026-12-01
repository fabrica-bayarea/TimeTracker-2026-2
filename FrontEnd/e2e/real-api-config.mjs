// Centraliza as precondições da homologação; nenhuma credencial entra no bundle Vite.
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
    throw new Error('API real exige HTTPS (ou HTTP loopback), contas descartáveis e REAL_API_AUTHORIZED=1.');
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
