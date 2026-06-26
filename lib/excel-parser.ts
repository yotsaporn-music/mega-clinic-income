import * as XLSX from 'xlsx'
import { matchColumnToCategory } from './income-categories'

export interface ParsedEmployee {
  code: string
  name: string
  nickname: string
  position: string
  branch: string
}

export interface ParsedRecord {
  employeeCode: string
  items: Record<string, number>
}

export interface ParsedSheet {
  sheetName: string
  payRoundId: string
  payRoundLabel: string
  employees: ParsedEmployee[]
  records: ParsedRecord[]
}

export interface ExcelPreview {
  sheets: ParsedSheet[]
  totalEmployees: number
  newEmployeeCodes: string[]
}

// แปลงชื่อชีต → payRoundId และ label
function sheetNameToRound(name: string): { id: string; label: string } {
  // normalize whitespace
  const n = name.trim()
  // สร้าง id จากชื่อ: ลบอักขระพิเศษ, lowercase
  const id = n
    .toLowerCase()
    .replace(/[^a-z0-9ก-๙]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
  return { id, label: n }
}

// หาแถว header (แถวที่มีคอลัมน์ "รหัส")
function findHeaderRow(sheet: XLSX.WorkSheet): { rowIndex: number; colMap: Record<string, number> } | null {
  const range = XLSX.utils.decode_range(sheet['!ref'] || 'A1')

  for (let r = range.s.r; r <= Math.min(range.e.r, 20); r++) {
    const row: Record<string, number> = {}
    let hasCode = false

    for (let c = range.s.c; c <= range.e.c; c++) {
      const cell = sheet[XLSX.utils.encode_cell({ r, c })]
      if (!cell) continue
      const val = String(cell.v || '').trim()
      if (!val) continue
      const lower = val.toLowerCase()
      if (lower === 'รหัส' || lower === 'code') hasCode = true
      row[val] = c
    }

    if (hasCode) return { rowIndex: r, colMap: row }
  }
  return null
}

function parseAmount(val: unknown): number {
  if (val === null || val === undefined || val === '') return 0
  if (typeof val === 'number') return val
  const s = String(val).replace(/,/g, '').trim()
  const n = parseFloat(s)
  return isNaN(n) ? 0 : n
}

function isValidCode(val: unknown): boolean {
  if (!val) return false
  const s = String(val).trim()
  return /^\d{2,6}$/.test(s)
}

export function parseExcelBuffer(buffer: ArrayBuffer): ExcelPreview {
  const workbook = XLSX.read(buffer, { type: 'array' })
  const sheets: ParsedSheet[] = []
  const allEmployeeCodes = new Set<string>()

  for (const sheetName of workbook.SheetNames) {
    const ws = workbook.Sheets[sheetName]
    const header = findHeaderRow(ws)
    if (!header) continue

    const { rowIndex, colMap } = header
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1')

    // หา index คอลัมน์พื้นฐาน
    const getCol = (keywords: string[]): number | null => {
      for (const [h, c] of Object.entries(colMap)) {
        const lower = h.toLowerCase()
        if (keywords.some(k => lower.includes(k.toLowerCase()))) return c
      }
      return null
    }

    const codeCol = getCol(['รหัส', 'code'])
    const nameCol = getCol(['ชื่อ'])
    const nicknameCol = getCol(['ชื่อเล่น'])
    const positionCol = getCol(['ตำแหน่ง'])
    const branchCol = getCol(['สาขา'])

    if (codeCol === null) continue

    // จับคู่คอลัมน์รายได้
    const incomeColMap: Record<number, string> = {}
    for (const [h, c] of Object.entries(colMap)) {
      const key = matchColumnToCategory(h)
      if (key) incomeColMap[c] = key
    }

    const employees: ParsedEmployee[] = []
    const records: ParsedRecord[] = []

    for (let r = rowIndex + 1; r <= range.e.r; r++) {
      const getCell = (col: number | null) => {
        if (col === null) return null
        return ws[XLSX.utils.encode_cell({ r, c: col })]
      }

      const codeCell = getCell(codeCol)
      if (!codeCell || !isValidCode(codeCell.v)) continue

      const code = String(codeCell.v).trim()
      const name = nameCol ? String(getCell(nameCol)?.v || '').trim() : ''
      const nickname = nicknameCol ? String(getCell(nicknameCol)?.v || '').trim() : ''
      const position = positionCol ? String(getCell(positionCol)?.v || '').trim() : ''
      const branch = branchCol ? String(getCell(branchCol)?.v || '').trim() : ''

      employees.push({ code, name, nickname, position, branch })
      allEmployeeCodes.add(code)

      // รวบรวมรายได้
      const items: Record<string, number> = {}
      for (const [col, key] of Object.entries(incomeColMap)) {
        const cell = ws[XLSX.utils.encode_cell({ r, c: parseInt(col) })]
        const amount = parseAmount(cell?.v)
        if (amount !== 0) items[key] = (items[key] || 0) + amount
      }

      records.push({ employeeCode: code, items })
    }

    if (employees.length === 0) continue

    const { id, label } = sheetNameToRound(sheetName)
    sheets.push({ sheetName, payRoundId: id, payRoundLabel: label, employees, records })
  }

  return {
    sheets,
    totalEmployees: allEmployeeCodes.size,
    newEmployeeCodes: [],
  }
}
