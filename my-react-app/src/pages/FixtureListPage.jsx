import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  Boxes,
  CalendarClock,
  ChevronRight,
  PackageCheck,
  RotateCcw,
  Search,
  TriangleAlert,
  Upload,
  Wrench,
} from 'lucide-react'
import api from '../lib/api'
import { buildFixtureListItems } from '../lib/fixtureImport'
import {
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Spinner,
  StatCard,
} from '../components/ui/Card'
import {
  FIXTURE_STATUS_OPTIONS,
  buildProcessTypeOptions,
  fixtureTone,
} from '../lib/constants'
import { InputSm } from '../components/ui/Field'
import Tabs from '../components/ui/Tabs'
import Button from '../components/ui/Button'
import DataTable from '../components/ui/DataTable'
import Modal from '../components/ui/Modal'
import FixtureTraceabilityModal from '../components/FixtureTraceabilityModal'
import SearchableSelect from '../components/ui/SearchableSelect'
import { cn, daysUntil, expiryState, formatDate } from '../lib/format'
import { clearFixtureFocus, peekFixtureFocus } from '../lib/navigation'
import { useToast } from '../components/ui/Toast'
import { useLabels, useServerMessage } from '../lib/i18n'

/* Preferred column order for the fixture-list matrix. */
const POSITION_ORDER = [
  'Support Impeller',
  'Permanence yoke',
  'Insert Rot',
  'Stopper Yoke',
  'Stopper Magnet',
  'Pressing magnet',
  'Vibration rotor',
  'Support Apply glue',
  'Outer yoke',
  'Fixture Stick label',
  'Support Apply oil',
  "Ass'y balance rotor",
  'Inspection rotor',
  'Balance rotor',
  'Winding (Arbor)',
  'Winding (Estate shaft )',
  'Winding (Guard)',
  'Winding (Tension)',
  'Dipping',
  'DCR Test',
  'Insert stator with PWB',
  'Inspection wire',
  'Solder stator',
  'Cutting PWB',
  'Cutting Cushion 1',
  'Cutting Cushion 2',
  'Solder FPC',
  'Inspection stator',
  'Solder PVC wire',
  'Base Ultrasonic',
  'Inspecetion PVC wire',
  'Stick Insulator tape',
  'Pressing PWB',
  'Inspection Coating',
  'Solder Wire CU.',
  'Insert Plug',
  'Inspection wire CU',
  'Apply silicone',
  'WIP Silicone',
  'Inspection silicone',
  'Suport Curing UV',
  'Frame Transfer',
  'Stator transfer',
  "Ass'y stator with frame",
  'Laser Frame',
  'Support PAD 1',
  'Support PAD 2',
  'Support washer Peek',
  'Support Washer PA',
  'Base Support Washer Peek & Washer PA',
  'Base inspection washer',
  'Nozzle Washer',
  'Bearing feeder',
  'Press bearing',
  'Fixture support Fastener',
  'Base Fastener Mylar & Waster',
  'Lock fastener',
  'Drop Oil',
  'Inspection oil',
  'Base Sleeve',
  'Pressing Sleeve',
  'Pressing Seanlane',
  'Support sealant',
  'Hotmelt Pillow',
  'Hotmelt frame',
  'Hotmelt FPC',
  'Apply Glue',
  'Insert PWB',
  'Pressing Stator',
  'Solder Pin',
  'Preesing Rotor',
  'Base insert rotor',
  'Vacumm rotor',
  'Inspction rotor high',
  "Ass'y Screw",
  'Auto Label',
  'Touch Glass',
  'Wire test',
  'Inspection Cushion',
  'Test Run/Test Current',
  'Fixture Re-Start test',
  'Fixture Pressing protection Cap',
  'Noise',
  'Function Test',
  'Wire length inspection',
  'Inspection connector',
  'Inspection PWB',
  'Inspection Roll wire (FG)',
  'Inspection PFC',
  'AOI',
  'Vacuum FG',
]

const normPosition = (value) =>
  String(value || '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

const normModel = (value) => String(value || '').trim().toUpperCase()

const EMPTY_FILTERS = {
  sn: '',
  line: '',
  model: '',
  status: '',
  type: '',
  step: '',
  process: '',
  position: '',
  storage: '',
  fixtureBase: '',
  revision: '',
}

const focusFilters = (focus) => ({
  ...EMPTY_FILTERS,
  ...(focus?.status ? { status: focus.status } : {}),
  ...(focus?.sn ? { sn: focus.sn } : {}),
})

const valuesFor = (options, key) => (Array.isArray(options?.[key]) ? options[key] : [])

const toOptions = (values, labelFn) =>
  [...new Set((values || []).filter((value) => value !== '' && value !== null && value !== undefined))]
    .sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' }))
    .map((value) => ({ value, label: labelFn ? labelFn(value) : String(value) }))

/* Mirrors Edit: Process narrows the Position dropdown. */
const positionsForProcess = (options, processValue) => {
  const byProcess = options?.positionByProcess
  if (processValue && byProcess && Array.isArray(byProcess[processValue])) return byProcess[processValue]
  return valuesFor(options, 'positions')
}

/* Mirrors the shared status chip markup, with a translated label. */
const StatusBadge = ({ status, label }) => {
  const tone = fixtureTone(status)
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-lg px-3 py-1 text-[12px] font-bold ring-1 ring-inset',
        tone.chip,
      )}
    >
      <span className={cn('h-1.5 w-1.5 rounded-full', tone.dot)} />
      {label}
    </span>
  )
}

