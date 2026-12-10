export const SESSION = {
  user: 'currentUser',
  userId: 'currentUserID',
  lastName: 'currentLastName',
  role: 'userRole',
  dept: 'currentDept',
  status: 'currentUserStatus',
  requestId: 'currentRequestId',
}

/* UI state persisted across page reloads */
export const UI_STATE = {
  page: 'currentPage',
}

/* History is split into two sections. These lists mirror server.js so filters
 * stay aligned with what was actually recorded. */
export const HISTORY_SECTION_ACTIONS = {
  order: [
    'Register', 'Request', 'Accept', 'Hold', 'Reject', 'Complete',
    'Issue', 'Issue (Scan)', 'Breakdown', 'Issue Spare',
    'Verify', 'Return', 'Return (Verify)', 'Maintenance Pending', 'Maintenance Done', 'Verify (Requester)', 'Edit', 'Delete', 'Order',
  ],
  pm: [
    'PM Due', '4M Document', '4M Approval Request', '4M Approve', '4M Assign',
    'Plan PM', 'Start PM', 'PM Approve', 'PM Reject', 'PM OK', 'PM NG',
  ],
}

/* Fixture status (fixtureDetail.status) — ตาม Flow Fixture MM */
export const FIXTURE_STATUSES = [
  'In Stock',
  'In Use',
  'PM',
  'PM Pending',
  'Maintenance',
  'Scrape',
  'PR',
  'PR Ready',
  'Replaced',
]

export const FIXTURE_STATUS_TONE = {
  'In Stock': {
    label: 'In Stock',
    chip: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10',
    dot: 'bg-emerald-500',
  },
  'In Use': {
    label: 'In Use',
    chip: 'bg-blue-50 text-blue-700 ring-blue-600/10',
    dot: 'bg-blue-500',
  },
  PM: {
    label: 'PM (รอซ่อม)',
    chip: 'bg-purple-50 text-purple-700 ring-purple-600/10',
    dot: 'bg-purple-500',
  },
  'PM Pending': {
    label: 'PM Pending (รอ Admin)',
    chip: 'bg-amber-50 text-amber-700 ring-amber-600/10',
    dot: 'bg-amber-500',
  },
  Maintenance: {
    label: 'Maintenance',
    chip: 'bg-orange-50 text-orange-700 ring-orange-600/10',
    dot: 'bg-orange-500',
  },
  Scrape: {
    label: 'Need Scrape',
    chip: 'bg-red-50 text-red-700 ring-red-600/10',
    dot: 'bg-red-500',
  },
  PR: {
    label: 'Need PR',
    chip: 'bg-red-50 text-red-700 ring-red-600/10',
    dot: 'bg-red-500',
  },
  'PR Ready': {
    label: 'Already have PR',
    chip: 'bg-amber-50 text-amber-700 ring-amber-600/10',
    dot: 'bg-amber-500',
  },
  Replaced: {
    label: 'New One Replacement',
    chip: 'bg-purple-50 text-purple-700 ring-purple-600/10',
    dot: 'bg-purple-500',
  },
  /* Virtual status derived from usage.exp — badge/filter only, never stored.
   * Same light-red theme as Scrape/PR badges, not a solid fill. */
  Expired: {
    label: 'Expired',
    chip: 'bg-red-50 text-red-700 ring-red-600/10',
    dot: 'bg-red-500',
  },
}

/* Request status: Waiting -> Accepted -> Issued -> Done */
export const REQUEST_STATUSES = ['Waiting', 'Progress', 'Hold', 'Verify', 'Done']

export const REQUEST_STATUS_TONE = {
  Waiting: {
    label: 'Waiting',
    chip: 'bg-red-50 text-red-600 ring-red-600/10',
    dot: 'bg-red-500',
  },
  Progress: {
    label: 'Progress',
    chip: 'bg-blue-50 text-blue-600 ring-blue-600/10',
    dot: 'bg-blue-500',
  },
  Hold: {
    label: 'Hold',
    chip: 'bg-yellow-50 text-yellow-700 ring-yellow-600/10',
    dot: 'bg-yellow-500',
  },
  Verify: {
    label: 'Verify',
    chip: 'bg-emerald-50 text-emerald-600 ring-emerald-600/10',
    dot: 'bg-emerald-500',
  },
  Done: {
    label: 'Done',
    chip: 'bg-emerald-50 text-emerald-600 ring-emerald-600/10',
    dot: 'bg-emerald-500',
  },
}

/* Request type per flow: Change Model | Replace | Breakdown.
 * label/hintTh are the Thai shown in Thai mode; the English comes from
 * value/hintEn via RequestPage's t(). */
