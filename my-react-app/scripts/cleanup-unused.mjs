import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')

// Remove expandedRowId state
s = s.replace("  const [view, setView] = useState('fixture')\n  const [expandedRowId, setExpandedRowId] = useState('')\n  const [expandedCells, setExpandedCells] = useState(() => new Set())",
  "  const [view, setView] = useState('fixture')\n  const [expandedCells, setExpandedCells] = useState(() => new Set())", 1)

// Remove expandedDetail useMemo block
const needle = "  const expandedDetail = useMemo(() => {\n    const row = matrix.rows.find((item) => item.id === expandedRowId)\n    if (!row) return null\n\n    const serialsByBase = new Map()\n    for (const fixture of allFixtures) {\n      if (String(fixture.line || '') !== String(row.line || '')) continue\n      if (String(fixture.model || '') !== String(row.model || '')) continue\n      const base = baseOf(fixture.fixtureBase || fixture.sn)\n      if (!base) continue\n      if (!serialsByBase.has(base)) serialsByBase.set(base, new Set())\n      serialsByBase.get(base).add(fixture.sn)\n    }\n\n    const groups = []\n    for (const position of matrix.positions) {\n      const sns = row.cell.get(position) || []\n      const standard = row.cellStandard?.get(position) || 0\n      const actual = row.cellCount?.get(position) || sns.length\n      if (!sns.length && !standard && !actual) continue\n\n      const bases = new Map()\n      for (const sn of sns) {\n        const base = baseOf(sn)\n        if (!base) continue\n        if (!bases.has(base)) bases.set(base, new Set())\n        const registered = serialsByBase.get(base)\n        if (registered?.size) registered.forEach((serial) => bases.get(base).add(serial))\n        else bases.get(base).add(sn)\n      }\n\n      groups.push({\n        position,\n        standard,\n        actual,\n        bases: [...bases].map(([base, serials]) => ({ base, serials: [...serials] })),\n      })\n    }\n\n    return { row, groups }\n  }, [expandedRowId, matrix, allFixtures])\n\n"
if (s.includes(needle)) {
  s = s.replace(needle, '', 1)
}
// Remove baseOf function
s = s.replace("/* Excel cells carry fixture bases; registered fixtures carry serials such as\n * \"BASE-01\". Strip the revision suffix so both forms can be matched. */\nconst baseOf = (value) => String(value || '').trim().replace(/-\\d+$/, '')\n\n", "", 1)

if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')