import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

// 1. Make row clickable to toggle expandedRowId
const oldTr = '                  <tr key={row.id} className="border-b border-slate-100">'
const newTr = '                  <tr key={row.id} onClick={() => setExpandedRowId((c) => (c === row.id ? \'\' : row.id))} className="cursor-pointer border-b border-slate-100 hover:bg-blue-50/40">'
if (!s.includes(oldTr)) { console.log('tr not found'); process.exit(1) }
s = s.replace(oldTr, newTr, 1)

// 2. Replace cell body: use expandedRowId instead of expandedCells
const oldCell = `                    {matrix.positions.map((position) => {
                      const sns = row.cell.get(position) || []
                      const actual = row.cellCount?.get(position) || sns.length
                      const standard = row.cellStandard?.get(position) || 0
                      if (!sns.length && !actual && !standard) return (
                        <td key={position} className="border-r border-slate-100 px-0 py-1 text-center text-[9px] text-slate-300">
                          -
                        </td>
                      )
                      const key = row.id + '|' + position
                      const isOpen = expandedCells.has(key)
                      const shown = standard || actual
                      return (
                        <td key={position} className="border-r border-slate-100 px-0 py-1 text-center align-top">
                          <button
                            type="button"
                            onClick={() => setExpandedCells((prev) => { const n = new Set(prev); if (n.has(key)) n.delete(key); else n.add(key); return n })}
                            className={"inline-block min-w-[18px] rounded px-1 py-0.5 text-[9px] font-black transition " + (isOpen ? 'bg-blue-600 text-white' : (standard ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'))}
                            title={sns.join('\\\\n')}
                          >
                            {shown}
                            {isOpen && sns.length ? (
                              <span className="mt-0.5 flex flex-wrap justify-center gap-0.5">
                                {sns.map((sn) => (
                                  <span key={sn} className="rounded bg-white/20 px-1 py-0.5 font-mono text-[8px] font-semibold" title={sn}>
                                    {sn}
                                  </span>
                                ))}
                              </span>
                            ) : null}
                          </button>
                        </td>
                      )
                    })}`

const neuCell = `                    {matrix.positions.map((position) => {
                      const sns = row.cell.get(position) || []
                      const actual = row.cellCount?.get(position) || sns.length
                      const standard = row.cellStandard?.get(position) || 0
                      if (!sns.length && !actual && !standard) return (
                        <td key={position} className="border-r border-slate-100 px-0 py-1 text-center text-[9px] text-slate-300">
                          -
                        </td>
                      )
                      const isOpen = expandedRowId === row.id
                      const shown = standard || actual
                      return (
                        <td key={position} className="border-r border-slate-100 px-0 py-1 text-center align-top">
                          {isOpen ? (
                            <div className="flex flex-col items-center gap-0.5">
                              {sns.map((sn) => (
                                <span key={sn} className="rounded bg-blue-50 px-1 py-0.5 font-mono text-[8px] font-semibold text-blue-700 ring-1 ring-blue-100" title={sn}>
                                  {sn}
                                </span>
                              ))}
                              {!sns.length ? <span className="text-[9px] text-slate-400">{shown}</span> : null}
                            </div>
                          ) : (
                            <span
                              className={\`inline-flex h-4 min-w-[18px] items-center justify-center rounded px-0.5 text-[9px] font-black \${standard ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}\`}
                              title={sns.join('\\n')}
                            >
                              {shown}
                            </span>
                          )}
                        </td>
                      )
                    })}`

if (!s.includes(oldCell)) { console.log('oldCell not found'); process.exit(1) }
s = s.replace(oldCell, neuCell, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')