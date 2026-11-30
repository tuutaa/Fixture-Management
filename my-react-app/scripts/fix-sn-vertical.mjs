import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

const old = `                          {isOpen ? (
                            <div className="flex flex-col items-center gap-0.5">
                              {sns.map((sn) => (
                                <span key={sn} className="rounded bg-blue-50 px-1 py-0.5 font-mono text-[8px] font-semibold text-blue-700 ring-1 ring-blue-100" title={sn}>
                                  {sn}
                                </span>
                              ))}
                              {!sns.length ? <span className="text-[9px] text-slate-400">{shown}</span> : null}
                            </div>
                          ) : (`

const neu = `                          {isOpen ? (
                            <div className="flex flex-col items-center gap-0.5">
                              {sns.map((sn) => (
                                <span key={sn} className="font-mono text-[8px] font-semibold text-blue-700" title={sn} style={{writingMode:'vertical-rl', textOrientation:'mixed'}}>
                                  {sn}
                                </span>
                              ))}
                              {!sns.length ? <span className="text-[9px] text-slate-400">{shown}</span> : null}
                            </div>
                          ) : (`

if (!s.includes(old)) { console.log('old not found'); process.exit(1) }
s = s.replace(old, neu, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')