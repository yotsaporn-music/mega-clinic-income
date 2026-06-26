import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getAdminSession } from '@/lib/auth'
import { getAdminClient } from '@/lib/supabase'

export async function GET() {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = getAdminClient()
  const { data, error } = await db
    .from('employees')
    .select('code, name, nickname, position, branch, national_id_hash, created_at')
    .order('code')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { code, name, nickname, position, branch, nationalId } = body

  if (!code || !name) {
    return NextResponse.json({ error: 'รหัสพนักงานและชื่อจำเป็น' }, { status: 400 })
  }
  if (nationalId && nationalId.length !== 13) {
    return NextResponse.json({ error: 'เลขบัตรประชาชนต้องมี 13 หลัก' }, { status: 400 })
  }

  const db = getAdminClient()

  // ตรวจรหัสซ้ำ
  const { data: existing } = await db.from('employees').select('code').eq('code', code).single()
  if (existing) return NextResponse.json({ error: 'รหัสพนักงานนี้มีอยู่แล้ว' }, { status: 409 })

  const national_id_hash = nationalId ? await bcrypt.hash(nationalId, 10) : null

  const { data, error } = await db.from('employees').insert({
    code: String(code).trim(),
    name: name || '',
    nickname: nickname || '',
    position: position || '',
    branch: branch || '',
    national_id_hash,
  }).select().single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
