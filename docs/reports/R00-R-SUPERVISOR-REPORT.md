# R00-R • Repository integration & technical readiness

**READY_FOR_SUPERVISOR_REVIEW · GO_RECOMMENDED** สำหรับรับผลงานรอบนี้และนำแผน R01 ให้ Owner พิจารณา

**R01 NOT_AUTHORIZED** ไม่มีการ merge, deploy, เปลี่ยน visibility หรืออัปเกรดเครื่องมือส่วนกลาง

## สรุปการส่งมอบ

[Thanat-Wut/web-game](https://github.com/Thanat-Wut/web-game) เป็น public ตรวจ origin, default branch และสิทธิ์ push ก่อนดำเนินการ ครั้งแรกไม่พบ Git ในโฟลเดอร์และไม่พบ ref บน remote จึงสร้าง baseline ด้วย Git 2.54.0.windows.1 แล้วตรวจ SHA ซ้ำกับ GitHub

|จุดตรวจ|Commit และงาน|
|---|---|
|main · baseline|[2acfeab8aaacae5c26966b928c1ac1577471ce95](https://github.com/Thanat-Wut/web-game/commit/2acfeab8aaacae5c26966b928c1ac1577471ce95) · AGENTS.md เดิม เอกสาร 22 ฉบับที่ตรวจการเผยแพร่ และ .gitignore|
|หลักฐานการทดลอง|[0ed9655f621d4e4f9d1c38ff9dc6dfe618286497](https://github.com/Thanat-Wut/web-game/commit/0ed9655f621d4e4f9d1c38ff9dc6dfe618286497) · POC แยก lock และผลการทดสอบ|
|Technical delivery ที่ตรวจจาก remote clone|[be015714bde93ab10388e74e62b8a3e628250ab4](https://github.com/Thanat-Wut/web-game/commit/be015714bde93ab10388e74e62b8a3e628250ab4) · runtime, POC report, protocol, ownership และแผน R01|
|สาขาส่งตรวจรวมเอกสารปิดรอบ|[codex/r00-readiness](https://github.com/Thanat-Wut/web-game/tree/codex/r00-readiness) · ตรวจ SHA ของ commit ที่มีรายงานนี้ด้วย `git log -1 --format=%H -- docs/reports/R00-R-SUPERVISOR-REPORT.md` ใน checkout ของสาขานี้ แล้วเทียบกับบันทึกส่งมอบในแชต|

[ผลตรวจ RR01–RR12](../testing/R00-R-ACCEPTANCE-MATRIX.md) ครบ 12 ข้อในขอบเขต readiness และมีการตรวจความสอดคล้องกับ One Character, Multiple Worlds แยกชัดเจนว่า platform เป็นเจ้าของตัวละคร server คุมผล และแต่ละเกมถือเฉพาะสถานะของตน ไม่มีการทดสอบ AC ของผลิตภัณฑ์

## ผลด้านความปลอดภัยและการทดลอง

- เก็บข้อมูลเครื่องและโควตาส่วนบุคคลไว้นอก Git ตัด path ของผู้ใช้และข้อมูลที่ไม่จำเป็นก่อน initial commit ใช้ชื่อโครงการและอีเมลสงวน .invalid เฉพาะ repository ตรวจ staged diff, ignore rules และ index แล้วไม่พบ secret ตามรายการตรวจ คง Markdown hard breaks เดิมใน AGENTS.md เพื่อรักษา hash ไม่มี asset, .env, node_modules หรือ profile เผยแพร่
- [Runtime และ dependency matrix](../security/RUNTIME-SECURITY-BASELINE.md) ระบุความเสี่ยงของ Node 24.16.0 และ pnpm 11.25.0 ในเครื่อง ใช้ Node 24.24.0 LTS และ pnpm 11.29.1 แบบแยก ตรวจ digest และลายเซ็น executable แล้ว audit ของ POC ไม่พบ advisory จาก 96 dependencies ที่ตรวจ ทั้งก่อนและหลัง frozen install
- [POC report](COLYSEUS-POC-REPORT.md) และ [test evidence](../evidence/R00-R-RESULTS.json) ผ่าน 13/13 ทาง HTTP และ WebSocket บน 127.0.0.1 ใช้ core 0.18.30, transport 0.18.5, SDK 0.18.10 และ schema 5.0.53 ทดสอบซ้ำใน clone ใหม่ด้วย offline store เดิมได้ผลเท่ากัน ไม่ได้ทำ production login หรือทดสอบผ่าน browser
- ตรวจอิสระแบบอ่านอย่างเดียวแล้ว Lead แก้ pending หลัง sync, การรักษา deadline เดิมเมื่อ resume ไม่สำเร็จ, revoke, การปฏิเสธ payload แฝง และการแยกห้องสองทิศทาง ทดสอบเพิ่มว่าการเข้าใหม่หลังหมดสิทธิ์ได้ playerId ใหม่ การแก้และการรันซ้ำตรวจโดย Lead
- เมื่อสิทธิ์ถูกถอนก่อน upgrade ฝั่งเกมปฏิเสธทันที แต่ native seat อาจค้างถึง timeout 15 วินาที ทดสอบว่าปลด lock ได้เองแล้ว ต้องคุม capacity และแจ้งระยะรอใน R01 ตัวระบุ transport ใน query ต้องไม่ใช้แทน session และห้ามบันทึก query ผลนี้ยืนยันแนวทางใน Node SDK เท่านั้น

## การตัดสินใจและทางไปต่อ

1. ให้ Supervisor ตรวจ [R01 vertical slice](../planning/R01-PLAN.md) และ [งานแต่ละบทบาท](../planning/AGENT-TASK-MATRIX.md) เสนอให้ Owner รับหรือแก้ stack, dependency pins และสัญญา v1 ส่วนที่ใช้จริงตาม [Decision Register](../planning/DECISION-REGISTER.md)
2. ก่อนเริ่ม R01 ต้องระบุ GO, base commit, DB ทดสอบ, browser และขอบเขตการติดตั้งจริง ยังไม่สร้าง codex/r01-foundation สิทธิ์ทดสอบ POC ไม่ครอบคลุมการพัฒนา
3. หลัง GO ให้พิสูจน์ cookie ที่ browser ส่งจริง การคืนที่นั่งกรณีล้มเหลว สิทธิ์เจ้าของข้อมูล และ persistence หลัง restart ในสภาพแวดล้อมทดสอบ จึงพิจารณารับ lobby แผน auth สาธารณะ hosting และงบรอ gate แยก

## กู้คืนและการใช้งาน

ตรวจ [สถานะ](../planning/PROJECT-STATUS.md), [คิวงาน](../planning/TASK-QUEUE.md) และ [checkpoint](../planning/SESSION-CHECKPOINT.md) ก่อนทำต่อ หากสำเนาเดิมมีงานค้างให้ clone ไปยังโฟลเดอร์ว่าง ตรวจ SHA และอ่าน AGENTS.md กับสัญญาที่เกี่ยวข้อง ห้าม reset งานเดิม

เริ่มจากโควตาที่เหลือของบัญชีจริง ไม่ reset หรือซื้อเพิ่ม จำนวน token เฉพาะงาน UNKNOWN ตัวเลขการใช้บัญชีรายงานต่อ Owner ในแชตเท่านั้นเพื่อหลีกเลี่ยงการเผยแพร่ข้อมูลส่วนตัว
