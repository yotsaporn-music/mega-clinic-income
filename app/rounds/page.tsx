'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { formatMoney } from '@/lib/format'

interface RoundSummary {
  id: string
  label: string
  payDate: string | null
  net: number
  itemCount: number
}

interface MeInfo {
  code: string
  name: string
  nickname: string
  position: string
  branch: string
}

export default function RoundsPage() {
  const router = useRouter()
  const [me, setMe] = useState<MeInfo | null>(null)
  const [rounds, setRounds] = useState<RoundSummary[]>([])
  const [filter, setFilter] = useState<'all' | 'hasIncome'>('all')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      try {
        const [meRes, roundsRes] = await Promise.all([
          fetch('/api/me'),
          fetch('/api/me/rounds'),
        ])
        if (!meRes.ok || meRes.status === 401) { router.push('/login'); return }
        const meData = await meRes.json()
        const roundsData = await roundsRes.json()
        setMe(meData)
        setRounds(roundsData)
      } catch {
        setError('โหลดข้อมูลไม่สำเร็จ')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [router])

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  const filtered = filter === 'hasIncome' ? rounds.filter(r => r.net !== 0) : rounds

  // จัดกลุ่มตามปี พ.ศ.
  const grouped: Record<string, RoundSummary[]> = {}
  for (const r of filtered) {
    const year = r.payDate
      ? String(new Date(r.payDate).getFullYear() + 543)
      : 'ไม่ระบุปี'
    if (!grouped[year]) grouped[year] = []
    grouped[year].push(r)
  }
  const years = Object.keys(grouped).sort((a, b) => Number(b) - Number(a))

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBF8F4] flex items-center justify-center">
        <div className="text-[#D15B86] font-display text-lg animate-pulse">กำลังโหลด...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FBF8F4]">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#D15B86] to-[#A83E66] px-5 pt-10 pb-6">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-pink-200 text-xs mb-1">สวัสดี · Hello</p>
            <h1 className="font-display text-white text-2xl font-semibold">
              {me?.nickname || me?.name || '–'}
            </h1>
            {me && (
              <p className="text-pink-100 text-sm mt-0.5">
                {me.position}{me.branch ? ` · ${me.branch}` : ''}
              </p>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="text-pink-200 text-sm border border-pink-300 px-3 py-1.5 rounded-lg hover:bg-pink-700 transition-colors"
          >
            ออกจากระบบ
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="px-5 -mt-3">
        <div className="card flex overflow-hidden">
          {(['all', 'hasIncome'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                filter === f
                  ? 'bg-[#D15B86] text-white'
                  : 'text-gray-500 hover:text-[#D15B86]'
              }`}
            >
              {f === 'all' ? 'ทั้งหมด' : 'เฉพาะที่มีรายได้'}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div className="px-5 pt-5 pb-10">
        {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

        {filtered.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <div className="text-4xl mb-3">📄</div>
            <p className="font-display">ยังไม่มีข้อมูลรายได้</p>
          </div>
        ) : (
          years.map(year => (
            <div key={year} className="mb-6">
              <h2 className="font-display text-sm font-semibold text-gray-400 mb-3 px-1">
                ปี {year}
              </h2>
              <div className="space-y-3">
                {grouped[year].map(round => (
                  <button
                    key={round.id}
                    onClick={() => router.push(`/rounds/${round.id}`)}
                    className="card w-full text-left p-4 hover:shadow-md transition-shadow active:scale-[0.99]"
                  >
                    <div className="flex justify-between items-start">
                      <div className="flex-1 min-w-0 pr-4">
                        <p className="font-display font-semibold text-[#2B2722] truncate">
                          {round.label}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {round.itemCount} รายการ · {round.itemCount} items
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className={`font-display font-bold text-lg ${round.net >= 0 ? 'text-[#D15B86]' : 'text-red-500'}`}>
                          {formatMoney(round.net)}
                        </p>
                        <p className="text-xs text-gray-400">ยอดสุทธิ</p>
                      </div>
                    </div>
                    <div className="mt-2 text-right">
                      <span className="text-xs text-[#D15B86]">ดูรายละเอียด →</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
