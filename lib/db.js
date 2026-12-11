import { neon } from '@neondatabase/serverless';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

// หา connection string จาก env (Vercel + Neon อาจตั้งชื่อต่างกันได้ เช่นมี prefix)
function findDatabaseUrl() {
  const env = process.env;
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (env.POSTGRES_URL) return env.POSTGRES_URL;
  const key = Object.keys(env).find((k) => /_(DATABASE|POSTGRES)_URL$/.test(k));
  return key ? env[key] : null;
}

let client = null;
// เชื่อมต่อแบบ lazy เพื่อให้ API ตอบข้อความ error ที่อ่านเข้าใจได้แทนการ crash
export function sql(strings, ...values) {
  if (!client) {
    const url = findDatabaseUrl();
    if (!url) {
      const err = new Error('NO_DATABASE_URL');
      err.code = 'NO_DATABASE_URL';
      throw err;
    }
    client = neon(url);
  }
  return client(strings, ...values);
}

// ห่อ handler ทุกตัว เพื่อแปลง error ที่พบบ่อยเป็นข้อความภาษาไทย
export function withErrors(handler) {
  return async (req, res) => {
    try {
      await handler(req, res);
    } catch (err) {
      console.error(err);
      let msg = 'เกิดข้อผิดพลาดที่เซิร์ฟเวอร์';
      if (err.code === 'NO_DATABASE_URL') {
        msg = 'เซิร์ฟเวอร์ยังไม่ได้เชื่อมฐานข้อมูล (ไม่พบ DATABASE_URL ใน Environment Variables ของ Vercel)';
      } else if (err.code === '42P01') {
        msg = 'ยังไม่ได้สร้างตารางในฐานข้อมูล (ต้องรันโค้ด SQL ใน Neon SQL Editor ก่อน)';
      } else if (err.code === '28P01' || /password authentication/i.test(err.message)) {
        msg = 'เชื่อมฐานข้อมูลไม่ได้ (DATABASE_URL ไม่ถูกต้อง)';
      }
      if (!res.headersSent) res.status(500).json({ error: msg });
    }
  };
}

const COOKIE = 'session';
const SESSION_DAYS = 30;

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(':');
  const a = Buffer.from(hash, 'hex');
  const b = scryptSync(password, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

export async function createSession(res, username) {
  const token = randomBytes(32).toString('hex');
  await sql`INSERT INTO sessions (token, username, expires_at)
            VALUES (${token}, ${username}, now() + make_interval(days => ${SESSION_DAYS}))`;
  res.setHeader('Set-Cookie',
    `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`);
}

export async function destroySession(req, res) {
  const token = readCookie(req, COOKIE);
  if (token) await sql`DELETE FROM sessions WHERE token = ${token}`;
  res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`);
}

export async function currentUser(req) {
  const token = readCookie(req, COOKIE);
  if (!token) return null;
  const rows = await sql`SELECT username FROM sessions
                         WHERE token = ${token} AND expires_at > now()`;
  return rows[0]?.username ?? null;
}

// วันที่และชั่วโมงปัจจุบันตามเวลาประเทศไทย ใช้ตรวจกฎ "จองย้อนหลังไม่ได้"
export function bangkokNow() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return { date: `${get('year')}-${get('month')}-${get('day')}`, hour: Number(get('hour')) };
}

export function send(res, status, body) {
  res.status(status).json(body);
}

export function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}
