import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
const lines = s.split('\n')
// Remove lines 141-144 (1-indexed) => indices 140-143
const startIdx = lines.findIndex((l) => l.includes('/* Excel cells carry fixture bases'))
if (startIdx >= 0) {
  // remove from startIdx to the empty line after baseOf
  let endIdx = startIdx
  while (endIdx < lines.length && lines[endIdx].trim() !== '') endIdx++
  // include the empty line
  lines.splice(startIdx, endIdx - startIdx + 1)
  s = lines.join('\n')
  if (hadCRLF) s = s.replace(/\n/g, '\r\n')
  fs.writeFileSync(p, s, 'utf8')
  console.log('done')
} else {
  console.log('not found')
}