import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/lib/navigation.js'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let lines = raw.split(/\r?\n/)

// Find isAdminUser line
const idx = lines.findIndex((l) => l === 'export const isAdminUser = (user) =>')
console.log('idx', idx)
if (idx < 0) { process.exit(1) }

// Replace lines idx..idx+1 (isAdminUser) - make it null-safe
lines[idx+1] = '  !!user && (ROLE.isAdmin(user?.role) || /^admin$/i.test(String(user?.status || \'\').trim()))'

// isSignedOnlyUser
const idx2 = lines.findIndex((l) => l === 'export const isSignedOnlyUser = (user) =>')
lines[idx2+1] = '  !!user && !isAdminUser(user) && /^signed$/i.test(String(user?.status || \'\').trim())'

// allowedPagesFor
const idx3 = lines.findIndex((l) => l === 'export const allowedPagesFor = (user) =>')
lines[idx3+1] = '  !user || isSignedOnlyUser(user)'
lines[idx3+2] = '    ? SIGNED_ONLY_PAGES'
lines[idx3+3] = '    : ALL_NAV_ITEMS.map((item) => item.key)'

// defaultPageFor
const idx4 = lines.findIndex((l) => l === 'export const defaultPageFor = (user) =>')
lines[idx4+1] = '  !user || isSignedOnlyUser(user) ? SIGNED_DEFAULT_PAGE : DEFAULT_PAGE'

// Add isGuest export after isSignedOnlyUser
const insertIdx = idx2 + 2
lines.splice(insertIdx, 0, '', 'export const isGuest = (user) => !user')

let s = lines.join('\n')
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')