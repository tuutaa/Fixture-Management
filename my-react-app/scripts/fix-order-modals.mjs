import fs from 'node:fs'
const p = 'D:/TIW/Webapp/Fixture Management/my-react-app/src/pages/OrderPage.jsx'
let raw = fs.readFileSync(p, 'utf8')
const hadCRLF = raw.includes('\r\n')
let s = raw.replace(/\r\n/g, '\n')
s = s.replace(
  "  const closeAcceptModal = () => {\n    setAcceptModal(null)\n    setAcceptPassword('')\n  }",
  "  const closeAcceptModal = () => {\n    setAcceptModal(null)\n    setAcceptEmpId('')\n    setAcceptPassword('')\n    setAcceptName('')\n  }",
  1
)
s = s.replace(
  "  const openActionModal = (request, action) => {\n    setActionModal({ request, action })\n    setActionPassword('')\n  }",
  "  const openActionModal = (request, action) => {\n    setActionModal({ request, action })\n    setActionEmpId('')\n    setActionPassword('')\n    setActionName('')\n  }",
  1
)
s = s.replace(
  "  const closeActionModal = () => {\n    setActionModal(null)\n    setActionPassword('')\n  }",
  "  const closeActionModal = () => {\n    setActionModal(null)\n    setActionEmpId('')\n    setActionPassword('')\n    setActionName('')\n  }",
  1
)
if (hadCRLF) s = s.replace(/\n/g, '\r\n')
fs.writeFileSync(p, s, 'utf8')
console.log('done')