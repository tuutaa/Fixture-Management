import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/lib/navigation.js'
let s = fs.readFileSync(p, 'utf8')
const lines = s.split(/\r?\n/)
for (let i = 126; i <= 141; i++) console.log(i+1, JSON.stringify(lines[i]))