export const REQUEST_TYPES = [
  {
    value: 'Change Model',
    label: 'เปลี่ยนโมเดล',
    hintTh: 'ไลน์หลัก / โรเตอร์ → เปรียบเทียบโมเดล A → B',
    hintEn: 'MainLine / Rotor → Compare Model A → B',
  },
  {
    value: 'Breakdown',
    label: 'ฟิกซ์เจอร์เสีย',
    hintTh: 'ตรวจสอบ → จ่ายตัวสำรอง / PM และซ่อมบำรุง',
    hintEn: 'Verify → Issue Spare / PM & Maintenance',
  },
]

/* Request process type (must-have): mainline / rotor / winding / function */
export const PROCESS_TYPES = [
  { value: 'Mainline', label: 'เมนไลน์ (Mainline)' },
  { value: 'Rotor', label: 'โรเตอร์ (Rotor)' },
  { value: 'Winding', label: 'ไวน์ดิง (Winding)' },
  { value: 'Function', label: 'ฟังก์ชัน (Function)' },
]

/* Fixture `type` stores legacy lowercase values; display them like the Request page. */
export const processTypeLabel = (value) => {
  const raw = String(value ?? '').trim()
  const found = PROCESS_TYPES.find((option) => option.value.toLowerCase() === raw.toLowerCase())
  return found ? found.value : raw
}

/* Keeps the Request order, then appends any legacy/custom stored values. */
export const buildProcessTypeOptions = (values = []) => {
  const extras = [...new Set((values || []).map(processTypeLabel).filter(Boolean))]
    .filter((value) => !PROCESS_TYPES.some((option) => option.value === value))
    .sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))
  return [
    ...PROCESS_TYPES,
    ...extras.map((value) => ({ value, label: value })),
  ]
}

/* Register/Edit status options (canonical values used by the flow) */
export const FIXTURE_STATUS_OPTIONS = [
  { value: 'In Stock', label: 'ในสต็อก (In Stock)' },
  { value: 'In Use', label: 'ใช้งานที่ไลน์ (In Use)' },
  { value: 'PM', label: 'PM (รอทำซ่อมบำรุง)' },
  { value: 'PM Pending', label: 'PM Pending (รอแอดมินอนุมัติ)' },
  { value: 'Maintenance', label: 'ซ่อมบำรุง (Maintenance)' },
  { value: 'Scrape', label: 'สแครป (Scrape)' },
  { value: 'PR', label: 'ต้อง PR (เปลี่ยนโมเดล)' },
  { value: 'PR Ready', label: 'มี PR แล้ว (PR Ready)' },
  { value: 'Replaced', label: 'เปลี่ยนตัวใหม่ (Replaced)' },
]

/* Order lifecycle, must-have: Accept / Reject / Hold → Issue → Verify */
export const ORDER_LIFECYCLE = [
  { value: 'Accept', label: 'Accept', hint: 'อนุมัติ Order', tone: 'emerald' },
  { value: 'Reject', label: 'Reject', hint: 'ไม่อนุมัติ', tone: 'red' },
  { value: 'Hold', label: 'Hold', hint: 'พักไว้ก่อน', tone: 'amber' },
  { value: 'Issue', label: 'Issue', hint: 'จ่ายงาน / ส่งซ่อม', tone: 'blue' },
  { value: 'Verify', label: 'Verify', hint: 'ตรวจรับและปิดงาน', tone: 'emerald' },
]

export const ORDER_STATE_TONE = {
  '': { label: 'Pending', chip: 'bg-red-50 text-red-700 ring-red-600/10', dot: 'bg-red-500' },
  Pending: { label: 'Pending', chip: 'bg-red-50 text-red-700 ring-red-600/10', dot: 'bg-red-500' },
  Accepted: { label: 'Accepted', chip: 'bg-blue-50 text-blue-700 ring-blue-600/10', dot: 'bg-blue-500' },
  Rejected: { label: 'Rejected', chip: 'bg-red-50 text-red-700 ring-red-600/10', dot: 'bg-red-500' },
  Hold: { label: 'Hold', chip: 'bg-amber-50 text-amber-700 ring-amber-600/10', dot: 'bg-amber-500' },
  Issued: { label: 'Issued', chip: 'bg-orange-50 text-orange-700 ring-orange-600/10', dot: 'bg-orange-500' },
  Verified: { label: 'Verified', chip: 'bg-emerald-50 text-emerald-700 ring-emerald-600/10', dot: 'bg-emerald-500' },
}

export function orderTone(state) {
  return ORDER_STATE_TONE[state || ''] || ORDER_STATE_TONE['']
}

