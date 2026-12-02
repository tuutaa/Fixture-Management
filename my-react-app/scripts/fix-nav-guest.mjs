import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/lib/navigation.js'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
const old = `export const isAdminUser = (user) =>
  ROLE.isAdmin(user?.role) || /^admin$/i.test(String(user?.status || '').trim())

export const isSignedOnlyUser = (user) =>
  !isAdminUser(user) && /^signed$/i.test(String(user?.status || '').trim())

export const allowedPagesFor = (user) =>
  isSignedOnlyUser(user)
    ? SIGNED_ONLY_PAGES
    : ALL_NAV_ITEMS.map((item) => item.key)

export const defaultPageFor = (user) =>
  isSignedOnlyUser(user) ? SIGNED_DEFAULT_PAGE : DEFAULT_PAGE`
const neu = `export const isAdminUser = (user) =>
  !!user && (ROLE.isAdmin(user?.role) || /^admin$/i.test(String(user?.status || '').trim()))

export const isSignedOnlyUser = (user) =>
  !!user && !isAdminUser(user) && /^signed$/i.test(String(user?.status || '').trim())

export const isGuest = (user) => !user

export const allowedPagesFor = (user) =>
  !user || isSignedOnlyUser(user)
    ? SIGNED_ONLY_PAGES
    : ALL_NAV_ITEMS.map((item) => item.key)

export const defaultPageFor = (user) =>
  !user || isSignedOnlyUser(user) ? SIGNED_DEFAULT_PAGE : DEFAULT_PAGE`
if (!s.includes(old)) { console.log('old not found'); process.exit(1) }
s = s.replace(old, neu, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')