import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/auth'
import { getAdminClient } from '@/lib/supabase'

export async function GET() {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = getAdminClient()
  const { data } = await db
    .from('pay_rounds')
    .select('id, label, pay_date, created_at')
    .order('pay_date', { ascending: false })

  return NextResponse.json(data || [])
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id, label, pay_date } = await req.json()
  if (!id || !label) return NextResponse.json({ error: 'id และ label จำเป็น' }, { status: 400 })

  const db = getAdminClient()
  const { data, error } = await db
    .from('pay_rounds')
    .upsert({ id, label, pay_date: pay_date || null })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