export const BREAKDOWN_ACTIONS = [
  {
    value: 'Maintenance',
    label: 'PM & Maintenance',
    hint: 'ส่ง Fixture เข้าซ่อมบำรุง',
    tone: 'orange',
  },
  {
    value: 'Issue Spare',
    label: 'Issue Spare',
    hint: 'จ่าย Spare จาก Stock แทนทันที',
    tone: 'blue',
  },
]

export const RETURN_TARGETS = [
  {
    value: 'In Stock',
    label: 'In Stock',
    hint: 'Fixture confirm returned → พร้อมใช้รอบถัดไป',
    tone: 'emerald',
  },
  {
    value: 'Maintenance',
    label: 'Maintenance',
    hint: 'ส่ง PM & Maintenance ก่อนกลับเข้า Stock',
    tone: 'orange',
  },
]

/* PM states (computed จาก usage.exp / usage.current vs max) */
export const PM_STATES = ['pre-alert', 'overdue-remind', 'on-due', 'over-due']

export const PM_STATE_TONE = {
  tracked: { label: 'Tracking', chip: 'bg-slate-100 text-slate-500 ring-slate-500/10' },
  'pre-alert': { label: 'Pre-Alert', chip: 'bg-amber-50 text-amber-700 ring-amber-600/10' },
  'overdue-remind': { label: 'Overdue 3 day (Orange)', chip: 'bg-orange-50 text-orange-700 ring-orange-600/10' },
  'on-due': { label: 'PM On Due', chip: 'bg-blue-50 text-blue-600 ring-blue-600/10' },
  'over-due': { label: 'PM Over Due', chip: 'bg-red-50 text-red-700 ring-red-600/10' },
}

export const PM_STATE_RANK = {
  'over-due': 0,
  'overdue-remind': 1,
  'on-due': 2,
  'pre-alert': 4,
  tracked: 5,
}

/* Verify + Record (NG chain) — Need Scrape → Need PR → Already have PR → New One Replacement */
export const MAINTENANCE_NG_OUTCOMES = [
  { value: 'Need Scrape', label: 'Need Scrape (Red color)', tone: 'red', status: 'Scrape' },
  { value: 'Need PR', label: 'Need PR (Red color)', tone: 'red', status: 'PR' },
  { value: 'Already have PR', label: 'Already have PR (Yellow)', tone: 'amber', status: 'PR Ready' },
  { value: 'New One Replacement', label: 'New One Replacement', tone: 'purple', status: 'Replaced' },
]

/* Order actions (NG chain → Order page) */
export const ORDER_ACTIONS = [
  {
    value: 'Need Scrape',
    label: 'Need Scrape (Red color)',
    hint: 'ส่ง Scrape / Re-surface',
    status: 'Scrape',
    tone: 'red',
  },
  {
    value: 'Need PR',
    label: 'Need PR (Red color)',
    hint: 'เปิด PR ขออะไหล่ใหม่',
    status: 'PR',
    tone: 'red',
  },
  {
    value: 'Already have PR',
    label: 'Already have PR (Yellow)',
    hint: 'มี PR อยู่แล้ว รออะไหล่',
    status: 'PR Ready',
    tone: 'amber',
  },
  {
    value: 'New One Replacement',
    label: 'New One Replacement',
    hint: 'สั่งทำ Fixture ตัวใหม่แทน',
    status: 'Replaced',
    tone: 'purple',
  },
  {
    value: 'Restock',
    label: 'Restock → In Stock',
    hint: 'ซ่อม / เปลี่ยนเสร็จ กลับเข้า Stock',
    status: 'In Stock',
    tone: 'emerald',
  },
]

/* User status (users.status : string) */
export const USER_STATUSES = ['Unsigned', 'Signed', 'Admin']

export const ROLE = {
  isAdmin: (role) => /admin/i.test(String(role || '')),
}

export function fixtureTone(status) {
  return (
    FIXTURE_STATUS_TONE[status] || {
      label: status || 'Unknown',
      chip: 'bg-slate-100 text-slate-600 ring-slate-500/10',
      dot: 'bg-slate-400',
    }
  )
}

export function requestTone(status) {
  return (
    REQUEST_STATUS_TONE[status] || {
      label: status || 'Unknown',
      chip: 'bg-slate-100 text-slate-600 ring-slate-500/10',
      dot: 'bg-slate-400',
    }
  )
}

export function pmTone(state) {
  return (
    PM_STATE_TONE[state] || {
      label: state || '-',
      chip: 'bg-slate-100 text-slate-500 ring-slate-500/10',
    }
  )
}

export function orderActionTone(value) {
  const action = ORDER_ACTIONS.find((item) => item.value === value)
  return action?.tone || 'slate'
}
