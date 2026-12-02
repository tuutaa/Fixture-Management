import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/RequestPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

const requesterBlock = `          <section>
            <SectionHeader
              title={t('ผู้ขอ (Requester)', 'Requester')}
              description={t('กรอก Emp ID เพื่อดึงชื่อ-สกุลจาก DB', 'Enter Emp ID to auto-fill name from DB')}
              className="mb-3"
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <FormField label={t('Emp ID', 'Emp ID')} required>
                <Input
                  className="font-mono"
                  value={reqEmpId}
                  onChange={(e) => setReqEmpId(e.target.value)}
                  placeholder={t('เช่น 86041612', 'e.g. 86041612')}
                />
              </FormField>
              <FormField label={t('ชื่อ', 'Name')}>
                <Input
                  value={reqName}
                  readOnly
                  disabled
                  className="cursor-not-allowed bg-slate-100 text-slate-500"
                  placeholder={reqUserLoading ? t('กำลังโหลด…', 'Loading…') : ''}
                />
              </FormField>
              <FormField label={t('นามสกุล', 'Last name')}>
                <Input
                  value={reqLastName}
                  readOnly
                  disabled
                  className="cursor-not-allowed bg-slate-100 text-slate-500"
                />
              </FormField>
            </div>
          </section>

`

// Find the change model method section start
const cmMethodMarker = "          {isChangeModel ? (\n            <section className=\"rounded-2xl border border-blue-200 bg-blue-50/60 p-4\">"
const idx = s.indexOf(cmMethodMarker)
if (idx < 0) { console.log('cm method not found'); process.exit(1) }

// Remove requester block from current location
if (!s.includes(requesterBlock)) { console.log('requester block not found'); process.exit(1) }
s = s.replace(requesterBlock, '', 1)

// Insert requester block before change model method section
s = s.replace(cmMethodMarker, requesterBlock + cmMethodMarker, 1)

if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')