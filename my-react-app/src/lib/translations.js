/* Central UI copy catalog for the language switcher.
 * Abbreviations (PM / 4M / SN / PR / NG / Doc NO.) stay as-is. */

/* Many Thai strings were authored with English loanwords in them
 * (Line / Model / Fixture / ...). When Thai is displayed, rewrite those
 * words to their standard Thai spelling (ไลน์ / โมเดล / ฟิกซ์เจอร์ / ...)
 * so every screen reads consistently without rewriting each call site.
 * English output is never touched. */
const THAI_PHRASES = [
  ['Fixture Management', 'ระบบจัดการฟิกซ์เจอร์'],
  ['Fixture Base', 'ฐานฟิกซ์เจอร์'],
  ['fixture base', 'ฐานฟิกซ์เจอร์'],
  ['Fixture List', 'รายการฟิกซ์เจอร์'],
  ['Fixture ID', 'รหัสฟิกซ์เจอร์'],
  ['Storage Location', 'ตำแหน่งเก็บ'],
  ['storage location', 'ตำแหน่งเก็บ'],
  ['Process Type', 'ประเภทกระบวนการ'],
  ['process type', 'ประเภทกระบวนการ'],
  ['Serial Number', 'หมายเลขซีเรียล'],
  ['serial number', 'หมายเลขซีเรียล'],
  ['Change Model', 'เปลี่ยนโมเดล'],
  ['change model', 'เปลี่ยนโมเดล'],
  ['In Stock', 'ในสต็อก'],
  ['In Use', 'ใช้งานอยู่'],
  ['Part Rotor No.', 'หมายเลขโรเตอร์'],
  ['Emp ID', 'รหัสพนักงาน'],
  ['PM & Maintenance', 'PM และซ่อมบำรุง'],
  ['Issue Spare', 'จ่ายตัวสำรอง'],
]

const THAI_WORDS = {
  Line: 'ไลน์', Lines: 'ไลน์', line: 'ไลน์', lines: 'ไลน์',
  Model: 'โมเดล', Models: 'โมเดล', model: 'โมเดล', models: 'โมเดล',
  Fixture: 'ฟิกซ์เจอร์', Fixtures: 'ฟิกซ์เจอร์', fixture: 'ฟิกซ์เจอร์', fixtures: 'ฟิกซ์เจอร์',
  Status: 'สถานะ', status: 'สถานะ',
  Step: 'ขั้นตอน', Steps: 'ขั้นตอน', step: 'ขั้นตอน', steps: 'ขั้นตอน',
  Process: 'กระบวนการ', process: 'กระบวนการ',
  Position: 'ตำแหน่ง', Positions: 'ตำแหน่ง', position: 'ตำแหน่ง', positions: 'ตำแหน่ง',
  Storage: 'ตำแหน่งเก็บ', storage: 'ตำแหน่งเก็บ',
  Location: 'สถานที่', location: 'สถานที่',
  Usage: 'การใช้งาน',
  Expired: 'หมดอายุแล้ว', Expire: 'หมดอายุ', Expiration: 'หมดอายุ', Exp: 'หมดอายุ',
  Timeline: 'ไทม์ไลน์',
  Dashboard: 'แดชบอร์ด',
  History: 'ประวัติ',
  Revision: 'รีวิชั่น', revision: 'รีวิชั่น',
  Type: 'ประเภท', Types: 'ประเภท', type: 'ประเภท', types: 'ประเภท',
  Order: 'ออเดอร์', Orders: 'ออเดอร์', order: 'ออเดอร์', orders: 'ออเดอร์',
  Request: 'คำขอ', Requests: 'คำขอ', request: 'คำขอ', requests: 'คำขอ',
  User: 'ผู้ใช้', Users: 'ผู้ใช้', user: 'ผู้ใช้', users: 'ผู้ใช้',
  Admin: 'แอดมิน', admin: 'แอดมิน',
  Verify: 'ตรวจสอบ', verify: 'ตรวจสอบ',
  Breakdown: 'แจ้งเสีย', breakdown: 'แจ้งเสีย',
  Scrape: 'สแครป', scrape: 'สแครป',
  Stock: 'สต็อก', stock: 'สต็อก',
  Import: 'นำเข้า', Imports: 'นำเข้า', import: 'นำเข้า', imports: 'นำเข้า',
  Search: 'ค้นหา', search: 'ค้นหา',
  Maintenance: 'ซ่อมบำรุง', maintenance: 'ซ่อมบำรุง',
  Base: 'ฐาน', base: 'ฐาน',
  Rotor: 'โรเตอร์', rotor: 'โรเตอร์',
  Description: 'รายละเอียด', description: 'รายละเอียด',
  Current: 'ปัจจุบัน', current: 'ปัจจุบัน',
  Management: 'การจัดการ',
  Register: 'ลงทะเบียน', register: 'ลงทะเบียน',
  Success: 'สำเร็จ', success: 'สำเร็จ',
  Password: 'รหัสผ่าน', password: 'รหัสผ่าน',
  Mainline: 'ไลน์หลัก', MainLine: 'ไลน์หลัก', mainline: 'ไลน์หลัก',
  Spare: 'ตัวสำรอง', spare: 'ตัวสำรอง',
}

const THAI_WORD_PATTERN = new RegExp(
  `\\b(${Object.keys(THAI_WORDS).sort((a, b) => b.length - a.length).join('|')})\\b`,
  'g',
)

