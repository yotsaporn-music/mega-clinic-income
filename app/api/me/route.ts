import { NextResponse } from 'next/server'
import { getEmployeeSession } from '@/lib/auth'
import { getAdminClient } from '@/lib/supabase'

export async function GET() {
  const session = await getEmployeeSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const db = getAdminClient()
  const { data: emp } = await db
    .from('employees')
    .select('code, name, nickname, position, branch')
    .eq('code', session.code)
    .single()

  if (!emp) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json(emp)
}
