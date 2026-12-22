// Test-server preload ONLY. Prevent route/browser QA from contacting hosted
// Supabase, AI, analytics or external services, regardless of build-time URLs.
const originalFetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) {
    return Promise.reject(new TypeError('Offline QA: external fetch disabled'));
  }
  return originalFetch(input, init);
};
