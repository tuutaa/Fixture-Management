export const cn = (...parts) => parts.filter(Boolean).join(' ')

/* Dates follow the UI language (LanguageContext owns the choice and mirrors
 * it to localStorage['app_lang']): Thai shows Thai month abbreviations with
 * the Buddhist year (10 ธ.ค. 2569, Latin digits), English keeps the previous
 * en-GB style (10 Dec 2026). formatDate & friends are plain functions used
 * all over the app, so they resolve the language from storage / the setter
 * below instead of taking a lang argument at every call site. */
const normalizeUiLang = (value) =>
  value === 'ENG' || value === 'en' || value === 'eng' || value === 'EN' ? 'ENG' : 'TH'

let uiLang = 'TH'
try {
  uiLang = normalizeUiLang(globalThis.localStorage?.getItem('app_lang'))
} catch {
  /* no storage available (e.g. node tests) — keep the TH default */
}

export function setUiLang(lang) {
  uiLang = normalizeUiLang(lang)
}

export function getUiLang() {
  try {
    const stored = globalThis.localStorage?.getItem('app_lang')
    if (stored) return normalizeUiLang(stored)
  } catch {
    /* fall through to the in-memory value */
  }
  return uiLang
}

const dateLocale = () => (getUiLang() === 'TH' ? 'th-TH-u-nu-latn' : 'en-GB')

export function parseDate(value) {
  if (!value) return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value

  const raw = String(value).trim()
  if (!raw) return null

  // Gregorian ISO first (BE years like 2569-08-12 must fall through to the
  // Buddhist Era branch below, otherwise they parse as year 2569 AD)
  const iso = new Date(raw)
  if (
    !Number.isNaN(iso.getTime()) &&
    /^\d{4}-\d{2}-\d{2}/.test(raw) &&
    Number(raw.slice(0, 4)) <= 2400
  )
    return iso

  // Buddhist Era "2568-05-20" -> Gregorian
  const beMatch = raw.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (beMatch && Number(beMatch[1]) > 2400) {
    const year = Number(beMatch[1]) - 543
    const parsed = new Date(`${year}-${beMatch[2]}-${beMatch[3]}T00:00:00`)
    if (!Number.isNaN(parsed.getTime())) return parsed
  }

  // DD/MM/YYYY (Thai style)
  const dmy = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/)
  if (dmy) {
    let year = Number(dmy[3])
    if (year > 2400) year -= 543
    const parsed = new Date(year, Number(dmy[2]) - 1, Number(dmy[1]))
    if (!Number.isNaN(parsed.getTime())) return parsed
  }

  return Number.isNaN(iso.getTime()) ? null : iso
}

export function formatDate(value, fallback = '-') {
  const date = parseDate(value)
  if (!date) return fallback
  return new Intl.DateTimeFormat(dateLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

/* Date + weekday, e.g. "พ. 10 ธ.ค. 2569" / "Wed, 10 Dec 2026". */
export function formatDateLong(value, fallback = '-') {
  const date = parseDate(value)
  if (!date) return fallback
  return new Intl.DateTimeFormat(dateLocale(), {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

export function formatDateTime(value, fallback = '-') {
  const date = parseDate(value)
  if (!date) return fallback
  return new Intl.DateTimeFormat(dateLocale(), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)
}

export function formatTime(value, fallback = '-') {
  const date = parseDate(value)
  if (!date) return fallback
  return new Intl.DateTimeFormat(dateLocale(), {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date)
}

/* Rewrites ISO / DD/MM/YYYY dates embedded in free text (server messages,
 * history details authored as "…ถึง 2026-12-20") to the UI language's date
 * style. Full ISO datetimes (with a T suffix) are left untouched. */
export function localizeDatesInText(text) {
  if (typeof text !== 'string' || !text) return text
  return text.replace(
    /\b\d{4}-\d{2}-\d{2}(?![T\d])|\b\d{1,2}\/\d{1,2}\/\d{4}\b/g,
    (match) => formatDate(match, match),
  )
}

export function formatDuration(ms, t = (th) => th) {
  if (!ms || ms < 0) return '-'
  const totalMinutes = Math.floor(ms / 60000)
  if (totalMinutes < 1) {
    return `${Math.max(1, Math.round(ms / 1000))} ${t('วิ', 'sec')}`
  }
  if (totalMinutes < 60) return `${totalMinutes} ${t('นาที', 'min')}`
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  if (hours < 24) return `${hours} ${t('ชม.', 'hr')} ${minutes} ${t('น.', 'min')}`
  const days = Math.floor(hours / 24)
  return `${days} ${t('วัน', 'days')} ${hours % 24} ${t('ชม.', 'hr')}`
}

export function daysUntil(value) {
  const date = parseDate(value)
  if (!date) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  date.setHours(0, 0, 0, 0)
  return Math.round((date - today) / 86400000)
}

export function expiryState(value) {
  const days = daysUntil(value)
  if (days === null) return 'none'
  /* Expiring today already counts as expired (not "within 3 days"). */
  if (days <= 0) return 'expired'
  if (days <= 3) return 'near'
  return 'valid'
}

export function toDateInput(value) {
  const date = parseDate(value)
  if (!date) return ''
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function initials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('')
}

export function safeImage(path) {
  if (!path) return ''
  if (/^https?:\/\//i.test(path) || path.startsWith('/')) return path
  return `/images/${path}`
}

export function employeeLabel(employee) {
  if (!employee) return ''
  return [employee.Name, employee.name, employee.LastName, employee.lastname]
    .filter(Boolean)
    .join(' ')
}

/** person object per flow: { empId, name, lastname, date } */
export function personLabel(person) {
  if (!person) return '-'
  const name = [person.name, person.lastname].filter(Boolean).join(' ')
  if (name) return person.empId ? `${name} (${person.empId})` : name
  return person.empId || '-'
}
