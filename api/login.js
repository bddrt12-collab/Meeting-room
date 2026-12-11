import { sql, verifyPassword, createSession, send, readBody, withErrors } from '../lib/db.js';

export default withErrors(async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const { username = '', password = '' } = readBody(req);
  const name = String(username).trim();
  const rows = await sql`SELECT password_hash FROM users WHERE username = ${name}`;
  if (!rows[0] || !verifyPassword(String(password), rows[0].password_hash)) {
    return send(res, 401, { error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' });
  }
  await createSession(res, name);
  send(res, 200, { username: name });
});
