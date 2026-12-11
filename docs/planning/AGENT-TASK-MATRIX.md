# เจ้าของงานและสิทธิ์แก้ไข • R01 PROPOSED

ฐาน R00 อยู่ใน main แล้ว แผนนี้รอ Owner ให้ GO และระบุ base commit สำหรับ codex/r01-foundation ก่อนใช้เส้นทางข้างล่าง ทั้งหมดเป็นเป้าหมายในอนาคต [ลำดับและวิธีตรวจ](R01-PLAN.md) แต่ละงานต้องบันทึก base revision ที่ใช้งานจริงเมื่อเริ่ม

|งาน|ผู้เขียนคนเดียว / เส้นทางจาก project root|ต้องรอ|ส่งต่อให้ใครและตรวจอะไร|
|---|---|---|---|
|01A|Lead/Tooling · root manifests, pnpm-workspace.yaml, pnpm-lock.yaml, tsconfig.base.json, eslint.config.mjs, README.md, .gitignore และ manifest ของแต่ละ workspace รวมการรวมสคริปต์ที่ 01G ส่งมา|GO ระบุ P01–P03, รายการ dependency และ environment|QA ตรวจ clean install ซ้ำและไม่พบ secret, AC19|
|01B|Architect · packages/contracts/src/** และ packages/contracts/test/**|01A|Backend, Web, Room ตรวจ v1 fixture และ errors ก่อน freeze, AC03/14|
|01C|Backend · apps/server/src/identity/**, apps/server/src/db/**, apps/server/migrations/**, apps/server/test/identity/**|01B และ test DB ที่อนุมัติ|Security ตรวจ dev guards, session, fresh install และ restart, AC02/17|
|01D|Character/Data · packages/character/src/** และ test/** ภายใน package, apps/server/src/characters/**, apps/server/test/characters/**|01B, 01C สำหรับ DB|Room/Web ตรวจ preset A/B และ CAS จากสองบัญชี, AC01–03|
|01E|Multiplayer · apps/server/src/rooms/**, apps/server/src/catalog/**, apps/server/test/rooms/**|01B, 01C, 01D|Security ตรวจสิทธิ์ HTTP → WS, การจองและ cleanup, AC04/05/09/11/14|
|01F|Web · apps/web/index.html, apps/web/src/**, apps/web/test/** และ apps/web/vite.config.ts|01B ออกแบบหน้าได้หลัง freeze รอ 01D/01E ก่อนเชื่อมจริง|QA ตรวจสอง context, ข้อผิดพลาดและ keyboard, AC01/03–05|
|01G|Lead/Integration · apps/server/src/main.ts, apps/server/src/http/**, root test config และ scripts ใน scripts/** (ส่งคำสั่งให้ 01A แก้ manifest), docs/reports/R01-*|รวม adapter จาก 01C–F ทีละส่วน|QA รับ build และคำสั่งที่ตรวจแล้วเพื่อตรวจซ้ำ|
|01H|QA · tests/integration/**, tests/e2e/**, docs/evidence/R01/**|01G พร้อมให้ทดสอบ|Reviewer ตรวจ coverage, run-id, evidence, negative controls และ gap|
|01I|Security Reviewer · อ่าน code และหลักฐาน เขียนเฉพาะ docs/security/R01-REVIEW.md|01H|Supervisor รับความเสี่ยงและเสนอ gate ต่อ Owner|

Lead คุมไฟล์ config และ lock ทั้งหมด เจ้าของ package ขอแก้ผ่าน Lead ก่อนเปลี่ยน dependency หากเปลี่ยน wire contract ต้องให้ 01B และผู้ใช้ทั้งสองฝั่ง review ตัดสิน version และออก fixture ใหม่ก่อนแก้ downstream งานที่เขียนไฟล์เดียวกันต้องต่อคิวกัน

ถ้าคนเดียวทำหลายบทบาท ให้ลงชื่อผู้สร้างและผู้ตรวจตามจริง ห้ามเรียก self-check ว่า independent review ข้อผิดพลาดที่กระทบสิทธิ์ต้องหยุดงานส่วนนั้นทันที เก็บหลักฐานแบบตัดความลับแล้วส่งกลับผู้รับผิดชอบ ห้าม deploy, push, merge หรือแก้งานคนอื่นเพื่อปิดงาน
