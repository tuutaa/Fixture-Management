import fs from 'node:fs'
import path from 'node:path'
const root = 'D:/TIW/Webapp/Fixture Management/my-react-app/src'
function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const full = path.join(dir, f)
    const stat = fs.statSync(full)
    if (stat.isDirectory()) walk(full)
    else if (/\.(js|jsx)$/.test(f)) {
      const content = fs.readFileSync(full, 'utf8')
      const lines = content.split('\n')
      lines.forEach((l, i) => {
        if (l.includes('/breakdown')) console.log(full + ':' + (i+1) + ': ' + l.trim().slice(0, 120))
      })
    }
  }
}
walk(root)