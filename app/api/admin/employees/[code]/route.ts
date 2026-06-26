import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { getAdminSession } from '@/lib/auth'
import { getAdminClient } from '@/lib/supabase'

export async function PUT(req: NextRequest, { params }: { params: { code: string } }) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { name, nickname, position, branch, nationalId } = body

  const update: Record<string, string | null> = {
    name: name || '',
    nickname: nickname || '',
    position: position || '',
    branch: branch || '',
    updated_at: new Date().toISOString(),
  }

  if (nationalId) {
    if (nationalId.length !== 13) {
      return NextResponse.json({ error: 'เลขบัตรประชาชนต้องมี 13 หลัก' }, { status: 400 })
    }
    update.national_id_hash = await bcrypt.hash(nationalId, 10)
  }

  const db = getAdminClient()
  const { data, error } = await db
    .from('employees')
    .update(update)
    .eq('code', params.code)
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(_: NextRequest, { params }: { params: { code: string } }) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = getAdminClient()
  const { error } = await db.from('employees').delete().eq('code', params.code)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
