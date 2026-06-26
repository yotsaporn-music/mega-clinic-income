export type IncomeGroup = 'income' | 'deduct'

export interface IncomeCategory {
  key: string
  th: string
  en: string
  group: IncomeGroup
  excelKeywords: string[]
}

export const INCOME_CATEGORIES: IncomeCategory[] = [
  { key: 'travel',    th: 'ค่าเดินทาง',            en: 'Travel Allowance',    group: 'income', excelKeywords: ['ค่าเดินทาง'] },
  { key: 'special',   th: 'ค่าเดินทางพิเศษ',        en: 'Special Travel',      group: 'income', excelKeywords: ['ค่าเดินทางพิเศษ', 'เดินทางพิเศษ'] },
  { key: 'otday',     th: 'OT Day',                en: 'OT Day',              group: 'income', excelKeywords: ['ot day', 'otday'] },
  { key: 'otmin',     th: 'OT Mins',               en: 'OT Mins',             group: 'income', excelKeywords: ['ot min', 'otmin'] },
  { key: 'diligence', th: 'เบี้ยขยัน',               en: 'Diligence Allowance', group: 'income', excelKeywords: ['เบี้ยขยัน'] },
  { key: 'dental',    th: 'ทำฟัน 2,000',            en: 'Dental (2,000)',      group: 'income', excelKeywords: ['ทำฟัน'] },
  { key: 'dental20',  th: 'ทำฟันออกให้ 20%',        en: 'Dental 20%',          group: 'income', excelKeywords: ['ทำฟันออกให้', '20%'] },
  { key: 'shoes',     th: 'ค่ารองเท้า',              en: 'Shoe Allowance',      group: 'income', excelKeywords: ['รองเท้า'] },
  { key: 'beauty',    th: 'BEAUTY',                en: 'Beauty',              group: 'income', excelKeywords: ['beauty'] },
  { key: 'mkt',       th: 'กิจกรรม MKT',            en: 'MKT Activity',        group: 'income', excelKeywords: ['mkt', 'กิจกรรม'] },
  { key: 'queue',     th: 'ค่าเดินคิว',              en: 'Queue Fee',           group: 'income', excelKeywords: ['เดินคิว'] },
  { key: 'flight',    th: 'ตั๋วเครื่องบิน ตปท.',    en: 'International Flight', group: 'income', excelKeywords: ['เครื่องบิน', 'ตั๋ว'] },
  { key: 'buddy',     th: 'บัดดี้',                  en: 'Buddy',               group: 'income', excelKeywords: ['บัดดี้', 'buddy'] },
  { key: 'passcom',   th: 'ผ่านคอม 100%',           en: 'Pass Commission 100%', group: 'income', excelKeywords: ['ผ่านคอม', 'passcom'] },
  { key: 'nursehand', th: 'ค่ามือพยาบาล',            en: 'Nurse Hand Fee',      group: 'income', excelKeywords: ['ค่ามือพยาบาล', 'มือพยาบาล'] },
  { key: 'ph',        th: 'ค่า PH พยาบาล / OP',     en: 'PH Nurse / OP',       group: 'income', excelKeywords: ['ph', 'โอเปอร์', 'op'] },
  { key: 'gpt',       th: 'GPT',                   en: 'GPT',                 group: 'income', excelKeywords: ['gpt'] },
  { key: 'pvd',       th: 'PVD',                   en: 'PVD',                 group: 'income', excelKeywords: ['pvd'] },
  { key: 'backpay',   th: 'ตกเบิก',                 en: 'Back Pay',            group: 'income', excelKeywords: ['ตกเบิก'] },
  { key: 'deduct',    th: 'หักคืนบริษัท',            en: 'Company Deduction',   group: 'deduct', excelKeywords: ['หักคืน', 'หัก'] },
]

export const CATEGORY_MAP = Object.fromEntries(INCOME_CATEGORIES.map(c => [c.key, c]))

export function calcNet(items: Record<string, number>): { net: number; incomeTotal: number; deductTotal: number } {
  let incomeTotal = 0
  let deductTotal = 0
  for (const [key, amount] of Object.entries(items)) {
    if (!amount) continue
    const cat = CATEGORY_MAP[key]
    if (!cat) continue
    if (cat.group === 'income') incomeTotal += amount
    else deductTotal += amount
  }
  return { net: incomeTotal - deductTotal, incomeTotal, deductTotal }
}

// จับคู่ header คอลัมน์ Excel กับ category key
// ตรวจสอบ specific keywords ก่อน (เพื่อกัน "ค่าเดินทางพิเศษ" ไม่ตก "ค่าเดินทาง")
export function matchColumnToCategory(header: string): string | null {
  const h = header.toLowerCase().trim()

  // Skip รายการที่ไม่ใช่รายได้
  const skip = ['รหัส', 'ชื่อเล่น', 'ชื่อ', 'ตำแหน่ง', 'สาขา', 'ลำดับ', 'remark', 'หมายเหตุ', 'รวม', 'สรุป', 'net']
  if (skip.some(s => h.includes(s))) return null

  // เรียงลำดับ: specific ก่อน (ยาวกว่า = specific กว่า)
  const sorted = [...INCOME_CATEGORIES].sort((a, b) => {
    const aMax = Math.max(...a.excelKeywords.map(k => k.length))
    const bMax = Math.max(...b.excelKeywords.map(k => k.length))
    return bMax - aMax
  })

  for (const cat of sorted) {
    for (const kw of cat.excelKeywords) {
      if (h.includes(kw.toLowerCase())) return cat.key
    }
  }
  return null
}
