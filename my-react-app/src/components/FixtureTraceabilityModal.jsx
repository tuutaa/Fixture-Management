import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity,
  Boxes,
  CalendarClock,
  ClipboardList,
  FileText,
  History as HistoryIcon,
  Info,
  MapPin,
  PackageCheck,
  PencilLine,
  RotateCcw,
  TriangleAlert,
  Wrench,
} from 'lucide-react'
import api from '../lib/api'
import { fixtureTone, processTypeLabel } from '../lib/constants'
import { Card, EmptyState, ErrorState, InfoRow, SectionHeader, Spinner } from './ui/Card'
import Modal from './ui/Modal'
import Tabs from './ui/Tabs'
import Button from './ui/Button'
import { cn, formatDate, formatDateTime } from '../lib/format'
import { useLabels, useServerMessage } from '../lib/i18n'

const personName = (person) => {
  if (!person) return '-'
  const name = [person.name, person.lastname || person.lastName].filter(Boolean).join(' ').trim()
  return name || person.empId || person.userId || '-'
}

const personMeta = (person) => {
  if (!person) return ''
  return [person.empId || person.userId, person.date ? formatDate(person.date) : ''].filter(Boolean).join(' · ')
}

const actionLabel = (action, t) => {
  const labels = {
    Register: t('ลงทะเบียน', 'Register'),
    Edit: t('แก้ไขข้อมูล', 'Edit'),
    Delete: t('ลบ Fixture', 'Delete fixture'),
    Request: t('สร้างใบงาน', 'Request created'),
    Accept: t('รับงาน', 'Accepted'),
    'Accept (Breakdown)': t('รับงานแจ้งเสีย', 'Breakdown accepted'),
    Hold: t('พักงาน', 'On hold'),
    Reject: t('ปฏิเสธใบงาน', 'Rejected'),
    Complete: t('เสร็จใบงาน', 'Completed'),
    'Issue (Scan)': t('จ่ายออก (สแกน)', 'Issued (scan)'),
    Issue: t('จ่ายออก', 'Issued'),
    'Issue Spare': t('จ่ายตัวสำรอง', 'Spare issued'),
    Breakdown: t('แจ้งเสีย', 'Breakdown'),
    Maintenance: t('ส่งซ่อม', 'Sent to maintenance'),
    'Maintenance Pending': t('รอซ่อม', 'Maintenance pending'),
    'Maintenance Done': t('ซ่อมเสร็จ', 'Maintenance done'),
    'Return (Verify)': t('รับคืน (Verify)', 'Returned (verify)'),
    Return: t('รับคืน', 'Returned'),
    Verify: t('Verify ใบงาน', 'Order verify'),
    'Verify (Requester)': t('ผู้ขอ Verify ปิดงาน', 'Requester verified'),
    'PM Due': t('ครบกำหนด PM', 'PM due'),
    'Plan PM': t('วางแผน PM', 'PM planned'),
    'Start PM': t('เริ่มทำ PM', 'PM started'),
    'PM Approve': t('อนุมัติ PM', 'PM approved'),
    'PM Reject': t('ปฏิเสธ PM', 'PM rejected'),
    'PM OK': t('PM ผ่าน (OK)', 'PM OK'),
    'PM NG': t('PM ไม่ผ่าน (NG)', 'PM NG'),
    '4M Document': t('เอกสาร 4M', '4M document'),
    '4M Approval Request': t('ขออนุมัติ 4M', '4M approval requested'),
    '4M Approve': t('อนุมัติ 4M', '4M approved'),
    '4M Assign': t('มอบหมาย 4M', '4M assigned'),
    Order: t('ดำเนินการ Order', 'Order action'),
  }
  return labels[action] || action || '-'
}

const CATEGORY_META = {
  movement: { th: 'จ่าย / คืน', en: 'Movement', cls: 'bg-blue-50 text-blue-700 ring-blue-600/10', dot: 'bg-blue-500', Icon: PackageCheck },
  repair: { th: 'เสีย / ซ่อม', en: 'Breakdown / Repair', cls: 'bg-orange-50 text-orange-700 ring-orange-600/10', dot: 'bg-orange-500', Icon: Wrench },
  pm: { th: 'PM / 4M', en: 'PM / 4M', cls: 'bg-purple-50 text-purple-700 ring-purple-600/10', dot: 'bg-purple-500', Icon: CalendarClock },
  admin: { th: 'แก้ไขข้อมูล', en: 'Data change', cls: 'bg-slate-100 text-slate-600 ring-slate-500/10', dot: 'bg-slate-400', Icon: PencilLine },
  order: { th: 'ใบงาน', en: 'Order', cls: 'bg-slate-100 text-slate-600 ring-slate-500/10', dot: 'bg-slate-400', Icon: ClipboardList },
}

