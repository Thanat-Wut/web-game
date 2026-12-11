# ผลตรวจ R01 จาก GitHub checkout ใหม่

วันที่ 11 ธ.ค. 2026 บน Windows x64 · สาขา `codex/r01-foundation` · [source ที่ตรวจ](https://github.com/Thanat-Wut/web-game/commit/3a85d1ea2c20aa6b3217e865a8d3f51aa603f85f)

ใช้ `git clone --single-branch --branch codex/r01-foundation` ลงตำแหน่งว่าง เทียบ HEAD กับต้นทางและรัน `git fsck --full` ผ่าน ใช้ Node 24.24.0, pnpm 11.29.1, PostgreSQL 18.7, Playwright 1.65.2 จาก lock จริง ไม่ใช้ผล POC หรือ runner ทดลองก่อนตรึงรุ่น ตรวจคำสั่งตาม [README](../../../README.md) โดยหยุดทันทีหาก exit code ผิด สำเนาใหม่ใช้เฉพาะชุดเครื่องมือ, pnpm store และ browser cache ร่วมกัน สร้าง node_modules, build, ข้อมูลทดสอบและกุญแจใหม่ทั้งหมด

|คำสั่งผ่าน pnpm|Exit|ผลจากการรัน|
|---|---:|---|
|install --frozen-lockfile|0|5 workspace projects ไม่เปลี่ยน lock, Git blob `197501a645ba6b49a2284b4139c282515e5e4fce`|
|run lint|0|ESLint กำหนด max-warnings 0|
|run typecheck|0|vue-tsc strict ตรวจแอปและ TypeScript tests|
|run test:unit|0|Vitest 5.1.2 ผ่าน 4/4 ใน 2 ไฟล์ สัญญา การปฏิเสธข้อมูลและ import boundary|
|run db:migrate:test × 2|0, 0|001 applied แล้ว 001 already applied, verified|
|run test:integration|0|3/3 ใน 3 ไฟล์ 25.84 วินาที ฐานและ WebSocket จริง|
|run build|0|tsc และ Vite 8.4.2 แปลง 165 modules ตรวจ HTML, CSS, JS ไม่พบค่าลับของฐานหรือ server markers|
|run test:e2e|0|2/2 ไม่มี skip รวม 12.24 วินาที Chromium 159.0.8154.6 และ Edge 158.0.4370.61|
|audit|0|ไม่พบ advisory ที่เครื่องมือรายงาน ตรวจ lock 306 รายการ มี SHA-512 ครบ ปิด lifecycle scripts และใช้ strict peers|

## สิ่งที่ตรวจจากการทำงานจริง

- [ข้อมูล](../../../tests/integration/data.test.ts) account ต่างกัน, ข้อมูลปลอมและ CSRF ไม่ผ่าน, concurrent PUT ได้ 200 กับ 409, idempotent retry คง revision 2, session ก่อน restart ใช้ไม่ได้และ bootstrap โหลด owner view เดิม
- [ที่นั่ง](../../../tests/integration/rooms.test.ts) ผู้สร้างต้อง sync ก่อนเปิดรับผู้เล่น นำ grant หรือ seat ไปใช้ข้าม session ไม่ได้ ส่ง ready ซ้ำได้ ack สองครั้งโดยไม่เปลี่ยนผลซ้ำ หน่วง exchange 2.2 วินาที ที่ 15.4 วินาทีสิทธิ์หมดแต่ native seat ยังล็อก ได้ SEAT_PENDING ต่อมาจองแข่งกันได้เพียงหนึ่งที่ roster สูงสุด 8 คน
- [ความปลอดภัย](../../../tests/integration/security.test.ts) ปิด default matchmaking, ตรวจ Host, revoke ก่อน upgrade, แข่งแลก grant, ตัด socket ที่ไม่ sync, schema ผิด 5 ครั้งและ flood 30 ข้อความถูกตัดโดยอีกห้องยัง sync ได้ ตรวจจำนวนห้องกลับเป็นศูนย์
- [เส้นทางผู้ใช้](../../../tests/e2e/journey.test.mjs) ทดสอบ 2 contexts ต่อ browser กับอีกแท็บสำหรับ conflict ทั้งสองบัญชีโหลดข้อมูลเดิมหลัง restart ดู roster และส่ง ready จริง ปุ่ม Start ปิด ตรวจ offline, keyboard, การแสดงชื่อที่มี markup, viewport 900×720 และ WebSocket query ทั้งสามครั้งมีเพียงชื่อพารามิเตอร์ sessionId
- ตรวจสคริปต์เปิดเครื่องหลักแยกต่างหาก `pnpm run start:test` ให้หน้าแรก 200 และ health คืน `ok=true` หลังชุดตรวจ git status สะอาด ปิดฐานทดสอบและตรวจจำนวน listener บน 3100 กับ 55432 เท่ากับ 0

## หลักฐานภาพ Chromium 1440×900

[หน้าแรก](home.png) · [สร้างตัวละคร](character.png) · [คลังเกม](library.png) · [ห้องสองคน](lobby.png)

ใช้ชื่อสังเคราะห์และปิดบังรหัสห้องตอนถ่าย ไม่เผยแพร่คุกกี้, grant, ค่า query, dumps หรือ browser traces ตรวจภาพและไฟล์ staged ก่อน push ผลเป็นสรุปจากคำสั่งจริงเพื่อไม่ให้ log แนบ path ส่วนตัว
