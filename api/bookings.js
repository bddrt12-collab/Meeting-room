import { sql, currentUser, bangkokNow, send, readBody, withErrors } from '../lib/db.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default withErrors(async function handler(req, res) {
  const username = await currentUser(req);
  if (!username) return send(res, 401, { error: 'กรุณาเข้าสู่ระบบ' });

  if (req.method === 'GET') {
    const date = String(req.query.date || '');
    if (!DATE_RE.test(date)) return send(res, 400, { error: 'วันที่ไม่ถูกต้อง' });
    const rows = await sql`SELECT id, room_id AS "roomId", to_char(date, 'YYYY-MM-DD') AS date,
                                  hour, title, username
                           FROM bookings WHERE date = ${date}`;
    return send(res, 200, rows);
  }

  if (req.method === 'POST') {
    const { roomId, date, hour, title = '' } = readBody(req);
    const room = Number(roomId), h = Number(hour), t = String(title).trim();
    if (![1, 2, 3, 4].includes(room) || !DATE_RE.test(String(date)) ||
        !Number.isInteger(h) || h < 8 || h > 16) {
      return send(res, 400, { error: 'ข้อมูลการจองไม่ถูกต้อง' });
    }
    if (!t) return send(res, 400, { error: 'กรุณากรอกหัวข้อการประชุม' });
    const now = bangkokNow();
    if (date < now.date || (date === now.date && h < now.hour)) {
      return send(res, 400, { error: 'ไม่สามารถจองย้อนหลังได้' });
    }
    const rows = await sql`INSERT INTO bookings (room_id, date, hour, title, username)
                           VALUES (${room}, ${date}, ${h}, ${t}, ${username})
                           ON CONFLICT (room_id, date, hour) DO NOTHING
                           RETURNING id`;
    if (rows.length === 0) return send(res, 409, { error: 'ช่องนี้ถูกจองแล้ว' });
    return send(res, 201, { id: rows[0].id });
  }

  if (req.method === 'DELETE') {
    const id = Number(req.query.id);
    if (!Number.isInteger(id)) return send(res, 400, { error: 'รหัสการจองไม่ถูกต้อง' });
    const rows = await sql`DELETE FROM bookings WHERE id = ${id} AND username = ${username}
                           RETURNING id`;
    if (rows.length === 0) return send(res, 403, { error: 'ยกเลิกได้เฉพาะการจองของตัวเอง' });
    return send(res, 200, { ok: true });
  }

  send(res, 405, { error: 'Method not allowed' });
});