/* Expiry (usage.exp) is independent from the PM 90-day clock, so a row can be
 * both PM-due and expired. It is shown as its own status chip, never replaces
 * the stored workflow status. Expiring today already counts as expired
 * (expiryState: days <= 0), so the badge, red row, KPI and filter all agree. */
const isExpiredRow = (row) => expiryState(row?.usage?.exp || row?.usage?.expDate) === 'expired'

export default function FixtureListPage() {
  const { t, fixtureStatus } = useLabels()
  const sm = useServerMessage()
  const initialFocus = useMemo(() => peekFixtureFocus(), [])
  const [docs, setDocs] = useState([])
  const [flat, setFlat] = useState([])
  const [details, setDetails] = useState([])
  const [stats, setStats] = useState(null)
  const [detailOptions, setDetailOptions] = useState({})
  const [storageLocations, setStorageLocations] = useState([])
  const [modelParts, setModelParts] = useState([])
  const [fixtureRows, setFixtureRows] = useState([])
  const [fixtureLoading, setFixtureLoading] = useState(false)
  const [fixtureError, setFixtureError] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState('fixture')
  const [expandedRowId, setExpandedRowId] = useState('')
  const [focusExpiry, setFocusExpiry] = useState(() => initialFocus?.expiry || '')
  const [focusSns, setFocusSns] = useState(() =>
    Array.isArray(initialFocus?.sns) ? initialFocus.sns : [],
  )
  const [query, setQuery] = useState('')
  const [filters, setFilters] = useState(() => focusFilters(initialFocus))
  const [appliedFilters, setAppliedFilters] = useState(() => focusFilters(initialFocus))
  const toast = useToast()
  const importInputRef = useRef(null)
  const focusLoadedRef = useRef(false)
  const [importing, setImporting] = useState(false)
  const [pendingImport, setPendingImport] = useState(null)
  const [selectedTraceSn, setSelectedTraceSn] = useState('')
  /* Which KPI card preset is currently applied (highlight), '' = none/manual. */
  const [kpiPreset, setKpiPreset] = useState(() => {
    if (initialFocus?.expiry === 'expired') return 'expired'
    if (initialFocus?.expiry === 'expiring3') return 'expiring3'
    if (initialFocus?.status === 'In Use') return 'inUse'
    if (initialFocus?.status === 'In Stock') return 'inStock'
    if (initialFocus?.status === 'Maintenance') return 'maintenance'
    return ''
  })

  const load = useCallback(async () => {
    try {
      setLoading(true)
      setError('')
      const [rawDocs, flatRows, detailRows, statsResult, detailOpts, storages, parts] = await Promise.all([
        api.fixtureList(),
        api.fixtures(),
        api.fixtureDetails().catch(() => []),
        api.fixtureStats().catch(() => null),
        api.editFixtureOptions().catch(() => ({})),
        api.storages().catch(() => []),
        api.fan2ModelParts().catch(() => []),
      ])
      setDocs(Array.isArray(rawDocs) ? rawDocs : [])
      setFlat(Array.isArray(flatRows) ? flatRows : [])
      setDetails(Array.isArray(detailRows) ? detailRows : [])
      setStats(statsResult && typeof statsResult.total === 'number' ? statsResult : null)
      setDetailOptions(detailOpts || {})
      setStorageLocations(Array.isArray(storages) ? storages : [])
      setModelParts(Array.isArray(parts) ? parts : [])
    } catch (err) {
      setError(sm(err.message))
    } finally {
      setLoading(false)
    }
  }, [sm])

  const fetchFixtureRows = useCallback(
    async (values = EMPTY_FILTERS) => {
      setFixtureLoading(true)
      setFixtureError('')
      try {
        const data = await api.editFixtures(values)
        setFixtureRows(Array.isArray(data) ? data : [])
      } catch (err) {
        setFixtureRows([])
        setFixtureError(sm(err.message))
      } finally {
        setFixtureLoading(false)
      }
    },
    [sm],
  )

  const setFilter = (key, value) =>
    setFilters((current) => {
      const next = { ...current, [key]: value }
      if (key === 'process' && value !== current.process) next.position = ''
      return next
    })

  const runSearch = () => {
    /* Manual Search takes over from any KPI preset / dashboard focus. */
    setKpiPreset('')
    setFocusExpiry('')
    setFocusSns([])
    setAppliedFilters(filters)
    fetchFixtureRows(filters)
  }

  const clearFilters = () => {
    setFilters(EMPTY_FILTERS)
    setAppliedFilters(EMPTY_FILTERS)
    setQuery('')
    setFocusExpiry('')
    setFocusSns([])
    setKpiPreset('total')
    fetchFixtureRows(EMPTY_FILTERS)
  }

  /* Clicking a KPI card applies that preset immediately (no Search press):
   * status presets go through the server filter (Expired is virtual there),
   * while "Expire in 3 days" has no status equivalent so it keeps using the
   * client-side expiry window (1..3 days; expiring today counts as expired). */
  const applyKpiFilter = (preset) => {
    setView('fixture')
    setQuery('')
    setFocusSns([])
    setKpiPreset(preset)
    if (preset === 'expiring3') {
      setFilters(EMPTY_FILTERS)
      setAppliedFilters(EMPTY_FILTERS)
      setFocusExpiry('expiring3')
      fetchFixtureRows(EMPTY_FILTERS)
      return
    }
    const status =
      preset === 'inUse'
        ? 'In Use'
        : preset === 'inStock'
          ? 'In Stock'
          : preset === 'maintenance'
            ? 'Maintenance'
            : preset === 'expired'
              ? 'Expired'
              : ''
    const values = { ...EMPTY_FILTERS, ...(status ? { status } : {}) }
    setFilters(values)
    setAppliedFilters(values)
    setFocusExpiry('')
    fetchFixtureRows(values)
  }

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    setImporting(true)
    try {
      const XLSX = await import('xlsx')
      const buffer = await file.arrayBuffer()
      const workbook = XLSX.read(buffer, { type: 'array' })
      const sheetName = workbook.SheetNames[0]
      const sheet = workbook.Sheets[sheetName]
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: '', raw: false })
      const items = buildFixtureListItems(rows)
      if (!items.length) {
        throw new Error(t('ไม่พบ Fixture List ในไฟล์ Excel', 'No fixture list found in the Excel file'))
      }
      // Force import: auto-confirm to bypass validation/confirmation prompts.
      let res
      try {
        res = await api.importFixtureList(items, true)
      } catch (err) {
        if (err?.payload?.needsConfirm) {
          // Retry with force confirm
          res = await api.importFixtureList(items, true)
        } else {
          throw err
        }
      }
      await load()
      toast.success(
        res?.message
          ? sm(res.message)
          : t(`นำเข้าข้อมูลเรียบร้อย ${items.length} รายการ`, `Imported ${items.length} item(s) successfully`),
      )
    } catch (err) {
      toast.error(
        err?.message ? sm(err.message) : t('นำเข้า Fixture List ไม่สำเร็จ', 'Failed to import the fixture list'),
      )
    } finally {
      setImporting(false)
      if (importInputRef.current) importInputRef.current.value = ''
    }
  }

  const confirmImport = async () => {
    if (!pendingImport) return
    setImporting(true)
    try {
      const res = await api.importFixtureList(pendingImport.items, true)
      setPendingImport(null)
      await load()
      toast.success(
        res?.message
          ? sm(res.message)
          : t('นำเข้าข้อมูลเรียบร้อย', 'Import complete'),
      )
    } catch (err) {
      toast.error(sm(err.message))
    } finally {
      setImporting(false)
    }
  }

  useEffect(() => {
    load()
  }, [load])

  /* A KPI or attention row from the Dashboard hands a one-time filter here.
   * The ref keeps StrictMode's second effect run from resetting it. */
  useEffect(() => {
    if (focusLoadedRef.current) return
    focusLoadedRef.current = true
    setView('fixture')
    fetchFixtureRows(focusFilters(initialFocus))
    clearFixtureFocus()
  }, [fetchFixtureRows, initialFocus])

  const needle = query.trim().toLowerCase()
  const snNeedle = String(appliedFilters.sn || '').trim().toLowerCase()

  const modelPartMap = useMemo(() => {
    const map = new Map()
    for (const item of modelParts) {
      const model = normModel(item?.model)
      const partRotorNo = String(item?.partRotorNo || '').trim()
      if (model && partRotorNo) map.set(model, partRotorNo)
    }
    return map
  }, [modelParts])

  const withPartRotorNo = useCallback(
    (row) => ({
      ...row,
      partRotorNo: modelPartMap.get(normModel(row?.model)) || '',
    }),
    [modelPartMap],
  )

  const allFixtures = useMemo(() => {
    if (!details.length) return flat.map(withPartRotorNo)
    const listMap = new Map(flat.map((fixture) => [fixture.sn, fixture]))
    const seen = new Set()
    const rows = []
    for (const detail of details) {
      rows.push(listMap.get(detail.sn) || { ...detail })
      seen.add(detail.sn)
    }
    for (const fixture of flat) {
      if (!seen.has(fixture.sn)) rows.push(fixture)
    }
    return rows.map(withPartRotorNo)
  }, [details, flat, withPartRotorNo])

  const kpi = useMemo(() => {
    const unique = new Map()
    for (const fixture of allFixtures) {
      if (fixture?.sn && !unique.has(fixture.sn)) unique.set(fixture.sn, fixture)
    }
    const rows = [...unique.values()]
    /* Fallback expiry counts from loaded rows; the stats API numbers
     * (whole fixtureDetail collection) win when present. */
    let expired = 0
    let expiringIn3Days = 0
    for (const fixture of rows) {
      const days = daysUntil(fixture.usage?.exp)
      if (days === null) continue
      if (days <= 0) expired += 1
      else if (days <= 3) expiringIn3Days += 1
    }
    if (stats) {
      const counts = stats.counts || {}
      const serverExpiry = stats.expiryStats || {}
      return {
        total: Number(stats.total) || 0,
        inUse: Number(counts['In Use']) || 0,
        inStock: Number(counts['In Stock']) || 0,
        maintenance: Number(counts.Maintenance) || 0,
        expired: typeof serverExpiry.expired === 'number' ? serverExpiry.expired : expired,
        expiringIn3Days:
          typeof serverExpiry.expiringIn3Days === 'number' ? serverExpiry.expiringIn3Days : expiringIn3Days,
      }
    }
    const countStatus = (status) => rows.filter((fixture) => fixture.status === status).length
    return {
      total: rows.length,
      inUse: countStatus('In Use'),
      inStock: countStatus('In Stock'),
      maintenance: countStatus('Maintenance'),
      expired,
      expiringIn3Days,
    }
  }, [stats, allFixtures])

  /* Dashboard focus can also narrow by expiry window or an explicit SN set.
   * These filters are intentionally client-side so no new API is required. */
  const visibleFixtureRows = useMemo(() => {
    const snSet = focusSns.length
      ? new Set(focusSns.map((value) => String(value).toLowerCase()))
      : null
    return fixtureRows.filter((row) => {
      if (snSet && !snSet.has(String(row.sn || '').toLowerCase())) return false
      if (!focusExpiry) return true
      const days = daysUntil(row.usage?.exp)
      if (focusExpiry === 'expired') return days !== null && days <= 0
      if (focusExpiry === 'expiring3') return days !== null && days >= 1 && days <= 3
      if (focusExpiry === 'expiring7') return days !== null && days >= 4 && days <= 7
      return true
    }).map(withPartRotorNo)
  }, [fixtureRows, focusExpiry, focusSns, withPartRotorNo])

  const matrix = useMemo(() => {
    const filteredDocs = docs.filter(
      (doc) =>
        (!appliedFilters.line || doc.line === appliedFilters.line) &&
        (!appliedFilters.model || doc.model === appliedFilters.model),
    )

    const canonical = new Map(POSITION_ORDER.map((position) => [normPosition(position), position]))
    const extras = []
    const processBy = new Map()
    const countBy = new Map()
    const standardBy = new Map()
    const rows = []

    for (const doc of filteredDocs) {
      const lineHit = needle && String(doc.line || '').toLowerCase().includes(needle)
      const modelHit = needle && String(doc.model || '').toLowerCase().includes(needle)
      const includeAll = !needle || lineHit || modelHit
      const cell = new Map()
      const cellCount = new Map()
      const cellStandard = new Map()

      for (const info of doc.fixtureInfo || []) {
        const raw = String(info.position || '').trim()
        const key = raw
          ? canonical.get(normPosition(raw)) || raw
          : t('ไม่ระบุ Position', 'Unspecified position')
        if (raw && !canonical.has(normPosition(raw)) && !extras.includes(key)) extras.push(key)

        const process = String(info.process || '').trim()
        if (process) {
          if (!processBy.has(key)) processBy.set(key, new Set())
          processBy.get(key).add(process)
        }

        /* จำนวนที่ใช้จริงต่อ fixture base (ค่ามาตรฐานจาก Excel) */
        const standard = Number(info.count) || 0
        if (standard > (standardBy.get(key) || 0)) standardBy.set(key, standard)
        if (standard > (cellStandard.get(key) || 0)) cellStandard.set(key, standard)

        for (const sn of info.sn || []) {
          if (!sn) continue
          if (snNeedle && !String(sn).toLowerCase().includes(snNeedle)) continue
          if (!includeAll && !String(sn).toLowerCase().includes(needle)) continue
          if (!cell.has(key)) cell.set(key, [])
          cell.get(key).push(sn)
          countBy.set(key, (countBy.get(key) || 0) + 1)
        }
      }

      if (cell.size || cellStandard.size) {
        rows.push({
          id: String(doc._id),
          line: doc.line,
          model: doc.model,
          partRotorNo: modelPartMap.get(normModel(doc.model)) || '',
          cell,
          cellCount,
          cellStandard,
        })
      }
    }

    rows.sort(
      (a, b) =>
        String(a.line || '').localeCompare(String(b.line || '')) ||
        String(a.model || '').localeCompare(String(b.model || '')),
    )

    return { rows, positions: [...POSITION_ORDER, ...extras], processBy, countBy, standardBy }
  }, [docs, appliedFilters.line, appliedFilters.model, needle, snNeedle, modelPartMap, t])

  const statusValues = useMemo(() => {
    const optionStatuses = valuesFor(detailOptions, 'statuses').length
      ? valuesFor(detailOptions, 'statuses')
      : FIXTURE_STATUS_OPTIONS.map((option) => option.value)
    /* "Expired" is a virtual status (usage.exp) that must always be filterable,
     * even before the server options include it. */
    return optionStatuses.includes('Expired') ? optionStatuses : [...optionStatuses, 'Expired']
  }, [detailOptions])

  const filterFields = useMemo(() => {
    const fields = [
      {
        key: 'sn',
        label: t('SN', 'SN'),
        kind: 'text',
        placeholder: t('พิมพ์ SN บางส่วน…', 'Type part of the SN…'),
      },
      { key: 'line', label: t('Line', 'Line'), options: toOptions(valuesFor(detailOptions, 'lines')) },
      { key: 'model', label: t('Model', 'Model'), options: toOptions(valuesFor(detailOptions, 'models')) },
      {
        key: 'status',
        label: t('สถานะ', 'Status'),
        options: toOptions(statusValues, (value) => fixtureStatus(value)),
      },
      {
        key: 'type',
        label: t('Process Type', 'Process Type'),
        options: buildProcessTypeOptions(valuesFor(detailOptions, 'types')),
      },
      { key: 'step', label: t('Step', 'Step'), options: toOptions(valuesFor(detailOptions, 'steps')) },
      { key: 'process', label: t('Process', 'Process'), options: toOptions(valuesFor(detailOptions, 'processes')) },
      {
        key: 'position',
        label: t('Position', 'Position'),
        options: toOptions(positionsForProcess(detailOptions, filters.process)),
      },
      {
        key: 'storage',
        label: t('ตำแหน่งเก็บ', 'Storage'),
        options: toOptions([
          ...valuesFor(detailOptions, 'storages'),
          ...storageLocations.map((row) => row.location),
        ]),
      },
      {
        key: 'fixtureBase',
        label: t('Fixture Base', 'Fixture Base'),
        options: toOptions(valuesFor(detailOptions, 'fixtureBases')),
      },
      { key: 'revision', label: t('Revision', 'Revision'), options: toOptions(valuesFor(detailOptions, 'revisions')) },
    ]
    return fields
  }, [detailOptions, fixtureStatus, filters.process, storageLocations, statusValues, t])

  const activeFilterCount = filterFields.filter((field) => String(filters[field.key] || '').trim()).length

  /* Slim filter cell: tiny fixed-height label + fixed-height control, and
   * every cell the same width (no spans), so all boxes line up evenly. */
  const renderFilterField = (field) => (
    <div key={field.key} className="flex h-full min-w-0 flex-col">
      <label className="mb-0.5 ml-0.5 block h-4 shrink-0 truncate text-[9px] font-black uppercase leading-4 tracking-[0.14em] text-slate-400">
        {field.label}
      </label>
      {field.kind === 'text' ? (
        <InputSm
          className="!mt-auto !h-9 !py-0 font-mono !text-xs"
          value={filters[field.key] || ''}
          onChange={(event) => setFilter(field.key, event.target.value)}
          placeholder={field.placeholder}
        />
      ) : (
        <SearchableSelect
          size="sm"
          className="!mt-auto !h-9 !py-0 !text-xs"
          value={filters[field.key]}
          onChange={(value) => setFilter(field.key, value)}
          options={field.options}
          placeholder={t('ทั้งหมด', 'All')}
          clearable
        />
      )}
    </div>
  )

  const flatColumns = [
    {
      key: 'sn',
      header: t('Serial Number', 'Serial Number'),
      render: (row) => (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation()
            setSelectedTraceSn(row.sn)
          }}
          className="inline-flex max-w-full items-center gap-1 text-left font-mono text-[13px] font-black text-slate-900 transition-colors hover:text-blue-700"
          aria-label={t(`ดูรายละเอียด ${row.sn}`, `View details for ${row.sn}`)}
        >
          <span className="break-all">{row.sn}</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-blue-500" />
        </button>
      ),
    },
    {
      key: 'status',
      header: t('สถานะ', 'Status'),
      render: (row) => (
        <div className="flex flex-nowrap items-center gap-1.5 whitespace-nowrap">
          <StatusBadge status={row.status} label={fixtureStatus(row.status)} />
          {isExpiredRow(row) ? <StatusBadge status="Expired" label={fixtureStatus('Expired')} /> : null}
        </div>
      ),
    },
    {
      key: 'lineModel',
      header: t('Line • Model', 'Line • Model'),
      sortValue: (row) => `${row.line || ''} ${row.model || ''}`,
      render: (row) => (
        <span className="text-[12px] font-bold leading-snug text-slate-800">
          {row.line || '-'}
          {row.model ? <span className="font-mono font-semibold text-slate-600"> • {row.model}</span> : null}
        </span>
      ),
    },
    {
      key: 'processInfo',
      header: t('Step • Process • Position', 'Step • Process • Position'),
      sortValue: (row) => `${row.step || ''} ${row.process || ''} ${row.position || ''}`,
      render: (row) => (
        <span className="text-[12px] leading-snug text-slate-700">
          {[row.step, row.process, row.position].filter(Boolean).join(' • ') || '-'}
        </span>
      ),
    },
    {
      key: 'storage',
      header: t('ตำแหน่งเก็บ', 'Storage'),
      render: (row) => (
        <span className="text-[12px] font-semibold leading-snug text-slate-700">{row.usage?.storage || row.storage || '-'}</span>
      ),
    },
    {
      key: 'exp',
      header: t('หมดอายุ (Exp)', 'Exp'),
      sortValue: (row) => row.usage?.exp || row.usage?.expDate || '',
      render: (row) => {
        const expDays = daysUntil(row.usage?.exp || row.usage?.expDate)
        const dueOrExpired = expDays !== null && expDays <= 0
        return (
          <div className="text-[12px] leading-snug text-slate-700">
            <span className={cn(dueOrExpired && 'font-bold text-red-600')}>
              {formatDate(row.usage?.exp || row.usage?.expDate)}
            </span>
            {expDays !== null ? (
              <span className={cn('ml-1 text-[11px]', dueOrExpired ? 'font-bold text-red-600' : 'text-slate-400')}>
                {expDays <= 0
                  ? t('หมดอายุแล้ว', 'Expired')
                  : t(`อีก ${expDays} วัน`, `${expDays}d left`)}
              </span>
            ) : null}
          </div>
        )
      },
    },
  ].map((column) => ({
    ...column,
    align: 'left',
    className: '!px-2.5 !py-3 text-left align-top',
    headerClassName: '!px-2.5 !whitespace-normal !text-[11px] text-left',
  }))

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow={t('Fixture', 'Fixture')}
        icon={Boxes}
        title={t('Fixture List', 'Fixture List')}
        actions={
          <>
            <input
              ref={importInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={handleImportFile}
            />
            <Button
              variant="secondary"
              icon={Upload}
              disabled={importing}
              onClick={() => importInputRef.current?.click()}
            >
              {importing
                ? t('กำลังนำเข้า…', 'Importing…')
                : t('นำเข้ารายการ Fixture List (Excel)', 'Import Fixture List (Excel)')}
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label={t('Fixture', 'Fixture')} value={kpi.total.toLocaleString()} hint={t('Fixture ทั้งหมดในระบบ', 'All fixtures in the system')} icon={Boxes} tone="blue" active={kpiPreset === 'total'} onClick={() => applyKpiFilter('total')} />
        <StatCard label={fixtureStatus('In Use')} value={kpi.inUse.toLocaleString()} hint={t('ติดตั้งใช้งานอยู่ที่ไลน์ผลิต', 'Installed and in use on the production line')} icon={Activity} tone="red" active={kpiPreset === 'inUse'} onClick={() => applyKpiFilter('inUse')} />
        <StatCard label={fixtureStatus('In Stock')} value={kpi.inStock.toLocaleString()} hint={t('พร้อมใช้งานในคลัง', 'Ready for use in stock')} icon={PackageCheck} tone="emerald" active={kpiPreset === 'inStock'} onClick={() => applyKpiFilter('inStock')} />
        <StatCard label={t('PM และซ่อมบำรุง', 'PM & Maintenance')} value={kpi.maintenance.toLocaleString()} hint={t('รอ PM / ซ่อมบำรุง', 'Awaiting PM / maintenance')} icon={Wrench} tone="purple" active={kpiPreset === 'maintenance'} onClick={() => applyKpiFilter('maintenance')} />
        <StatCard label={t('หมดอายุใน 3 วัน', 'Expire in 3 days')} value={kpi.expiringIn3Days.toLocaleString()} hint={t('จะหมดอายุภายใน 3 วันข้างหน้า', 'Expires within the next 3 days')} icon={CalendarClock} tone="orange" active={kpiPreset === 'expiring3'} onClick={() => applyKpiFilter('expiring3')} />
        <StatCard label={t('หมดอายุแล้ว', 'Expired')} value={kpi.expired.toLocaleString()} hint={t('ถึงหรือเลยกำหนดวันหมดอายุแล้ว', 'At or past expiration date')} icon={TriangleAlert} tone="red" active={kpiPreset === 'expired'} onClick={() => applyKpiFilter('expired')} />
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Tabs
            value={view}
            onChange={setView}
            size="sm"
            tabs={[
              { value: 'fixture', label: t('Fixture', 'Fixture') },
              { value: 'list', label: t('Fixture List', 'Fixture List') },
            ]}
          />
          <p className="text-[11px] font-semibold text-slate-400">
            {view === 'fixture'
              ? t(`${visibleFixtureRows.length.toLocaleString()} รายการ`, `${visibleFixtureRows.length.toLocaleString()} item(s)`)
              : t(
                  `${matrix.rows.length.toLocaleString()} Model · ${matrix.positions.length.toLocaleString()} Position`,
                  `${matrix.rows.length.toLocaleString()} model(s) · ${matrix.positions.length.toLocaleString()} position(s)`,
                )}
          </p>
        </div>

        <div className="mt-2 border-t border-slate-100 pt-2">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">
              {t('กรองข้อมูล Fixture', 'Filter fixtures')}
            </span>
            {activeFilterCount ? (
              <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[9px] font-black leading-none text-white">
                {activeFilterCount}
              </span>
            ) : null}
            <div className="ml-auto flex items-center gap-1.5">
              <Button variant="secondary" size="sm" icon={RotateCcw} onClick={clearFilters} disabled={fixtureLoading}>
                {t('ล้างตัวกรอง', 'Clear filters')}
              </Button>
              <Button size="sm" icon={Search} onClick={runSearch} disabled={fixtureLoading}>
                {fixtureLoading
                  ? t('กำลังค้นหา…', 'Searching…')
                  : t('Search', 'Search')}
              </Button>
            </div>
          </div>
          <div className="mt-2 grid auto-rows-fr grid-cols-2 gap-x-2 gap-y-1.5 lg:grid-cols-4 xl:grid-cols-6">
            {filterFields.map(renderFilterField)}
          </div>
          {fixtureError ? (
            <p className="mt-1.5 text-[11px] font-semibold text-red-600">{fixtureError}</p>
          ) : null}
        </div>
      </Card>

      {loading ? (
        <Card>
          <Spinner label={t('กำลังโหลด…', 'Loading…')} />
        </Card>
      ) : error ? (
        <Card>
          <ErrorState message={error} onRetry={load} />
        </Card>
      ) : view === 'fixture' ? (
        <Card className="overflow-hidden">
          {fixtureLoading ? (
            <Spinner label={t('กำลังโหลดข้อมูล Fixture…', 'Loading fixture data…')} />
          ) : (
            <DataTable
              className="fixture-table"
              columns={flatColumns}
              rows={visibleFixtureRows}
              rowKey={(row) => row.sn}
              pageSize={50}
              dense
              emptyIcon={Boxes}
              emptyTitle={t('ไม่พบ Fixture', 'No fixtures found')}
              rowClassName={(row) => (isExpiredRow(row) ? 'bg-red-50' : '')}
              dividedRows="divide-y divide-slate-300"
              onRowClick={(row) => setSelectedTraceSn(row.sn)}
            />
          )}
        </Card>
      ) : matrix.rows.length === 0 ? (
        <Card>
          <EmptyState icon={Boxes} title={t('ไม่พบรายการ Fixture', 'No fixture list found')} />
        </Card>
             ) : (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="border-collapse text-left text-[11px]">
              <thead>
                <tr className="bg-slate-50">
                  <th className="sticky left-0 top-0 z-30 min-w-[78px] border-b border-r border-slate-200 bg-slate-50 px-2 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-slate-500">
                    {t('Line', 'Line')}
                  </th>
                  <th className="sticky left-[78px] top-0 z-30 min-w-[120px] border-b border-r border-slate-200 bg-slate-50 px-2 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-slate-500">
                    {t('Model', 'Model')}
                  </th>
                  <th className="sticky left-[198px] top-0 z-30 min-w-[112px] border-b border-r border-slate-200 bg-slate-50 px-2 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-slate-500">
                    {t('Part Rotor No.', 'Part Rotor No.')}
                  </th>
                  {matrix.positions.map((position) => (
                    <th key={position} className="sticky top-0 z-20 w-[32px] min-w-[32px] border-b border-r border-slate-200 bg-slate-50 px-0 py-1 text-center text-[10px] font-black text-slate-700" title={position} style={{writingMode:'vertical-rl', textOrientation:'mixed', height:'90px'}}>
                      {position}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.rows.map((row) => (
                  <tr key={row.id} onClick={() => setExpandedRowId((c) => (c === row.id ? '' : row.id))} className="cursor-pointer border-b border-slate-100 hover:bg-blue-50/30">
                    <td className="sticky left-0 z-10 min-w-[78px] border-r border-slate-100 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-700">
                      {row.line || '-'}
                    </td>
                    <td className="sticky left-[78px] z-10 min-w-[120px] border-r border-slate-100 bg-white px-2 py-1.5 font-mono text-[10px] font-semibold text-slate-600">
                      {row.model || '-'}
                    </td>
                    <td
                      className="sticky left-[198px] z-10 min-w-[112px] border-r border-slate-100 bg-white px-2 py-1.5 font-mono text-[10px] font-semibold text-slate-600"
                      title={row.partRotorNo || ''}
                    >
                      {row.partRotorNo || '-'}
                    </td>
                    {matrix.positions.map((position) => {
                      const sns = row.cell.get(position) || []
                      const actual = row.cellCount?.get(position) || sns.length
                      const standard = row.cellStandard?.get(position) || 0
                      if (!sns.length && !actual && !standard) return (
                        <td key={position} className="border-r border-slate-100 px-0 py-1 text-center text-[9px] text-slate-300">
                          -
                        </td>
                      )
                      const isOpen = expandedRowId === row.id
                      const shown = standard || actual
                      return (
                        <td key={position} className="border-r border-slate-100 px-0 py-1 text-center align-top">
                          {isOpen ? (
                            <div className="flex flex-col items-center gap-0.5">
                              {sns.length ? sns.map((sn) => (
                                <span key={sn} className="font-mono text-[9px] font-bold text-blue-800" title={sn} style={{writingMode:'vertical-rl', textOrientation:'mixed'}}>
                                  {sn}
                                </span>
                              )) : (
                                <span className="text-[9px] text-slate-400">{shown}</span>
                              )}
                            </div>
                          ) : (
                            <span
                              className={`inline-flex h-4 min-w-[18px] items-center justify-center rounded px-0.5 text-[9px] font-black ${standard ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}`}
                              title={sns.join('\n')}
                            >
                              {shown}
                            </span>
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {matrix.rows.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 p-10 text-center">
                <Boxes className="h-8 w-8 text-slate-300" />
                <p className="text-[12px] font-semibold text-slate-400">
                  {t('ไม่พบรายการ Fixture', 'No fixture list found')}
                </p>
              </div>
            ) : null}
          </div>
        )
      }

      <FixtureTraceabilityModal
        open={Boolean(selectedTraceSn)}
        sn={selectedTraceSn}
        onClose={() => setSelectedTraceSn('')}
      />

      <Modal
        open={Boolean(pendingImport)}
        onClose={() => (importing ? null : setPendingImport(null))}
        title={t('อัปเดตข้อมูล Fixture ก่อนนำเข้า', 'Update fixtures before import')}
        subtitle={sm(pendingImport?.message || '')}
        icon={TriangleAlert}
        tone="orange"
        size="lg"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setPendingImport(null)} disabled={importing}>
              {t('ยกเลิก', 'Cancel')}
            </Button>
            <Button variant="warning" icon={Upload} onClick={confirmImport} disabled={importing}>
              {importing
                ? t('กำลังอัปเดต…', 'Updating…')
                : t('อัปเดตและนำเข้า', 'Update and import')}
            </Button>
          </div>
        }
      >
        {pendingImport ? (
          <div className="space-y-3">
            <p className="text-[11px] leading-relaxed text-slate-500">
              {t(
                'พบ Fixture ใน Base ที่นำเข้าซึ่งยังไม่มีหรือมี step/process/position ไม่ตรง กดยืนยันเพื่ออัปเดตข้อมูล Fixture เหล่านี้แล้วนำเข้าไฟล์ต่อ',
                'Some fixtures in the imported bases are missing or have different step/process/position. Confirm to update those fixtures, then continue the import.',
              )}
            </p>
            <div className="max-h-[300px] overflow-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[640px] text-left text-[10px]">
                <thead className="sticky top-0 bg-slate-50 text-[9px] font-black uppercase tracking-[0.12em] text-slate-400">
                  <tr>
                    <th className="px-3 py-2">{t('Base', 'Base')}</th>
                    <th className="px-3 py-2">{t('SN', 'SN')}</th>
                    <th className="px-3 py-2">{t('ข้อมูลปัจจุบัน', 'Current')}</th>
                    <th className="px-3 py-2">{t('ข้อมูลที่จะอัปเดต', 'Update to')}</th>
                    <th className="px-3 py-2">{t('เหตุผล', 'Reason')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pendingImport.issues.map((issue) => (
                    <tr key={issue.sn}>
                      <td className="px-3 py-2 font-mono font-bold text-slate-600">{issue.base || '-'}</td>
                      <td className="px-3 py-2 font-mono font-bold text-slate-800">{issue.sn}</td>
                      <td className="px-3 py-2 text-slate-500">
                        {[issue.current?.step, issue.current?.process, issue.current?.position].filter(Boolean).join(' · ') || '-'}
                      </td>
                      <td className="px-3 py-2 font-semibold text-blue-700">
                        {[issue.desired?.step, issue.desired?.process, issue.desired?.position].filter(Boolean).join(' · ') || '-'}
                      </td>
                      <td className="px-3 py-2 font-bold text-orange-600">
                        {issue.reason === 'missing'
                          ? t('ยังไม่มีข้อมูล', 'Missing')
                          : issue.reason === 'master'
                            ? t('ไม่ตรง Master', 'Master mismatch')
                            : t('ไม่ตรง Base', 'Base mismatch')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
