import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  PackagePlus,
  RotateCcw,
  ScanLine,
  Undo2,
  Wrench,
} from 'lucide-react'
import api from '../lib/api'
import Button from './ui/Button'
import Modal from './ui/Modal'
import { Input } from './ui/Field'
import { useToast } from './ui/Toast'
import { useLabels, useServerMessage } from '../lib/i18n'

const normKey = (value) => String(value || '').trim().toUpperCase()

const matchForItem = (item, matches) => matches.find((match) => {
  if (Number.isInteger(match.planIndex) && Number.isInteger(item.planIndex)) {
    return match.planIndex === item.planIndex
  }
  return match.action === item.action
    && (normKey(match.planSn) === normKey(item.sn) || normKey(match.sn) === normKey(item.sn))
})

const itemMatched = (item, matches) => Boolean(item.reused) || Boolean(matchForItem(item, matches))

const isModelSwap = (request) => /change\s*model/i.test(String(request?.type || ''))
const isBreakdown = (request) => /breakdown/i.test(String(request?.type || ''))

const resolveChangeModel = (request) => {
  if (request?.changeModel) return request.changeModel
  const desc = String(request?.desc || '')
  const index = desc.indexOf('→')
  return index >= 0 ? desc.slice(index + 1).trim() : ''
}

