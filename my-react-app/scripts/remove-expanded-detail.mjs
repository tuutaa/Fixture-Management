import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
const needle = `  const expandedDetail = useMemo(() => {
    const row = matrix.rows.find((item) => item.id === expandedRowId)
    if (!row) return null

    const serialsByBase = new Map()
    for (const fixture of allFixtures) {
      if (String(fixture.line || '') !== String(row.line || '')) continue
      if (String(fixture.model || '') !== String(row.model || '')) continue
      const base = baseOf(fixture.fixtureBase || fixture.sn)
      if (!base) continue
      if (!serialsByBase.has(base)) serialsByBase.set(base, new Set())
      serialsByBase.get(base).add(fixture.sn)
    }

    const groups = []
    for (const position of matrix.positions) {
      const sns = row.cell.get(position) || []
      const standard = row.cellStandard?.get(position) || 0
      const actual = row.cellCount?.get(position) || sns.length
      if (!sns.length && !standard && !actual) continue

      const bases = new Map()
      for (const sn of sns) {
        const base = baseOf(sn)
        if (!base) continue
        if (!bases.has(base)) bases.set(base, new Set())
        const registered = serialsByBase.get(base)
        if (registered?.size) registered.forEach((serial) => bases.get(base).add(serial))
        else bases.get(base).add(sn)
      }

      groups.push({
        position,
        standard,
        actual,
        bases: [...bases].map(([base, serials]) => ({ base, serials: [...serials] })),
      })
    }

    return { row, groups }
  }, [expandedRowId, matrix, allFixtures])

`
if (!s.includes(needle)) { console.log('needle not found'); process.exit(1) }
s = s.replace(needle, '', 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')