# R01 • Platform Foundation

**READY_FOR_SUPERVISOR_REVIEW** · 11 ธ.ค. 2026 · **GO_RECOMMENDED เฉพาะการรับงาน R01** การอนุมัติขั้นถัดไปเป็นของ Owner

- Branch `codex/r01-foundation` จาก `985a2ea2d145294d69565542dd69a9ba0623721a`
- Last verified implementation `3a85d1ea2c20aa6b3217e865a8d3f51aa603f85f` รวมโค้ด ทดสอบ lockfile และภาพทั้งหมด commit ปิดรอบเพิ่มเฉพาะเอกสาร ตรวจ SHA ส่งมอบด้วย `git rev-parse origin/codex/r01-foundation` หลัง fetch
- [Decision Register](../planning/DECISION-REGISTER.md) ADR-R01-01 รับ D03–07, D09d, P01–04 เฉพาะ R01 และ ADR-R01-02 รับ Playwright 1.65.2 แทน 1.66.0 ตาม Owner โดยคงเกณฑ์อายุ 24 ชั่วโมง

## ขอบเขตที่ทำเสร็จ

|งาน|ผล|
|---|---|
|M1 · 01A/B|pnpm workspace, Vue/Vite และ Node build แยกส่วน, health, import boundary, Zod v1 และ projection จำกัดฟิลด์สาธารณะ|
|M2 · 01C/D|session จาก server พร้อม HttpOnly และ CSRF, migration 001, หนึ่งตัวละครต่อบัญชี, preset สองชุด, optimistic revision และ idempotency|
|M3 · 01E|ห้อง Colyseus ส่วนตัว ตรวจสิทธิ์เมื่อจอง แลก grant และ upgrade ยืนยันสมาชิกเมื่อ sync เท่านั้น Server คุมรายการผู้เล่น สถานะพร้อม การโอน host และปิดห้อง|
|M4 · 01F/G|หน้าแรกภาษาไทย สร้างและแก้ไขตัวละคร คลังเกม สร้าง/เข้าห้อง รหัสเฉพาะ host และสถานะผิดพลาดจากระบบจริง|
|M5 · 01H/I|ตรวจจาก clone ใหม่ด้วยฐานเปล่า ทบทวนอิสระ แก้ข้อค้นพบ สแกนไฟล์และส่งหลักฐาน|

[คำสั่งและผล](../evidence/R01/verification.md) ผ่านทั้ง 8 คำสั่งบังคับ รวม 4 unit, 3 integration, 2 browser journeys บน Chromium และ Edge ตรวจ [AC01–05, AC09, AC11, AC14, AC17, AC19](../testing/ACCEPTANCE-MATRIX.md#r01) ผ่านเฉพาะส่วน R01 และ [T01–T13](../security/R01-REVIEW.md) ตามขอบเขต local

## ข้อค้นพบและข้อจำกัด

- ผู้ตรวจพบ native seat อาจค้างหลัง grant หมดอายุและพบการจำกัด frame ไม่ครบ แก้ให้ตรวจทั้งจำนวนจองและ native lock ก่อนให้สิทธิ์ แจ้งให้รอไม่เกิน 15 วินาที บังคับเพดานก่อน decode จำกัด error และตัดผู้ส่งข้อมูลผิดซ้ำ ตรวจซ้ำด้วยชุดทดสอบจริง หากอัปเกรด transport ต้องตรวจการติดตั้ง listener ใหม่
- เลือกพอร์ตฐาน 55432 เพื่อแยกจาก PostgreSQL ทั่วไป ใช้ cluster และคีย์เฉพาะ checkout แทนการรับ URL ภายนอก จำกัด APP_MODE=test และ 127.0.0.1 เว็บใช้พอร์ต 3100 บัญชี dev อาศัยคุกกี้ bootstrap อายุไม่เกิน 24 ชั่วโมง ออกจากระบบแล้วเข้าใช้บัญชีเดิมไม่ได้
- ตรวจใบอนุญาตจาก metadata ของ dependencies โดยตรง 20 รายการเป็น MIT หรือ Apache-2.0 แพ็กเกจที่พบใน installation นี้ 275 คู่ชื่อและรุ่น มี MIT, Apache-2.0, ISC, BSD, 0BSD, BlueOak-1.0.0 และ MPL-2.0 (Lightning CSS ในเครื่องมือ build) ไม่พบช่อง license ว่าง ภาพตัวละคร ฉากและไอคอนเป็น SVG เขียนในโครงการ ฟอนต์ใช้ของระบบ ไม่มีไฟล์เกมหรือเพลงจากภายนอก
- การตรวจนี้ไม่รับรอง mobile, load ระดับ production, การกู้บัญชีถาวร, ระบบออนไลน์ หรือการเล่นเกมจริง Bomb Tag เปิดให้ทดสอบ lobby เท่านั้น การหลุดออกจากห้องคืนสิทธิ์ทันที ไม่มี resume และไม่มีผลการแข่งขัน

## ส่งต่อ

เปิดด้วย [คู่มือ](../../README.md) ให้ Supervisor ลองสองโปรไฟล์ ตรวจ [ภาพห้อง](../evidence/R01/lobby.png) และยืนยันการรับ R01 ไม่ได้แก้ main, deploy หรือเริ่ม R02 คิวและขั้นตอนกู้คืนอยู่ใน [checkpoint](../planning/SESSION-CHECKPOINT.md)
