import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/components/OrderScanModal.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

// Remove from scan area
const oldInput = `              <Input
                className="text-[11px]"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={t('Action (เช่น ซ่อมสปริง, จ่ายตัวใหม่)', 'Action (e.g. spring repair, new issue)')}
              />`
if (!s.includes(oldInput)) { console.log('input not found'); process.exit(1) }
s = s.replace(oldInput, '', 1)

// Add after the MatchList closing (after "           ) : ( ... )" block ending at ") }")
// Insert before "           {isReturn ? ("
const anchor = "           {isReturn ? ("
const insertion = `           <div className="space-y-1">
             <p className="text-[9px] font-black uppercase tracking-[0.14em] text-slate-400">{t('Action', 'Action')}</p>
             <Input
               className="text-[11px]"
               value={reason}
               onChange={(event) => setReason(event.target.value)}
               placeholder={t('Action (เช่น ซ่อมสปริง, จ่ายตัวใหม่)', 'Action (e.g. spring repair, new issue)')}
             />
           </div>

           {isReturn ? (`
if (!s.includes(anchor)) { console.log('anchor not found'); process.exit(1) }
s = s.replace(anchor, insertion, 1)

if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')