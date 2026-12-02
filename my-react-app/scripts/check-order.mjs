import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/RequestPage.jsx'
let s = fs.readFileSync(p, 'utf8')
const lines = s.split(/\r?\n/)
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('ประเภทงาน') || lines[i].includes('ผู้ขอ (Requester)') || lines[i].includes('รูปแบบการเปลี่ยนรุ่น') || lines[i].includes('ข้อมูลคำขอ')) console.log(i+1, lines[i].trim().slice(0,60))
}