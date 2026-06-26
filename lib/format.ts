// แสดงจำนวนเงินรูปแบบ ฿1,500
export function formatMoney(amount: number, showSign = false): string {
  const abs = Math.abs(amount)
  const formatted = abs.toLocaleString('th-TH', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
  if (showSign && amount < 0) return `−฿${formatted}`
  return `฿${formatted}`
}

// แปลง ค.ศ. → พ.ศ.
export function toThaiYear(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  const thYear = d.getFullYear() + 543
  const month = d.toLocaleDateString('th-TH', { month: 'long' })
  return `${month} ${thYear}`
}

export function toThaiDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}
