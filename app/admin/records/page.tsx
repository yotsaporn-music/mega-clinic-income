'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { INCOME_CATEGORIES, calcNet } from '@/lib/income-categories'
import { formatMoney } from '@/lib/format'

interface Employee { code: string; name: string; nickname: string }
interface PayRound { id: string; label: string }

export default function RecordsPage() {
  const router = useRouter()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [rounds, setRounds] = useState<PayRound[]>([])
  const [selectedCode, setSelectedCode] = useState('')
  const [selectedRound, setSelectedRound] = useState('')
  const [items, setItems] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [existingWarning, setExistingWarning] = useState(false)

  useEffect(() => {
    Promise.all([
      fetch('/api/admin/employees').then(r => { if (r.status === 401) { router.push('/admin/login'); return [] } return r.json() }),
      fetch('/api/admin/rounds').then(r => r.json()),
    ]).then(([emps, rds]) => {
      setEmployees(emps || [])
      setRounds(rds || [])
    })
  }, [router])

  const loadExisting = useCallback(async () => {
    if (!selectedCode || !selectedRound) return
    setExistingWarning(false)
    const res = await fetch(`/api/admin/records?code=${selectedCode}&roundId=${selectedRound}`)
    const data = await res.json()
    if (data?.items) {
      const strItems: Record<string, string> = {}
      for (const [k, v] of Object.entries(data.items as Record<string, number>)) {
        strItems[k] = String(v)
      }
      setItems(strItems)
      setExistingWarning(true)
    } else {
      setItems({})
    }
    setSaved(false)
  }, [selectedCode, selectedRound])

  useEffect(() => { loadExisting() }, [loadExisting])

  const numItems: Record<string, number> = {}
  for (const [k, v] of Object.entries(items)) {
    const n = parseFloat(v)
    if (!isNaN(n) && n !== 0) numItems[k] = n
  }
  const { net, incomeTotal, deductTotal } = calcNet(numItems)

  async function handleSave() {
    if (!selectedCode || !selectedRound) return
    setSaving(true)
    const res = await fetch('/api/admin/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ employeeCode: selectedCode, payRoundId: selectedRound, items: numItems }),
    })
    setSaving(false)
    if (res.ok) { setSaved(true); setExistingWarning(false) }
  }

  const selectedEmp = employees.find(e => e.code === selectedCode)
  const selectedRoundObj = rounds.find(r => r.id === selectedRound)

  const incomeCategories = INCOME_CATEGORIES.filter(c => c.group === 'income')
  const deductCategories = INCOME_CATEGORIES.filter(c => c.group === 'deduct')

  return (
    <div className="p-8">
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-[#2B2722]">บันทึกรายได้อื่น ๆ</h1>
        <p className="text-gray-500 text-sm mt-0.5">Record Other Income</p>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Form */}
        <div className="col-span-2 space-y-5">
          {/* Selectors */}
          <div className="card p-5 grid grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">พนักงาน</label>
              <select
                value={selectedCode}
                onChange={e => setSelectedCode(e.target.value)}
                className="input-field"
              >
                <option value="">— เลือกพนักงาน —</option>
                {employees.map(e => (
                  <option key={e.code} value={e.code}>
                    {e.code} · {e.name || e.nickname || '?'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1.5 block">รอบจ่าย</label>
              <select
                value={selectedRound}
                onChange={e => setSelectedRound(e.target.value)}
                className="input-field"
              >
                <option value="">— เลือกรอบจ่าย —</option>
                {rounds.map(r => (
                  <option key={r.id} value={r.id}>{r.label}</option>
                ))}
              </select>
            </div>
          </div>

          {existingWarning && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm text-amber-700">
              ⚠️ มีข้อมูลรอบนี้อยู่แล้ว — การบันทึกจะเขียนทับข้อมูลเดิม
            </div>
          )}

          {/* Income Fields */}
          {selectedCode && selectedRound && (
            <>
              <div className="card p-5">
                <h3 className="font-display font-semibold text-sm text-emerald-700 mb-4">รายได้ · Income</h3>
                <div className="grid grid-cols-2 gap-3">
                  {incomeCategories.map(cat => (
                    <div key={cat.key}>
                      <label className="text-xs text-gray-500 mb-1 block">{cat.th}</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">฿</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={items[cat.key] || ''}
                          onChange={e => setItems(p => ({ ...p, [cat.key]: e.target.value }))}
                          className="input-field pl-7 text-sm"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card p-5">
                <h3 className="font-display font-semibold text-sm text-red-600 mb-4">รายการหัก · Deductions</h3>
                <div className="grid grid-cols-2 gap-3">
                  {deductCategories.map(cat => (
                    <div key={cat.key}>
                      <label className="text-xs text-gray-500 mb-1 block">{cat.th}</label>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">฿</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={items[cat.key] || ''}
                          onChange={e => setItems(p => ({ ...p, [cat.key]: e.target.value }))}
                          className="input-field pl-7 text-sm"
                          placeholder="0"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={handleSave} disabled={saving} className="btn-primary px-8">
                  {saving ? 'กำลังบันทึก...' : '💾 บันทึก'}
                </button>
                <button onClick={() => { setItems({}); setSaved(false) }} className="btn-secondary px-6">
                  ล้างค่า
                </button>
                {saved && <span className="text-emerald-600 text-sm self-center">✓ บันทึกสำเร็จ</span>}
              </div>
            </>
          )}
        </div>

        {/* Summary Sidebar */}
        <div className="space-y-4">
          <div className="card p-5">
            <h3 className="font-display font-semibold text-sm text-gray-500 mb-3">สรุป · Summary</h3>
            {selectedEmp ? (
              <>
                <p className="font-display font-bold text-[#2B2722]">{selectedEmp.name || selectedEmp.nickname}</p>
                <p className="text-xs text-gray-400 mb-1">รหัส {selectedEmp.code}</p>
                {selectedRoundObj && (
                  <p className="text-xs text-[#D15B86] mb-4">{selectedRoundObj.label}</p>
                )}
              </>
            ) : (
              <p className="text-gray-300 text-sm mb-4">ยังไม่ได้เลือก</p>
            )}

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">รวมรายได้</span>
                <span className="font-display font-semibold text-emerald-600">{formatMoney(incomeTotal)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-500">รวมรายการหัก</span>
                <span className="font-display font-semibold text-red-500">−{formatMoney(deductTotal)}</span>
              </div>
              <div className="border-t border-gray-100 pt-3 flex justify-between items-center">
                <span className="text-sm font-medium text-gray-600">ยอดสุทธิ</span>
                <span className={`font-display font-bold text-xl ${net >= 0 ? 'text-[#D15B86]' : 'text-red-500'}`}>
                  {formatMoney(net)}
                </span>
              </div>
            </div>
          </div>

          {/* Non-zero items */}
          {Object.keys(numItems).length > 0 && (
            <div className="card p-4">
              <p className="text-xs font-medium text-gray-400 mb-2">รายการที่กรอก</p>
              <div className="space-y-1.5">
                {INCOME_CATEGORIES.filter(c => numItems[c.key]).map(cat => (
                  <div key={cat.key} className="flex justify-between text-sm">
                    <span className="text-gray-600 text-xs">{cat.th}</span>
                    <span className={`font-display font-semibold text-xs ${cat.group === 'deduct' ? 'text-red-500' : 'text-emerald-600'}`}>
                      {cat.group === 'deduct' ? '−' : ''}{formatMoney(numItems[cat.key])}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
