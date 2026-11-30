import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

const divMarker = '          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">'
const divStart = s.indexOf(divMarker)
if (divStart < 0) { console.log('div not found'); process.exit(1) }
const modalIdx = s.indexOf('<Modal', divStart)
const endDiv = s.lastIndexOf('</div>', modalIdx)
const closingParen = s.indexOf(')', endDiv)
const newlineAfter = s.indexOf('\n', closingParen) + 1
console.log('divStart', divStart, 'endDiv', endDiv)

const replacement = [
"          <div className=\"grid gap-3 sm:grid-cols-2 xl:grid-cols-3\">",
"            {matrix.rows.map((row) => (",
"              <Card key={row.id} className=\"overflow-hidden\">",
"                <div className=\"flex items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/60 px-3 py-2\">",
"                  <div className=\"min-w-0\">",
"                    <p className=\"truncate text-[12px] font-black text-slate-800\">{row.line} <span className=\"text-slate-400\">/</span> {row.model}</p>",
"                  </div>",
"                  <span className=\"shrink-0 rounded-lg bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200\">",
"                    {Array.from(row.cell.values()).reduce((a, b) => a + b.length, 0)}",
"                  </span>",
"                </div>",
"                <div className=\"flex flex-wrap gap-1.5 p-3\">",
"                  {matrix.positions.map((position) => {",
"                    const sns = row.cell.get(position) || []",
"                    const actual = row.cellCount?.get(position) || sns.length",
"                    const standard = row.cellStandard?.get(position) || 0",
"                    if (!sns.length && !actual && !standard) return null",
"                    const key = row.id + '|' + position",
"                    const isOpen = expandedCells.has(key)",
"                    const shown = standard || actual",
"                    return (",
"                      <div key={position} className=\"flex flex-col\">",
"                        <button",
"                          type=\"button\"",
"                          onClick={() => setExpandedCells((prev) => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n })}",
"                          className={\"inline-flex h-6 min-w-[28px] items-center justify-center gap-1 rounded-md px-1.5 text-[9px] font-black transition \" + (isOpen ? 'bg-blue-600 text-white' : (standard ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'))}",
"                          title={position + (sns.length ? '\\n' + sns.join('\\n') : '')}",
"                        >",
"                          <span className=\"truncate max-w-[60px]\">{position.split(' ').slice(0, 2).join(' ')}</span>",
"                          <span>{shown}</span>",
"                        </button>",
"                        {isOpen && sns.length ? (",
"                          <div className=\"mt-1 flex flex-wrap gap-1\">",
"                            {sns.map((sn) => (",
"                              <span key={sn} className=\"rounded bg-blue-50 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-blue-700 ring-1 ring-blue-100\" title={sn}>",
"                                {sn}",
"                              </span>",
"                            ))}",
"                          </div>",
"                        ) : null}",
"                      </div>",
"                    )",
"                  })}",
"                </div>",
"              </Card>",
"            ))}",
"            {matrix.rows.length === 0 ? (",
"              <div className=\"flex flex-col items-center justify-center gap-2 p-10 text-center\">",
"                <Boxes className=\"h-8 w-8 text-slate-300\" />",
"                <p className=\"text-[12px] font-semibold text-slate-400\">",
"                  {t('ไม่พบรายการ Fixture', 'No fixture list found')}",
"                </p>",
"              </div>",
"            ) : null}",
"          </div>",
].join("\n")
s = s.substring(0, divStart) + replacement + s.substring(newlineAfter)
fs.writeFileSync(p, s, 'utf8')
console.log('done')