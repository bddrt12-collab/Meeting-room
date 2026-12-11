import { currentUser, send } from '../lib/db.js';

export default async function handler(req, res) {
  const username = await currentUser(req);
  if (!username) return send(res, 401, { error: 'ยังไม่ได้เข้าสู่ระบบ' });
  send(res, 200, { username });
}
