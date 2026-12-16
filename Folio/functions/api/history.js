// GET /api/history          → list of earlier versions, newest first (needs the password).
// GET /api/history?id=<id>  → one earlier version.
import { json, error, authorised, storeMissing } from '../../lib/shared.js';

export async function onRequestGet({ request, env }) {
  if (storeMissing(env)) return error(503, 'The CV_STORE KV namespace is not bound to this project.');
  if (!(await authorised(request, env))) return error(401, 'Wrong password.');
  const id = new URL(request.url).searchParams.get('id');
  if (id) {
    if (!/^history:[\d\-T:.Z]+$/.test(id)) return error(400, 'Bad version id.');
    const v = await env.CV_STORE.get(id);
    return v ? new Response(v, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
             : error(404, 'That version is gone.');
  }
  const { keys } = await env.CV_STORE.list({ prefix: 'history:' });
  const versions = keys.map((k) => ({ id: k.name, savedAt: k.name.slice(8) })).sort((a, b) => b.id.localeCompare(a.id));
  return json({ versions });
}
