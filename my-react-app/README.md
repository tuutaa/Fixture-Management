# Fixture Management · FAN2 (Flow MM)

ระบบบริหารจัดการฟิกซ์เจอร์สำหรับสายการผลิต Delta FAN2 — React + Vite + Tailwind CSS v4 + Express/Mongoose
สร้างใหม่ตาม **Flow Fixture MM.drawio**

## Flow (Flow Fixture MM)

```
Register → Input Fixture Information → If Exist / Not Exist
Request → Change Model | Breakdown
Change Model → (By line: queue slot | By machine: select machine) → Model A → Model B → Compare A->B → Summary Issue/Return
  → Fixture Room Progress → ME/TE Confirm Received → Record History → Done
  → ME/TE Return Fixture → Fixture Confirm Returned → (Maintenance? → PM & Maintenance Verify → Requester Verify → Order Done) → Record History
Breakdown → Verify → PM & Maintenance | Issue Spare | Record Breakdown
PM → Pre-Alert → Overdue 3 day remind (Orange)
  → Plan PM → PM On Due → PM Over Due → 4M (Over 7 Day → Management Approve +XX Days)
  → PM & Maintenance → Verify + Record
     OK → Reset Due → Auto Print Sticker → Record History → Done
     NG → Need Scrape | Need PR (Red) | New One Replacement → Record History → Done
```

- **Request** — ผู้ใช้ส่งคำขอ `Change Model` หรือ `Breakdown`
- **Orders** — Fixture Room รับคำขอ (Accept) → เตรียม/จ่ายของ (Issue) → ME/TE ยืนยันรับ (Verify)
  - Modal Verify แยกช่องผู้ขอและช่าง แต่ละคนกดยืนยันด้วย Emp ID + รหัสผ่านของตนเอง ช่องที่ยืนยันแล้วจะเป็นสีเขียว
  - ต้องสแกนคืน Fixture ให้ครบก่อนจึงกดยืนยันได้ และคำขอจะเป็น `Done` หลังผู้ขอ + ช่างยืนยันครบทั้ง 2 คน (หรือหลัง Maintenance เสร็จแล้วผู้ขอ Verify ปิดงาน)
  - Change Model เลือกได้ 2 รูปแบบ: `Change by line` (ใช้คิว 1 ชม. ต่อ Line) หรือ `Change by machine` (ระบุเครื่องจักร ไม่ใช้คิว) และ Compare Fixture List ของ Model A→B อัตโนมัติ แยกรายการ Issue / Return / Keep
- **Register** — ลงทะเบียน Fixture ใหม่ ตรวจ `If Exist / Not Exist` ตาม Serial Number
- **Return** — ME/TE คืน Fixture → Fixture Room ยืนยันรับคืน → ถามว่าต้องการซ่อมหรือไม่
  - `ไม่ต้อง` → เข้า `In Stock` และปิดคำขอทันที (เหมือนเดิม)
  - `ต้องการ — Maintenance` → Fixture ที่คืนทั้งหมด (Change Model / Breakdown) เปลี่ยนเป็น `Maintenance`, คำขอยังอยู่ใน `Verify` และแสดง `รอ Maintenance`
  - ช่างซ่อมเสร็จแล้วกด `ซ่อมเสร็จ / ยืนยัน` จาก Order card (Emp ID + รหัสผ่านของช่าง) — Fixture เปลี่ยนกลับเป็น `In Stock` พร้อมจ่ายงานถัดไป และการ์ดจะเปลี่ยนเป็น `รอผู้ขอ Verify` (งานเกือบปิด)
  - ผู้ขอกด Verify อีกครั้งเพื่อปิดคำขอ บันทึก History จะเกิดตอนนี้เท่านั้น; หน้า PM & Maintenance ยังใช้ยืนยันซ่อมเสร็จแบบกลุ่มได้เช่นเดิม
