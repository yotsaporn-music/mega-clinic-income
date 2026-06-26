import { NextRequest, NextResponse } from 'next/server'
import { getEmployeeSession } from '@/lib/auth'
import { getAdminClient } from '@/lib/supabase'
import { calcNet, CATEGORY_MAP, INCOME_CATEGORIES } from '@/lib/income-categories'

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getEmployeeSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = getAdminClient()
  const { data: record } = await db
    .from('income_records')
    .select('items, pay_rounds(id, label, pay_date)')
    .eq('employee_code', session.code)
    .eq('pay_round_id', params.id)
    .single()

  if (!record) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const rawItems = record.items as Record<string, number>
  const round = record.pay_rounds as any

  const items = INCOME_CATEGORIES
    .filter(cat => rawItems[cat.key] && rawItems[cat.key] !== 0)
    .map(cat => ({
      key: cat.key,
      th: cat.th,
      en: cat.en,
      group: cat.group,
      amount: rawItems[cat.key],
    }))

  const { net, incomeTotal, deductTotal } = calcNet(rawItems)

  return NextResponse.json({
    label: round?.label || params.id,
    payDate: round?.pay_date || null,
    items,
    incomeTotal,
    deductTotal,
    net,
  })
}
