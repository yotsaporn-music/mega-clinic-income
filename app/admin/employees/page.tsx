'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'

interface Employee {
  code: string
  name: string
  nickname: string
  position: string
  branch: string
  national_id_hash: string | null
}

interface ImportPreview {
  sheets: Array<{
    sheetName: string
    payRoundId: string
    payRoundLabel: string
    employees: Array<{ code: string; name: string; nickname: string; position: string; branch: string }>
    records: Array<{ employeeCode: string; items: Record<string, number> }>
  }>
  totalEmployees: number
  newEmployeeCodes: string[]
}

const EMPTY_FORM = { code: '', name: '', nickname: '', position: '', branch: '', nationalId: '' }

export default function EmployeesPage() {
  const router = useRouter()
  const [employees, setEmployees] = useState<Employee[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editEmp, setEditEmp] = useState<Employee | null>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [formLoading, setFormLoading] = useState(false)

  // Import state
  const [showImport, setShowImport] = useState(false)
  const [importFile, setImportFile] = useState<File | null>(null)
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null)
  const [selectedSheets, setSelectedSheets] = useState<string[]>([])
  const [importLoading, setImportLoading] = useState(false)
  const [importResult, setImportResult] = useState<string>('')

  const loadEmployees = useCallback(async () => {
    const res = await fetch('/api/admin/employees')
    if (res.status === 401) { router.push('/admin/login'); return }
    const data = await res.json()
    setEmployees(data || [])
    setLoading(false)
  }, [router])

  useEffect(() => { loadEmployees() }, [loadEmployees])

  const filtered = employees.filter(e =>
    e.name.includes(search) ||
    e.code.includes(search) ||
    e.nickname.includes(search) ||
    e.position.includes(search)
  )

  function openAdd() {
    setEditEmp(null)
    setForm(EMPTY_FORM)
    setFormError('')
    setShowForm(true)
  }

  function openEdit(emp: Employee) {
    setEditEmp(emp)
    setForm({ code: emp.code, name: emp.name, nickname: emp.nickname, position: emp.position, branch: emp.branch, nationalId: '' })
    setFormError('')
    setShowForm(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setFormLoading(true)
    setFormError('')
    try {
      const url = editEmp ? `/api/admin/employees/${editEmp.code}` : '/api/admin/employees'
      const method = editEmp ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (!res.ok) { setFormError(data.error || 'เกิดข้อผิดพลาด'); return }
      setShowForm(false)
      loadEmployees()
    } finally {
      setFormLoading(false)
    }
  }

  async function handleDelete(code: string, name: string) {
    if (!confirm(`ลบพนักงาน ${name} (${code}) ออกจากระบบ?\n\nข้อมูลรายได้ทั้งหมดจะถูกลบด้วย`)) return
    await fetch(`/api/admin/employees/${code}`, { method: 'DELETE' })
    loadEmployees()
  }

  // Import Excel
  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setImportFile(file)
    setImportPreview(null)
    setImportResult('')
    setImportLoading(true)

    const fd = new FormData()
    fd.append('file', file)
    const res = await fetch('/api/admin/import/excel', { method: 'POST', body: fd })
    const data = await res.json()
    setImportPreview(data)
    setSelectedSheets(data.sheets.map((s: any) => s.payRoundId))
    setImportLoading(false)
  }

  async function handleImportCommit() {
    if (!importFile || selectedSheets.length === 0) return
    setImportLoading(true)
    const fd = new FormData()
    fd.append('file', importFile)
    fd.append('sheetIds', JSON.stringify(selectedSheets))
    const res = await fetch('/api/admin/import/commit', { method: 'POST', body: fd })
    const data = await res.json()
    if (res.ok) {
      setImportResult(`✅ นำเข้าสำเร็จ: ${data.importedRecords} บันทึก, พนักงานใหม่ ${data.importedEmployees} คน`)
      loadEmployees()
    } else {
      setImportResult(`❌ ${data.error}`)
    }
    setImportLoading(false)
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#2B2722]">รายชื่อพนักงาน</h1>
          <p className="text-gray-500 text-sm mt-0.5">Employee Management</p>
        </div>
        <div className="flex gap-3">
          <button onClick={() => setShowImport(!showImport)} className="btn-secondary text-sm px-4 py-2.5">
            📥 นำเข้า Excel
          </button>
          <button onClick={openAdd} className="btn-primary text-sm px-4 py-2.5">
            + เพิ่มพนักงาน
          </button>
        </div>
      </div>

      {/* Import Panel */}
      {showImport && (
        <div className="card p-6 mb-6">
          <h2 className="font-display font-semibold mb-4">นำเข้าจาก Excel</h2>
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleFileChange}
            className="block text-sm text-gray-600 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:bg-[#D15B86] file:text-white hover:file:bg-[#A83E66] mb-4"
          />
          {importLoading && <p className="text-[#D15B86] text-sm animate-pulse">กำลังวิเคราะห์ไฟล์...</p>}
          {importPreview && (
            <div>
              <div className="text-sm text-gray-600 mb-3">
                พบ <strong>{importPreview.totalEmployees}</strong> พนักงาน ·
                พนักงานใหม่ <strong className="text-[#D15B86]">{importPreview.newEmployeeCodes.length}</strong> คน (ยังไม่มีเลขบัตร) ·
                {importPreview.sheets.length} ชีต
              </div>
              {importPreview.newEmployeeCodes.length > 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-3 text-xs text-amber-700">
                  ⚠️ พนักงานใหม่ (รหัส: {importPreview.newEmployeeCodes.join(', ')}) จะถูกเพิ่มโดยไม่มีเลขบัตรประชาชน — ต้องให้ HR เติมก่อนจึงจะ login ได้
                </div>
              )}
              <p className="text-sm font-medium mb-2">เลือกชีตที่จะนำเข้า:</p>
              <div className="space-y-2 mb-4">
                {importPreview.sheets.map(s => (
                  <label key={s.payRoundId} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl cursor-pointer hover:bg-gray-100">
                    <input
                      type="checkbox"
                      checked={selectedSheets.includes(s.payRoundId)}
                      onChange={ev => {
                        if (ev.target.checked) setSelectedSheets(p => [...p, s.payRoundId])
                        else setSelectedSheets(p => p.filter(x => x !== s.payRoundId))
                      }}
                      className="accent-[#D15B86]"
                    />
                    <div>
                      <p className="text-sm font-medium">{s.payRoundLabel}</p>
                      <p className="text-xs text-gray-400">{s.employees.length} พนักงาน · {s.records.length} บันทึก</p>
                    </div>
                  </label>
                ))}
              </div>
              <button
                onClick={handleImportCommit}
                disabled={importLoading || selectedSheets.length === 0}
                className="btn-primary text-sm px-6 py-2.5"
              >
                {importLoading ? 'กำลังนำเข้า...' : `นำเข้า ${selectedSheets.length} ชีต`}
              </button>
              {importResult && <p className="mt-3 text-sm">{importResult}</p>}
            </div>
          )}
        </div>
      )}

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="ค้นหาชื่อ, รหัส, ตำแหน่ง..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="input-field max-w-sm"
        />
      </div>

      {/* Table */}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 bg-gray-50">
              <th className="text-left px-4 py-3 font-semibold text-gray-600">รหัส</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">ชื่อ–นามสกุล</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">ชื่อเล่น</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">ตำแหน่ง</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">สาขา</th>
              <th className="text-left px-4 py-3 font-semibold text-gray-600">บัตร ปชช.</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">กำลังโหลด...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={7} className="text-center py-8 text-gray-400">ไม่พบข้อมูล</td></tr>
            ) : filtered.map(emp => (
              <tr key={emp.code} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="px-4 py-3 font-mono font-bold text-[#D15B86]">{emp.code}</td>
                <td className="px-4 py-3">{emp.name || <span className="text-gray-300">–</span>}</td>
                <td className="px-4 py-3">{emp.nickname || <span className="text-gray-300">–</span>}</td>
                <td className="px-4 py-3 text-gray-600">{emp.position || '–'}</td>
                <td className="px-4 py-3 text-gray-600">{emp.branch || '–'}</td>
                <td className="px-4 py-3">
                  {emp.national_id_hash
                    ? <span className="badge-income">✓ มีแล้ว</span>
                    : <span className="badge-deduct">⚠ ยังไม่มี</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button onClick={() => openEdit(emp)} className="text-xs text-[#D15B86] hover:underline">แก้ไข</button>
                    <button onClick={() => handleDelete(emp.code, emp.name)} className="text-xs text-red-400 hover:underline">ลบ</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg p-6">
            <h2 className="font-display font-semibold text-lg mb-5">
              {editEmp ? `แก้ไข: ${editEmp.name || editEmp.code}` : 'เพิ่มพนักงานใหม่'}
            </h2>
            <form onSubmit={handleSave} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">รหัสพนักงาน *</label>
                  <input
                    value={form.code}
                    onChange={e => setForm(f => ({ ...f, code: e.target.value }))}
                    disabled={!!editEmp}
                    className="input-field disabled:bg-gray-50 disabled:text-gray-400"
                    placeholder="เช่น 262"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">ชื่อเล่น</label>
                  <input value={form.nickname} onChange={e => setForm(f => ({ ...f, nickname: e.target.value }))} className="input-field" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">ชื่อ–นามสกุล *</label>
                <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="input-field" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">ตำแหน่ง</label>
                  <input value={form.position} onChange={e => setForm(f => ({ ...f, position: e.target.value }))} className="input-field" />
                </div>
                <div>
                  <label className="text-xs font-medium text-gray-500 mb-1 block">สาขา</label>
                  <input value={form.branch} onChange={e => setForm(f => ({ ...f, branch: e.target.value }))} className="input-field" />
                </div>
              </div>
              <div>
                <label className="text-xs font-medium text-gray-500 mb-1 block">
                  เลขบัตรประชาชน 13 หลัก {editEmp && <span className="text-gray-300">(เว้นว่างถ้าไม่ต้องการเปลี่ยน)</span>}
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={13}
                  value={form.nationalId}
                  onChange={e => setForm(f => ({ ...f, nationalId: e.target.value.replace(/\D/g, '') }))}
                  className="input-field"
                  placeholder={editEmp ? '(ไม่เปลี่ยน)' : 'เลขบัตรประชาชน 13 หลัก'}
                />
              </div>
              {formError && <p className="text-sm text-red-600">{formError}</p>}
              <div className="flex gap-3 pt-2">
                <button type="submit" disabled={formLoading} className="btn-primary flex-1">
                  {formLoading ? 'กำลังบันทึก...' : 'บันทึก'}
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">ยกเลิก</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