- **PM** — หน้าแยกแท็บ `PM` (4M → Approve → Start PM · ปฏิทิน · `Do this now`) และ `Maintenance` (เลือก Fixture → `Maintenance เสร็จ (Done)` / `NG`)
  แผง `Do this now` ปรับความสูงให้เท่ากับปฏิทิน แล้วเลื่อนภายในแผงได้
  Pre-Alert · Overdue 3 day remind · PM On Due · PM Over Due + `Plan PM` + `4M Approve (+XX days)`
  ปุ่ม `View list` ใน `Do this now` หรือกลุ่มที่ติด 4M จะเปิดรายการทั้งหมดเป็น modal กระชับ (กรอง Line/Model/SN ได้ และยังใส่ Doc NO./เริ่ม PM จากในรายการได้) — ไม่มีแผงรายการยาวด้านล่างอีกต่อไป
  วันที่เริ่มนับ PM คือ `usage.inUseAt` (จุดเปลี่ยน In Stock → In Use) + 90 วัน (`pmDueDate`) **ไม่ใช่** `usage.exp` ที่ใช้สำหรับวันหมดอายุของ Fixture
  4M ใช้ **Doc NO.** (กรอกในหน้า PM แทนการแนบไฟล์) และเก็บใน `pmForms` หลังของเก่าที่เป็น URL ยังเปิดได้อยู่
- **Dashboard** — KPI จำนวน Fixture / ใช้งาน / ในสต็อก / ซ่อมบำรุง / หมดอายุใน 3 วัน / หมดอายุแล้ว คลิกเพื่อไป Fixture Detail พร้อมตัวกรองที่เกี่ยวข้อง, กราฟ Donut ตามสถานะ, ภาพรวมหมดอายุ/PM (รวม PM เกินกำหนด), ตาราง `Attention Required` ที่คลิก `View` ไปยัง Fixture ได้, และ `Recent Activity` จาก history จริง สรุปทั้งหมดอยู่ในหน้าเดียว
- **Fixture List** — คลิกแถว Line/Model เพื่อขยายแถวแทรกด้านล่างแถวนั้นทันที แสดง Fixture Base ของแต่ละ Position (พร้อมจำนวนตาม Excel / จำนวนจริง)
- **Maintenance** — Verify + Record: `OK` → Reset Due + Auto Print Sticker + เปลี่ยนการ์ด Order เป็น `รอผู้ขอ Verify` (ยังไม่ปิดคำขอ), `NG` → Need Scrape / Need PR / New One Replacement
- **ภาษา** — ระบบ switching ภาษาแบบรวมศูนย์ (`LanguageContext` + `src/lib/translations.js`) ค่าเริ่มต้นเป็นภาษาไทย แปลข้อความ UI เป็นไทยเกือบทั้งหมด และคงคำเฉพาะ เช่น `Fixture`, `PM`, `NG`, `SN`, `Doc NO.`, `FAN2 · ระบบ Fixture MM` ไว้
  ปุ่มเลือกภาษาอยู่มุมขวาล่าง (`ไทย` / `อังกฤษ`) และจำค่าลง `localStorage.app_lang`
- **History** — ทุก action บันทึกลง collection `history` อัตโนมัติ
- **Users** — อนุมัติผู้ใช้ใหม่และจัดการสิทธิ์
- **Sticker printing** — พิมพ์ QR 36 × 11 mm (Register และหลัง PM OK อัตโนมัติ)

## Data model (ตาม drawio)

- `users` — `{ empId, pass, name, lastname, dept{}, status{} }`
- `fixturelist` — `{ line, model, fixtureInfo[] }`
  - `fixtureInfo` — `{ step, process, position, fixtureDetail{} }`
  - `fixtureDetail` — `{ sn, status, type, storage, usage{}, registered{}, fixtureBase }`
  - `usage` — `{ current, max, exp, storage, currentModel, changeModel }`
- `request` — `{ line, model, modelTo, type, status, desc, requestInfo, acceptInfo, issueInfo, verifyInfo, returnApprovals, maintenancePending, maintenanceSns, maintenanceCompletedAt, requesterFinalApproval }`
- `history` — record ทุก action (`Register`, `Accept`, `Issue`, `Return`, `Verify`, `Plan PM`, `PM OK`, `PM NG`, `4M Approve`, …)

สถานะ Request: `Waiting → Accepted → Issued → Done`
สถานะ Fixture: `In Stock / In Use / Maintenance / Scrape / PR`

## Requirements

- Node.js 20+
- MongoDB — ฐานข้อมูลใหม่ `Fixture_Management` (เน้น underscore)

