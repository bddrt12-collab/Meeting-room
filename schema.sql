-- รันไฟล์นี้ครั้งเดียวใน Neon SQL Editor เพื่อสร้างตาราง

CREATE TABLE IF NOT EXISTS users (
  username      TEXT PRIMARY KEY,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  username   TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS bookings (
  id         BIGSERIAL PRIMARY KEY,
  room_id    SMALLINT NOT NULL CHECK (room_id BETWEEN 1 AND 4),
  date       DATE     NOT NULL,
  hour       SMALLINT NOT NULL CHECK (hour BETWEEN 8 AND 16),
  title      TEXT     NOT NULL CHECK (length(trim(title)) > 0),
  username   TEXT     NOT NULL REFERENCES users(username) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (room_id, date, hour)   -- กฎข้อ 2: หนึ่งช่องจองได้ครั้งเดียว
);

CREATE INDEX IF NOT EXISTS bookings_date_idx ON bookings (date);
