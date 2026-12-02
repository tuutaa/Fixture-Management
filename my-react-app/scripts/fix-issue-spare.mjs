import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/server.js'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
const old = "      request.items = [sn]\n    } else {\n      return res.status(400).json({ success: false, message: 'action ต้องเป็น Maintenance หรือ Issue Spare' })"
const neu = `      // If the issued spare is a different fixture than the broken one, the
      // broken fixture must go to Maintenance (it is not being reused).
      const brokenSns = (Array.isArray(request.breakdownItems) ? request.breakdownItems : [])
        .map((item) => text(item?.sn))
        .filter(Boolean)
      for (const brokenSn of brokenSns) {
        if (scanKey(brokenSn) === scanKey(sn)) continue
        const brokenFixture = await findFixture(brokenSn)
        if (brokenFixture && brokenFixture.status !== 'Maintenance' && brokenFixture.status !== 'In Use') {
          await updateFixtureBySn(brokenSn, { status: 'Maintenance' })
          await recordHistory(
            {
              sn: brokenSn,
              request_id: request.request_id,
              action: 'Maintenance',
              detail: \`จ่าย Spare ตัวใหม่ (\${sn}) → \${brokenSn} เข้าซ่อม (\${request.request_id})\`,
              line: request.line,
              model: request.currentModel,
            },
            req.body?.user,
          )
        }
      }
      request.items = [sn]
    } else {
      return res.status(400).json({ success: false, message: 'action ต้องเป็น Maintenance หรือ Issue Spare' })`
if (!s.includes(old)) { console.log('old not found'); process.exit(1) }
s = s.replace(old, neu, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')