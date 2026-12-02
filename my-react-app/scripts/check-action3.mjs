import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/components/OrderScanModal.jsx'
let s = fs.readFileSync(p, 'utf8')
const lines = s.split(/\r?\n/)
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes("Action', 'Action'")) console.log(i+1, JSON.stringify(lines[i]))
}