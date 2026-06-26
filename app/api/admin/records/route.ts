import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/auth'
import { getAdminClient } from '@/lib/supabase'

export async function GET(req: NextRequest) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const code = searchParams.get('code')
  const roundId = searchParams.get('roundId')

  if (!code || !roundId) return NextResponse.json(null)

  const db = getAdminClient()
  const { data } = await db
    .from('income_records')
    .select('items')
    .eq('employee_code', code)
    .eq('pay_round_id', roundId)
    .single()

  return NextResponse.json(data || null)
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { employeeCode, payRoundId, items } = await req.json()
  if (!employeeCode || !payRoundId) {
    return NextResponse.json({ error: 'employeeCode และ payRoundId จำเป็น' }, { status: 400 })
  }

  // กรองออกค่า 0
  const cleanItems: Record<string, number> = {}
  for (const [k, v] of Object.entries(items || {})) {
    const n = Number(v)
    if (n !== 0) cleanItems[k] = n
  }

  const db = getAdminClient()
  const { data, error } = await db
    .from('income_records')
    .upsert(
      { employee_code: employeeCode, pay_round_id: payRoundId, items: cleanItems, updated_at: new Date().toISOString() },
      { onConflict: 'employee_code,pay_round_id' }
    )
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}
