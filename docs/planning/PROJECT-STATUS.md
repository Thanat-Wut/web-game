# Multiplayer Game Hub • สถานะโครงการ

**R01 · READY_FOR_SUPERVISOR_REVIEW · 11 ธ.ค. 2026** บน `codex/r01-foundation` ยืนยัน source `3a85d1e` จาก GitHub checkout ใหม่แล้ว M1–M5 ผ่านเฉพาะ desktop loopback มีตัวละครถาวรและ lobby จริงสองบัญชี [เปิดใช้งาน](../../README.md) · [รายงาน](../reports/R01-SUPERVISOR-REPORT.md) · [ผลตรวจ](../evidence/R01/verification.md) รอ Supervisor ตรวจรับเท่านั้น R02 ยังไม่อนุมัติ

## ประวัติ R00 และ R00-R

11 ธ.ค. 2026 · R00-R · **READY_FOR_SUPERVISOR_REVIEW** · R01 NOT_AUTHORIZED

[รายงานส่งตรวจ](../reports/R00-R-SUPERVISOR-REPORT.md) · [หลักฐาน RR01–RR12](../testing/R00-R-ACCEPTANCE-MATRIX.md)

ใช้ [repository สาธารณะ](https://github.com/Thanat-Wut/web-game) main เก็บ baseline ส่วน codex/r00-readiness เป็น branch ส่งตรวจ ดู [คิวงาน](TASK-QUEUE.md) และ [จุดกู้คืน](SESSION-CHECKPOINT.md)

## Baseline ก่อนสร้างเอกสาร

- Greenfield ที่ project root มีเพียง [AGENTS.md](../../AGENTS.md) 508 บรรทัด 47,458 ไบต์ SHA-256 6E72A5A80DF28E65EDF7A860E75A5BDFEC9148796F6D72798E1638B14CB7633B ไม่มี module docs, ADR, source, scripts, lockfile หรือฐานข้อมูลในโฟลเดอร์
- Get-ChildItem -Recurse -Force, Get-FileHash และการอ่านไฟล์ยืนยันข้างต้น Git 2.54.0.windows.1 รายงาน not a git repository สำหรับ git status --short --branch และ git rev-parse --verify HEAD จึงไม่มี branch, commit, index หรือ diff ให้ตรวจ
- Windows NT 10.0.26300 x64, PowerShell 7.6.9, Node v24.16.0, npm 11.13.0, pnpm 11.25.0, Docker CLI 29.7.2, Python 3.14.7 จาก --version ยังไม่ตรวจ daemon หรือรัน container ไม่พบ psql, sqlite3, tsc, vitest, playwright, yarn บน PATH จาก Get-Command
- เสนอเครื่องอ้างอิง Windows x64, RAM 16 GiB, GPU แยก, Chrome และ Edge ต้องบันทึกสภาพแวดล้อมทดสอบจริงเมื่อวัดผล

## สถานะ R00 เดิมก่อนเชื่อม Git

- **เสร็จแล้ว** สำรวจเครื่องและข้อจำกัด เปรียบเทียบเทคโนโลยี ออกแบบระบบ ตัวละคร เกม เครือข่าย ความปลอดภัย UX และการทดสอบ จัดทำแผน R01 รับผลตรวจอิสระและแก้ข้อขัดแย้งแล้ว ดู [รายงานและสารบัญ 22 ไฟล์](../reports/R00-SUPERVISOR-REPORT.md)
- **กำลังทำ** ไม่มีงานออกแบบ R00 ค้าง Supervisor อนุญาต R00-R แล้ว
- **ค้างตัดสินใจ** D01 ชื่อจริง, D09a–d โฮสต์ งบ การเข้าถึง asset และเบราว์เซอร์ รวมถึงวิธี Auth จริง ตรวจ [Decision Register](DECISION-REGISTER.md)
- **ข้อกั้น** ไม่มีข้อกั้นการส่งเอกสาร R00 ยังขาด GO สำหรับ R01 ต้องเลือกเครื่องมือที่แก้ช่องโหว่ก่อนติดตั้ง และพิสูจน์การผูกสิทธิ์ Colyseus ก่อนรับ lobby ตาม [Threat Model](../security/THREAT-MODEL.md)
- **การตรวจ** ตรวจเฉพาะเอกสารและหลักฐานอ้างอิง ดู [วิธีตรวจซ้ำ](../evidence/R00-VERIFICATION.md) ทุก AC ของผลิตภัณฑ์ NOT_RUN
- **ขั้นถัดไป** Supervisor ทบทวนข้อเสนอ R00 แล้วให้ Owner ระบุการตัดสินใจใน [แผน R01](R01-PLAN.md) ก่อนเริ่มงานรอบใหม่

## สถานะล่าสุด R00-R

- สาขาปัจจุบัน codex/r00-readiness ฐาน main [2acfeab](https://github.com/Thanat-Wut/web-game/commit/2acfeab8aaacae5c26966b928c1ac1577471ce95) และ [หลักฐาน 0ed9655](https://github.com/Thanat-Wut/web-game/commit/0ed9655f621d4e4f9d1c38ff9dc6dfe618286497) ตรวจ remote clone ถึง be015714bde93ab10388e74e62b8a3e628250ab4 แล้ว ไม่มีงานที่กำลังพัฒนา ตรวจ SHA ล่าสุดด้วย git rev-parse HEAD และ git ls-remote origin refs/heads/codex/r00-readiness
- เสร็จแล้วทั้งการเก็บ baseline สาธารณะ ตรวจชุด runtime แยก ทำ POC ตรวจอิสระและปรับแผน พบข้อจำกัดการคืนที่นั่งหลังเพิกถอน ดู [รายงาน POC](../reports/COLYSEUS-POC-REPORT.md) และ [รุ่นที่ตรวจ](../security/RUNTIME-SECURITY-BASELINE.md)
- ผ่าน 13/13 กรณีใน POC และตรวจซ้ำใน checkout ใหม่แล้ว ไม่มีผลรับรอง AC สำหรับระบบจริง ยังไม่สร้าง app, DB หรือ branch R01
- ขั้นถัดไปให้ Supervisor พิจารณาแผนและข้อจำกัด Owner ต้องอนุมัติขอบเขตและ base commit ก่อนเริ่มงาน สิทธิ์อัปเกรดส่วนกลาง การ merge และ deploy ยังไม่รวมในรอบนี้

- R01 M1 · 2026-12-11 05:07:27 UTC · codex/r01-foundation · HEAD ก่อน checkpoint 985a2ea2d145294d69565542dd69a9ba0623721a · ผ่าน build, typecheck, 4 unit tests และ audit 303 dependencies ไม่พบ advisory ใช้ Node 24.24.0 กับ pnpm 11.29.1 แยกใน workspace ติดเงื่อนไขอายุ Playwright 1.66.0 จึงพักการติดตั้ง · ถัดไป M2 เริ่มฐานทดสอบ 127.0.0.1 และรัน db:migrate:test

- R01 M2 · 2026-12-11 05:11:26 UTC · codex/r01-foundation · HEAD ก่อน checkpoint 846f00ab02798912fd26d78ddab1040361dfa5dd · ผ่าน migration ใหม่และซ้ำ, HTTP integration จริง ตรวจ owner, concurrent PUT, session expiry/restart และ CAS ใช้ฐาน game_hub_test เฉพาะเครื่อง พอร์ต 55432 แทนค่าเสนอเดิม Typecheck รอ client platform.ts · ถัดไป M3 เชื่อม Colyseus และ browser cookie ตรวจ admission กับ seat expiry

- R01 M3 · 2026-12-11 05:16:30 UTC · codex/r01-foundation · HEAD ก่อน checkpoint 79e4c03dcff9b574c1669dd921a136c460beeebc · 01E ผ่าน integration 2/2 รวม cookie-bound WS, 8+1, grant replay, รอ 15.5 s และ revoke โอน host ไม่มี gameplay · ถัดไป 01F/G เชื่อม platform.ts ที่ยังขาดจึง typecheck UI ไม่ผ่าน แล้วทดสอบ browser จริง

- R01 M4 · 2026-12-11 05:23:27 UTC · codex/r01-foundation · HEAD ก่อน checkpoint 1212f39422be171378bf7675ff76bee0b0a8b767 · 01F/G ผ่าน Chromium และ Edge แยกสอง context รวม offline, conflict, restart ใน lobby และ login ใหม่ทั้งคู่ แก้ 01I เรื่อง native lock และ flood แล้ว integration 3/3, unit 4/4, lint/typecheck/build ผ่าน · ถัดไป 01H/I ตรวจ clean clone, scan, หลักฐานและรายงาน ทดสอบด้วย Playwright runtime ที่มีอยู่เพราะ 1.66.0 ยังติดเกณฑ์ 24 ชม.

- R01 01H · 2026-12-11 05:27:27 UTC · codex/r01-foundation · HEAD ก่อน checkpoint c19fe6e4c84a9c61c076da5eb168e0d9241a6229 · checkout สะอาดที่ c19fe6e ผ่านครบด้วย runner เดิม จากนั้น Owner อนุมัติ Playwright 1.65.2 ตรึง dependency แล้ว audit 0/306 และ E2E Chromium 159 กับ Edge 158 ผ่าน 2/2 อัปเดตภาพหลักฐาน · ถัดไป 01I ตรวจ checkout ใหม่อีกครั้งด้วย dependency ที่อนุมัติ และส่งรายงาน

- R01 M5 · 2026-12-11 05:30:53 UTC · codex/r01-foundation · HEAD ก่อน checkpoint 3a85d1ea2c20aa6b3217e865a8d3f51aa603f85f · 01I ทบทวนซ้ำแล้ว ไม่มีผลล้มเหลวค้าง ตรวจ frozen install, lint, typecheck, unit 4/4, migration สองรอบ, integration 3/3, build, E2E 2/2 และ audit จาก clone ใหม่ครบ · ถัดไป Supervisor ตรวจรายงาน R01 และผลทดสอบ รอการตัดสินของ Owner ไม่มีสิทธิ์เริ่ม R02
