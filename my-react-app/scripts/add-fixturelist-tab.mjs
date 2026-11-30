import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/EditFixturePage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
const old = "      )}\n\n      {/* Storage Create/Edit Modal */}"
const neu = "      ) : (\n        <div className=\"space-y-4\">\n          <Card className=\"p-4 sm:p-5\">\n            <SectionHeader\n              icon={ClipboardList}\n              title={t('Fixture List', 'Fixture List')}\n              desc={t('นำเข้า/ส่งออก Fixture List ผ่านไฟล์ Excel', 'Import/export fixture list via Excel files')}\n              className=\"mb-4\"\n            />\n            <p className=\"text-[11px] text-slate-500\">\n              {t('ใช้หน้า Fixture Detail เพื่อนำเข้าหรือส่งออกข้อมูล Fixture List', 'Use the Fixture Detail page to import or export fixture list data.')}\n            </p>\n          </Card>\n        </div>\n      )}\n\n      {/* Storage Create/Edit Modal */}"
if (!s.includes(old)) { console.log('old not found'); process.exit(1) }
s = s.replace(old, neu, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')