const roleMeta = (role, t) => {
  const map = {
    broken: [t('ตัวเสีย', 'Broken unit'), 'bg-red-50 text-red-700 ring-red-600/10'],
    issued: [t('ตัวที่จ่ายออก', 'Issued'), 'bg-blue-50 text-blue-700 ring-blue-600/10'],
    spareIssued: [t('ตัวสำรองที่จ่ายแทน', 'Spare issued'), 'bg-emerald-50 text-emerald-700 ring-emerald-600/10'],
    replacedBy: [t('ถูกจ่ายแทนโดยตัวอื่น', 'Replaced by another unit'), 'bg-amber-50 text-amber-700 ring-amber-600/10'],
    returned: [t('ตัวที่คืนแล้ว', 'Returned'), 'bg-emerald-50 text-emerald-700 ring-emerald-600/10'],
    maintenance: [t('อยู่ในงานซ่อม', 'In maintenance'), 'bg-purple-50 text-purple-700 ring-purple-600/10'],
    planned: [t('ตามแผนใบงาน', 'Planned'), 'bg-slate-100 text-slate-600 ring-slate-500/10'],
  }
  return map[role] || [role, 'bg-slate-100 text-slate-600 ring-slate-500/10']
}

function StatusBadge({ status, label }) {
  const tone = fixtureTone(status)
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset', tone.chip)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', tone.dot)} />
      {label}
    </span>
  )
}

function InfoGroup({ title, icon: Icon, children }) {
  return (
    <Card className="p-4">
      <SectionHeader title={title} icon={Icon} className="mb-1" />
      <div className="divide-y divide-slate-100">{children}</div>
    </Card>
  )
}

function MiniStat({ label, value, hint, tone = 'bg-slate-50 text-slate-500' }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <p className={cn('inline-flex rounded-lg px-2 py-1 text-[10px] font-black uppercase tracking-[0.12em]', tone)}>{label}</p>
      <p className="mt-2 truncate text-sm font-extrabold text-slate-900" title={value}>{value}</p>
      {hint ? <p className="mt-0.5 truncate text-[11px] text-slate-400" title={hint}>{hint}</p> : null}
    </div>
  )
}

