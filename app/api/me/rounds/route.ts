import { NextResponse } from 'next/server'
import { getEmployeeSession } from '@/lib/auth'
import { getAdminClient } from '@/lib/supabase'
import { calcNet } from '@/lib/income-categories'

export async function GET() {
  const session = await getEmployeeSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = getAdminClient()
  const { data: records } = await db
    .from('income_records')
    .select('pay_round_id, items, pay_rounds(id, label, pay_date)')
    .eq('employee_code', session.code)

  if (!records) return NextResponse.json([])

  const result = records
    .map((r: any) => {
      const round = r.pay_rounds
      if (!round) return null
      const items = r.items as Record<string, number>
      const { net, incomeTotal } = calcNet(items)
      return {
        id: round.id,
        label: round.label,
        payDate: round.pay_date,
        net,
        itemCount: Object.keys(items).filter(k => items[k] !== 0).length,
      }
    })
    .filter(Boolean)
    .sort((a: any, b: any) => {
      if (!a.payDate && !b.payDate) return 0
      if (!a.payDate) return 1
      if (!b.payDate) return -1
      return new Date(b.payDate).getTime() - new Date(a.payDate).getTime()
    })

  return NextResponse.json(result)
}
