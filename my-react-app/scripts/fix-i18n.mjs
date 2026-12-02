import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/lib/i18n.js'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
s = s.replace(
  "'บันทึกการยืนยันจากผู้ขอแล้ว — รอช่างที่รับงานสแกนและยืนยัน': 'Requester confirmation recorded — waiting for the assignee to scan and confirm',",
  "'บันทึกการยืนยันจากผู้ขอแล้ว — รอช่างที่รับงานสแกนและยืนยัน': 'Requester confirmation recorded — waiting for the technician to scan and confirm',",
  1
)
s = s.replace(
  "'บันทึกการยืนยันจากช่างแล้ว — รอผู้ขอยืนยัน': 'Assignee confirmation recorded — waiting for the requester to confirm',",
  "'บันทึกการยืนยันจากช่างแล้ว — รอผู้ขอยืนยัน': 'Technician confirmation recorded — waiting for the requester to confirm',",
  1
)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')