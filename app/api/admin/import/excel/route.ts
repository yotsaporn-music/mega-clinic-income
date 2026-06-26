import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/auth'
import { getAdminClient } from '@/lib/supabase'
import { parseExcelBuffer } from '@/lib/excel-parser'

export async function POST(req: NextRequest) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  if (!file) return NextResponse.json({ error: 'ไม่พบไฟล์' }, { status: 400 })

  const buffer = await file.arrayBuffer()
  const preview = parseExcelBuffer(buffer)

  // ตรวจว่ามีพนักงานใหม่ในระบบหรือเปล่า
  const db = getAdminClient()
  const allCodes = Array.from(new Set(preview.sheets.flatMap(s => s.employees.map(e => e.code))))

  const { data: existing } = await db
    .from('employees')
    .select('code')
    .in('code', allCodes)

  const existingCodes = new Set((existing || []).map((e: any) => e.code))
  preview.newEmployeeCodes = allCodes.filter(c => !existingCodes.has(c))

  return NextResponse.json(preview)
}
