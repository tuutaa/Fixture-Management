import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

const old = `                          const shown = standard || actual
                          const tooltip = standard`
const neu = `                          if (isOpen) {
                            return (
                              <td key={position} className="border-r border-slate-100 px-1 py-1 text-left align-top" title={sns.join('\\n')}>
                                <div className="flex flex-wrap gap-0.5">
                                  {sns.length ? sns.map((sn) => (
                                    <span key={sn} className="rounded bg-blue-50 px-1 py-0.5 font-mono text-[8px] font-semibold text-blue-700 ring-1 ring-blue-100">
                                      {sn}
                                    </span>
                                  )) : (
                                    <span className="text-[9px] text-slate-400">{actual || standard}</span>
                                  )}
                                </div>
                              </td>
                            )
                          }
                          const shown = standard || actual
                          const tooltip = standard`
if (!s.includes(old)) { console.log('old not found'); process.exit(1) }
s = s.replace(old, neu, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')