import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/components/OrderScanModal.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
const old = `            <Input
              className="text-[11px]"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t('Action (เช่น ซ่อมสปริง, จ่ายตัวใหม่)', 'Action (e.g. spring repair, new issue)')}
            />`
const neu = `            <textarea
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-medium text-slate-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              rows={3}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={t('Action (เช่น ซ่อมสปริง, จ่ายตัวใหม่)', 'Action (e.g. spring repair, new issue)')}
            />`
if (!s.includes(old)) { console.log('old not found'); process.exit(1) }
s = s.replace(old, neu, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')