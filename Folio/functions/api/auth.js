// POST /api/auth → 204 if the password (sent as a bearer token) is right. Used by the editor's sign-in.
import { error, authorised, storeMissing } from '../../lib/shared.js';

export async function onRequestPost({ request, env }) {
  if (!env.EDIT_PASSWORD) return error(503, 'Set the EDIT_PASSWORD secret to enable editing.');
  if (storeMissing(env)) return error(503, 'The CV_STORE KV namespace is not bound to this project.');
  if (!(await authorised(request, env))) return error(401, 'Wrong password.');
  return new Response(null, { status: 204 });
}
