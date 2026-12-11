# Multiplayer Game Hub • คิวงาน

**R01** 01A–01I เสร็จและตรวจซ้ำที่ `3a85d1e` ไม่มีงาน implementation หรือ failed tests ค้างในรอบนี้ ลำดับถัดไปให้ Supervisor ตรวจ [หลักฐาน](../evidence/R01/verification.md) และ [ผลตรวจอิสระ](../security/R01-REVIEW.md) แล้วเสนอ Owner รับ R01 เท่านั้น ห้ามเริ่ม R02, merge หรือ deploy โดยอัตโนมัติ

## ประวัติคิว R00

งาน P0 ต้องครบก่อนปิดรอบ เริ่มงานพร้อมกันได้เมื่อไม่มีผู้เขียนทับไฟล์เดียวกัน ทุกเส้นทางอ้างจาก docs/ งานทั้งหมดเป็นเอกสาร

|ID|Priority|ต้องใช้|เจ้าของและขอบเขตไฟล์|ผลที่ตรวจได้|สถานะ|
|---|---|---|---|---|---|
|A|P0|คำสั่ง Owner|Lead · planning/*|baseline, คิว, checkpoint และ register|DONE|
|B|P0|A|Research · architecture/TECHNOLOGY-EVALUATION.md|เทียบ stack พร้อมหลักฐานและต้นทุน|DONE|
|C|P0|A|Avatar · architecture/CHARACTER-*.md|schema, ตัวอย่างและ asset gates|DONE|
|D|P0|A|Realtime · architecture/REALTIME-PROTOCOL.md และ GAME-MODULE-SPEC.md|วงจรห้อง การกู้คืนและเกมสองแบบ|DONE|
|E|P0|A|Lead · product/*, architecture/SYSTEM-ARCHITECTURE.md และ DATA-MODEL.md|flow, ownership, data, integration|DONE|
|F|P0|E + ร่าง B/C/D|Lead · security/*, testing/*, product/REQUIREMENTS-TRACEABILITY.md|ภัยคุกคามและวิธีพิสูจน์แต่ละ FR/AC|DONE|
|G|P0|B–F|Lead · planning/*|roadmap, task packets และ gate R01|DONE|
|H|P1|B–F, รวมผลเมื่อ G เสร็จ|Reviewer อ่านอย่างเดียว, Lead รวมผล|ค้นหาความขัดแย้งและทบทวนความซับซ้อน|DONE|
|I|P0|G และผล review ที่มี|Lead · evidence/*, reports/* และ planning/*|ตรวจส่งมอบและจุดกู้คืนสุดท้าย|DONE|

## R00-R • Supervisor CONDITIONAL_GO

งานก่อนหน้านี้เป็นบันทึก R00 เท่านั้น กำหนดให้ Lead ดูแล branch codex/r00-readiness, docs และ poc/colyseus แยกจากผลิตภัณฑ์ ผู้ตรวจอิสระอ่านอย่างเดียว

|ลำดับ|งาน|ต้องรอ|สถานะ|
|---|---|---|---|
|P0 · 01|ความปลอดภัย public, initial commit และ remote main|R00|DONE|
|P0 · 02–03|ทบทวน stack, รุ่นแก้ไข, lock และ runtime แยก|01|DONE|
|P0 · 04|ทดสอบ Colyseus ผ่าน HTTP/WS จริง|03|DONE|
|P1 · 05–06|ตรวจ contract และปรับ R01-PLAN|04|DONE|
|P2 · 07|review, ตรวจ recovery, ส่ง branch และรายงาน|04–06|DONE|
|Gate|R01 foundation|คำอนุมัติเจ้าของใหม่|NOT_AUTHORIZED|

- R01 M1 · 2026-12-11 05:07:27 UTC · codex/r01-foundation · HEAD ก่อน checkpoint 985a2ea2d145294d69565542dd69a9ba0623721a · ผ่าน build, typecheck, 4 unit tests และ audit 303 dependencies ไม่พบ advisory ใช้ Node 24.24.0 กับ pnpm 11.29.1 แยกใน workspace ติดเงื่อนไขอายุ Playwright 1.66.0 จึงพักการติดตั้ง · ถัดไป M2 เริ่มฐานทดสอบ 127.0.0.1 และรัน db:migrate:test

- R01 M2 · 2026-12-11 05:11:26 UTC · codex/r01-foundation · HEAD ก่อน checkpoint 846f00ab02798912fd26d78ddab1040361dfa5dd · ผ่าน migration ใหม่และซ้ำ, HTTP integration จริง ตรวจ owner, concurrent PUT, session expiry/restart และ CAS ใช้ฐาน game_hub_test เฉพาะเครื่อง พอร์ต 55432 แทนค่าเสนอเดิม Typecheck รอ client platform.ts · ถัดไป M3 เชื่อม Colyseus และ browser cookie ตรวจ admission กับ seat expiry

- R01 M3 · 2026-12-11 05:16:30 UTC · codex/r01-foundation · HEAD ก่อน checkpoint 79e4c03dcff9b574c1669dd921a136c460beeebc · 01E ผ่าน integration 2/2 รวม cookie-bound WS, 8+1, grant replay, รอ 15.5 s และ revoke โอน host ไม่มี gameplay · ถัดไป 01F/G เชื่อม platform.ts ที่ยังขาดจึง typecheck UI ไม่ผ่าน แล้วทดสอบ browser จริง

- R01 M4 · 2026-12-11 05:23:27 UTC · codex/r01-foundation · HEAD ก่อน checkpoint 1212f39422be171378bf7675ff76bee0b0a8b767 · 01F/G ผ่าน Chromium และ Edge แยกสอง context รวม offline, conflict, restart ใน lobby และ login ใหม่ทั้งคู่ แก้ 01I เรื่อง native lock และ flood แล้ว integration 3/3, unit 4/4, lint/typecheck/build ผ่าน · ถัดไป 01H/I ตรวจ clean clone, scan, หลักฐานและรายงาน ทดสอบด้วย Playwright runtime ที่มีอยู่เพราะ 1.66.0 ยังติดเกณฑ์ 24 ชม.

- R01 01H · 2026-12-11 05:27:27 UTC · codex/r01-foundation · HEAD ก่อน checkpoint c19fe6e4c84a9c61c076da5eb168e0d9241a6229 · checkout สะอาดที่ c19fe6e ผ่านครบด้วย runner เดิม จากนั้น Owner อนุมัติ Playwright 1.65.2 ตรึง dependency แล้ว audit 0/306 และ E2E Chromium 159 กับ Edge 158 ผ่าน 2/2 อัปเดตภาพหลักฐาน · ถัดไป 01I ตรวจ checkout ใหม่อีกครั้งด้วย dependency ที่อนุมัติ และส่งรายงาน

- R01 M5 · 2026-12-11 05:30:53 UTC · codex/r01-foundation · HEAD ก่อน checkpoint 3a85d1ea2c20aa6b3217e865a8d3f51aa603f85f · 01I ทบทวนซ้ำแล้ว ไม่มีผลล้มเหลวค้าง ตรวจ frozen install, lint, typecheck, unit 4/4, migration สองรอบ, integration 3/3, build, E2E 2/2 และ audit จาก clone ใหม่ครบ · ถัดไป Supervisor ตรวจรายงาน R01 และผลทดสอบ รอการตัดสินของ Owner ไม่มีสิทธิ์เริ่ม R02
