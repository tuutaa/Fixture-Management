import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

const old = `                        {matrix.positions.map((position) => {
                          const sns = row.cell.get(position) || []
                          const actual = row.cellCount?.get(position) || sns.length
                          const standard = row.cellStandard?.get(position) || 0
                          if (!sns.length && !actual && !standard) return (
                            <td key={position} className="border-r border-slate-100 px-0 py-1 text-center text-[9px] text-slate-300">
                              -
                            </td>
                          )
                          const shown = standard || actual
                          const tooltip = standard
                            ? \`\${t('ตาม Excel', 'Excel count')}: \${standard} · \${t('มีจริง', 'Actual')}: \${actual}\${sns.length ? \`\\n\${sns.join('\\n')}\` : ''}\`
                            : sns.length
                              ? sns.join('\\n')
                              : \`\${actual} \${t('ตัว', 'pcs')}\`
                          return (
                            <td key={position} className="border-r border-slate-100 px-0 py-1 text-center" title={tooltip}>
                              <span
                                className={\`inline-flex h-4 min-w-[18px] items-center justify-center rounded px-0.5 text-[9px] font-black \${standard ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}\`}
                              >
                                {shown}
                              </span>
                            </td>
                          )
                        })}`

const neu = `                        {matrix.positions.map((position) => {
                          const sns = row.cell.get(position) || []
                          const actual = row.cellCount?.get(position) || sns.length
                          const standard = row.cellStandard?.get(position) || 0
                          if (!sns.length && !actual && !standard) return (
                            <td key={position} className="border-r border-slate-100 px-0 py-1 text-center text-[9px] text-slate-300">
                              -
                            </td>
                          )
                          if (isOpen) {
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
                          const tooltip = standard
                            ? \`\${t('ตาม Excel', 'Excel count')}: \${standard} · \${t('มีจริง', 'Actual')}: \${actual}\${sns.length ? \`\\n\${sns.join('\\n')}\` : ''}\`
                            : sns.length
                              ? sns.join('\\n')
                              : \`\${actual} \${t('ตัว', 'pcs')}\`
                          return (
                            <td key={position} className="border-r border-slate-100 px-0 py-1 text-center" title={tooltip}>
                              <span
                                className={\`inline-flex h-4 min-w-[18px] items-center justify-center rounded px-0.5 text-[9px] font-black \${standard ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-500'}\`}
                              >
                                {shown}
                              </span>
                            </td>
                          )
                        })}`

if (!s.includes(old)) { console.log('old not found'); process.exit(1) }
s = s.replace(old, neu, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')