import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Info,
  PackagePlus,
  ScanLine,
  Undo2,
  Wrench,
} from 'lucide-react'
import api, { IS_MOCK } from '../lib/api'
import OrderScanModal from '../components/OrderScanModal'
import {
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Spinner,
} from '../components/ui/Card'
import Button from '../components/ui/Button'
import Modal from '../components/ui/Modal'
import { Input } from '../components/ui/Field'
import { useToast } from '../components/ui/Toast'
import { formatDateTime } from '../lib/format'
import { useLabels, useServerMessage } from '../lib/i18n'

const STATUS_TONE = {
  Waiting: 'red',
  Progress: 'blue',
  Hold: 'orange',
  Verify: 'emerald',
  Done: 'emerald',
}

const statusTone = (status) => STATUS_TONE[status] || 'blue'

const resolveChangeModel = (request) => {
  if (request?.changeModel) return request.changeModel
  const desc = String(request?.desc || '')
  const index = desc.indexOf('→')
  return index >= 0 ? desc.slice(index + 1).trim() : ''
}

const isModelSwap = (request) => /change\s*model|replace/i.test(String(request?.type || ''))
const isBreakdown = (request) => /breakdown/i.test(String(request?.type || ''))

/* Slot stored on a request is the start hour (e.g. "07:00"); show its 1-hour range. */
const slotLabel = (slot) => {
  if (!slot) return ''
  const hour = Number(String(slot).split(':')[0])
  if (!Number.isFinite(hour)) return String(slot)
  return `${String(hour).padStart(2, '0')}:00–${String(hour + 1).padStart(2, '0')}:00`
}

const lineLabel = (request) => {
  const line = String(request?.line || '').trim()
  const slot = slotLabel(request?.queueSlot)
  return slot ? `${line} ● ${slot}` : line
}


const personLabel = (person) => {
  if (!person) return '-'
  const name = [person.name, person.lastname].filter(Boolean).join(' ').trim()
  return name || person.empId || '-'
}

/* Realtime (soft) polling: silently re-check for new/changed requests. While the
 * user is scanning or has a modal open the update is deferred (see below) so the
 * in-progress work is never refreshed out from under them. */
const ORDER_POLL_MS = 8000
const visibleRequestRows = (list) =>
  (Array.isArray(list) ? list : []).filter((r) => r.status !== 'Done' && r.status !== 'Rejected')

const InfoRow = ({ label, children }) => (
  <div>
    <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">{label}</p>
    <div className="mt-0.5 text-[12px] font-semibold text-slate-700">{children}</div>
  </div>
)

const STATUS_STYLE = {
  Waiting: { bg: 'bg-red-50', badge: 'bg-red-600', label: 'WAITING' },
  Progress: { bg: 'bg-blue-50', badge: 'bg-blue-600', label: 'PROGRESS' },
  Hold: { bg: 'bg-orange-50', badge: 'bg-orange-500', label: 'HOLD' },
  Verify: { bg: 'bg-emerald-50', badge: 'bg-emerald-600', label: 'VERIFY' },
  Done: { bg: 'bg-emerald-50', badge: 'bg-emerald-600', label: 'DONE' },
}

const DONE_CHIP = 'bg-emerald-100 text-emerald-700'
const PENDING_CHIP = 'bg-slate-100 text-slate-600'

