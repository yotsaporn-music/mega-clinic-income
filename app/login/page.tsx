'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LoginPage() {
  const router = useRouter()
  const [code, setCode] = useState('')
  const [nationalId, setNationalId] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (code.trim() === '') { setError('กรุณากรอกรหัสพนักงาน'); return }
    if (nationalId.length !== 13) { setError('เลขบัตรประชาชนต้องมี 13 หลัก'); return }

    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/employee', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim(), nationalId }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'เข้าสู่ระบบไม่สำเร็จ')
      } else {
        router.push('/rounds')
        router.refresh()
      }
    } catch {
      setError('เกิดข้อผิดพลาด กรุณาลองใหม่')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FBF8F4] flex flex-col">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#D15B86] to-[#A83E66] px-6 py-8 text-center text-white">
        <div className="mb-2 text-4xl font-bold font-display tracking-wide">MEGA CLINIC</div>
        <p className="text-pink-100 text-sm">ระบบตรวจสอบรายได้พนักงาน</p>
        <p className="text-pink-200 text-xs mt-0.5">Employee Income Portal</p>
      </div>

      {/* Form */}
      <div className="flex-1 flex items-start justify-center px-5 pt-8 pb-10">
        <div className="w-full max-w-sm">
          <div className="card p-6">
            <h2 className="font-display text-lg font-semibold text-[#2B2722] mb-1">เข้าสู่ระบบ</h2>
            <p className="text-sm text-gray-500 mb-6">Login with Employee ID & National ID</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#2B2722] mb-1.5">
                  รหัสพนักงาน <span className="text-gray-400 font-normal">(Employee ID)</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={code}
                  onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="เช่น 262"
                  className="input-field text-xl tracking-wider"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#2B2722] mb-1.5">
                  เลขบัตรประชาชน <span className="text-gray-400 font-normal">(National ID)</span>
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={13}
                  value={nationalId}
                  onChange={e => setNationalId(e.target.value.replace(/\D/g, ''))}
                  placeholder="_ _ _ _ _ _ _ _ _ _ _ _ _"
                  className="input-field text-xl tracking-widest"
                />
                <p className={`text-xs mt-1 text-right transition-colors ${nationalId.length === 13 ? 'text-emerald-600' : 'text-gray-400'}`}>
                  {nationalId.length}/13
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading || nationalId.length !== 13 || code.trim() === ''}
                className="btn-primary w-full font-display text-base"
              >
                {loading ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ'}
              </button>
            </form>
          </div>

          <p className="text-center text-xs text-gray-400 mt-6">
            ถ้าเข้าไม่ได้ กรุณาติดต่อ HR เพื่อตรวจสอบข้อมูล
          </p>

          <div className="text-center mt-4">
            <a href="/admin/login" className="text-xs text-[#D15B86] underline underline-offset-2">
              เข้าสู่ระบบ HR (Admin)
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
