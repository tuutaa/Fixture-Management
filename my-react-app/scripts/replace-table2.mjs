import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

const divMarker = '          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">'
const divStart = s.indexOf(divMarker)
if (divStart < 0) { console.log('div not found'); process.exit(1) }
const modalIdx = s.indexOf('<Modal', divStart)
const endDiv = s.lastIndexOf('</div>', modalIdx)
const closingParen = s.indexOf(')', endDiv)
const newlineAfter = s.indexOf('\n', closingParen) + 1
console.log('divStart', divStart, 'endDiv', endDiv)

const replacement = [
"          <div className=\"overflow-x-auto rounded-xl border border-slate-200 bg-white\">",
"            <table className=\"border-collapse text-left text-[11px]\">",
"              <thead>",
"                <tr className=\"bg-slate-50\">",
"                  <th className=\"sticky left-0 top-0 z-30 min-w-[78px] border-b border-r border-slate-200 bg-slate-50 px-2 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-slate-500\">",
"                    {t('Line', 'Line')}",
"                  </th>",
"                  <th className=\"sticky left-[78px] top-0 z-30 min-w-[120px] border-b border-r border-slate-200 bg-slate-50 px-2 py-2 text-[10px] font-black uppercase tracking-[0.12em] text-slate-500\">",
"                    {t('Model', 'Model')}",
"                  </th>",
"                  {matrix.positions.map((position) => (",
"                    <th key={position} className=\"sticky top-0 z-20 w-[30px] min-w-[30px] border-b border-r border-slate-200 bg-slate-50 px-0 py-1 text-center text-[9px] font-bold text-slate-500\" title={position} style={{writingMode:'vertical-rl', textOrientation:'mixed', height:'80px'}}>",
"                      {position}",
"                    </th>",
"                  ))}",
"                </tr>",
"              </thead>",
"              <tbody>",
"                {matrix.rows.map((row) => (",
"                  <tr key={row.id} className=\"border-b border-slate-100\">",
"                    <td className=\"sticky left-0 z-10 min-w-[78px] border-r border-slate-100 bg-white px-2 py-1.5 text-[11px] font-bold text-slate-700\">",
"                      {row.line || '-'}",
"                    </td>",
"                    <td className=\"sticky left-[78px] z-10 min-w-[120px] border-r border-slate-100 bg-white px-2 py-1.5 font-mono text-[10px] font-semibold text-slate-600\">",
"                      {row.model || '-'}",
"                    </td>",
"                    {matrix.positions.map((position) => {",
"                      const sns = row.cell.get(position) || []",
"                      const actual = row.cellCount?.get(position) || sns.length",
"                      const standard = row.cellStandard?.get(position) || 0",
"                      if (!sns.length && !actual && !standard) return (",
"                        <td key={position} className=\"border-r border-slate-100 px-0 py-1 text-center text-[9px] text-slate-300\">",
"                          -",
"                        </td>",
"                      )",
"                      const key = row.id + '|' + position",
"                      const isOpen = expandedCells.has(key)",
"                      const shown = standard || actual",
"                      return (",
"                        <td key={position} className=\"border-r border-slate-100 px-0 py-1 text-center align-top\">",
"                          <button",
"                            type=\"button\"",
"                            onClick={() => setExpandedCells((prev) => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n })}",
"                            className={\"inline-flex h-4 min-w-[18px] items-center justify-center rounded px-0.5 text-[9px] font-black transition \" + (isOpen ? 'bg-blue-600 text-white' : (standard ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'))}",
"                            title={sns.join('\\n')}",
"                          >",
"                            {shown}",
"                          </button>",
"                          {isOpen && sns.length ? (",
"                            <div className=\"mt-1 flex flex-wrap gap-0.5 justify-center\">",
"                              {sns.map((sn) => (",
"                                <span key={sn} className=\"rounded bg-blue-50 px-1 py-0.5 font-mono text-[8px] font-semibold text-blue-700 ring-1 ring-blue-100\" title={sn}>",
"                                  {sn}",
"                                </span>",
"                              ))}",
"                            </div>",
"                          ) : null}",
"                        </td>",
"                      )",
"                    })}",
"                  </tr>",
"                ))}",
"              </tbody>",
"            </table>",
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