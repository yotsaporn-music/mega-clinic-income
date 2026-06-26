'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { formatMoney } from '@/lib/format'
import { CATEGORY_MAP } from '@/lib/income-categories'

interface IncomeItem {
  key: string
  th: string
  en: string
  group: 'income' | 'deduct'
  amount: number
}

interface RoundDetail {
  label: string
  payDate: string | null
  items: IncomeItem[]
  incomeTotal: number
  deductTotal: number
  net: number
}

export default function RoundDetailPage() {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()
  const [detail, setDetail] = useState<RoundDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/me/rounds/${id}`)
      .then(r => {
        if (r.status === 401) { router.push('/login'); return null }
        return r.json()
      })
      .then(data => { if (data) setDetail(data) })
      .finally(() => setLoading(false))
  }, [id, router])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF8F4] flex items-center justify-center">
        <div className="text-[#D15B86] font-display text-lg animate-pulse">กำลังโหลด...</div>
      </div>
    )
  }

  if (!detail) return null

  const incomeItems = detail.items.filter(i => i.group === 'income')
  const deductItems = detail.items.filter(i => i.group === 'deduct')

  return (
    <div className="min-h-screen bg-[#FBF8F4]">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#D15B86] to-[#A83E66] px-5 pt-10 pb-8">
        <button
          onClick={() => router.back()}
          className="text-pink-200 text-sm mb-4 flex items-center gap-1"
        >
          ← กลับ / Back
        </button>
        <h1 className="font-display text-white text-xl font-semibold leading-snug">
          {detail.label}
        </h1>
        <p className="text-pink-200 text-xs mt-1">รายได้อื่น ๆ · Other Income</p>
      </div>

      {/* Summary Cards */}
      <div className="px-5 -mt-4 pb-2">
        <div className="card p-5 mb-4">
          <p className="text-xs text-gray-400 mb-1">ยอดสุทธิ · Net Amount</p>
          <p className={`font-display font-bold text-4xl ${detail.net >= 0 ? 'text-[#D15B86]' : 'text-red-500'}`}>
            {formatMoney(detail.net)}
          </p>
          <div className="flex gap-4 mt-3 pt-3 border-t border-gray-100">
            <div>
              <p className="text-xs text-gray-400">รวมรายได้</p>
              <p className="font-display font-semibold text-emerald-600">{formatMoney(detail.incomeTotal)}</p>
            </div>
            <div>
              <p className="text-xs text-gray-400">รวมรายการหัก</p>
              <p className="font-display font-semibold text-red-500">−{formatMoney(detail.deductTotal)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Income Items */}
      <div className="px-5 pb-10 space-y-4">
        {incomeItems.length > 0 && (
          <div className="card overflow-hidden">
            <div className="px-4 py-3 bg-emerald-50 border-b border-emerald-100">
              <p className="font-display font-semibold text-emerald-700 text-sm">รายได้ · Income</p>
            </div>
            <div className="divide-y divide-gray-50">
              {incomeItems.map(item => (
                <div key={item.key} className="flex justify-between items-center px-4 py-3.5">
                  <div>
                    <p className="font-medium text-[#2B2722] text-sm">{item.th}</p>
                    <p className="text-xs text-gray-400">{item.en}</p>
                  </div>
                  <p className="font-display font-semibold text-emerald-600 shrink-0 ml-4">
                    {formatMoney(item.amount)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {deductItems.length > 0 && (
          <div className="card overflow-hidden">
            <div className="px-4 py-3 bg-red-50 border-b border-red-100">
              <p className="font-display font-semibold text-red-600 text-sm">รายการหัก · Deductions</p>
            </div>
            <div className="divide-y divide-gray-50">
              {deductItems.map(item => (
                <div key={item.key} className="flex justify-between items-center px-4 py-3.5">
                  <div>
                    <p className="font-medium text-[#2B2722] text-sm">{item.th}</p>
                    <p className="text-xs text-gray-400">{item.en}</p>
                  </div>
                  <p className="font-display font-semibold text-red-500 shrink-0 ml-4">
                    −{formatMoney(item.amount)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {detail.items.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <div className="text-4xl mb-3">💸</div>
            <p className="font-display">ไม่มีรายการในรอบนี้</p>
          </div>
        )}
      </div>
    </div>
  )
}