const MatchList = ({ title, icon: Icon, items, matches, emptyText, t }) => {
  const matchedCount = items.filter((item) => itemMatched(item, matches)).length
  const allGreen = items.length > 0 && matchedCount === items.length

  return (
    <div className={`min-w-0 overflow-hidden rounded-2xl border ${allGreen ? 'border-emerald-200 bg-emerald-50/40' : 'border-red-200 bg-red-50/40'}`}>
      <div className="flex items-center justify-between gap-2 border-b border-white/70 px-3 py-2">
        <p className={`flex items-center gap-1.5 text-[11px] font-black ${allGreen ? 'text-emerald-700' : 'text-red-700'}`}>
          <Icon className="h-3.5 w-3.5" strokeWidth={2.4} />
          {title}
        </p>
        <span className="rounded-lg bg-white/90 px-2 py-0.5 text-[10px] font-black text-slate-600">
          {matchedCount}/{items.length}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="px-3 py-3 text-[11px] font-medium text-slate-400">{emptyText}</p>
      ) : (
        <div className="max-h-56 overflow-auto bg-white/85">
          <table className="w-full border-collapse text-left">
            <tbody>
              {items.map((item, index) => {
                const matched = itemMatched(item, matches)
                const match = matchForItem(item, matches)
                const scannedSn = match?.sn && normKey(match.sn) !== normKey(item.sn) ? match.sn : ''
                return (
                  <tr
                    key={`${item.action}-${item.sn}-${index}`}
                    className={`border-b border-slate-100 last:border-0 ${matched ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}
                  >
                    <td className="w-8 px-2 py-1.5 text-center">
                      {matched
                        ? <CheckCircle2 className="mx-auto h-3.5 w-3.5 text-emerald-600" />
                        : <span className="mx-auto block h-2 w-2 rounded-full bg-red-500" />}
                    </td>
                    <td className="w-8 px-1 py-1.5 text-[10px] font-bold opacity-60">{index + 1}</td>
                    <td className="whitespace-nowrap px-1 py-1.5 font-mono text-[11px] font-bold">
                      {item.sn}
                      {item.reused ? (
                        <span className="mt-0.5 block font-sans text-[9px] font-bold text-emerald-600">
                          {t('จ่ายตัวเดิมแล้ว (In Use) — ไม่ต้องคืน', 'Reused from issue (In Use) — no return needed')}
                        </span>
                      ) : scannedSn ? (
                        <span className="mt-0.5 block font-sans text-[9px] font-bold opacity-70">
                          {t('สแกน', 'scanned')}: {scannedSn}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-2 py-1.5 text-[10px] font-semibold opacity-70">{item.position || '-'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

export default function OrderScanModal({ open, request, user, phase = 'issue', onClose, onDone, onVerify, onProgress }) {
  const toast = useToast()
  const { t, requestType } = useLabels()
  const sm = useServerMessage()
  const snRef = useRef(null)
  const isReturn = phase === 'return'
  const action = isReturn ? 'return' : 'issue'
  const [current, setCurrent] = useState(request)
  const [plan, setPlan] = useState([])
  const [planLoading, setPlanLoading] = useState(false)
  const [sn, setSn] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [error, setError] = useState('')
  const [lastResult, setLastResult] = useState(null)
  // Two-person sign-off credentials (verify/return phase only).
  const [reqEmpId, setReqEmpId] = useState('')
  const [reqPass, setReqPass] = useState('')
  const [techEmpId, setTechEmpId] = useState('')
  const [techPass, setTechPass] = useState('')
  const [wantsMaintenance, setWantsMaintenance] = useState(false)
  const [signingRole, setSigningRole] = useState('')
  const [signerError, setSignerError] = useState('')

  useEffect(() => {
    if (!open || !request) return
    setCurrent(request)
    setSn('')
    setError('')
    setLastResult(null)
    setResetting(false)
    setPlan([])
    setReqEmpId(request?.requestInfo?.empId || '')
    setReqPass('')
    setTechEmpId(request?.acceptInfo?.empId || request?.issueInfo?.empId || '')
    setTechPass('')
    setWantsMaintenance(false)
    setSigningRole('')
    setSignerError('')
  }, [open, request, phase])

  useEffect(() => {
    if (!open || sn || busy || resetting) return undefined
    const frame = window.requestAnimationFrame(() => {
      snRef.current?.focus({ preventScroll: true })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [open, sn, busy, resetting])

  useEffect(() => {
    if (!open || !request) return undefined
    setReason('')
    let cancelled = false
    setPlanLoading(true)
    api.scanPlan(request.request_id)
      .then((data) => {
        if (cancelled) return
        /* Keep the original plan index (server uses it for duplicate bases),
         * but show/collect the active phase only. */
        setPlan((data.plan || [])
          .map((item, index) => ({ ...item, planIndex: index }))
          .filter((item) => item.action === action))
        setCurrent((prev) => ({
          ...prev,
          scanMatches: (data.matches || []).filter((match) => match.action === action),
        }))
      })
      .catch(() => { if (!cancelled) setPlan([]) })
      .finally(() => { if (!cancelled) setPlanLoading(false) })
    return () => { cancelled = true }
  }, [open, request, action])

  const matches = useMemo(
    () => (current?.scanMatches || []).filter((match) => match.action === action),
    [current, action],
  )
  const hasFallback = plan.some((item) => item.fallback)
  // Reused (same-unit) returns stay In Use, so there is nothing to send to
  // Maintenance in that case — the option is disabled to avoid a dead-end.
  const hasReturnableItem = plan.some((item) => !item.reused)

  useEffect(() => {
    if (!hasReturnableItem) setWantsMaintenance(false)
  }, [hasReturnableItem])

  const isMatched = (item) => itemMatched(item, matches)
  const matchedCount = plan.length > 0
    ? plan.filter(isMatched).length
    : matches.length
  const total = plan.length || matches.length
  const allMatched = plan.length > 0 ? matchedCount === plan.length : matches.length > 0
  const returnComplete = Boolean(current?.returnDone || current?.returnScanDone || allMatched)

  const actor = String(user?.userId || user?.empId || '').toLowerCase()
  const requestorId = String(current?.requestInfo?.empId || '').toLowerCase()
  const isRequester = Boolean(requestorId && requestorId === actor)
  // Anyone can scan/confirm — Verify proves identity via the Emp ID + password
  // pair entered for each signer instead of a logged-in session.
  const canScan = true
  const canConfirm = true

  const approvals = current?.returnApprovals || []
  const hasApproval = (role) => approvals.some((item) => item.role === role)

  const scan = async () => {
    const value = sn.trim().toUpperCase()
    if (!canScan) {
      setError(t('เฉพาะช่างที่รับงานนี้เท่านั้นที่สแกนได้', 'Only the assigned technician can scan this job'))
      return
    }
    if (!value) {
      setError(t('กรุณาสแกน Serial Number', 'Please scan a serial number'))
      return
    }
    if (!isReturn && !reason.trim()) {
      setError(t('กรุณากรอก Action — ระบุว่าซ่อม / เปลี่ยนอะไรก่อนสแกนจ่าย', 'Please enter the Action — what was repaired/changed — before scanning'))
      return
    }
    // Clear on every Enter so the next scan can be typed immediately.
    setSn('')
    setBusy(true)
    setError('')
    setLastResult(null)
    try {
      const data = await api.scanRequest(current.request_id, value, user, action, reason)
      setCurrent(data.request)
      setLastResult({ sn: value, message: data.message })
      toast.success(sm(data.message))
      onProgress?.()
    } catch (err) {
      setError(sm(err.message))
    } finally {
      setBusy(false)
    }
  }

  const reset = async () => {
    if (!canScan || matches.length === 0) {
      setError(t('ยังไม่มีรายการสแกนที่ต้องรีเซ็ต', 'There are no scans to reset'))
      return
    }
    setResetting(true)
    setError('')
    setLastResult(null)
    try {
      const data = await api.resetScan(current.request_id, user, action)
      setCurrent(data.request)
      setSn('')
      toast.success(sm(data.message))
    } catch (err) {
      setError(sm(err.message))
    } finally {
      setResetting(false)
    }
  }

  const confirm = async () => {
    if (isReturn || !canConfirm || !allMatched) return
    if (!reason.trim()) {
      setError(t('กรุณากรอก Action — ระบุว่าซ่อม / เปลี่ยนอะไรก่อนยืนยัน', 'Please enter the Action — what was repaired/changed — before confirming'))
      return
    }
    setConfirming(true)
    setError('')
    try {
      const data = await api.confirmScan(current.request_id, user, reason)
      toast.success(sm(data.message))
      onDone?.()
      onClose?.()
    } catch (err) {
      setError(sm(err.message))
    } finally {
      setConfirming(false)
    }
  }

  // One signer per section: requester and technician each confirm with their own
  // Emp ID + password. A successful section turns green without closing the
  // modal; the order is Done only after the return scan and both approvals.
  const confirmSigner = async (role) => {
    if (!isReturn || !allMatched || hasApproval(role) || signingRole) return
    const empId = (role === 'requester' ? reqEmpId : techEmpId).trim()
    const pass = role === 'requester' ? reqPass : techPass
    if (!empId || !pass) {
      setSignerError(t('กรุณากรอก Emp ID และรหัสผ่าน', 'Please enter Emp ID and password'))
      return
    }

    setSigningRole(role)
    setSignerError('')
    try {
      const payload = await onVerify?.(current, {
        role,
        empId,
        pass,
        maintenance: wantsMaintenance,
      })
      if (payload === false) return
      if (payload?.request) setCurrent(payload.request)
      if (role === 'requester') setReqPass('')
      else setTechPass('')
      toast.success(sm(payload?.message || t('ยืนยันสำเร็จ', 'Confirmed')))
      onDone?.()
      // Both signatures are in: either the job is Done, or it moves on to
      // Maintenance. Either way there is nothing left to sign in this modal.
      if (payload?.request?.status === 'Done' || payload?.maintenancePending) onClose?.()
    } catch (err) {
      setSignerError(sm(err.message))
    } finally {
      setSigningRole('')
    }
  }

  const actorLabel = personLabel(current?.acceptInfo || current?.issueInfo)

  const footerText = () => {
    if (planLoading) return t('กำลังคำนวณรายการ Fixture…', 'Calculating fixture list…')
    if (!allMatched) {
      return isReturn
        ? t(`รอสแกนคืนให้ครบ — ตรงแล้ว ${matchedCount}/${total}`, `Waiting for return scans — ${matchedCount}/${total} matched`)
        : t(`สแกนตรงแล้ว ${matchedCount}/${total}`, `Matched ${matchedCount}/${total}`)
    }
    if (!isReturn) {
      return t('✅ ตรงครบ — กดตกลงเพื่ออัปเดตสถานะ', '✅ All matched — press Confirm to update statuses')
    }
    const waiting = !hasApproval('requester')
      ? t('ผู้ขอ', 'requester')
      : !hasApproval('assignee')
        ? t('ช่าง', 'technician')
        : ''
    return waiting
      ? t(`สแกนคืนครบแล้ว — รอ ${waiting} กดยืนยันในช่องของตน`, `Returns complete — waiting for the ${waiting} to confirm`)
      : t('ยืนยันครบทั้ง 2 คนแล้ว', 'Both people have confirmed')
  }

  return (
    <Modal
      open={open && Boolean(current)}
      onClose={() => onClose?.()}
      title={isReturn
        ? t('Verify · สแกน Fixture คืน', 'Verify · Scan returned fixtures')
        : t('Complete · สแกน Fixture', 'Complete · Scan fixtures')}
      subtitle={current
        ? `${current.request_id} · ${current.line || '-'} · ${t('ช่าง', 'Technician')} ${actorLabel}`
        : ''}
      icon={isReturn ? Undo2 : ScanLine}
      tone={isReturn ? 'emerald' : 'blue'}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-semibold text-slate-500">{footerText()}</div>
          {isReturn ? (
            <Button variant="secondary" size="sm" onClick={onClose} disabled={confirming || Boolean(signingRole)}>
              {t('ปิด', 'Close')}
            </Button>
          ) : (
            <Button
              variant="success"
              size="sm"
              onClick={confirm}
              disabled={!canConfirm || !allMatched || planLoading || confirming || resetting}
            >
              {confirming ? t('กำลังอัปเดต…', 'Updating…') : t('ตกลง', 'Confirm')}
            </Button>
          )}
        </div>
      }
    >
      {current ? (
        <div className="space-y-4">
          {/* Job summary */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-black uppercase tracking-wide ${
                isModelSwap(current) ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
              }`}>
                {isModelSwap(current) ? <ArrowRight className="h-3 w-3" /> : <Wrench className="h-3 w-3" />}
                {requestType(current.type)}
              </span>
              <span className="text-[11px] font-bold text-slate-500">Line {current.line || '-'}</span>
              {isModelSwap(current) && current.currentModel ? (
                <span className="font-mono text-[10px] font-bold text-slate-500">
                  {current.currentModel} <ArrowRight className="inline h-3 w-3" /> {resolveChangeModel(current) || '-'}
                </span>
              ) : null}
            </div>
            {current.desc ? <p className="mt-2 text-[11px] text-slate-600">“{current.desc}”</p> : null}
          </div>

          {isBreakdown(current) ? (
            <p className={`rounded-xl border px-3 py-2 text-[11px] font-semibold ${
              isReturn
                ? 'border-orange-200 bg-orange-50 text-orange-700'
                : 'border-blue-200 bg-blue-50 text-blue-700'
            }`}
            >
              {isReturn
                ? t('กฎ Breakdown (รับคืน): สแกนเฉพาะ SN ตัวเสียที่ยังไม่ได้จ่ายกลับเข้าไลน์ — ตัวที่จ่ายตัวเดิมแล้วจะขึ้นเขียวและไม่ต้องคืน', 'Breakdown rule (return): scan only the broken SN that was not re-issued — reused originals turn green and need no return')
                : t('กฎ Breakdown (จ่าย): จ่ายให้ครบตามจำนวนในคำขอ โดยใช้ตัวเดิมที่ซ่อมเสร็จหรือสแปร์ base เดียวกัน (ต้องอยู่ In Stock)', 'Breakdown rule (issue): issue one unit per requested fixture — either the repaired original or a same-base spare (In Stock)')}
            </p>
          ) : null}

          {hasFallback ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-700">
              {t('Compare ไม่พบรายการ — ระบบใช้รุ่นปลายทางเป็นรายการจ่าย และคืน fixture ของรุ่นเดิมทั้งหมด', 'Compare returned no items — issuing the target model and returning every fixture of the current model')}
            </p>
          ) : null}

          {isReturn ? (
            <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="text-[12px] font-black">fixture room must return only</p>
                <p className="mt-0.5 text-[11px] font-semibold text-amber-700">
                  {t('กรุณาคืน Fixture และสแกนคืนเฉพาะที่ Fixture Room เท่านั้น', 'Please return fixtures and scan returns at the Fixture Room only')}
                </p>
              </div>
            </div>
          ) : null}

          {!canScan ? (
            <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50/60 p-4">
              <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
              <div>
                <p className="text-[12px] font-black text-blue-800">
                  {isReturn
                    ? isRequester
                      ? t('เฉพาะช่างที่รับงานนี้เท่านั้นที่สแกนคืนได้ — คุณยืนยันได้เมื่อสแกนครบ', 'Only the assigned technician can scan returns — you can confirm once the scan is complete')
                      : t('เฉพาะผู้ขอหรือช่างที่รับงานเท่านั้นที่ยืนยันได้', 'Only the requester or assignee can confirm')
                    : t('เฉพาะช่างที่รับงานนี้เท่านั้นที่สแกนได้', 'Only the assigned technician can scan this job')}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-blue-600">
                  {t('ช่างที่รับงาน:', 'Assigned technician:')} {actorLabel}
                </p>
              </div>
            </div>
          ) : (
            <div className={`space-y-2 rounded-2xl border p-3 ${isReturn ? 'border-emerald-200 bg-emerald-50/40' : 'border-blue-200 bg-blue-50/40'}`}>
              <p className={`text-[10px] font-black uppercase tracking-[0.14em] ${isReturn ? 'text-emerald-600' : 'text-blue-600'}`}>
                {isReturn
                  ? isBreakdown(current)
                    ? t('Breakdown — สแกน SN ตัวเสียที่ระบุในคำขอเท่านั้น (SN เต็ม)', 'Breakdown — scan only the broken SN listed in this request (full SN)')
                    : t('สแกน Serial Number ที่มีอยู่ในระบบ (ต้องเป็น SN เต็ม) — เฉพาะรายการที่ต้องคืน (ช่างที่รับงานเท่านั้น)', 'Scan a registered serial number (full SN) — return items only (assigned technician only)')
                  : isBreakdown(current)
                    ? t('Breakdown — สแกนตัวเดิมที่ซ่อมเสร็จหรือสแปร์ base เดียวกัน (ต้องอยู่ In Stock) ให้ครบตามจำนวนในคำขอ', 'Breakdown — scan the repaired original or any In Stock spare with the same base until the requested quantity is complete')
                    : t('สแกน Serial Number ที่มีอยู่ในระบบ (ต้องเป็น SN เต็ม ไม่ใช่แค่ base) — เฉพาะรายการที่ต้องจ่าย', 'Scan a registered serial number (full SN, not just the base) — issue items only')}
              </p>
              <div className="flex gap-2">
                <Input
                  ref={snRef}
                  className={`font-mono ${isReturn ? 'border-emerald-300 bg-emerald-50/60 focus:border-emerald-500 focus:bg-white focus:ring-emerald-500/10' : ''}`}
                  value={sn}
                  onChange={(event) => setSn(event.target.value)}
                  onKeyDown={(event) => { if (event.key === 'Enter' && !busy) scan() }}
                  placeholder={t('สแกน / พิมพ์ Serial Number แล้วกด Enter', 'Scan / type the serial number then press Enter')}
                  autoFocus
                />
                <Button size="sm" variant={isReturn ? 'success' : 'primary'} onClick={scan} disabled={busy || resetting}>
                  {busy ? '…' : t('สแกน', 'Scan')}
                </Button>
              </div>

              {error ? (
                <p className="flex items-center gap-1.5 rounded-xl bg-red-50 px-2 py-1.5 text-[11px] font-semibold text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {error}
                </p>
              ) : null}
              {lastResult ? (
                <p className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {lastResult.sn} — {sm(lastResult.message)}
                </p>
              ) : null}
            </div>
          )}

          {/* Expected fixtures: red until scanned & matched, then green */}
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">
              {isReturn ? t('รายการที่ต้องคืน', 'Return list') : t('รายการที่ต้องจ่าย', 'Issue list')}
            </p>
            <Button
              size="sm"
              variant="secondary"
              icon={RotateCcw}
              onClick={reset}
              disabled={!canScan || !matches.length || busy || resetting || planLoading || confirming}
              title={t('รีเซ็ตรายการสแกนที่บันทึกไว้ทั้งหมด', 'Reset all recorded scans')}
            >
              {resetting ? '…' : t('รีเซ็ตลิสต์', 'Reset lists')}
            </Button>
          </div>
          {planLoading ? (
            <p className="py-6 text-center text-[11px] font-semibold text-slate-400">
              {t('กำลังคำนวณรายการ Fixture…', 'Calculating fixture list…')}
            </p>
          ) : plan.length > 0 ? (
            <MatchList
              title={isReturn ? t('ต้องคืน', 'Must return') : t('ต้องเตรียม / เบิกใหม่', 'Prepare / Issue new')}
              icon={isReturn ? Undo2 : PackagePlus}
              items={plan}
              matches={matches}
              emptyText={t('ไม่มีรายการ', 'No items')}
              t={t}
            />
          ) : (
            <MatchList
              title={isReturn ? t('คืน / รับเข้า Stock', 'Return / back to stock') : t('จ่าย / ใช้ที่ไลน์', 'Issue / used on line')}
              icon={isReturn ? Undo2 : PackagePlus}
              items={matches.map((match) => ({
                sn: match.sn,
                position: match.position || '',
                action,
                planIndex: match.planIndex,
              }))}
              matches={matches}
              emptyText={t('ยังไม่มีรายการสแกน', 'No scans yet')}
              t={t}
            />
          )}

          {!isReturn ? (
            <div className="space-y-1">
              <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">
                {t('Action', 'Action')} <span className="text-rose-500">*</span>
              </p>
              <textarea
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                rows={3}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={t('ระบุว่าซ่อม / เปลี่ยนอะไร (จำเป็นก่อนสแกนจ่าย)', 'What was repaired/changed (required before issuing)')}
              />
            </div>
          ) : null}

          {isReturn ? (
            <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[10px] font-black uppercase tracking-[0.14em] text-emerald-700">
                  {t('ปิดงาน 3 ขั้นตอน — สแกนคืน + ผู้ขอ + ช่าง', 'Three-step close — return scan + requester + technician')}
                </p>
                <p className={`text-[10px] font-bold ${allMatched ? 'text-emerald-700' : 'text-orange-600'}`}>
                  {allMatched
                    ? t('ขั้นที่ 1 ครบแล้ว', 'Step 1 complete')
                    : t('สแกนคืนให้ครบก่อนยืนยัน', 'Finish the return scan first')}
                </p>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  {
                    done: returnComplete,
                    title: t('1. รับคืน Fixture', '1. Return fixtures'),
                    caption: `${matchedCount}/${total}`,
                  },
                  {
                    done: hasApproval('requester'),
                    title: t('2. ผู้ขอยืนยัน', '2. Requester confirm'),
                    caption: personLabel(current?.requestInfo),
                  },
                  {
                    done: hasApproval('assignee'),
                    title: t('3. ช่างยืนยัน', '3. Technician confirm'),
                    caption: personLabel(current?.acceptInfo || current?.issueInfo),
                  },
                ].map((step) => (
                  <div
                    key={step.title}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 transition-colors ${
                      step.done
                        ? 'border-emerald-300 bg-emerald-100/70'
                        : 'border-slate-200 bg-white/80'
                    }`}
                  >
                    {step.done
                      ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                      : <Clock3 className="h-4 w-4 shrink-0 text-slate-400" />}
                    <div className="min-w-0">
                      <p className={`text-[10px] font-black ${step.done ? 'text-emerald-700' : 'text-slate-600'}`}>{step.title}</p>
                      <p className="truncate text-[9px] font-semibold text-slate-400">{step.caption}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className={`flex flex-col gap-2 rounded-xl border p-3 transition-colors ${
                  hasApproval('requester')
                    ? 'border-emerald-300 bg-emerald-50'
                    : 'border-slate-200 bg-white'
                }`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className={`text-[10px] font-black uppercase tracking-[0.14em] ${
                        hasApproval('requester') ? 'text-emerald-700' : 'text-slate-600'
                      }`}>
                        {t('ผู้ขอ (Requester)', 'Requester')}
                      </p>
                      <p className="truncate text-[10px] font-semibold text-slate-400">{personLabel(current?.requestInfo)}</p>
                    </div>
                    {hasApproval('requester')
                      ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      : <Clock3 className="h-5 w-5 shrink-0 text-slate-300" />}
                  </div>

                  {hasApproval('requester') ? (
                    <p className="rounded-lg bg-white/70 px-2 py-1.5 text-[11px] font-bold text-emerald-700">
                      {t('ยืนยันแล้ว', 'Confirmed')}
                    </p>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-500">{t('Emp ID', 'Emp ID')}</p>
                        <Input
                          value={reqEmpId}
                          onChange={(event) => setReqEmpId(event.target.value)}
                          placeholder={t('Emp ID ผู้ขอ', 'Requester Emp ID')}
                          disabled={Boolean(signingRole)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-500">{t('รหัสผ่าน', 'Password')}</p>
                        <Input
                          type="password"
                          value={reqPass}
                          onChange={(event) => setReqPass(event.target.value)}
                          placeholder={t('รหัสผ่าน', 'Password')}
                          disabled={Boolean(signingRole)}
                        />
                      </div>
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => confirmSigner('requester')}
                        disabled={!allMatched || planLoading || Boolean(signingRole)}
                      >
                        {signingRole === 'requester' ? t('กำลังยืนยัน…', 'Confirming…') : t('ยืนยันผู้ขอ', 'Confirm requester')}
                      </Button>
                    </>
                  )}
                </div>

                <div className={`flex flex-col gap-2 rounded-xl border p-3 transition-colors ${
                  hasApproval('assignee')
                    ? 'border-emerald-300 bg-emerald-50'
                    : 'border-slate-200 bg-white'
                }`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className={`text-[10px] font-black uppercase tracking-[0.14em] ${
                        hasApproval('assignee') ? 'text-emerald-700' : 'text-slate-600'
                      }`}>
                        {t('ช่าง (Technician)', 'Technician')}
                      </p>
                      <p className="truncate text-[10px] font-semibold text-slate-400">{personLabel(current?.acceptInfo || current?.issueInfo)}</p>
                    </div>
                    {hasApproval('assignee')
                      ? <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                      : <Clock3 className="h-5 w-5 shrink-0 text-slate-300" />}
                  </div>

                  {hasApproval('assignee') ? (
                    <p className="rounded-lg bg-white/70 px-2 py-1.5 text-[11px] font-bold text-emerald-700">
                      {t('ยืนยันแล้ว', 'Confirmed')}
                    </p>
                  ) : (
                    <>
                      <div className="space-y-1.5">
                        <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-500">{t('Emp ID', 'Emp ID')}</p>
                        <Input
                          value={techEmpId}
                          onChange={(event) => setTechEmpId(event.target.value)}
                          placeholder={t('Emp ID ช่าง', 'Technician Emp ID')}
                          disabled={Boolean(signingRole)}
                        />
                      </div>
                      <div className="space-y-1.5">
                        <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-500">{t('รหัสผ่าน', 'Password')}</p>
                        <Input
                          type="password"
                          value={techPass}
                          onChange={(event) => setTechPass(event.target.value)}
                          placeholder={t('รหัสผ่าน', 'Password')}
                          disabled={Boolean(signingRole)}
                        />
                      </div>
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => confirmSigner('assignee')}
                        disabled={!allMatched || planLoading || Boolean(signingRole)}
                      >
                        {signingRole === 'assignee' ? t('กำลังยืนยัน…', 'Confirming…') : t('ยืนยันช่าง', 'Confirm technician')}
                      </Button>
                    </>
                  )}
                </div>
              </div>

              {signerError ? (
                <p className="flex items-center gap-1.5 rounded-xl bg-red-50 px-2 py-1.5 text-[11px] font-semibold text-red-600">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" /> {signerError}
                </p>
              ) : null}

              <label className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] font-semibold ${
                hasReturnableItem
                  ? 'border-orange-200 bg-white text-slate-700'
                  : 'border-slate-200 bg-slate-50 text-slate-400'
              }`}>
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4"
                  checked={wantsMaintenance && hasReturnableItem}
                  disabled={!hasReturnableItem || Boolean(signingRole)}
                  onChange={(event) => setWantsMaintenance(event.target.checked)}
                />
                <span>
                  {t('ส่ง Fixture ที่รับคืนเข้าซ่อมบำรุง (Maintenance)', 'Send returned fixtures to Maintenance')}
                  <span className="block text-[10px] font-medium text-slate-400">
                    {hasReturnableItem
                      ? t('ถ้าเลือก งานจะยังไม่ปิดจนกว่าจะ Verify Maintenance เสร็จและผู้ขอยืนยันอีกครั้ง', 'If ticked, the order stays open until Maintenance is verified and the requester signs again')
                      : t('ไม่มี Fixture ที่ต้องส่งซ่อม (จ่ายตัวเดิมแล้ว) — ติ๊กไม่ได้ และงานจะปิดทันที', 'No fixture to send to Maintenance (same unit reused) — cannot tick, the order closes right away')}
                  </span>
                </span>
              </label>
            </div>
          ) : null}
        </div>
      ) : null}
    </Modal>
  )
}

const personLabel = (person) => {
  if (!person) return '-'
  const name = [person.name, person.lastname || person.lastName].filter(Boolean).join(' ').trim()
  return name || person.empId || '-'
}