ค่าเริ่มต้นเชื่อมต่อ `mongodb://10.192.8.238:27017/Fixture_Management`

> ⚠️ เมื่อรันครั้งแรกกับ DB ว่าง server จะ seed ผู้ใช้ `admin` / `admin`
> (approved + admin) ให้อัตโนมัติ — **ควรเปลี่ยนรหัสผ่านทันทีที่เข้าใช้งานจริง**

## Run

Development (HMR):

```bash
npm install
npm run dev
```

- API: http://localhost:3000
- Web: http://localhost:8000
- ตรวจสอบการเชื่อมต่อฐานข้อมูลได้ที่ http://localhost:3000/api/health

Production (เปิดเว็บที่พอร์ตเดียว):

```bash
npm run build
npm start
```

เปิด http://localhost:3000 — `npm start` จะ serve ทั้ง API และไฟล์ frontend จาก `dist/`

### Mock mode (ไม่ต้องใช้ MongoDB)

```bash
npm run dev:mock
```

เปิด http://localhost:8000 — ข้อมูลตัวอย่างถูกสร้างในหน่วยความจำฝั่ง frontend
(`src/lib/mockData.js` + `src/lib/mockApi.js`) และจะรีเซ็ตทุกครั้งที่ refresh

ข้อมูล mock ใช้ export จริง 2 ไฟล์ที่แนบมา (ไม่มีคำขอ/ออเดอร์ — เริ่มหน้า Orders ด้วยรายการว่าง):

| ไฟล์ใน repo | แหล่งที่มา | ใช้ทำอะไร |
| --- | --- | --- |
| `src/lib/data/fixtures.json` | `FixtureManagement.fixtures.json` | Fixture ทั้งหมด (5,791 ตัว) |
| `src/lib/data/fixtureMaster.json` | `FixtureDataBase (2) 16 - Copy.xlsx` | **Fixture List** (Line/Model/Position/FixtureBase) + Step / Process master |

> สร้าง `fixtureMaster.json` ใหม่จาก XLSX ได้ด้วย `node scripts/build-fixture-master.cjs`
>
> Import Fixture List เป็นการอัปเดต master (Line/Model/Position/FixtureBase/count) และปรับ
> step/process/position ของ Fixture ที่ลงทะเบียนแล้วเท่านั้น **ไม่สร้าง Serial ใหม่**
>
> ไฟล์ export ไม่มีข้อมูลผู้ใช้ จึงยังคงใช้บัญชี demo สำหรับ login (`admin/admin`,
> `10001/1234`) และสร้างผู้ใช้เพิ่มจาก `Registed.UserID` ใน fixture export

| Emp ID | Password | Role |
| --- | --- | --- |
| `admin` | `admin` | Admin |
| `10001` | `1234` | ช่าง (Signed) |

โหมดนี้เปิดด้วย `VITE_MOCK=true` (ดู `.env.mock`) — คำสั่ง `npm run dev` / `npm run build`
ยังคงใช้ API จริงตามปกติ

## Configuration

ตั้งค่า environment variable ก่อนรัน `server.js`:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | พอร์ต API |
| `MONGO_URL` | `mongodb://10.192.8.238:27017/Fixture_Management` | ฐานข้อมูลหลัก |

Frontend (ตอน build/dev):

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `/api` | API base URL |
| `VITE_MOCK` | – | `true` = ใช้ mock data ฝั่ง frontend |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | รัน API + Vite พร้อมกัน |
| `npm run server` | รันเฉพาะ API |
| `npm run client` | รันเฉพาะ Vite ที่พอร์ต 8000 |
| `npm run dev:mock` | รัน frontend ด้วย mock data (ไม่ต้องใช้ API/MongoDB) |
| `npm run build` | สร้าง production bundle |
| `npm start` | รัน API และ serve `dist/` |
| `npm run lint` | ตรวจ ESLint |
| `npm run reset-db` | ล้างข้อมูลธุรกรรม (ต้องยืนยันด้วย `-- --yes`) |

## Roles

- **Admin** — Register, Return, Orders (ดำเนินการ), PM, Maintenance, Users, History
- **User** — Request, Orders (ติดตามของตัวเอง), History

Role ตรวจจาก `users.status.admin` (login แล้วได้ role `admin`)
