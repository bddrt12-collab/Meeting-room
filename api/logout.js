import { destroySession, send, withErrors } from '../lib/db.js';

export default withErrors(async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  await destroySession(req, res);
  send(res, 200, { ok: true });
});
