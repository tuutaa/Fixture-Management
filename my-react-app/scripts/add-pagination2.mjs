import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/HistoryPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
const old = "        </div>\n      )}\n    </div>\n  )\n }".replace(' }', '}')
// Actually build exact
const old2 = "        </div>\n      )}\n    </div>\n  )\n}"
const neu = "        </div>\n      )}\n      {/* Pagination */}\n      <div className=\"flex items-center justify-center gap-2 pt-2\">\n        <Button variant=\"secondary\" size=\"sm\" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1 || loading}>\n          {t('ก่อนหน้า', 'Previous')}\n        </Button>\n        <span className=\"text-[11px] font-semibold text-slate-500\">{t(`หน้า ${page}`, `Page ${page}`)}</span>\n        <Button variant=\"secondary\" size=\"sm\" onClick={() => setPage((p) => p + 1)} disabled={!hasMore || loading}>\n          {t('ถัดไป', 'Next')}\n        </Button>\n      </div>\n    </div>\n  )\n}"
if (!s.includes(old2)) { console.log('old not found'); process.exit(1) }
s = s.replace(old2, neu, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')