export default function FixtureTraceabilityModal({ open, sn, onClose }) {
  const { t, fixtureStatus } = useLabels()
  const sm = useServerMessage()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('overview')
  const [timelineFilter, setTimelineFilter] = useState('all')

  const loadTrace = useCallback(
    async (signal) => {
      if (!sn) return
      setLoading(true)
      setError('')
      try {
        const result = await api.fixtureTraceability(sn, signal)
        setData(result || null)
      } catch (err) {
        if (err?.name !== 'AbortError') setError(err?.message || t('โหลดข้อมูลไม่สำเร็จ', 'Failed to load data'))
      } finally {
        if (!signal?.aborted) setLoading(false)
      }
    },
    [sn, t],
  )

  useEffect(() => {
    if (!open || !sn) return undefined
    const controller = new AbortController()
    setTab('overview')
    setTimelineFilter('all')
    setData(null)
    loadTrace(controller.signal)
    return () => controller.abort()
  }, [open, sn, loadTrace])

  const fixture = useMemo(() => data?.fixture || {}, [data])
  const summary = useMemo(() => data?.summary || {}, [data])
  const currentState = useMemo(() => data?.currentState || {}, [data])
  const timeline = useMemo(() => (Array.isArray(data?.timeline) ? data.timeline : []), [data])
  const requests = useMemo(() => (Array.isArray(data?.requests) ? data.requests : []), [data])
  const pmRuns = useMemo(() => (Array.isArray(data?.pmRuns) ? data.pmRuns : []), [data])
  const repairs = useMemo(() => (Array.isArray(data?.repairs) ? data.repairs : []), [data])
  const filteredTimeline = useMemo(
    () => (timelineFilter === 'all' ? timeline : timeline.filter((event) => event.category === timelineFilter)),
    [timeline, timelineFilter],
  )

  const verdict = useMemo(() => {
    if (currentState.kind === 'in-use') {
      return {
        cls: 'border-red-200 bg-red-50 text-red-900',
        title: t('ยังไม่คืน — Fixture อยู่นอกคลัง', 'Not returned — fixture is out of stock'),
        desc: [
          currentState.line ? `${t('ใช้งานที่', 'In use at')} ${currentState.line}` : '',
          currentState.since ? `${t('จ่ายออกวันที่', 'Issued on')} ${formatDate(currentState.since)}` : '',
          currentState.requestId ? currentState.requestId : '',
        ].filter(Boolean).join(' · '),
      }
    }
    if (currentState.kind === 'maintenance') {
      return {
        cls: 'border-purple-200 bg-purple-50 text-purple-900',
        title: t('รอซ่อม / ทำ PM', 'Awaiting repair / PM'),
        desc: [
          fixtureStatus(currentState.status),
          currentState.requestId || '',
          currentState.line ? `${t('Line', 'Line')} ${currentState.line}` : '',
        ].filter(Boolean).join(' · '),
      }
    }
    if (currentState.kind === 'order') {
      return {
        cls: 'border-red-200 bg-red-50 text-red-900',
        title: t('อยู่ในขั้นตอนหลังซ่อม NG', 'In post-repair NG workflow'),
        desc: fixtureStatus(currentState.status),
      }
    }
    return {
      cls: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      title: t('อยู่ในคลัง', 'In stock'),
      desc: summary.lastReturnAt
        ? `${t('คืนล่าสุด', 'Last returned')} ${formatDate(summary.lastReturnAt)}`
        : t('ยังไม่มีประวัติการจ่าย/คืนในระบบ', 'No issue/return history recorded yet'),
    }
  }, [currentState, fixtureStatus, summary.lastReturnAt, t])

  const subtitle = data
    ? [
        processTypeLabel(fixture.type),
        fixture.line,
        fixture.model,
        fixture.fixtureBase ? `${fixture.fixtureBase}${fixture.revision ? `-${fixture.revision}` : ''}` : '',
      ].filter(Boolean).join(' · ')
    : t('กำลังโหลดรายละเอียด Fixture…', 'Loading fixture details…')

  const timelineChip = (value, label) => (
    <button
      key={value}
      type="button"
      onClick={() => setTimelineFilter(value)}
      className={cn(
        'rounded-full px-3 py-1.5 text-[11px] font-bold ring-1 ring-inset transition-colors',
        timelineFilter === value
          ? 'bg-slate-900 text-white ring-slate-900'
          : 'bg-white text-slate-500 ring-slate-200 hover:text-slate-800',
      )}
    >
      {label}
    </button>
  )

  const renderEventLine = (event, compact = false) => {
    const meta = CATEGORY_META[event.category] || CATEGORY_META.order
    const Icon = meta.Icon
    return (
      <li key={event._id || `${event.date}-${event.action}-${event.request_id}`} className="relative flex gap-3 pb-4 last:pb-1">
        <span className={cn('mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-inset', meta.cls)}>
          <Icon className="h-4 w-4" strokeWidth={2.1} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold text-slate-800">{actionLabel(event.action, t)}</span>
            <span className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-inset', meta.cls)}>
              {t(meta.th, meta.en)}
            </span>
            {event.source === 'request' ? (
              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-inset ring-amber-600/10">
                {t('บันทึกจากใบงาน', 'From request')}
              </span>
            ) : null}
            <span className="ml-auto text-[11px] font-medium text-slate-400">{formatDateTime(event.date)}</span>
          </div>
          <p className="mt-1 break-words text-xs leading-relaxed text-slate-600">{event.detail ? sm(event.detail) : '-'}</p>
          {!compact ? (
            <p className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
              {personName(event.actor) !== '-' ? <span>{personName(event.actor)}{personMeta(event.actor) ? ` (${personMeta(event.actor)})` : ''}</span> : null}
              {event.request_id ? <span className="font-mono">{event.request_id}</span> : null}
              {event.pm_run_id ? <span className="font-mono">{event.pm_run_id}</span> : null}
              {event.line || event.model ? <span>{[event.line, event.model].filter(Boolean).join(' / ')}</span> : null}
            </p>
          ) : null}
        </div>
      </li>
    )
  }

  const tabs = [
    { value: 'overview', label: t('ภาพรวม', 'Overview'), icon: Info },
    { value: 'timeline', label: `${t('Timeline', 'Timeline')} (${timeline.length})`, icon: HistoryIcon },
    { value: 'requests', label: `${t('ใบงาน', 'Requests')} (${requests.length})`, icon: ClipboardList },
    { value: 'pm', label: `${t('PM & ซ่อมบำรุง', 'PM & Repairs')} (${pmRuns.length + repairs.length})`, icon: Wrench },
  ]

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={<span className="font-mono">{sn || t('รายละเอียด Fixture', 'Fixture details')}</span>}
      subtitle={subtitle}
      icon={Boxes}
      tone={fixture.isExpired ? 'red' : 'blue'}
      size="2xl"
      footer={
        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" size="sm" icon={RotateCcw} onClick={() => loadTrace()} disabled={loading}>
            {t('รีเฟรช', 'Refresh')}
          </Button>
          <Button size="sm" onClick={onClose}>{t('ปิด', 'Close')}</Button>
        </div>
      }
    >
      {loading && !data ? (
        <Spinner label={t('กำลังโหลดประวัติของ Fixture…', 'Loading fixture traceability…')} />
      ) : error && !data ? (
        <ErrorState message={sm(error)} onRetry={() => loadTrace()} />
      ) : (
        <div className="space-y-4">
          <div className={cn('rounded-2xl border p-4', verdict.cls)}>
            <div className="flex flex-wrap items-center gap-2">
              <TriangleAlert className={cn('h-4 w-4', currentState.kind === 'in-stock' ? 'text-emerald-600' : '')} />
              <p className="text-sm font-extrabold">{verdict.title}</p>
              <span className="ml-auto flex flex-wrap gap-1.5">
                {fixture.status ? <StatusBadge status={fixture.status} label={fixtureStatus(fixture.status)} /> : null}
                {fixture.isExpired ? <StatusBadge status="Expired" label={fixtureStatus('Expired')} /> : null}
              </span>
            </div>
            {verdict.desc ? <p className="mt-1 text-xs font-medium opacity-80">{verdict.desc}</p> : null}
          </div>

          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            <MiniStat label={t('จ่ายออกล่าสุด', 'Last issued')} value={formatDate(summary.lastIssueAt)} hint={summary.issueCount ? `${summary.issueCount} ${t('ครั้ง', 'events')}` : ''} tone="bg-blue-50 text-blue-600" />
            <MiniStat label={t('คืนล่าสุด', 'Last returned')} value={currentState.outstanding ? t('ยังไม่คืน', 'Not returned') : formatDate(summary.lastReturnAt)} hint={currentState.requestId || ''} tone="bg-emerald-50 text-emerald-600" />
            <MiniStat label={t('แจ้งเสีย / ซ่อม', 'Breakdowns / repairs')} value={`${summary.breakdownCount || 0} / ${summary.repairEventCount || 0}`} hint={repairs.length ? repairs.map((item) => item.request_id).join(', ') : ''} tone="bg-orange-50 text-orange-600" />
            <MiniStat label={t('PM OK / NG', 'PM OK / NG')} value={`${summary.pmOkCount || 0} / ${summary.pmNgCount || 0}`} hint={pmRuns.length ? `${pmRuns.length} ${t('รอบ PM', 'PM runs')}` : ''} tone="bg-purple-50 text-purple-600" />
          </div>

          <Tabs tabs={tabs} value={tab} onChange={setTab} size="sm" className="w-full justify-start overflow-x-auto" />

          {tab === 'overview' ? (
            <div className="space-y-4">
              <div className="grid gap-4 lg:grid-cols-2">
                <InfoGroup title={t('ข้อมูล Fixture', 'Fixture information')} icon={Boxes}>
                  <InfoRow label={t('Serial Number', 'Serial Number')} value={fixture.sn} mono />
                  <InfoRow label={t('Process Type', 'Process Type')} value={processTypeLabel(fixture.type)} />
                  <InfoRow label="Part Rotor No." value={fixture.partRotorNo} mono />
                  <InfoRow label={t('Fixture Base', 'Fixture Base')} value={fixture.fixtureBase} mono />
                  <InfoRow label={t('Revision', 'Revision')} value={fixture.revision} mono />
                  <InfoRow label={t('Line / Model', 'Line / Model')} value={[fixture.line, fixture.model].filter(Boolean).join(' / ')} />
                  <InfoRow label={t('Step / Process / Position', 'Step / Process / Position')} value={[fixture.step, fixture.process, fixture.position].filter(Boolean).join(' · ')} />
                </InfoGroup>
                <InfoGroup title={t('ตำแหน่งและการใช้งานปัจจุบัน', 'Current location & usage')} icon={MapPin}>
                  <InfoRow label={t('ตำแหน่งเก็บ', 'Storage')} value={fixture.usage?.storage || fixture.storage} />
                  <InfoRow label={t('Line ที่ใช้งานอยู่', 'Line in use')} value={fixture.usage?.usedLine} />
                  <InfoRow label={t('Model ปัจจุบัน', 'Current model')} value={fixture.usage?.currentModel} />
                  <InfoRow label={t('Model ที่เปลี่ยนเป็น', 'Changed model')} value={fixture.usage?.changeModel} />
                  <InfoRow label={t('จ่ายออกเมื่อ', 'Issued on')} value={formatDate(fixture.usage?.inUseAt)} />
                  <InfoRow label={t('Usage', 'Usage')} value={`${fixture.usage?.current ?? 0} / ${fixture.usage?.max ?? 0}`} />
                  <InfoRow
                    label={t('วันหมดอายุ (Usage Exp)', 'Expiry (usage exp)')}
                    value={`${formatDate(fixture.usage?.exp)}${fixture.isExpired ? ` · ${t('หมดอายุแล้ว', 'Expired')}` : fixture.expiryInDays !== null && fixture.expiryInDays !== undefined ? ` · ${fixture.expiryInDays} ${t('วัน', 'days')}` : ''}`}
                  />
                </InfoGroup>
                <InfoGroup title={t('รอบ PM', 'PM cycle')} icon={CalendarClock}>
                  <InfoRow label={t('เริ่มรอบ PM', 'PM start')} value={formatDate(fixture.pmStartDate)} />
                  <InfoRow label={t('ครบกำหนด PM', 'PM due')} value={formatDate(fixture.pmDueDate)} />
                  <InfoRow label={t('เกินกำหนด PM', 'PM overdue')} value={fixture.pmOverdueDays ? `${fixture.pmOverdueDays} ${t('วัน', 'days')}` : '-'} />
                  <InfoRow label={t('สถานะอนุมัติ PM', 'PM approval')} value={fixture.pmApproval} />
                  <InfoRow label={t('วันที่ขอ PM', 'Requested PM days')} value={fixture.pmRequestedDays ? `${fixture.pmRequestedDays} ${t('วัน', 'days')}` : '-'} />
                  <InfoRow label={t('อนุมัติโดย', 'Approved by')} value={fixture.pmApprovedBy} />
                  <InfoRow label={t('วันที่ทำ PM ล่าสุด', 'Last PM date')} value={formatDate(fixture.pmDate)} />
                  <InfoRow label={t('ต้องใช้เอกสาร 4M', '4M document required')} value={fixture.needs4M ? t('ใช่', 'Yes') : t('ไม่ใช่', 'No')} />
                </InfoGroup>
                <InfoGroup title={t('ผู้ลงทะเบียน', 'Registered')} icon={Activity}>
                  <InfoRow label={t('ชื่อผู้ลงทะเบียน', 'Registered by')} value={personName(fixture.registered)} />
                  <InfoRow label={t('รหัสพนักงาน', 'Employee ID')} value={fixture.registered?.empId} mono />
                  <InfoRow label={t('วันที่ลงทะเบียน', 'Registered date')} value={formatDate(fixture.registered?.date)} />
                  <InfoRow label={t('รายละเอียดเพิ่มเติม', 'Additional details')} value={fixture.desc} />
                </InfoGroup>
              </div>

              <Card className="p-4">
                <SectionHeader title={t('กิจกรรมล่าสุด', 'Recent activity')} icon={HistoryIcon} className="mb-3" />
                {timeline.length ? (
                  <ol>{[...timeline].reverse().slice(0, 5).map((event) => renderEventLine(event, true))}</ol>
                ) : (
                  <p className="text-xs font-medium text-slate-400">{t('ยังไม่มีประวัติการเคลื่อนไหวของ Fixture นี้ในระบบ', 'No movement history recorded for this fixture yet')}</p>
                )}
              </Card>
            </div>
          ) : tab === 'timeline' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {timelineChip('all', t('ทั้งหมด', 'All'))}
                {timelineChip('movement', t('จ่าย / คืน', 'Movement'))}
                {timelineChip('repair', t('เสีย / ซ่อม', 'Breakdown / Repair'))}
                {timelineChip('pm', t('PM / 4M', 'PM / 4M'))}
                {timelineChip('order', t('ใบงาน', 'Orders'))}
                {timelineChip('admin', t('แก้ไขข้อมูล', 'Data changes'))}
              </div>
              {filteredTimeline.length ? (
                <Card className="p-4"><ol>{filteredTimeline.map((event) => renderEventLine(event))}</ol></Card>
              ) : (
                <EmptyState icon={HistoryIcon} title={t('ไม่พบเหตุการณ์ในหมวดนี้', 'No events in this category')} />
              )}
            </div>
          ) : tab === 'requests' ? (
            requests.length ? (
              <div className="space-y-3">
                {requests.map((request) => (
                  <Card key={request.request_id} className="p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-slate-900">{request.request_id}</span>
                      <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">{request.type || '-'}</span>
                      <span className={cn('rounded-lg px-2 py-1 text-[11px] font-bold ring-1 ring-inset', request.status === 'Done' ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/10' : request.isOpen ? 'bg-amber-50 text-amber-700 ring-amber-600/10' : 'bg-slate-100 text-slate-500 ring-slate-500/10')}>
                        {request.status}
                      </span>
                      {Array.isArray(request.roles) ? request.roles.map((role) => {
                        const [label, cls] = roleMeta(role, t)
                        return <span key={role} className={cn('rounded-md px-1.5 py-0.5 text-[10px] font-bold ring-1 ring-inset', cls)}>{label}</span>
                      }) : null}
                    </div>
                    <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
                      <p><span className="font-bold text-slate-400">{t('ไลน์', 'Line')}:</span> {request.line || '-'}</p>
                      <p><span className="font-bold text-slate-400">{t('โมเดล', 'Model')}:</span> {[request.currentModel, request.changeModel && `→ ${request.changeModel}`].filter(Boolean).join(' ') || '-'}</p>
                      <p><span className="font-bold text-slate-400">{t('กำหนดส่ง', 'Due')}:</span> {formatDate(request.dueDate)}</p>
                      <p><span className="font-bold text-slate-400">{t('ผู้ขอ', 'Requester')}:</span> {personName(request.requestInfo)}</p>
                      <p><span className="font-bold text-slate-400">{t('ผู้จ่าย', 'Issued by')}:</span> {personName(request.issueInfo)}</p>
                      <p><span className="font-bold text-slate-400">{t('ผู้ Verify', 'Verified by')}:</span> {personName(request.verifyInfo)}</p>
                    </div>
                    {request.breakdown?.symptom || request.desc ? (
                      <p className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold leading-relaxed text-red-700">
                        {t('อาการเสีย', 'Symptom')}: {request.breakdown?.symptom || request.desc}
                      </p>
                    ) : null}
                    {request.issueAction ? (
                      <p className="mt-2 rounded-xl bg-blue-50 px-3 py-2 text-xs font-semibold leading-relaxed text-blue-700">
                        {t('สิ่งที่ทำตอนจ่าย', 'Issue action')}: {request.issueAction}
                      </p>
                    ) : null}
                    {Array.isArray(request.scanMatches) && request.scanMatches.length ? (
                      <div className="mt-3 space-y-1.5">
                        {request.scanMatches.map((match, index) => (
                          <p key={`${request.request_id}-${index}`} className="text-[11px] leading-relaxed text-slate-500">
                            <span className="font-bold text-slate-700">{match.action === 'return' ? t('คืน', 'Return') : t('จ่าย', 'Issue')}:</span>{' '}
                            <span className="font-mono">{match.scannedSn || match.sn || '-'}</span>
                            {match.planSn && match.planSn !== (match.scannedSn || match.sn) ? <span> ({t('ตามแผน', 'planned')} <span className="font-mono">{match.planSn}</span>)</span> : null}
                            {match.note ? <span> — {match.note}</span> : null}
                            {match.position || match.process ? <span className="text-slate-400"> · {[match.process, match.position].filter(Boolean).join(' / ')}</span> : null}
                          </p>
                        ))}
                      </div>
                    ) : null}
                  </Card>
                ))}
              </div>
            ) : (
              <EmptyState icon={FileText} title={t('ยังไม่มีใบงานที่เกี่ยวข้อง', 'No related requests yet')} description={t('Fixture นี้ยังไม่เคยถูกอ้างอิงในใบงานจ่าย/คืน/แจ้งเสีย', 'This fixture has not been referenced by any issue/return/breakdown request yet')} />
            )
          ) : (
            <div className="space-y-4">
              <div>
                <SectionHeader title={t('ประวัติการแจ้งเสียและซ่อม', 'Breakdown & repair episodes')} icon={Wrench} className="mb-2" />
                {repairs.length ? (
                  <div className="space-y-3">
                    {repairs.map((repair) => (
                      <Card key={repair.request_id} className="p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-extrabold text-slate-900">{repair.request_id}</span>
                          <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">{repair.type || '-'}</span>
                          <span className="rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-600">{repair.status || '-'}</span>
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-600">
                          <span className="font-bold text-red-600">{t('อาการเสีย', 'Symptom')}:</span> {repair.symptom || '-'}
                        </p>
                        {repair.actionTaken ? (
                          <p className="mt-1 text-xs leading-relaxed text-slate-600">
                            <span className="font-bold text-slate-700">{t('สิ่งที่ทำ', 'Action taken')}:</span> {repair.actionTaken}
                          </p>
                        ) : null}
                        {repair.spareSns?.length ? (
                          <p className="mt-1 text-xs text-slate-500">{t('จ่ายตัวสำรองแทน', 'Spare issued')}: <span className="font-mono font-bold">{repair.spareSns.join(', ')}</span></p>
                        ) : null}
                        <p className="mt-1 text-[11px] text-slate-400">
                          {repair.maintenanceCompletedAt
                            ? `${t('ซ่อมเสร็จ', 'Repair completed')} ${formatDateTime(repair.maintenanceCompletedAt)}`
                            : repair.maintenancePending
                              ? t('ยังรอการยืนยันว่าซ่อมเสร็จ', 'Awaiting maintenance completion')
                              : ''}
                        </p>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="p-4"><p className="text-xs font-medium text-slate-400">{t('ยังไม่มีประวัติแจ้งเสีย/ซ่อม', 'No breakdown or repair episodes recorded')}</p></Card>
                )}
              </div>
              <div>
                <SectionHeader title={t('รอบ PM และเอกสาร 4M', 'PM runs & 4M documents')} icon={CalendarClock} className="mb-2" />
                {pmRuns.length ? (
                  <div className="space-y-3">
                    {pmRuns.map((run) => (
                      <Card key={run.id} className="p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="max-w-full truncate font-mono text-xs font-extrabold text-slate-800" title={run.pm_run_id || run.id}>{run.pm_run_id || run.id}</span>
                          {run.outcome === 'PM OK' ? <span className="rounded-lg bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/10">PM OK</span> : null}
                          {run.outcome === 'PM NG' ? <span className="rounded-lg bg-red-50 px-2 py-1 text-[11px] font-bold text-red-700 ring-1 ring-inset ring-red-600/10">PM NG</span> : null}
                          <span className="ml-auto text-[11px] font-medium text-slate-400">{formatDate(run.startedAt)} — {formatDate(run.endedAt)}</span>
                        </div>
                        <ol className="mt-3">{run.events.map((event) => renderEventLine(event, true))}</ol>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Card className="p-4"><p className="text-xs font-medium text-slate-400">{t('ยังไม่มีประวัติ PM', 'No PM history recorded')}</p></Card>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
