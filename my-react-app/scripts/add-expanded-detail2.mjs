import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/FixtureListPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
const needle = "  }, [docs, appliedFilters.line, appliedFilters.model, needle, snNeedle, t])\n\n  const statusValues"
const block = "  }, [docs, appliedFilters.line, appliedFilters.model, needle, snNeedle, t])\n\n  const expandedDetail = useMemo(() => {\n    const row = matrix.rows.find((item) => item.id === expandedRowId)\n    if (!row) return null\n\n    const serialsByBase = new Map()\n    for (const fixture of allFixtures) {\n      if (String(fixture.line || '') !== String(row.line || '')) continue\n      if (String(fixture.model || '') !== String(row.model || '')) continue\n      const base = baseOf(fixture.fixtureBase || fixture.sn)\n      if (!base) continue\n      if (!serialsByBase.has(base)) serialsByBase.set(base, new Set())\n      serialsByBase.get(base).add(fixture.sn)\n    }\n\n    const groups = []\n    for (const position of matrix.positions) {\n      const sns = row.cell.get(position) || []\n      const standard = row.cellStandard?.get(position) || 0\n      const actual = row.cellCount?.get(position) || sns.length\n      if (!sns.length && !standard && !actual) continue\n\n      const bases = new Map()\n      for (const sn of sns) {\n        const base = baseOf(sn)\n        if (!base) continue\n        if (!bases.has(base)) bases.set(base, new Set())\n        const registered = serialsByBase.get(base)\n        if (registered?.size) registered.forEach((serial) => bases.get(base).add(serial))\n        else bases.get(base).add(sn)\n      }\n\n      groups.push({\n        position,\n        standard,\n        actual,\n        bases: [...bases].map(([base, serials]) => ({ base, serials: [...serials] })),\n      })\n    }\n\n    return { row, groups }\n  }, [expandedRowId, matrix, allFixtures])\n\n  const statusValues"
if (!s.includes(needle)) { console.log('needle not found'); process.exit(1) }
s = s.replace(needle, block, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')