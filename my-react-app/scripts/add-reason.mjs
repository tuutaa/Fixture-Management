import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/server.js'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
// The Issue Spare branch's recordHistory + request.items
const old = `      await recordHistory(
        {
          sn,
          request_id: request.request_id,
          action: 'Issue Spare',
          detail: \`จ่าย Spare ตามคำขอ Breakdown \${request.request_id}\`,
          line: request.line,
          model: request.currentModel,
        },
        req.body?.user,
      )
      // If the issued spare is a different fixture than the broken one`
const neu = `      await recordHistory(
        {
          sn,
          request_id: request.request_id,
          action: 'Issue Spare',
          detail: \`จ่าย Spare ตามคำขอ Breakdown \${request.request_id}\${reason ? ' — ' + reason : ''}\`,
          line: request.line,
          model: request.currentModel,
        },
        req.body?.user,
      )
      if (reason) request.desc = reason
      // If the issued spare is a different fixture than the broken one`
if (!s.includes(old)) { console.log('old not found'); process.exit(1) }
s = s.replace(old, neu, 1)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')