# MEGA CLINIC Income Portal — Setup Guide

## ขั้นตอนการติดตั้ง

### 1. ตั้งค่า Supabase

1. ไปที่ https://supabase.com → สร้าง Project ใหม่
2. ไปที่ **SQL Editor** → วางโค้ดจาก `supabase/schema.sql` → Run
3. ไปที่ **Project Settings → API** → คัดลอก:
   - `Project URL`
   - `anon/public` key
   - `service_role` key (เก็บเป็นความลับ!)

### 2. ตั้งค่า Environment Variables

```bash
cp .env.local.example .env.local
```

แก้ไขไฟล์ `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
JWT_SECRET=สร้างค่าสุ่มยาว ๆ อย่างน้อย 32 ตัวอักษร
ADMIN_USERNAME=admin
ADMIN_PASSWORD=รหัสผ่านที่ต้องการ
```

### 3. รันแอปในเครื่อง

```bash
npm install
npm run dev
```

เปิด http://localhost:3000

### 4. Deploy บน Netlify

1. Push โค้ดขึ้น GitHub repo
2. ไปที่ https://netlify.com → Add new site → Import from GitHub
3. Build settings จะถูก detect อัตโนมัติจาก `netlify.toml`
4. ไปที่ **Site settings → Environment variables** → เพิ่ม env vars ทั้งหมดจากข้อ 2
5. Deploy!

### 5. เพิ่มรอบจ่าย (ก่อนนำเข้า Excel)

ต้องสร้างรอบจ่ายก่อน (ผ่าน API หรือ Supabase dashboard):

```sql
INSERT INTO pay_rounds (id, label, pay_date) 
VALUES ('2025-05', 'รอบจ่าย 28 พฤษภาคม 2568', '2025-05-28');
```

หรือใช้ฟีเจอร์ **นำเข้า Excel** ใน HR Dashboard — ระบบจะสร้างรอบจ่ายอัตโนมัติจากชื่อชีต

---

## URL ของระบบ

| หน้า | URL |
|------|-----|
| Login พนักงาน | `/login` |
| รายการรอบจ่าย | `/rounds` |
| รายละเอียด | `/rounds/[id]` |
| Login HR | `/admin/login` |
| จัดการพนักงาน | `/admin/employees` |
| บันทึกรายได้ | `/admin/records` |

## หมายเหตุความปลอดภัย

- เลขบัตรประชาชนเก็บเป็น bcrypt hash เท่านั้น ไม่สามารถดูค่าจริงได้
- Session JWT หมดอายุใน 8 ชั่วโมง
- พนักงานแต่ละคนเห็นเฉพาะข้อมูลของตนเอง
