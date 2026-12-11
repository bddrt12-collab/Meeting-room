import { sql, hashPassword, createSession, send, readBody, withErrors } from '../lib/db.js';

export default withErrors(async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const { username = '', password = '' } = readBody(req);
  const name = String(username).trim();
  if (!name || !String(password)) {
    return send(res, 400, { error: 'กรุณากรอกชื่อผู้ใช้และรหัสผ่าน' });
  }
  const rows = await sql`INSERT INTO users (username, password_hash)
                         VALUES (${name}, ${hashPassword(String(password))})
                         ON CONFLICT (username) DO NOTHING
                         RETURNING username`;
  if (rows.length === 0) return send(res, 409, { error: 'ชื่อผู้ใช้นี้ถูกใช้แล้ว' });
  await createSession(res, name);
  send(res, 201, { username: name });
});
