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
                  className="bg-slate-100 text-slate-500"
                  placeholder={reqUserLoading ? t('กำลังโหลด…', 'Loading…') : ''}
                />
              </FormField>
              <FormField label={t('นามสกุล', 'Last name')}>
                <Input
                  value={reqLastName}
                  readOnly
                  className="bg-slate-100 text-slate-500"
                />
              </FormField>
            </div>
          </section>

`

// Remove from current location
if (!s.includes(requesterBlock)) { console.log('requester block not found'); process.exit(1) }
s = s.replace(requesterBlock, '', 1)

// Insert after job type section (after "          </section>\n\n          {isChangeModel ? (")
const anchor = "          </section>\n\n          {isChangeModel ? ("
const insertion = "          </section>\n\n" + requesterBlock + "          {isChangeModel ? ("
if (!s.includes(anchor)) { console.log('anchor not found'); process.exit(1) }
s = s.replace(anchor, insertion, 1)

if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')