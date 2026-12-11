# R00-R • ผลตรวจ RR01–RR12

ตรวจ 11 ธ.ค. 2026 บน codex/r00-readiness · [รายงานส่งตรวจ](../reports/R00-R-SUPERVISOR-REPORT.md) · เกณฑ์เป็นของรอบเตรียมความพร้อมเท่านั้น ผลิตภัณฑ์ AC01–AC20 ยังคง NOT_RUN

|ID|ผล|หลักฐานและขอบเขต|
|---|---|---|
|RR01|PASS|git remote get-url origin ตรงกับ [repository ทางการ](https://github.com/Thanat-Wut/web-game) GitHub API ให้ public และ default_branch main ตรวจซ้ำหลัง push|
|RR02|PASS|git ls-remote และ GitHub commits/main ให้ [2acfeab](https://github.com/Thanat-Wut/web-game/commit/2acfeab8aaacae5c26966b928c1ac1577471ce95) ตรงกับ local baseline|
|RR03|PASS|main มี AGENTS.md, เอกสาร R00 22 ไฟล์และ .gitignore ตรวจ git ls-files และเปรียบเทียบ blob ของ AGENTS.md ทั้งสอง branch ใน remote clone ได้ค่าเดียวกัน|
|RR04|PASS|ตรวจรายการที่ stage และเนื้อหา Git index แยกจาก ignored files ตรวจ key, token, URL ฝัง credential, ค่าลับ, path เครื่องและข้อมูลส่วนตัว ตรวจ allowlist ของชนิดไฟล์ ไม่พบค่าลับในชุดส่งมอบตามวิธีนี้ ไม่มีไฟล์ asset หรือ binary เผยแพร่|
|RR05|PASS|git clone จาก GitHub ไปไดเรกทอรีใหม่ที่ [be01571](https://github.com/Thanat-Wut/web-game/commit/be015714bde93ab10388e74e62b8a3e628250ab4) ได้ประวัติครบถึง root, git fsck --full exit 0 และ working tree สะอาด ทดสอบรัน POC ใน clone อีกชุด|
|RR06|PASS|[Runtime baseline](../security/RUNTIME-SECURITY-BASELINE.md) ระบุรุ่นเดิม รุ่นแก้ CVE/GHSA, digest, Authenticode และวิธีแยกเครื่องมือ ตรวจ runtime global ยังเป็นค่าเดิม|
|RR07|PASS|[ตารางความเข้ากันได้](../security/RUNTIME-SECURITY-BASELINE.md) ตรวจ engines/peer ของรุ่นที่เสนอและแยกชุดที่ผ่าน install/runtime จากกลุ่มที่ตรวจ metadata|
|RR08|PASS|[ผล 13/13](../evidence/R00-R-RESULTS.json) ผ่าน HTTP กับ WS จริง สองห้อง พร้อม [ขอบเขต](../reports/COLYSEUS-POC-REPORT.md) ข้อจำกัด native seat ค้างชั่วคราวได้รับการทดสอบคืนที่และระบุไว้ใน 01E|
|RR09|PASS|ตรวจขอบเขต authority และ version ตามตารางด้านล่าง ปรับ protocol กับแผนให้สอดคล้องกับผลทดลอง ไม่มีข้อเสนอถูกเปลี่ยนเป็นการอนุมัติผลิตภัณฑ์|
|RR10|PASS|[R01 plan](../planning/R01-PLAN.md) และ [ownership](../planning/AGENT-TASK-MATRIX.md) ครอบคลุม 01A–01I, dependency, ไฟล์, positive/negative tests, UX, setup, recovery และ stop conditions ยังไม่รันคำสั่งของ R01|
|RR11|PASS|[Decision register](../planning/DECISION-REGISTER.md) ระบุสถานะ Supervisor กับ Owner แยกกัน รวมกรอบที่อนุญาตและการตัดสินใจที่รออยู่|
|RR12|PASS|ตรวจ GitHub tree ของ branch ส่งตรวจ พบรายงาน POC, JSON, แผนและ runtime baseline ทั้งหมด อ่านได้ผ่าน [branch](https://github.com/Thanat-Wut/web-game/tree/codex/r00-readiness) ไม่ merge เข้า main|

## ผลตรวจความสอดคล้องตาม AGENTS.md §§3–8 และ §12

|ข้อที่เทียบ|หลักฐานจากสัญญา|สิ่งที่ต้องตรวจเพิ่มเมื่อมีผลิตภัณฑ์|
|---|---|---|
|เจ้าของและความคงทน|[Architecture](../architecture/SYSTEM-ARCHITECTURE.md) และ [Data](../architecture/DATA-MODEL.md) ให้ Character service ตรวจ owner และ CAS ก่อนเขียน [Character](../architecture/CHARACTER-CONTRACT.md) แยก ownerAccountId ออกจาก snapshot|AC01–03, AC17 บน PostgreSQL จริง ห้ามถือ fixture ID เป็นบัญชีจริง|
|ตัวละครเดียวข้ามเกม|[Game module](../architecture/GAME-MODULE-SPEC.md) รับคู่ playerId กับ character ที่ตรึงไว้ แยก role ของเกมและ checkpoint ออกจาก appearance ทั้งสองเกมอ้าง catalog-2 หลัง migration|AC12 เทียบ ID และ revision เดิมในสองเกม AC13 แยกกรณี save กลางเกม|
|ผลเกมและการเพิ่มเกม|Adapter ใช้ registry กับ gameVersion และ filtered view เซิร์ฟเวอร์ออกผล Client ส่งเฉพาะ intent เกมใหม่ต้องเพิ่ม manifest, adapter และ fixtures ไม่มีเงื่อนไขให้แก้บริการบัญชีหรือคัดลอก lifecycle|AC07/10/12 ตรวจ import graph และรันกฎต่างกันจริง|
|ขอบเขตความไว้ใจ|[Protocol](../architecture/REALTIME-PROTOCOL.md) และ [Threat model](../security/THREAT-MODEL.md) ตรวจ application grant, upgrade และ session ก่อน sync กำหนดวิธีจัดการ native seat และ grace ต่างกัน|AC04/05/08/09/14/19 ตรวจ browser cookie และการตัด session จริง ทดสอบ seat expiry ภายใต้การแย่งที่นั่ง|
|ขนาด R01|[Acceptance เดิม](ACCEPTANCE-MATRIX.md) จัดเกณฑ์เป็นช่วง [แผน](../planning/R01-PLAN.md) ทำแค่ dev identity, ตัวละครสอง preset ให้เลือก, persistence และ lobby ยังไม่เปิด Start|POC ทดลอง resume ล่วงหน้าเพื่อตรวจความเสี่ยง R01 ไม่ implement resume, การเล่น, 3D หรือ AI|

**ข้อสังเกตการตรวจข้อมูลสาธารณะ** ก่อน initial commit พบ absolute path และข้อมูลการใช้บัญชี จึงตัดออก ตรวจข้อความที่ pattern แจ้งเตือนในลิงก์ typescript-eslint แล้วเป็น URL เอกสารทางการ ตัวตรวจไม่ใช่การรับประกันว่าจะค้นพบข้อมูลลับทุกชนิด ต้องทำซ้ำก่อน push ถัดไป
