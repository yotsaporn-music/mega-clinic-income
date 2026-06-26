import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getAdminClient } from '@/lib/supabase'
import { signSession, setEmployeeCookie } from '@/lib/auth'

export async function POST(req: NextRequest) {
  const { code, nationalId } = await req.json()

  if (!code || !nationalId || nationalId.length !== 13) {
    return NextResponse.json({ error: 'ข้อมูลไม่ครบถ้วน' }, { status: 400 })
  }

  const db = getAdminClient()
  const { data: emp, error } = await db
    .from('employees')
    .select('code, name, nickname, position, branch, national_id_hash')
    .eq('code', String(code).trim())
    .single()

  if (error || !emp) {
    return NextResponse.json({ error: 'ไม่พบรหัสพนักงานนี้ในระบบ' }, { status: 401 })
  }

  if (!emp.national_id_hash) {
    return NextResponse.json(
      { error: 'บัญชีนี้ยังไม่ได้ตั้งค่าเลขบัตรประชาชน กรุณาติดต่อ HR' },
      { status: 401 }
    )
  }

  const valid = await bcrypt.compare(nationalId, emp.national_id_hash)
  if (!valid) {
    return NextResponse.json({ error: 'เลขบัตรประชาชนไม่ถูกต้อง' }, { status: 401 })
  }

  const token = await signSession({ type: 'employee', code: emp.code })
  setEmployeeCookie(token)

  return NextResponse.json({ ok: true })
}
