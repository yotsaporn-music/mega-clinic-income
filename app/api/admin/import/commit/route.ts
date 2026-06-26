import { NextRequest, NextResponse } from 'next/server'
import { getAdminSession } from '@/lib/auth'
import { getAdminClient } from '@/lib/supabase'
import { parseExcelBuffer } from '@/lib/excel-parser'

export async function POST(req: NextRequest) {
  const session = await getAdminSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const formData = await req.formData()
  const file = formData.get('file') as File | null
  const sheetIdsRaw = formData.get('sheetIds') as string | null

  if (!file || !sheetIdsRaw) {
    return NextResponse.json({ error: 'ข้อมูลไม่ครบ' }, { status: 400 })
  }

  const sheetIds: string[] = JSON.parse(sheetIdsRaw)
  const buffer = await file.arrayBuffer()
  const preview = parseExcelBuffer(buffer)

  const db = getAdminClient()
  let importedRecords = 0
  let importedEmployees = 0

  for (const sheet of preview.sheets) {
    if (!sheetIds.includes(sheet.payRoundId)) continue

    // Upsert pay round
    await db.from('pay_rounds').upsert({
      id: sheet.payRoundId,
      label: sheet.payRoundLabel,
      pay_date: null,
    })

    // Upsert employees (คง nationalId เดิม ถ้ามีอยู่แล้ว)
    for (const emp of sheet.employees) {
      const { data: existing } = await db
        .from('employees')
        .select('national_id_hash')
        .eq('code', emp.code)
        .single()

      if (existing) {
        // อัปเดต name/position/branch ถ้ามีข้อมูลใหม่
        await db.from('employees').update({
          ...(emp.name && { name: emp.name }),
          ...(emp.nickname && { nickname: emp.nickname }),
          ...(emp.position && { position: emp.position }),
          ...(emp.branch && { branch: emp.branch }),
          updated_at: new Date().toISOString(),
        }).eq('code', emp.code)
      } else {
        await db.from('employees').insert({
          code: emp.code,
          name: emp.name || '',
          nickname: emp.nickname || '',
          position: emp.position || '',
          branch: emp.branch || '',
          national_id_hash: null,
        })
        importedEmployees++
      }
    }

    // Upsert income records
    for (const rec of sheet.records) {
      const cleanItems: Record<string, number> = {}
      for (const [k, v] of Object.entries(rec.items)) {
        if (v !== 0) cleanItems[k] = v
      }
      await db.from('income_records').upsert(
        {
          employee_code: rec.employeeCode,
          pay_round_id: sheet.payRoundId,
          items: cleanItems,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'employee_code,pay_round_id' }
      )
      importedRecords++
    }
  }

  return NextResponse.json({ ok: true, importedRecords, importedEmployees })
}