export const normalizeThaiCopy = (value) => {
  if (typeof value !== 'string' || !value) return value
  let out = value
  for (const [from, to] of THAI_PHRASES) out = out.split(from).join(to)
  return out.replace(THAI_WORD_PATTERN, (word) => THAI_WORDS[word] || word)
}
export const UI_TEXT = {
  thai: ['ไทย', 'Thai'],
  english: ['อังกฤษ', 'English'],
  liveSnapshot: ['สถานะล่าสุด', 'Live snapshot'],
  byLine: ['ตามไลน์', 'By line'],
  workflow: ['ขั้นตอนงาน', 'Workflow'],
  status: ['สถานะ', 'Status'],
  types: ['ประเภท', 'Types'],
  process: ['กระบวนการ', 'Process'],
  focus: ['โฟกัส', 'Focus'],
  dueOverdue: ['ครบ / เกินกำหนด', 'Due / overdue'],
  topBreakdown: ['Breakdown สูงสุด', 'Top breakdown'],
  activeFleet: ['Fixture ที่ใช้งาน', 'Active fleet'],
  latestRequests: ['คำขอล่าสุด', 'Latest requests'],
  last7Days: ['7 วัน', '7d'],
  inUseShort: ['ใช้งาน', 'In Use'],
  stockShort: ['สต็อก', 'Stock'],
  maintShort: ['ซ่อม', 'Maint.'],
  ngShort: ['NG', 'NG'],
  pmShort: ['PM', 'PM'],
  notAvailable: ['ไม่มีข้อมูล', 'N/A'],
  mockData: ['ข้อมูลจำลอง', 'Mock data'],
  waitingCaps: ['รอดำเนินการ', 'WAITING'],
  progressCaps: ['กำลังดำเนินการ', 'PROGRESS'],
  holdCaps: ['พักงาน', 'HOLD'],
  verifyCaps: ['ตรวจสอบ', 'VERIFY'],
  doneCaps: ['เสร็จสิ้น', 'DONE'],
  fixtureIntelligence: ['ข้อมูลเชิงลึก Fixture', 'Fixture Intelligence'],
  dashboard: ['แดชบอร์ด', 'Dashboard'],
  refresh: ['รีเฟรช', 'Refresh'],
  statusOverview: ['ภาพรวมสถานะ Fixture', 'Fixture status overview'],
  expiryPmOverview: ['ภาพรวมหมดอายุ / PM', 'Expiration / PM overview'],
  attentionRequired: ['ต้องดำเนินการด่วน', 'Attention required'],
  recentActivity: ['กิจกรรมล่าสุด', 'Recent activity'],
  viewAll: ['ดูทั้งหมด', 'View all'],
  view: ['ดู', 'View'],
  totalFixtures: ['Fixture ทั้งหมด', 'Total fixtures'],
  inUseKpi: ['ใช้งานที่ไลน์', 'In Use'],
  inStockKpi: ['ในสต็อก', 'In Stock'],
  maintenanceKpi: ['ซ่อมบำรุง', 'Maintenance'],
  expired3Kpi: ['หมดอายุใน 3 วัน', 'Expired in 3 Days'],
  expiredKpi: ['หมดอายุแล้ว', 'Expired'],
  allLines: ['ทุกไลน์', 'All lines'],
  readyToIssue: ['พร้อมเบิกจ่าย', 'Ready to issue'],
  inRepairQueue: ['อยู่ในคิวซ่อม', 'In repair queue'],
  expiringSoonHint: ['จะหมดอายุภายใน 3 วัน', 'Expiring within 3 days'],
  alreadyExpiredHint: ['หมดอายุแล้ว', 'Already expired'],
  within3Days: ['ภายใน 3 วัน', 'Within 3 days'],
  within7Days: ['ภายใน 7 วัน (4–7)', 'Within 7 days (4–7)'],
  normal: ['ปกติ / ยังไม่ต้องดำเนินการ', 'Normal / no action'],
  pmOverdue: ['PM เกินกำหนด', 'PM overdue'],
  pmDueSoon: ['ใกล้ถึงกำหนด PM', 'PM due soon'],
  fixtureId: ['SN / Fixture ID', 'Fixture ID / SN'],
  line: ['ไลน์', 'Line'],
  model: ['โมเดล', 'Model'],
  currentStatus: ['สถานะปัจจุบัน', 'Current status'],
  pmExpDate: ['วัน PM / หมดอายุ', 'PM / expiration date'],
  remainingDays: ['วันคงเหลือ', 'Remaining days'],
  action: ['ดำเนินการ', 'Action'],
  timestamp: ['เวลา', 'Timestamp'],
  user: ['ผู้ใช้งาน', 'User'],
  requestOrder: ['คำขอ / Order', 'Request / order'],
  noAttention: ['ไม่มี Fixture ที่ต้องดำเนินการด่วน', 'No fixtures need immediate action'],
  noActivity: ['ยังไม่มีกิจกรรม', 'No activity yet'],
  noDate: ['ไม่ระบุ', 'N/A'],
  dueToday: ['ครบกำหนดวันนี้', 'Due today'],
}

export const getUiText = (key, lang) => {
  const pair = UI_TEXT[key]
  if (!pair) return key
  return lang === 'TH' ? normalizeThaiCopy(pair[0]) : (pair[1] ?? pair[0])
}
