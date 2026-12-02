import { useCallback, useEffect, useState } from 'react'
import { Users as UsersIcon } from 'lucide-react'
import api from '../lib/api'
import {
  Card,
  PageHeader,
  Spinner,
} from '../components/ui/Card'
import { NativeSelect } from '../components/ui/Field'
import { useToast } from '../components/ui/Toast'
import { useLabels, useServerMessage } from '../lib/i18n'

const STATUS_OPTIONS = ['Unsigned', 'Signed', 'Admin']

export default function UsersPage({ user: _user }) {
  const { t } = useLabels()
  const sm = useServerMessage()
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [savingId, setSavingId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await api.users()
      setRows(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err?.message || t('โหลดข้อมูลผู้ใช้ไม่สำเร็จ', 'Failed to load users'))
    } finally {
      setLoading(false)
    }
  }, [t])

  useEffect(() => { load() }, [load])

  const saveStatus = async (row, nextStatus) => {
    setSavingId(row._id || row.empId)
    try {
      await api.updateUser(row._id || row.empId, { status: nextStatus })
      setRows((current) => current.map((r) =>
        (r._id || r.empId) === (row._id || row.empId) ? { ...r, status: nextStatus } : r,
      ))
      toast.success(t('อัปเดตสถานะสำเร็จ', 'Status updated'))
    } catch (err) {
      toast.error(err?.message ? sm(err.message) : t('อัปเดตไม่สำเร็จ', 'Update failed'))
    } finally {
      setSavingId('')
    }
  }

  if (loading) return <Spinner label={t('กำลังโหลด…', 'Loading…')} />

  return (
    <div className="space-y-4">
      <PageHeader eyebrow={t('ผู้ใช้งาน', 'Users')} icon={UsersIcon} title={t('ผู้ใช้งาน', 'Users')} />

      {error ? (
        <Card><div className="p-4 text-sm text-red-600">{error}</div></Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-[12px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">Emp ID</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">{t('ชื่อ', 'Name')}</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">{t('นามสกุล', 'Last name')}</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">{t('แผนก', 'Dept')}</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">{t('สถานะ', 'Status')}</th>
                <th className="px-4 py-3 text-[10px] font-black uppercase tracking-[0.12em] text-slate-400">{t('จัดการ', 'Manage')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400">
                    {t('ไม่พบผู้ใช้งาน', 'No users found')}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row._id || row.empId} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-[12px] font-bold text-slate-700">{row.empId}</td>
                    <td className="px-4 py-3 text-slate-600">{row.name || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{row.lastname || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{row.dept || '-'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${
                        row.status === 'Admin' ? 'bg-purple-50 text-purple-700 ring-purple-200' :
                        row.status === 'Signed' ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' :
                        'bg-slate-100 text-slate-600 ring-slate-200'
                      }`}>
                        {row.status || 'Unsigned'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <NativeSelect
                        value={row.status || 'Unsigned'}
                        onChange={(e) => saveStatus(row, e.target.value)}
                        disabled={savingId === (row._id || row.empId)}
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </NativeSelect>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}