import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

const old = `                      const key = row.id + '|' + position
                      const isOpen = expandedCells.has(key)
                      const shown = standard || actual
                      return (
                        <td key={position} className="border-r border-slate-100 px-0 py-1 text-center align-top">
                          <button
                            type="button"
                            onClick={() => setExpandedCells((prev) => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n })}
                            className={"inline-flex h-4 min-w-[18px] items-center justify-center rounded px-0.5 text-[9px] font-black transition " + (isOpen ? 'bg-blue-600 text-white' : (standard ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'))}
                            title={sns.join('\\n')}
                          >
                            {shown}
                          </button>
                          {isOpen && sns.length ? (
                            <div className="mt-1 flex flex-wrap gap-0.5 justify-center">
                              {sns.map((sn) => (
                                <span key={sn} className="rounded bg-blue-50 px-1 py-0.5 font-mono text-[8px] font-semibold text-blue-700 ring-1 ring-blue-100" title={sn}>
                                  {sn}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </td>
                      )`

const neu = `                      const key = row.id + '|' + position
                      const isOpen = expandedCells.has(key)
                      const shown = standard || actual
                      return (
                        <td key={position} className="border-r border-slate-100 px-0 py-1 text-center align-top">
                          <button
                            type="button"
                            onClick={() => setExpandedCells((prev) => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n })}
                            className={"inline-flex min-h-[16px] min-w-[18px] items-center justify-center rounded px-0.5 text-[9px] font-black transition " + (isOpen ? 'bg-blue-600 text-white' : (standard ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'))}
                            title={sns.join('\\n')}
                          >
                            {shown}
                          </button>
                          {isOpen && sns.length ? (
                            <div className="mt-0.5 flex flex-col items-center gap-0.5">
                              {sns.map((sn) => (
                                <span key={sn} className="w-full rounded bg-blue-50 px-1 py-0.5 font-mono text-[8px] font-semibold text-blue-700 ring-1 ring-blue-100" title={sn}>
                                  {sn}
                                </span>
                              ))}
                            </div>
                          ) : null}
                        </td>
                      )`

if (!s.includes(old)) { console.log('old not found'); process.exit(1) }
s = s.replace(old, neu, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')