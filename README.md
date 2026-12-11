# Multiplayer Game Hub

R01 • Desktop test on one computer • [Supervisor report](docs/reports/R01-SUPERVISOR-REPORT.md) • [Acceptance evidence](docs/testing/ACCEPTANCE-MATRIX.md#r01)

สร้างตัวละคร บันทึกลง PostgreSQL และเข้าห้องกับเพื่อนผ่านสองโปรไฟล์ในเครื่องเดียวกันได้ ห้องรองรับผู้เล่น 2–8 คน Bomb Tag เปิดเฉพาะห้องพัก ปุ่มเริ่มเกมยังปิดอยู่

![หน้าแรกของระบบทดสอบ](docs/evidence/R01/home.png)

## เปิดบน Windows ใน workspace ที่เตรียมไว้

เปิด PowerShell ที่ราก repository ตรวจว่าพอร์ต 3100 และ 55432 ว่างหรือเป็นฐานทดสอบของ checkout นี้เท่านั้น แล้วรัน

```powershell
.\scripts\start-local.ps1
```

สคริปต์ใช้ runtime ภายใน workspace ตรวจ frozen lock เปิดฐานทดสอบ รัน migration และ build แล้วเริ่ม server ที่ [http://127.0.0.1:3100](http://127.0.0.1:3100) ใช้ที่อยู่นี้ตรงตัว ไม่เปิด LAN และไม่ใช้ Vite dev server

1. เปิดเว็บในโปรไฟล์ปกติและหน้าต่าง InPrivate หรือ Incognito หนึ่งหน้าต่าง สองแท็บปกติใช้บัญชีเดียวกัน
2. กดเข้าสู่ระบบทดสอบ ตั้งชื่อ เลือกชุด บันทึก แล้ว refresh เพื่อตรวจชื่อ ชุด และฉบับที่บันทึก
3. ผู้เล่นคนแรกสร้างห้องจากคลังเกม คัดลอกรหัส 10 ตัวให้คนที่สองกรอก กดพร้อมและยกเลิกเพื่อตรวจสถานะทั้งสองหน้าต่าง
4. ให้เจ้าห้องออก คนที่เหลือจะได้สิทธิ์และเห็นรหัส เมื่อทุกคนออกแล้วรหัสเดิมจะใช้ไม่ได้
5. กด Ctrl+C เพื่อหยุดเว็บ เปิดใหม่ด้วยคำสั่งเดิม แล้ว refresh และเข้าสู่ระบบในโปรไฟล์เดิม ห้องจะหาย ตัวละครยังอยู่ การกดออกจากระบบหรือล้างคุกกี้จะทำให้เข้าบัญชีทดสอบเดิมไม่ได้

หยุดฐานข้อมูลแยกต่างหากหลังปิดเว็บ ข้อมูลบนดิสก์จะยังอยู่

```powershell
& .\.local\rr\node-v24.24.0-win-x64\node.exe scripts/local-db.mjs stop
```

## ตั้งค่า checkout ใหม่

ใช้ branch `codex/r01-foundation` ตรวจ [runtime และแหล่งอ้างอิง](docs/security/RUNTIME-SECURITY-BASELINE.md) จัดเตรียม Node 24.24.0, pnpm 11.29.1 และ PostgreSQL 18.7 สำหรับ Windows x64 ภายในเครื่องโดยไม่แก้เครื่องมือ global สคริปต์ข้างต้นคาดว่าไฟล์อยู่ตามรายการนี้

- `.local/rr/node-v24.24.0-win-x64/node.exe` จาก Node ZIP
- `.local/rr/package/bin/pnpm.cjs` จาก pnpm archive ที่ตรวจ integrity แล้ว
- `.local/rr/pgsql/bin/pg_ctl.exe` พร้อมชุด PostgreSQL binaries หรือกำหนด `HUB_PG_BIN` ไปที่ bin ของชุดทดสอบ

ห้ามคัดลอกข้อมูลหรือคีย์จาก checkout อื่น `scripts/local-db.mjs` สร้าง cluster ส่วนตัวและข้อมูลลับใน `.local/test-db` อัตโนมัติ ใช้บัญชีสังเคราะห์เท่านั้น ห้ามตั้ง DATABASE_URL, TEST_DATABASE_URL, PGHOSTADDR หรือ NODE_ENV=production ใน shell นี้ เก็บ .local ไว้เฉพาะเครื่อง

## ตรวจซ้ำจากราก repository

ใช้ shell ใหม่ที่ไม่มีเว็บเปิดอยู่ ตั้งตัวแปรเฉพาะ process ตามตัวอย่าง เปลี่ยน `$rr` ให้ชี้ชุดเครื่องมือที่เตรียมไว้ได้ ฐานข้อมูลผูกกับ checkout ปัจจุบันเสมอ

```powershell
$rr = (Resolve-Path .local/rr).Path
$env:Path = "$rr/node-v24.24.0-win-x64;$env:Path"
$pm = "$rr/package/bin/pnpm.cjs"
$env:pnpm_config_store_dir = "$rr/store"
$env:HUB_PG_BIN = "$rr/pgsql/bin"
$env:APP_MODE = 'test'
node $pm install --frozen-lockfile
node $pm run lint
node $pm run typecheck
node $pm run test:unit
node scripts/local-db.mjs
node $pm run db:migrate:test
node $pm run test:integration
node $pm run build
```

การทดสอบ E2E ใช้ Playwright 1.65.2 ที่ตรึงไว้ใน lock ตาม [ADR-R01-02](docs/planning/DECISION-REGISTER.md) ติดตั้งเบราว์เซอร์ทดสอบลง workspace ครั้งแรกเท่านั้น

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = "$rr/browsers"
node $pm exec playwright install chromium --only-shell
node $pm run test:e2e
node $pm audit
node scripts/local-db.mjs stop
```

E2E เปิดและหยุด server เอง ตรวจ Chromium และ Edge เมื่อพบ Edge ใน Windows กำหนด `HUB_SCREENSHOTS=1` เฉพาะเมื่อต้องการสร้างภาพหลักฐานใหม่ ระบบปิดบังรหัสห้องในภาพ ไม่มีการเก็บคุกกี้หรือ trace ลง Git ดู [ผลตรวจและข้อจำกัด](docs/evidence/R01/verification.md)
