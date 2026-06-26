import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getAdminClient } from '@/lib/supabase'
import { signSession, setAdminCookie } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const { username, password } = await req.json()
  if (!username || !password) {
    return NextResponse.json({ error: 'กรุณากรอกข้อมูลให้ครบ' }, { status: 400 })
  }

  const db = getAdminClient()

  // ตรวจสอบจาก DB ก่อน
  const { data: admin } = await db
    .from('admin_users')
    .select('username, password_hash')
    .eq('username', username)
    .single()

  let valid = false
  if (admin) {
    valid = await bcrypt.compare(password, admin.password_hash)
  } else {
    // Fallback: env credentials (ใช้ครั้งแรก)
    const envUser = process.env.ADMIN_USERNAME || 'admin'
    const envPass = process.env.ADMIN_PASSWORD || ''
    if (username === envUser && password === envPass) valid = true
  }

  if (!valid) {
    return NextResponse.json({ error: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง' }, { status: 401 })
  }

  const token = await signSession({ type: 'admin', username })
  setAdminCookie(token)

  return NextResponse.json({ ok: true })
}
