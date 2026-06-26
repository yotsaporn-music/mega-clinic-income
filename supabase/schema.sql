-- MEGA CLINIC Income Portal — Database Schema
-- รัน SQL นี้ใน Supabase SQL Editor

-- ตารางพนักงาน
CREATE TABLE IF NOT EXISTS employees (
  code          TEXT PRIMARY KEY,
  national_id_hash TEXT,
  name          TEXT NOT NULL DEFAULT '',
  nickname      TEXT NOT NULL DEFAULT '',
  position      TEXT NOT NULL DEFAULT '',
  branch        TEXT NOT NULL DEFAULT '',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ตารางรอบจ่าย
CREATE TABLE IF NOT EXISTS pay_rounds (
  id            TEXT PRIMARY KEY,
  label         TEXT NOT NULL,
  pay_date      DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ตารางบันทึกรายได้
CREATE TABLE IF NOT EXISTS income_records (
  employee_code TEXT NOT NULL REFERENCES employees(code) ON DELETE CASCADE,
  pay_round_id  TEXT NOT NULL REFERENCES pay_rounds(id) ON DELETE CASCADE,
  items         JSONB NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (employee_code, pay_round_id)
);

-- ตาราง admin users
CREATE TABLE IF NOT EXISTS admin_users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username      TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index
CREATE INDEX IF NOT EXISTS idx_income_records_employee ON income_records(employee_code);
CREATE INDEX IF NOT EXISTS idx_income_records_round ON income_records(pay_round_id);

-- Row Level Security (ปิด RLS เพราะใช้ service_role key จาก server)
ALTER TABLE employees DISABLE ROW LEVEL SECURITY;
ALTER TABLE pay_rounds DISABLE ROW LEVEL SECURITY;
ALTER TABLE income_records DISABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users DISABLE ROW LEVEL SECURITY;