const ChangeGroup = ({ title, tone, items, icon: Icon, t }) => {
  const tones = {
    blue: 'border-blue-200 bg-blue-50/50 text-blue-700',
    emerald: 'border-emerald-200 bg-emerald-50/50 text-emerald-700',
    red: 'border-red-200 bg-red-50/50 text-red-700',
  }
  const [border, bg, text] = tones[tone].split(' ')
  return (
    <div className={`overflow-hidden rounded-2xl border ${border} ${bg}`}>
      <div className="flex items-center justify-between gap-2 border-b border-white/70 px-3 py-2">
        <p className={`flex items-center gap-1.5 text-[11px] font-black ${text}`}>
          <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
          {title}
        </p>
        <span className="rounded-lg bg-white/90 px-2 py-0.5 text-[10px] font-black text-slate-600">
          {items.length.toLocaleString()}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="px-3 py-3 text-[11px] font-medium text-slate-400">{t('ไม่มีรายการ', 'No items')}</p>
      ) : (
        <div className="max-h-64 overflow-auto bg-white/85">
          <table className="w-full border-collapse text-left">
            <tbody>
              {items.map((item, index) => (
                <tr key={item.sn} className="border-b border-slate-100 last:border-0">
                  <td className="w-10 px-3 py-1.5 text-[10px] font-bold text-slate-400">
                    {index + 1}
                  </td>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-[11px] font-bold text-slate-800">
                    {item.sn}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

const CompareBlock = ({ loading, error, compare, phase = 'issue', t }) => {
  /* Progress shows what must be issued; Verify shows what comes back. */
  const changeGroups = phase === 'return'
    ? [{ key: 'return', title: t('ต้องคืน', 'Must return'), tone: 'red', icon: Undo2 }]
    : [{ key: 'issue', title: t('ต้องเตรียม / เบิกใหม่', 'Prepare / Issue new'), tone: 'blue', icon: PackagePlus }]
  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white py-8">
        <Spinner label={t('กำลังโหลดข้อมูล…', 'Loading…')} />
      </div>
    )
  }
  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-[11px] font-semibold text-red-700">
        {error}
      </div>
    )
  }
  if (!compare) return null
  return (
    <div className="grid gap-3">
      {changeGroups.map((group) => (
        <ChangeGroup
          key={group.key}
          title={group.title}
          tone={group.tone}
          icon={group.icon}
          items={compare[group.key] || []}
          t={t}
        />
      ))}
    </div>
  )
}

const PlanOverview = ({ compare, planData, loading, error, t }) => {
  const normSn = (value) => String(value || '').trim().toUpperCase()
  const baseSn = (value) => normSn(value).replace(/-\d+$/, '')
  const plan = Array.isArray(planData?.plan) ? planData.plan : []
  const matches = Array.isArray(planData?.matches) ? planData.matches : []
  const issueItems = plan.length ? plan.filter((item) => item.action === 'issue') : (compare?.issue || [])
  const returnItems = plan.length ? plan.filter((item) => item.action === 'return') : (compare?.return || [])
  const keepItems = compare?.keep || []
  const matched = (item, action) => matches.some((match) => {
    if (match.action !== action) return false
    const a = normSn(match.planSn || match.sn)
    const b = normSn(item.sn)
    return a === b || baseSn(a) === baseSn(b)
  })

  const groups = [
    {
      key: 'issue',
      title: t('จ่าย / เบิกใหม่', 'Issue / prepare'),
      icon: PackagePlus,
      tone: 'blue',
      items: issueItems,
      tag: t('จ่าย', 'Issue'),
      isDone: (item) => matched(item, 'issue'),
      doneText: t('สแกนจ่ายแล้ว', 'Issue scanned'),
      todoText: t('รอสแกนจ่าย', 'Awaiting issue scan'),
    },
    {
      key: 'keep',
      title: t('ใช้ได้ / ใช้ต่อ', 'Usable / keep'),
      icon: Wrench,
      tone: 'violet',
      items: keepItems,
      tag: t('ใช้ได้', 'In use'),
      isDone: () => true,
      doneText: t('ใช้ต่อได้', 'Kept in use'),
      todoText: '',
    },
    {
      key: 'return',
      title: t('คืน / รับเข้า Stock', 'Return / back to stock'),
      icon: Undo2,
      tone: 'red',
      items: returnItems,
      tag: t('คืน', 'Return'),
      isDone: (item) => matched(item, 'return'),
      doneText: t('สแกนคืนแล้ว', 'Return scanned'),
      todoText: t('รอสแกนคืน', 'Awaiting return scan'),
    },
  ]

  if (loading) {
    return <div className="rounded-2xl border border-slate-200 bg-white py-8"><Spinner label={t('กำลังโหลดข้อมูล…', 'Loading…')} /></div>
  }

  return (
    <div className="space-y-2">
      <p className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">
        {t('ภาพรวมการจ่าย / ใช้ได้ / คืน', 'Issue / usable / return overview')}
      </p>
      {error ? (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">{error}</p>
      ) : null}
      <div className="grid gap-3 md:grid-cols-3">
        {groups.map((group) => {
          const Icon = group.icon
          const doneCount = group.items.filter(group.isDone).length
          return (
            <div key={group.key} className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-3 py-2">
                <p className="flex items-center gap-1.5 text-[11px] font-black text-slate-700">
                  <Icon className="h-3.5 w-3.5 text-slate-500" />
                  {group.title}
                </p>
                <span className="rounded-lg bg-white px-2 py-0.5 text-[10px] font-black text-slate-600">
                  {doneCount}/{group.items.length}
                </span>
              </div>
              {group.items.length === 0 ? (
                <p className="px-3 py-3 text-[11px] font-medium text-slate-400">{t('ไม่มีรายการ', 'No items')}</p>
              ) : (
                <div className="max-h-44 overflow-auto">
                  {group.items.map((item, index) => {
                    const done = group.isDone(item)
                    return (
                      <div key={`${group.key}-${item.sn}-${index}`} className="flex items-start gap-2 border-b border-slate-100 px-3 py-1.5 last:border-0">
                        <span className="mt-0.5 shrink-0">
                          {done
                            ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                            : <span className="block h-2 w-2 rounded-full bg-red-500" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-[11px] font-bold text-slate-800">{item.sn}</p>
                          <p className="truncate text-[9px] font-semibold text-slate-400">{item.position || item.process || '-'}</p>
                        </div>
                        <span className={`shrink-0 rounded-lg px-1.5 py-0.5 text-[9px] font-black ${
                          done ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-600'
                        }`}>
                          {done ? group.doneText : group.todoText}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default function OrderPage({ user }) {
  const toast = useToast()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState('')
  const [detail, setDetail] = useState(null)
  const [acceptModal, setAcceptModal] = useState(null)
  const [acceptEmpId, setAcceptEmpId] = useState('')
  const [acceptPassword, setAcceptPassword] = useState('')
  const [acceptName, setAcceptName] = useState('')
  const [acceptBusy, setAcceptBusy] = useState(false)
  const [actionModal, setActionModal] = useState(null)
  const [actionEmpId, setActionEmpId] = useState('')
  const [actionPassword, setActionPassword] = useState('')
  const [actionName, setActionName] = useState('')
  const [actionBusy, setActionBusy] = useState(false)
  const [scanRequest, setScanRequest] = useState(null)
  const [scanPhase, setScanPhase] = useState('issue')
  const [detailPlan, setDetailPlan] = useState(null)
  const [detailPlanLoading, setDetailPlanLoading] = useState(false)
  const [detailPlanError, setDetailPlanError] = useState('')
  const [compare, setCompare] = useState(null)
  const [compareLoading, setCompareLoading] = useState(false)
  const [compareError, setCompareError] = useState('')
  const [busyId, setBusyId] = useState('')
  // Final (requester) verify after Maintenance — Emp ID + password prompt.
  const [finalModal, setFinalModal] = useState(null)
  const [finalEmpId, setFinalEmpId] = useState('')
  const [finalPass, setFinalPass] = useState('')
  const [finalName, setFinalName] = useState('')
  const [finalBusy, setFinalBusy] = useState(false)
  // Realtime refresh state: rows always update immediately when the server
  // says something changed (SSE) — including while a modal is open. That is
  // safe because every modal (Information / Accept / Hold-Reject / Scan /
  // Final verify) works on its own snapshot object, never on `rows`, so a
  // background refresh re-renders only the card grid behind the modal and
  // can never close, reset, or alter the work in progress.
  const [lastSyncAt, setLastSyncAt] = useState(null)
  const rowsRef = useRef([])
  const rowsSigRef = useRef('')
  const refreshInFlightRef = useRef(false)
  const refreshQueuedRef = useRef(false)
  const { t, ui, requestStatus, requestType } = useLabels()
  const sm = useServerMessage()

  const FILTERS = [
    { value: '', label: t('ทั้งหมด', 'All'), variant: 'slate' },
    { value: 'Waiting', label: requestStatus('Waiting'), variant: 'danger' },
    { value: 'Progress', label: requestStatus('Progress'), variant: 'primary' },
    { value: 'Hold', label: requestStatus('Hold'), variant: 'warning' },
    { value: 'Verify', label: requestStatus('Verify'), variant: 'success' },
  ]

  const ACTION_META = {
    hold: { label: t('พักงาน', 'Hold'), hint: t('ยืนยันการพักงาน (Hold)', 'Confirm hold (Hold)') },
    reject: { label: t('ปฏิเสธ', 'Reject'), hint: t('ยืนยันการปฏิเสธงาน (Reject)', 'Confirm reject (Reject)') },
  }

  const ACTION_PEOPLE = [
    { key: 'requestInfo', label: t('ผู้ขอ (Request)', 'Requester'), dot: 'bg-slate-400' },
    { key: 'acceptInfo', label: t('ผู้รับงาน (Accept)', 'Technician (Accept)'), dot: 'bg-blue-500' },
    { key: 'issueInfo', label: t('ผู้ดำเนินการ (Tech)', 'Technician (Tech)'), dot: 'bg-purple-500' },
    { key: 'verifyInfo', label: t('ผู้ตรวจสอบ (Verify)', 'Verifier (Verify)'), dot: 'bg-emerald-500' },
  ]

  // Apply a fetched list. No-op when nothing changed (keeps the grid from
  // re-rendering every poll tick), and — when the user has scrolled down —
  // keeps the card they are looking at anchored in place so a new card
  // landing at the top cannot shift the layout under them.
  const applyRequestRows = useCallback((list) => {
    const next = visibleRequestRows(list)
    const sig = JSON.stringify(next)
    setLastSyncAt(new Date())
    if (sig === rowsSigRef.current) return { changed: false }

    const cards = [...document.querySelectorAll('[data-request-card]')]
    const anchor = cards.find((el) => el.getBoundingClientRect().bottom > 0)
    const anchorId = anchor?.dataset.requestCard
    const anchorTop = anchor?.getBoundingClientRect().top
    const keepPosition = window.scrollY > 120 && Boolean(anchorId)

    rowsRef.current = next
    rowsSigRef.current = sig
    setRows(next)

    if (keepPosition) {
      requestAnimationFrame(() => {
        const el = document.querySelector(`[data-request-card="${anchorId}"]`)
        if (!el) return
        const dy = el.getBoundingClientRect().top - anchorTop
        if (Math.abs(dy) > 1) window.scrollBy(0, dy)
      })
    }
    return { changed: true }
  }, [])

  // Silent refresh — called by the SSE push (instant), the fallback poll,
  // tab-focus, and right after the user's own actions.
  // It always applies immediately; only `rows` (the card grid) is replaced,
  // never any modal state, so an open modal/scan is completely unaffected.
  // Events arriving mid-fetch are coalesced into one follow-up fetch.
  // A failed background refresh keeps the current cards and retries next tick.
  const refreshRequests = useCallback(async () => {
    if (refreshInFlightRef.current) {
      refreshQueuedRef.current = true
      return null
    }
    refreshInFlightRef.current = true
    try {
      let result = { changed: false }
      do {
        refreshQueuedRef.current = false
        const data = await api.requests()
        const next = visibleRequestRows(data)
        if (JSON.stringify(next) === rowsSigRef.current) {
          setLastSyncAt(new Date())
          result = { changed: false }
          continue
        }
        const prevIds = new Set(rowsRef.current.map((r) => r.request_id))
        const freshCount = next.filter((r) => !prevIds.has(r.request_id)).length
        applyRequestRows(data)
        if (freshCount > 0) toast.success(t('มีคำขอใหม่เข้ามา', 'New request arrived'))
        result = { changed: true }
      } while (refreshQueuedRef.current)
      return result
    } catch {
      // Silent background refresh: keep the cards on screen and retry on the
      // next event/poll tick instead of replacing the page with an error.
      return null
    } finally {
      refreshInFlightRef.current = false
    }
  }, [applyRequestRows, t, toast])

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const data = await api.requests()
      applyRequestRows(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [applyRequestRows])

  useEffect(() => {
    load()
  }, [load])

  // Post-action refresh (scan confirm, verify, accept, reject, ...): fetch
  // and apply right away. The server also pushes an SSE event for the same
  // change, so this mainly covers mock mode / a dropped stream.
  const reloadRows = useCallback(async () => {
    await refreshRequests()
  }, [refreshRequests])

  // Realtime push: the server broadcasts `requests-changed` on every Request
  // create/save, so a new request lands here the instant it is created —
  // no polling wait, and no modal is ever closed or reset by it (see the
  // state note above). EventSource reconnects by itself after a hiccup.
  useEffect(() => {
    if (IS_MOCK || typeof EventSource === 'undefined') return undefined
    const source = new EventSource('/api/requests/stream')
    source.addEventListener('requests-changed', () => {
      void refreshRequests()
    })
    return () => source.close()
  }, [refreshRequests])

  // Safety net: a slow silent poll while the tab is visible (also covers a
  // dropped SSE stream), plus an immediate refresh when the tab regains
  // focus. Unchanged data is a no-op, so this never disturbs the grid.
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible') void refreshRequests()
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refreshRequests()
    }
    const onFocus = () => void refreshRequests()
    const id = window.setInterval(tick, ORDER_POLL_MS)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onFocus)
    }
  }, [refreshRequests])

  const filtered = useMemo(() => {
    if (!filter) return rows
    return rows.filter((r) => r.status === filter)
  }, [rows, filter])

  const closeDetail = () => setDetail(null)

  const openAcceptModal = (request) => {
    setAcceptModal(request)
    setAcceptPassword('')
  }
  const closeAcceptModal = () => {
    setAcceptModal(null)
    setAcceptEmpId('')
    setAcceptPassword('')
    setAcceptName('')
  }

  const openActionModal = (request, action) => {
    setActionModal({ request, action })
    setActionEmpId('')
    setActionPassword('')
    setActionName('')
  }
  const closeActionModal = () => {
    setActionModal(null)
    setActionEmpId('')
    setActionPassword('')
    setActionName('')
  }

  const handleAccept = async (request) => {
    if (!acceptEmpId || !acceptPassword) {
      toast.error(t('กรุณากรอก Emp ID และรหัสผ่าน', 'Please enter Emp ID and password'))
      return
    }
    setAcceptBusy(true)
    try {
      const loginRes = await api.login({ empId: acceptEmpId, pass: acceptPassword })
      if (!loginRes?.success) {
        toast.error(t('Emp ID หรือรหัสผ่านไม่ถูกต้อง', 'Incorrect Emp ID or password'))
        return
      }
      setAcceptName(loginRes.name ? `${loginRes.name} ${loginRes.lastName || ''}`.trim() : acceptEmpId)
      await api.acceptRequest(request.request_id, { ...user, userId: loginRes.userId, name: loginRes.name, lastName: loginRes.lastName })
      toast.success(t('รับงานสำเร็จ', 'Accepted successfully'))
      closeAcceptModal()
      await reloadRows()
    } catch (err) {
      toast.error(sm(err.message))
    } finally {
      setAcceptBusy(false)
    }
  }

  const handleHold = async (request, actingUser) => {
    setBusyId(request.request_id)
    try {
      await api.holdRequest(request.request_id, actingUser || user)
      toast.success(t('Hold สำเร็จ', 'Hold successful'))
      await reloadRows()
      return true
    } catch (err) {
      toast.error(sm(err.message))
      return false
    } finally {
      setBusyId('')
    }
  }

  const handleReject = async (request, actingUser) => {
    setBusyId(request.request_id)
    try {
      await api.rejectRequest(request.request_id, actingUser || user)
      toast.success(t('Reject สำเร็จ', 'Reject successful'))
      await reloadRows()
      return true
    } catch (err) {
      toast.error(sm(err.message))
      return false
    } finally {
      setBusyId('')
    }
  }

  const runVerify = async (request, options = {}) => {
    setBusyId(request.request_id)
    try {
      const payload = await api.verifyRequest(request.request_id, user, options)
      await reloadRows()
      if (payload?.request) {
        setDetail((prev) => (prev?.request_id === request.request_id ? payload.request : prev))
      }
      return payload
    } catch (err) {
      toast.error(sm(err.message))
      return false
    } finally {
      setBusyId('')
    }
  }

  // Maintenance OK only clears the technician side. The requester must come
  // back and verify again before the order closes and history is finalised.
  const runFinalVerify = async (request, actingUser) => {
    const payload = await runVerify(request, { finalApproval: true, requester: actingUser })
    if (payload) toast.success(sm(payload.message))
    return payload
  }

  // Verify is a two-person sign-off. Each section confirms independently with
  // its own Emp ID + password; the order stays Verify until both are recorded.
  // No login/session required — guests can complete the sign-off too.
  const handleVerify = async (request, creds = {}) => {
    if (request?.maintenancePending) {
      toast.error(t('รอ Maintenance เสร็จก่อน แล้วผู้ขอ Verify ปิดงาน', 'Wait for Maintenance to finish, then the requester verifies to close'))
      return false
    }
    const role = creds.role === 'assignee' ? 'assignee' : creds.role === 'requester' ? 'requester' : ''
    if (!role) {
      toast.error(t('กรุณาระบุผู้ยืนยัน (ผู้ขอ หรือ ช่าง)', 'Please specify the signer (requester or technician)'))
      return false
    }
    const roleLabel = role === 'requester' ? t('ผู้ขอ', 'Requester') : t('ช่าง', 'Technician')
    const empId = String(creds.empId || '').trim()
    if (!empId || !creds.pass) {
      toast.error(`${roleLabel}: ${t('กรุณากรอก Emp ID และรหัสผ่าน', 'Please enter Emp ID and password')}`)
      return false
    }
    let login
    try {
      login = await api.login({ empId, pass: creds.pass })
    } catch (err) {
      toast.error(`${roleLabel}: ${sm(err.message)}`)
      return false
    }
    const signer = {
      userId: login?.userId || empId,
      empId: login?.userId || empId,
      name: login?.name || '',
      lastName: login?.lastName || '',
    }
    const otherRole = role === 'requester' ? 'assignee' : 'requester'
    const other = (Array.isArray(request?.returnApprovals) ? request.returnApprovals : [])
      .find((item) => item.role === otherRole)
    if (other && String(other.empId || '').toLowerCase() === String(signer.empId || '').toLowerCase()) {
      toast.error(t('ผู้ขอและช่างต้องเป็นคนละคน (Emp ID ต่างกัน)', 'Requester and technician must be different people (different Emp ID)'))
      return false
    }
    return runVerify(request, {
      maintenance: Boolean(creds.maintenance),
      [role]: signer,
    })
  }

  const openFinalVerify = (request) => {
    setFinalModal(request)
    setFinalEmpId(request?.requestInfo?.empId || '')
    setFinalPass('')
    setFinalName('')
  }
  const closeFinalVerify = () => {
    setFinalModal(null)
    setFinalEmpId('')
    setFinalPass('')
    setFinalName('')
  }
  const confirmFinalVerify = async () => {
    if (!finalModal) return
    if (!finalEmpId.trim() || !finalPass) {
      toast.error(t('กรุณากรอก Emp ID และรหัสผ่านของผู้ขอ', 'Please enter the requester Emp ID and password'))
      return
    }
    setFinalBusy(true)
    try {
      const loginRes = await api.login({ empId: finalEmpId.trim(), pass: finalPass })
      setFinalName(loginRes?.name ? `${loginRes.name} ${loginRes.lastName || ''}`.trim() : finalEmpId.trim())
      const actingUser = {
        userId: loginRes?.userId || finalEmpId.trim(),
        empId: loginRes?.userId || finalEmpId.trim(),
        name: loginRes?.name || '',
        lastName: loginRes?.lastName || '',
      }
      const payload = await runFinalVerify(finalModal, actingUser)
      if (payload) closeFinalVerify()
    } catch (err) {
      toast.error(sm(err.message))
    } finally {
      setFinalBusy(false)
    }
  }

  const confirmAction = async () => {
    if (!actionModal) return
    if (!actionEmpId || !actionPassword) {
      toast.error(t('กรุณากรอก Emp ID และรหัสผ่าน', 'Please enter Emp ID and password'))
      return
    }
    setActionBusy(true)
    try {
      const loginRes = await api.login({ empId: actionEmpId, pass: actionPassword })
      if (!loginRes?.success) {
        toast.error(t('Emp ID หรือรหัสผ่านไม่ถูกต้อง', 'Incorrect Emp ID or password'))
        return
      }
      setActionName(loginRes.name ? `${loginRes.name} ${loginRes.lastName || ''}`.trim() : actionEmpId)
      const verifiedUser = { ...user, userId: loginRes.userId, name: loginRes.name, lastName: loginRes.lastName }
      const runners = {
        hold: handleHold,
        reject: handleReject,
      }
      const runner = runners[actionModal.action]
      if (!runner) return
      const ok = await runner(actionModal.request, verifiedUser)
      if (ok) closeActionModal()
    } catch (err) {
      toast.error(sm(err.message))
    } finally {
      setActionBusy(false)
    }
  }

  const compareSource = detail || acceptModal

  useEffect(() => {
    if (!compareSource) {
      setCompare(null)
      return undefined
    }
    const from = String(compareSource.currentModel || '').trim()
    const to = resolveChangeModel(compareSource)
    const line = String(compareSource.line || '').trim()
    if (!isModelSwap(compareSource) || !line || !from || !to) {
      setCompare(null)
      return undefined
    }
    let cancelled = false
    setCompareLoading(true)
    setCompareError('')
    api.compareFixtureList({ line, from, to })
      .then((data) => { if (!cancelled) setCompare(data) })
      .catch((err) => { if (!cancelled) setCompareError(err.message) })
      .finally(() => { if (!cancelled) setCompareLoading(false) })
    return () => { cancelled = true }
  }, [compareSource])

  /* Information modal: load the full issue / usable / return plan for Change Model. */
  useEffect(() => {
    if (!detail || !isModelSwap(detail)) {
      setDetailPlan(null)
      setDetailPlanError('')
      return undefined
    }
    let cancelled = false
    setDetailPlanLoading(true)
    setDetailPlanError('')
    api.scanPlan(detail.request_id)
      .then((data) => { if (!cancelled) setDetailPlan(data) })
      .catch((err) => { if (!cancelled) setDetailPlanError(err.message) })
      .finally(() => { if (!cancelled) setDetailPlanLoading(false) })
    return () => { cancelled = true }
  }, [detail])

  const acceptModelTo = acceptModal ? resolveChangeModel(acceptModal) : ''

  return (
    <div className="space-y-4">
      <PageHeader eyebrow={t('การดำเนินงาน', 'Operations')} icon={ClipboardList} title={t('ออเดอร์', 'Order')} />

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <Button
            key={f.value}
            variant={filter === f.value ? f.variant : 'secondary'}
            size="sm"
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </Button>
        ))}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-600">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            {t('Realtime', 'Realtime')}
          </span>
          {lastSyncAt ? (
            <span className="text-[11px] font-semibold text-slate-400">
              {t('อัพเดทล่าสุด', 'Updated')} {formatDateTime(lastSyncAt)}
            </span>
          ) : null}
        </div>
      </div>

      {loading ? (
        <Card>
          <Spinner label={t('กำลังโหลดข้อมูล…', 'Loading…')} />
        </Card>
      ) : error ? (
        <Card>
          <ErrorState message={sm(error)} onRetry={load} />
        </Card>
      ) : filtered.length === 0 ? (
        <Card>
          <EmptyState title={t('ไม่มีคำขอ', 'No requests')} />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((r) => {
            const busy = busyId === r.request_id
            const status = r.status
            const style = STATUS_STYLE[status] || { bg: 'bg-white', badge: 'bg-slate-600', label: status || ui('notAvailable') }
            const statusLabel = STATUS_STYLE[status]
              ? requestStatus(status)
              : (status || t('ไม่ทราบ', 'Unknown'))
            const changeModel = resolveChangeModel(r)
            const approvals = Array.isArray(r.returnApprovals) ? r.returnApprovals : []
            const hasApproval = (role) => approvals.some((item) => item.role === role)
            const maintenanceDone = Boolean(r.maintenanceCompletedAt)
            const waitingFinal = maintenanceDone && !r.requesterFinalApproval
            const returnComplete = Boolean(r.returnDone || r.returnScanDone)
            return (
              <div
                key={r.request_id}
                data-request-card={r.request_id}
                className={`rounded-2xl shadow-sm border border-slate-200 overflow-hidden flex flex-col min-h-[300px] hover:shadow-md transition-all text-xs ${style.bg}`}
              >
                {/* Header */}
                <div className="p-4 border-b border-slate-50 bg-slate-50/30">
                  <div className="flex justify-between items-start mb-2">
                    <span className={`px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest shadow-md ${style.badge} text-white`}>
                      {statusLabel}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400 font-bold">{r.request_id}</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-slate-800 leading-tight break-words">
                    {requestType(r.type)}
                  </h3>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 leading-tight min-w-0">
                    <p className="text-lg font-extrabold text-slate-900 break-words">{lineLabel(r)}</p>
                  </div>
                </div>

                {/* Body */}
                <div className="p-4 flex-1 flex flex-col justify-start space-y-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-black uppercase tracking-wide ${
                      isModelSwap(r) ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                    }`}>
                      {isModelSwap(r) ? <ArrowRight className="h-3 w-3" /> : <Wrench className="h-3 w-3" />}
                      {requestType(isModelSwap(r) ? r.type : 'Breakdown')}
                    </span>
                    <span className="request-type-badge text-[10px] font-bold text-slate-400 uppercase">
                      {r.requestType ? requestType(r.requestType) : ''}
                    </span>
                  </div>

                  <div className={`p-3 rounded-xl border flex-1 min-h-[60px] shadow-inner transition-colors ${style.bg}`}>
                    <p className="text-slate-500 font-bold uppercase mb-1 tracking-tighter text-[11px]">{t('คำอธิบาย', 'Description')}</p>
                    {isBreakdown(r) && Array.isArray(r.breakdownItems) && r.breakdownItems.length > 0 ? (
                      <div className="space-y-1">
                        {r.breakdownItems.map((it, i) => (
                          <p key={i} className="text-sm text-slate-700 break-words">
                            {it.sn || '-'} · {it.symptom || '-'}
                          </p>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-slate-700 break-words whitespace-pre-wrap">
                        "{r.desc || '-'}"
                      </p>
                    )}
                    {isModelSwap(r) && changeModel ? (
                      <p className="mt-1 text-[10px] text-slate-500">
                        {r.currentModel || '-'} <ArrowRight className="inline h-3 w-3" /> {changeModel}
                      </p>
                    ) : null}
                  </div>

                  {status === 'Progress' ? (
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      <span className={`rounded-lg px-2 py-1 ${r.issueDone ? DONE_CHIP : PENDING_CHIP}`}>
                        {r.issueDone ? <CheckCircle2 className="mr-1 inline h-3 w-3" /> : null}
                        {t('จ่าย', 'Issue')} {Array.isArray(r.scannedIssue) ? r.scannedIssue.length : 0}
                      </span>
                    </div>
                  ) : status === 'Verify' ? (
                    <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                      <span className={`rounded-lg px-2 py-1 transition-colors ${returnComplete ? DONE_CHIP : PENDING_CHIP}`}>
                        {returnComplete ? <CheckCircle2 className="mr-1 inline h-3 w-3" /> : null}
                        {t('รับคืน', 'Return')} {Array.isArray(r.returnedItems) ? r.returnedItems.length : 0}
                      </span>
                      <span className={`rounded-lg px-2 py-1 transition-colors ${hasApproval('requester') ? DONE_CHIP : PENDING_CHIP}`}>
                        {hasApproval('requester') ? <CheckCircle2 className="mr-1 inline h-3 w-3" /> : null}
                        {t('ผู้ขอ', 'Requester')}
                      </span>
                      <span className={`rounded-lg px-2 py-1 transition-colors ${hasApproval('assignee') ? DONE_CHIP : PENDING_CHIP}`}>
                        {hasApproval('assignee') ? <CheckCircle2 className="mr-1 inline h-3 w-3" /> : null}
                        {t('ช่าง', 'Technician')}
                      </span>
                      {r.maintenancePending ? (
                        <span
                          className="rounded-lg bg-orange-100 px-2 py-1 text-orange-700"
                          title={t('รอ Maintenance แล้วผู้ขอต้อง Verify ปิดคำขอ', 'Waiting for maintenance and requester approve')}
                        >
                          <Wrench className="mr-1 inline h-3 w-3" />
                          {t('รอ Maintenance', 'Waiting for maintenance')}
                        </span>
                      ) : null}

                    </div>
                  ) : null}

                  <div className="flex justify-between items-center text-[11px]">
                    <div>
                      <p className="text-slate-400 font-bold uppercase text-[9px]">{t('ผู้ขอ', 'Requester')}</p>
                      <p className="font-semibold text-slate-700">{personLabel(r.requestInfo)}</p>
                    </div>
                    {r.acceptInfo ? (
                      <div>
                        <p className="text-slate-400 font-bold uppercase text-[9px]">{t('ช่างที่รับงาน', 'Technician')}</p>
                        <p className="font-semibold text-slate-700">
                          {personLabel(r.acceptInfo)}
                        </p>
                      </div>
                    ) : null}
                  </div>
                </div>

                {/* Footer buttons */}
                <div className="p-4 border-t border-slate-50 bg-slate-50/30 space-y-2">
                  <div className="flex">
                    <Button
                      size="sm"
                      variant="secondary"
                      className="h-9 w-full"
                      onClick={() => setDetail(r)}
                    >
                      <Info className="h-3.5 w-3.5" /> {t('รายละเอียด', 'Information')}
                    </Button>
                  </div>

                  <div className="flex gap-2">
                  {status === 'Waiting' || status === 'Hold' ? (
                    <>
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-9 flex-[3] border-red-200 text-red-600 hover:border-red-300 hover:bg-red-50 hover:text-red-700"
                        disabled={busy}
                        onClick={() => openActionModal(r, 'reject')}
                      >
                        {t('ปฏิเสธ', 'Reject')}
                      </Button>
                      <Button
                        size="sm"
                        variant={status === 'Hold' ? 'warning' : 'danger'}
                        className="h-9 flex-[7]"
                        disabled={busy}
                        onClick={() => openAcceptModal(r)}
                      >
                        {t('รับงาน', 'Accept')}
                      </Button>
                    </>
                  ) : null}

                  {status === 'Progress' ? (
                    <>
                      <Button
                        size="sm"
                        variant="warning"
                        className="h-9 flex-[3]"
                        disabled={busy}
                        onClick={() => openActionModal(r, 'hold')}
                      >
                        {t('พักงาน', 'Hold')}
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        className="h-9 flex-[7]"
                        disabled={busy}
                        icon={ScanLine}
                        onClick={() => { setScanPhase('issue'); setScanRequest(r) }}
                      >
                        {t('เสร็จงาน / สแกน', 'Complete / Scan')}
                      </Button>
                    </>
                  ) : null}

                  {status === 'Verify' ? (
                    r.maintenancePending ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        className="h-9 flex-1"
                        disabled
                        icon={Wrench}
                      >
                        {t('รอ Maintenance และผู้ขอ Verify', 'Waiting for maintenance & requester')}
                      </Button>
                    ) : waitingFinal ? (
                      <Button
                        size="sm"
                        variant="success"
                        className="h-9 flex-1"
                        disabled={busy}
                        icon={Undo2}
                        onClick={() => openFinalVerify(r)}
                      >
                        {t('Verify (ผู้ขอ)', 'Verify (requester)')}
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="success"
                        className="h-9 flex-1"
                        disabled={busy}
                        icon={Undo2}
                        onClick={() => { setScanPhase('return'); setScanRequest(r) }}
                      >
                        {t('Verify / ยืนยัน', 'Verify / Confirm')}
                      </Button>
                    )
                  ) : null}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Detail Modal (read-only) */}
      <Modal
        open={Boolean(detail)}
        onClose={closeDetail}
        size="xl"
        icon={ClipboardList}
        title={detail?.request_id || t('คำขอ', 'Request')}
        subtitle={detail ? `${requestType(detail.type)} · ${requestStatus(detail.status)}` : ''}
        tone={statusTone(detail?.status)}
      >
        {detail ? (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-3">
              <InfoRow label={t('Line', 'Line')}>{lineLabel(detail)}</InfoRow>
              <InfoRow label={t('Model', 'Model')}>
                <span className="font-mono text-[11px]">{detail.currentModel || '-'}</span>
              </InfoRow>
              <InfoRow label={t('รุ่นใหม่', 'New Model')}>
                <span className="font-mono text-[11px]">{resolveChangeModel(detail) || '-'}</span>
              </InfoRow>
              <InfoRow label={t('ประเภทคำขอ', 'Request type')}>{requestType(detail.type)}</InfoRow>
              {isModelSwap(detail) ? (
                <InfoRow label={t('เปลี่ยนรุ่น A → B', 'Model A → B')}>
                  <span className="font-mono text-[11px]">
                    {detail.currentModel || '-'} <ArrowRight className="inline h-3 w-3" /> {resolveChangeModel(detail) || '-'}
                  </span>
                </InfoRow>
              ) : null}
              <InfoRow label={t('ผู้ขอ', 'Requester')}>
                {personLabel(detail.requestInfo)} · {formatDateTime(detail.requestInfo?.date)}
              </InfoRow>
              <InfoRow label={t('รายละเอียด', 'Details')}>{detail.desc || '-'}</InfoRow>
            </div>

            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] font-black uppercase tracking-[0.12em] text-slate-500">
                {t('ผู้ดำเนินการ (Action users)', 'Action users')}
              </p>
              <div className="divide-y divide-slate-100">
                {ACTION_PEOPLE.map(({ key, label, dot }) => {
                  const person = detail[key]
                  return (
                    <div key={key} className="flex items-center gap-3 py-2">
                      <span className={`h-2 w-2 shrink-0 rounded-full ${person ? dot : 'bg-slate-200'}`} />
                      <p className="w-44 shrink-0 text-[10px] font-black uppercase tracking-wide text-slate-400">
                        {label}
                      </p>
                      <p className="min-w-0 flex-1 truncate text-[12px] font-semibold text-slate-700">
                        {personLabel(person)}
                        {person?.empId ? (
                          <span className="ml-1 font-mono text-[10px] font-bold text-slate-400">
                            ({person.empId})
                          </span>
                        ) : null}
                      </p>
                      <p className="shrink-0 text-[10px] font-medium text-slate-400">
                        {person?.date ? formatDateTime(person.date) : '-'}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>
            {(() => {
              const notes = (Array.isArray(detail.scanMatches) ? detail.scanMatches : [])
                .filter((match) => match.action === 'issue' && match.note)
              if (!notes.length && !detail.issueAction) return null
              return (
                <div className="space-y-2 rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
                  <p className="text-[11px] font-black uppercase tracking-[0.12em] text-blue-800">
                    {t('สิ่งที่ซ่อม / Action', 'Repair action')}
                  </p>
                  {notes.length ? notes.map((match, index) => (
                    <div
                      key={`${match.sn || 'sn'}-${index}`}
                      className="flex flex-wrap items-baseline gap-2 rounded-xl border border-blue-100 bg-white px-3 py-2 text-[11px]"
                    >
                      <span className="font-mono font-bold text-slate-800">{match.sn || '-'}</span>
                      <span className="text-slate-600">{match.note || '-'}</span>
                    </div>
                  )) : (
                    <p className="rounded-xl border border-blue-100 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700">
                      {detail.issueAction}
                    </p>
                  )}
                </div>
              )
            })()}
            {isBreakdown(detail) && Array.isArray(detail.breakdownItems) && detail.breakdownItems.length > 0 ? (
              <div className="space-y-2 rounded-2xl border border-orange-200 bg-orange-50/60 p-4">
                <p className="text-[11px] font-black text-orange-800">{requestType('Breakdown')} — {t('รายการ Fixture ที่เสีย', 'Broken fixture items')}</p>
                {detail.breakdownItems.map((it, i) => (
                  <div key={i} className="rounded-xl border border-orange-100 bg-white px-3 py-2 text-[11px]">
                    <span className="font-mono font-bold text-slate-800">{it.sn || '-'}</span>
                    <span className="ml-2 text-slate-500">{it.symptom || '-'}</span>
                  </div>
                ))}
              </div>
            ) : null}
            {isModelSwap(detail) ? (
              <PlanOverview
                compare={compare}
                planData={detailPlan}
                loading={compareLoading || detailPlanLoading}
                error={sm(compareError || detailPlanError)}
                t={t}
              />
            ) : null}
          </div>
        ) : null}
      </Modal>
      <Modal
        open={Boolean(acceptModal)}
        onClose={closeAcceptModal}
        size="xl"
        icon={ClipboardList}
        title={acceptModal?.request_id || t('คำขอ', 'Request')}
        subtitle={acceptModal ? `${requestType(acceptModal.type)} · ${requestStatus(acceptModal.status)}` : ''}
        tone={statusTone(acceptModal?.status)}
      >
        {acceptModal ? (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-3">
              <InfoRow label={t('Line', 'Line')}>{lineLabel(acceptModal)}</InfoRow>
              <InfoRow label={t('Model', 'Model')}>
                <span className="font-mono text-[11px]">{acceptModal.currentModel || '-'}</span>
              </InfoRow>
              <InfoRow label={t('รุ่นใหม่', 'New Model')}>
                <span className="font-mono text-[11px]">{acceptModelTo || '-'}</span>
              </InfoRow>
              <InfoRow label={t('ประเภทคำขอ', 'Request type')}>{requestType(acceptModal.type)}</InfoRow>
              {isModelSwap(acceptModal) ? (
                <InfoRow label={t('เปลี่ยนรุ่น A → B', 'Model A → B')}>
                  <span className="font-mono text-[11px]">
                    {acceptModal.currentModel || '-'} <ArrowRight className="inline h-3 w-3" /> {acceptModelTo || '-'}
                  </span>
                </InfoRow>
              ) : null}
              <InfoRow label={t('ผู้ขอ', 'Requester')}>
                {personLabel(acceptModal.requestInfo)} · {formatDateTime(acceptModal.requestInfo?.date)}
              </InfoRow>
              <InfoRow label={t('รายละเอียด', 'Details')}>{acceptModal.desc || '-'}</InfoRow>
            </div>

            {isBreakdown(acceptModal) && Array.isArray(acceptModal.breakdownItems) && acceptModal.breakdownItems.length > 0 ? (
              <div className="space-y-2 rounded-2xl border border-orange-200 bg-orange-50/60 p-4">
                <p className="text-[11px] font-black text-orange-800">{requestType('Breakdown')} — {t('รายการ Fixture ที่เสีย', 'Broken fixture items')}</p>
                {acceptModal.breakdownItems.map((it, i) => (
                  <div key={i} className="rounded-xl border border-orange-100 bg-white px-3 py-2 text-[11px]">
                    <span className="font-mono font-bold text-slate-800">{it.sn || '-'}</span>
                    <span className="ml-2 text-slate-500">{it.symptom || '-'}</span>
                  </div>
                ))}
              </div>
            ) : null}

            {isModelSwap(acceptModal) ? (
              <CompareBlock
                loading={compareLoading}
                error={sm(compareError)}
                compare={compare}
                phase="issue"
                t={t}
              />
            ) : null}

            <div className="space-y-2">
              <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">{t('Emp ID เพื่อยืนยันรับงาน', 'Emp ID to confirm acceptance')}</p>
              <Input
                value={acceptEmpId}
                onChange={(e) => setAcceptEmpId(e.target.value)}
                placeholder={t('Emp ID', 'Emp ID')}
              />
            </div>
            <div className="space-y-2">
              <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">{t('รหัสผ่านเพื่อยืนยันรับงาน', 'Password to confirm acceptance')}</p>
              <Input
                type="password"
                value={acceptPassword}
                onChange={(e) => setAcceptPassword(e.target.value)}
                placeholder={t('รหัสผ่าน', 'Password')}
              />
            </div>
            {acceptName ? (
              <p className="text-[11px] font-semibold text-emerald-600">{t('ยืนยันเป็น', 'Verified as')}: {acceptName}</p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={closeAcceptModal}>
                {t('ยกเลิก', 'Cancel')}
              </Button>
              <Button variant="danger" size="sm" disabled={acceptBusy} onClick={() => handleAccept(acceptModal)}>
                {acceptBusy ? t('กำลังรับงาน…', 'Accepting…') : t('ยืนยันรับงาน', 'Confirm acceptance')}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Action confirm modal (password required) */}
      <Modal
        open={Boolean(actionModal)}
        onClose={closeActionModal}
        size="sm"
        icon={ClipboardList}
        title={actionModal ? ACTION_META[actionModal.action]?.hint : ''}
        subtitle={actionModal?.request?.request_id || ''}
        tone={statusTone(actionModal?.request?.status)}
      >
        {actionModal ? (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <InfoRow label={t('Line', 'Line')}>{lineLabel(actionModal.request)}</InfoRow>
              <InfoRow label={t('ประเภทคำขอ', 'Request type')}>{requestType(actionModal.request?.type)}</InfoRow>
              <InfoRow label={t('สถานะ', 'Status')}>
                {actionModal.request?.status ? requestStatus(actionModal.request.status) : '-'} → {ACTION_META[actionModal.action]?.label}
              </InfoRow>
            </div>

            <div className="space-y-2">
              <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">{t('Emp ID เพื่อยืนยัน', 'Emp ID to confirm')}</p>
              <Input
                value={actionEmpId}
                onChange={(e) => setActionEmpId(e.target.value)}
                placeholder={t('Emp ID', 'Emp ID')}
              />
            </div>
            <div className="space-y-2">
              <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">{t('รหัสผ่านเพื่อยืนยัน', 'Password to confirm')}</p>
              <Input
                type="password"
                value={actionPassword}
                onChange={(e) => setActionPassword(e.target.value)}
                placeholder={t('รหัสผ่าน', 'Password')}
              />
            </div>
            {actionName ? (
              <p className="text-[11px] font-semibold text-emerald-600">{t('ยืนยันเป็น', 'Verified as')}: {actionName}</p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={closeActionModal}>
                {t('ยกเลิก', 'Cancel')}
              </Button>
              <Button
                variant={actionModal.action === 'hold' ? 'warning' : 'primary'}
                size="sm"
                disabled={actionBusy}
                onClick={confirmAction}
              >
                {actionBusy ? t('กำลังดำเนินการ…', 'Processing…') : t('ยืนยัน', 'Confirm')}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Final (requester) verify after Maintenance — Emp ID + password required */}
      <Modal
        open={Boolean(finalModal)}
        onClose={closeFinalVerify}
        size="sm"
        icon={Undo2}
        title={t('Verify ปิดงาน (ผู้ขอ)', 'Final verify (requester)')}
        subtitle={finalModal?.request_id || ''}
        tone="emerald"
      >
        {finalModal ? (
          <div className="space-y-4">
            <div className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
              <InfoRow label={t('Line', 'Line')}>{lineLabel(finalModal)}</InfoRow>
              <InfoRow label={t('ประเภทคำขอ', 'Request type')}>{requestType(finalModal.type)}</InfoRow>
              <InfoRow label={t('ผู้ขอ', 'Requester')}>{personLabel(finalModal.requestInfo)}</InfoRow>
            </div>

            <div className="space-y-2">
              <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">{t('Emp ID ผู้ขอ', 'Requester Emp ID')}</p>
              <Input
                value={finalEmpId}
                onChange={(event) => setFinalEmpId(event.target.value)}
                placeholder={t('Emp ID', 'Emp ID')}
              />
            </div>
            <div className="space-y-2">
              <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">{t('รหัสผ่าน', 'Password')}</p>
              <Input
                type="password"
                value={finalPass}
                onChange={(event) => setFinalPass(event.target.value)}
                placeholder={t('รหัสผ่าน', 'Password')}
              />
            </div>
            {finalName ? (
              <p className="text-[11px] font-semibold text-emerald-600">{t('ยืนยันเป็น', 'Verified as')}: {finalName}</p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={closeFinalVerify}>
                {t('ยกเลิก', 'Cancel')}
              </Button>
              <Button variant="success" size="sm" disabled={finalBusy} onClick={confirmFinalVerify}>
                {finalBusy ? t('กำลังปิดงาน…', 'Closing…') : t('ยืนยันปิดงาน', 'Confirm & close')}
              </Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <OrderScanModal
        open={Boolean(scanRequest)}
        request={scanRequest}
        user={user}
        phase={scanPhase}
        onClose={() => setScanRequest(null)}
        onDone={reloadRows}
        onVerify={handleVerify}
        onProgress={reloadRows}
      />
    </div>
  )
}