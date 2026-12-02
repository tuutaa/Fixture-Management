import {
  Boxes,
  FilePlus2,
  History,
  LayoutDashboard,
  PencilLine,
  ScanLine,
  ShoppingCart,
  Users as UsersIcon,
  Wrench,
} from 'lucide-react'
import { ROLE } from './constants'

export const NAV_GROUPS = [
  {
    labelTh: 'ติดตามงาน',
    labelEn: 'MONITOR',
    items: [
      {
        key: 'dashboard',
        labelTh: 'แดชบอร์ด',
        labelEn: 'Dashboard',
        hintTh: 'ภาพรวม Fixture',
        hintEn: 'Fixture overview',
        icon: LayoutDashboard,
      },
    ],
  },
  {
    labelTh: 'รายงานงาน',
    labelEn: 'REPORT',
    items: [
      {
        key: 'order',
        labelTh: 'ออเดอร์',
        labelEn: 'Order',
        hintTh: 'ต้อง Scrape · PR · เปลี่ยนรุ่น',
        hintEn: 'Need Scrape · PR · Replacement',
        icon: ShoppingCart,
      },
      {
        key: 'request',
        labelTh: 'คำขอ',
        labelEn: 'Request',
        hintTh: 'เปลี่ยนรุ่น / Fixture เสีย',
        hintEn: 'Change Model / Breakdown',
        icon: FilePlus2,
      },
    ],
  },
  {
    labelTh: 'ข้อมูล',
    labelEn: 'DATA',
    items: [
      {
        key: 'register',
        labelTh: 'ลงทะเบียน Fixture',
        labelEn: 'Register fixture',
        hintTh: 'ลงทะเบียน Fixture ใหม่',
        hintEn: 'Register a new fixture',
        icon: ScanLine,
      },
      {
        key: 'fixtures',
        labelTh: 'Fixture Detail',
        labelEn: 'Fixture Detail',
        hintTh: 'รายการ Fixture ทั้งหมด',
        hintEn: 'All fixtures',
        icon: Boxes,
      },
      {
        key: 'edit',
        labelTh: 'แก้ไข',
        labelEn: 'Edit',
        hintTh: 'แก้ไขข้อมูล Fixture',
        hintEn: 'Edit fixture data',
        icon: PencilLine,
      },
      {
        key: 'pm',
        labelTh: 'PM และซ่อมบำรุง',
        labelEn: 'PM & Maintenance',
        hintTh: 'วางแผน PM · ตรวจ OK / NG',
        hintEn: 'Plan PM · Verify OK / NG',
        icon: Wrench,
      },
    ],
  },
  {
    labelTh: 'ประวัติ',
    labelEn: 'HISTORY',
    items: [
      {
        key: 'history',
        labelTh: 'ประวัติ',
        labelEn: 'History',
        hintTh: 'ประวัติการทำรายการ',
        hintEn: 'Transaction history',
        icon: History,
      },
    ],
  },
  {
    labelTh: 'ผู้ดูแลระบบ',
    labelEn: 'ADMIN',
    items: [
      {
        key: 'users',
        labelTh: 'ผู้ใช้งาน',
        labelEn: 'Users',
        hintTh: 'จัดการผู้ใช้งานและสถานะ',
        hintEn: 'Manage users and status',
        icon: UsersIcon,
      },
    ],
  },
]

export const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items)
export const DEFAULT_PAGE = 'dashboard'

/* Signed users are shop-floor operators: Order + Request only. Admins keep
 * the full navigation. Status comes from /api/login and is persisted locally. */
export const SIGNED_ONLY_PAGES = ['order', 'request']
export const SIGNED_DEFAULT_PAGE = 'order'

export const isAdminUser = (user) =>
  !!user && (ROLE.isAdmin(user?.role) || /^admin$/i.test(String(user?.status || '').trim()))

export const isSignedOnlyUser = (user) =>
  !!user && !isAdminUser(user) && /^signed$/i.test(String(user?.status || '').trim())

export const isGuest = (user) => !user

export const allowedPagesFor = (user) =>
  !user || isSignedOnlyUser(user)
    ? SIGNED_ONLY_PAGES
    : ALL_NAV_ITEMS.map((item) => item.key)

export const isPageAllowed = (page, user) => allowedPagesFor(user).includes(page)

export const defaultPageFor = (user) =>
  !user || isSignedOnlyUser(user) ? SIGNED_DEFAULT_PAGE : DEFAULT_PAGE

/* Dashboard -> Fixture Detail hand-off. The focus is kept in memory + storage
 * until the destination page has initialised its filters, so React StrictMode's
 * double effect run cannot consume it before the first real render. */
const FIXTURE_FOCUS_KEY = 'dashboardFixtureFocus'
let pendingFixtureFocus = null

export function setFixtureFocus(focus) {
  pendingFixtureFocus = focus || {}
  try {
    localStorage.setItem(FIXTURE_FOCUS_KEY, JSON.stringify(pendingFixtureFocus))
  } catch {
    /* ignore */
  }
}

export function peekFixtureFocus() {
  if (pendingFixtureFocus) return pendingFixtureFocus
  try {
    const raw = localStorage.getItem(FIXTURE_FOCUS_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function clearFixtureFocus() {
  pendingFixtureFocus = null
  try {
    localStorage.removeItem(FIXTURE_FOCUS_KEY)
  } catch {
    /* ignore */
  }
}
