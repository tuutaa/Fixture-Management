import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/HistoryPage.jsx'
let s = fs.readFileSync(p, 'utf8')
const lines = s.split(/\r?\n/)
for (let i = lines.length - 1; i >= 0; i--) {
  if (lines[i].trim() === '</div>' || lines[i].trim() === ')') {
    console.log(i+1, JSON.stringify(lines[i]))
    if (i < lines.length - 5) break
  }
}