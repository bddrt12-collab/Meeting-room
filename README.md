# เว็บจองห้องประชุม (เชื่อม Neon Postgres, deploy บน Vercel)

เวอร์ชันนี้เก็บผู้ใช้และการจองใน Neon Postgres แทน `localStorage` ข้อมูลจึงแชร์กันได้ทุกเครื่อง
สเปกเดิมอยู่ที่ [`meeting-room-booking-spec.md`](meeting-room-booking-spec.md)

## โครงสร้าง

| ไฟล์ | หน้าที่ |
|---|---|
| `public/index.html` | หน้าเว็บ (HTML + CSS + JS ธรรมดา) เรียก API ด้วย `fetch` |
| `api/*.js` | Vercel serverless functions: `register`, `login`, `logout`, `me`, `bookings` |
| `lib/db.js` | เชื่อม Neon ด้วย `@neondatabase/serverless`, แฮชรหัสผ่าน (scrypt), จัดการ session |
| `schema.sql` | สร้างตาราง `users`, `sessions`, `bookings` |

ความปลอดภัยที่เพิ่มจากเวอร์ชันสาธิต:
- connection string อยู่ใน environment variable `DATABASE_URL` บนเซิร์ฟเวอร์เท่านั้น ไม่อยู่ในโค้ดฝั่งเบราว์เซอร์และไม่อยู่ใน repo
- รหัสผ่านถูกแฮชด้วย scrypt + salt
- session เป็น cookie แบบ HttpOnly อายุ 30 วัน
- กฎทุกข้อ (จองซ้ำ, ยกเลิกของคนอื่น, จองย้อนหลังตามเวลาไทย) ตรวจที่เซิร์ฟเวอร์ และช่องซ้ำถูกกันด้วย `UNIQUE` ในฐานข้อมูล

## วิธีตั้งค่า

1. **Import repo เข้า Vercel**: ที่ vercel.com เลือก Add New → Project → เลือก repo นี้ → Framework Preset เป็น **Other** → Deploy
2. **เชื่อม Neon**: ในโปรเจกต์บน Vercel ไปที่แท็บ **Storage** → Create Database → เลือก **Neon** แล้วเชื่อมกับโปรเจกต์นี้
   Vercel จะใส่ `DATABASE_URL` ให้อัตโนมัติ (ถ้ามีฐานข้อมูล Neon อยู่แล้ว ให้ไปที่ Settings → Environment Variables แล้วเพิ่ม `DATABASE_URL` เป็น connection string ของ Neon เอง)
3. **สร้างตาราง**: เปิด Neon Console → SQL Editor → วางเนื้อหา `schema.sql` แล้วกด Run
4. **Redeploy** หนึ่งครั้ง (Deployments → ⋯ → Redeploy) เพื่อให้ฟังก์ชันได้ค่า `DATABASE_URL`

## ทดสอบในเครื่อง

```bash
npm install
npx vercel link          # ผูกกับโปรเจกต์บน Vercel
npx vercel env pull .env.local
npx vercel dev
```

ห้าม commit ไฟล์ `.env*` ที่มีค่าจริง (`.gitignore` กันไว้แล้ว)
