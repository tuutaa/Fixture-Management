import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/RequestPage.jsx'
let s = fs.readFileSync(p, 'utf8')
const lines = s.split(/\r?\n/)
for (let i = 425; i <= 433; i++) console.log(i+1, JSON.stringify(lines[i]))