// GET  /api/cv  → the published CV (public). 404 when nothing has been saved to the cloud yet.
// PUT  /api/cv  → save a new version (needs "Authorization: Bearer <EDIT_PASSWORD>").
import { json, error, authorised, storeMissing, validate, MAX_BYTES, HISTORY_KEEP } from '../../lib/shared.js';

export async function onRequestGet({ env }) {
  if (storeMissing(env)) return error(404, 'No cloud store configured.');
  const cv = await env.CV_STORE.get('cv');
  if (!cv) return error(404, 'Nothing published yet.');
  return new Response(cv, {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' },
  });
}

export async function onRequestPut({ request, env }) {
  if (storeMissing(env)) return error(503, 'The CV_STORE KV namespace is not bound to this project.');
  if (!env.EDIT_PASSWORD) return error(503, 'Set the EDIT_PASSWORD secret to enable editing.');
  if (!(await authorised(request, env))) return error(401, 'Wrong password.');

  const raw = await request.text();
  if (raw.length > MAX_BYTES) return error(413, 'That CV is too large.');
  let cv;
  try { cv = JSON.parse(raw); } catch { return error(400, 'That isn’t valid JSON.'); }
  const problem = validate(cv);
  if (problem) return error(400, problem);

  // Keep the version being replaced, so any save can be undone.
  const previous = await env.CV_STORE.get('cv');
  const savedAt = new Date().toISOString();
  if (previous) {
    await env.CV_STORE.put(`history:${savedAt}`, previous, { metadata: { savedAt } });
    const { keys } = await env.CV_STORE.list({ prefix: 'history:' });
    const old = keys.map((k) => k.name).sort().reverse().slice(HISTORY_KEEP);
    await Promise.all(old.map((k) => env.CV_STORE.delete(k)));
  }
  await env.CV_STORE.put('cv', JSON.stringify(cv), { metadata: { savedAt } });
  return json({ ok: true, savedAt });
}
