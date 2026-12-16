// Helpers shared by the Folio API routes (Cloudflare Pages Functions).

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

export const error = (status, message) => json({ error: message }, status);

async function digest(s) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(s))));
}

// Compares the bearer token with the EDIT_PASSWORD secret without leaking timing.
export async function authorised(request, env) {
  const secret = env.EDIT_PASSWORD;
  if (!secret) return false;
  const header = request.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return false;
  const [a, b] = await Promise.all([digest(token), digest(secret)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export function storeMissing(env) {
  return !env.CV_STORE;
}

export const MAX_BYTES = 256 * 1024;
export const HISTORY_KEEP = 30;

// Light shape check so a bad save can't break the public page.
export function validate(cv) {
  if (!cv || typeof cv !== 'object' || Array.isArray(cv)) return 'The CV must be a JSON object.';
  if (typeof cv.name !== 'string' || !cv.name.trim()) return 'The CV needs a name.';
  if (!Array.isArray(cv.sections)) return '"sections" must be a list.';
  for (const s of cv.sections) {
    if (!s || typeof s !== 'object') return 'Every section must be an object.';
    if (!Array.isArray(s.items)) return `Section "${s.heading || '?'}" needs an "items" list.`;
  }
  if (cv.contacts && !Array.isArray(cv.contacts)) return '"contacts" must be a list.';
  return null;
}
