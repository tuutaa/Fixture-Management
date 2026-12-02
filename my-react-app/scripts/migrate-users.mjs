import mongoose from 'mongoose'

const SOURCE_URI = process.env.SOURCE_MONGO_URL || 'mongodb://10.192.8.238:27017/MaintenanceBreakdown'
const TARGET_URI = process.env.MONGO_URL || 'mongodb://10.192.8.238:27017/Fixture_Management'

const run = async () => {
  const sourceConn = await mongoose.createConnection(SOURCE_URI, { serverSelectionTimeoutMS: 8000 }).asPromise()
  const targetConn = await mongoose.createConnection(TARGET_URI, { serverSelectionTimeoutMS: 8000 }).asPromise()
  const sourceUsers = await sourceConn.db.collection('users').find({}).toArray()
  const targetUsers = targetConn.db.collection('users')
  console.log('source users:', sourceUsers.length)

  let inserted = 0, updated = 0, skipped = 0
  for (const u of sourceUsers) {
    const empId = String(u.emp_id || '').trim()
    if (!empId) { skipped++; continue }
    // Don't overwrite existing admin account
    const existing = await targetUsers.findOne({ empId })
    if (existing && existing.empId === 'admin') { skipped++; continue }

    const status = String(u.dept || '').trim().toLowerCase() === 'admin' ? 'Admin' : 'Signed'
    const doc = {
      empId,
      pass: String(u.password || '').trim() || 'password',
      name: String(u.name || '').trim(),
      lastname: String(u.lastname || '').trim(),
      dept: String(u.dept || '').trim(),
      status,
      request_id: String(u.request_id || '').trim() === '-' ? '' : String(u.request_id || '').trim(),
    }
    if (existing) {
      // Only fill missing fields, don't overwrite password if exists
      const update = {}
      if (!existing.name && doc.name) update.name = doc.name
      if (!existing.lastname && doc.lastname) update.lastname = doc.lastname
      if (!existing.dept && doc.dept) update.dept = doc.dept
      if (Object.keys(update).length) {
        await targetUsers.updateOne({ empId }, { $set: update })
        updated++
      } else {
        skipped++
      }
    } else {
      await targetUsers.insertOne(doc)
      inserted++
    }
  }
  console.log('inserted:', inserted, 'updated:', updated, 'skipped:', skipped)
  await sourceConn.close()
  await targetConn.close()
}

run().catch((e) => { console.error(e); process.exit(1) })