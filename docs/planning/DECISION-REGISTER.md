# Decision Register • Multiplayer Game Hub

สถานะปัจจุบันอยู่ท้ายไฟล์ใน ADR-R01-01 และ ADR-R01-02 ใช้การอนุมัติของ Owner เฉพาะ R01 ข้อเสนอ R00 ด้านล่างเก็บเป็นประวัติ

## R00

ใช้ฉบับนี้ที่ docs/planning ตามคำสั่ง Owner §10 เป็นแหล่งเดียว อ้าง [baseline](../../AGENTS.md) §1 และคำสั่ง R00 วันที่ 11 ธ.ค. 2026 อนุมัติเฉพาะกระบวนการออกแบบ ไม่มี ADR ที่ Owner รับรอง

**CONFIRMED** V01 เล่นบนเว็บกับเพื่อนผ่านอินเทอร์เน็ต · V02 หลายแนวบน Hub · V03 สร้างและปรับแต่งตัวละคร · V04 ใช้ตัวเดิมข้ามเกม

## ข้อตกลงสำหรับเขียนร่างร่วมกัน • PROPOSED v1

Web ใช้ Vue + Vite + TypeScript แบบ SPA, Node หนึ่ง process + Colyseus ผ่าน WebSocket, PostgreSQL, local dev identity เฉพาะ loopback, Three.js ใน R02, ไม่ใช้ physics engine ในสองเกมแรก ห้อง 2–8 คน ตัวละครหนึ่งตัวต่อบัญชี ใช้ชื่อ field และสถานะตาม AGENTS.md §§4–6, revision เริ่ม 1, catalogVersion ใน snapshot ใช้ชื่อ assetCatalogVersion, บังคับพร้อมทุกคนรวม host, โหลดได้ 20 วินาที, หลุดได้ 30 วินาที, จำลอง 20 Hz, หนึ่งบัญชีต่อหนึ่งห้องและหนึ่ง connection ที่ active ปฏิเสธซ้ำ, server ออก playerId ประจำสมาชิกห้อง แยกจาก accountId ในระบบส่วนตัว

การตัดสินใหม่ต้องบันทึก ID วันที่ ผู้อนุมัติ ขอบเขต ผลต่อ compatibility, migration, tests และเอกสารที่แทนที่ ห้ามถือความเงียบเป็น GO

## การตัดสินใจที่เสนอให้พิจารณาแยกกัน

ทุกแถวบันทึก 11 ธ.ค. 2026 ผู้ตัดสินคือ Project Owner สถานะอ้างอิง D01–D10 ตาม AGENTS.md รายละเอียดเทียบตัวเลือกอยู่ใน [Technology Evaluation](../architecture/TECHNOLOGY-EVALUATION.md) ไม่มีการเปลี่ยน baseline ในรอบนี้

|ID|สถานะ|ทางเลือกและข้อเสนอพร้อมเหตุผล|ผลผูกพันและจุดตัดสิน|
|---|---|---|---|
|D01|OPEN|ใช้ Multiplayer Game Hub ชั่วคราว เลือกชื่อจริงภายหลัง|ไม่กั้น R01 ห้ามซื้อโดเมนก่อน GO|
|D02|PROPOSED|Stylized 3D ผสม anime ใช้ humanoid-v1 ขอบเขตเดียว ลดภาระหลาย rig|R01 เฉพาะ preset เชิงข้อมูล R02 ต้องยืนยัน style, budget, rights และ migration ก่อนใช้ภาพ AC06/15|
|D03|PROPOSED|Desktop web ก่อน 2–8 คน คุมต้นทุนและทดสอบที่ 8 คน|เห็นชอบขอบเขตห้องก่อน R01 ตรวจ AC05/16 ยังไม่รับรอง mobile|
|D04|PROPOSED|baseline เสนอ Nuxt ตัวเลือกที่แนะนำเปลี่ยนเป็น Vue + Vite SPA เพราะหน้าหลักใช้ session และ renderer ใน browser ไม่ต้องทำ SSR เพิ่ม ใช้ TypeScript, Node, Colyseus, PostgreSQL และ Three.js เมื่อ R02|หาก Owner เลือก SPA ต้องบันทึก ADR ที่แทนข้อเสนอเดิมก่อนลงมือ ห้ามรวม Nuxt กับ SPA เป็นสอง app ตรวจ AC04/19|
|D05|PROPOSED|R01 local identity แบบ dev cookie แยกเฉพาะ loopback แทนการเลือก accountId เอง R06 พิจารณา OIDC server-side หรือ managed Auth|ผู้ให้บริการจริง OPEN ห้ามเผย test identity นอกเครื่อง AC02/17/20|
|D06|PROPOSED|Bomb Tag ทดสอบการสัมผัสและเวลา ตามด้วย Obstacle Race ทดสอบ checkpoint และการกระโดด|R01 ใช้ bomb-tag เป็นรายการปิดการเล่นเท่านั้น กติกาจริงรอ GO R04/R05 AC10/12|
|D07|PROPOSED|เก็บ account และ character ใน PostgreSQL หนึ่งตัวต่อบัญชี ห้องและผลชั่วคราวในหน่วยความจำ แทนบันทึกทุก tick|ยอมรับการขาดช่วงเมื่อ process หาย ต้อง reload ตัวละครได้ AC01/03/17|
|D08|PROPOSED|ทบทวน 3D Social Hub หลังพิสูจน์สองเกม|FR-12 ยัง DEFERRED แยก GO หลัง MVP|
|D09|OPEN|แยกประเด็นตามตารางด้านล่าง|ห้ามเปิด network นอกเครื่องหรือผูกค่าใช้จ่าย|
|D10|DEFERRED|Global XP, ระบบปลดล็อก, economy, social และบอตยังไม่ใช้|ไม่มี schema หรือ API เหล่านี้ใน R01|

## เรื่องที่ต้องระบุในคำอนุมัติ

|รหัส|สถานะ|เจ้าของข้อเสนอและข้อแลกเปลี่ยน|ต้องตอบเมื่อใด|
|---|---|---|---|
|P01|PROPOSED|Architect เสนอรับ [สัญญา Character](../architecture/CHARACTER-CONTRACT.md), [HTTP](../architecture/DATA-MODEL.md) และ [Realtime](../architecture/REALTIME-PROTOCOL.md) v1 เฉพาะส่วน R01 แยก accountId, playerId และ characterId ไม่ยอมให้นำ sessionId มาแทนสิทธิ์|ก่อนสร้าง schema หรือ client ให้ระบุ revision เอกสารที่รับและวิธีปฏิเสธ version อื่น AC02/14|
|P02|PROPOSED|Tooling เสนอ Node 24.24.0, pnpm 11.29.1 และชุด dependency ที่ประเมินแล้วแทนคู่ในเครื่อง ตรวจ advisory ซ้ำก่อน pin|ก่อนติดตั้งให้รับรองรายการ exact รวม minor PostgreSQL, image digest หากใช้ และชุด lint ที่เสนอใน Technology Evaluation §5 ถ้ารุ่นเปลี่ยนให้ทบทวนใหม่ AC19|
|P03|PROPOSED|Lead เสนอ [ขอบเขต R01](R01-PLAN.md) ในเครื่องกับ DB สำหรับทดสอบเท่านั้น แบ่งสิทธิ์ตาม [matrix](AGENT-TASK-MATRIX.md)|ก่อนเริ่ม R01 ต้องมี GO ระบุขอบเขตและ base commit วิธีจัดเก็บยืนยันใน R00-R ด้านล่าง|
|D09a|OPEN|Owner/Ops เลือก host, region, งบรายเดือนและเพดาน traffic จากค่าประมาณและผล load|ก่อน staging หรือ R06 แล้วแต่ว่าอะไรมาก่อน|
|D09b|OPEN|Owner/Security เลือก OIDC provider, ผู้เข้าได้, อายุข้อมูล, account deletion, backup และการ revoke เสนอ allowlist เพื่อน + รหัสห้อง|ก่อนทดสอบกับคนนอกเครื่อง AC19/20|
|D09c|OPEN|Owner/Avatar เลือกผู้ผลิต asset, ขอบเขต redistributable, attribution และพื้นที่เก็บ|ก่อนรับ asset จริง R02|
|D09d|OPEN|Owner/QA เลือกเครื่องและ browser ที่จะรับรอง เสนอ Chrome และ Edge ตาม [แผนวัด](../testing/TEST-STRATEGY.md)|R01 ยืนยันเครื่องทดสอบก่อนอ้างผล R03 ยืนยันงบภาพและ network ก่อนวัด|
|P04|PROPOSED|Room เสนอ 15s admission, 20s loading, 30s grace ตั้งแต่ R03, results 10s, timeout ชนะเมื่อเท่ากัน และ 20 Hz|R01 เฉพาะ admission, anti-replay และ limits ของ lobby ส่วนเกมทบทวนด้วย AC08/09/15/16|
|P05|PROPOSED|Character เสนอ catalog-1 แบบข้อมูลก่อน ย้ายเป็น catalog-2 พร้อมเพิ่ม revision หนึ่งครั้งเมื่อมีภาพจริง|R02 ทดสอบ migration แล้วขอ GO ก่อนใช้ คง ID และทำ AC12 หลังย้าย|

การอนุมัติ R01 ไม่ถือว่าอนุมัติการซื้อ การเผยแพร่ หรือเกมทั้งสองโดยอัตโนมัติ หากเลือกต่างจากตาราง ให้เพิ่มระเบียนอ้างคำอนุมัติพร้อมผลต่อเจ้าของใน matrix ปรับตัวอย่างและ AC ที่เกี่ยวข้องก่อนเริ่มงาน

## R00-R · สถานะเพิ่ม 11 ธ.ค. 2026

Supervisor ให้ **CONDITIONAL_GO** สำหรับเก็บ R00 บน GitHub, ทบทวนรุ่น, ทดสอบ POC แยกในเครื่อง และเตรียมแผน R01 ตาม Supervisor Execution Order R00-R เจ้าของสั่งให้ใช้ [repository สาธารณะ](https://github.com/Thanat-Wut/web-game) และ push baseline กับ branch ส่งตรวจเท่านั้น

|เรื่อง|Supervisor|Owner / ผลต่อขั้นถัดไป|
|---|---|---|
|D04 · Vue, Vite, TypeScript, Three.js, Node.js, Colyseus, PostgreSQL, Zod, Vitest, Playwright|SUPERVISOR_RECOMMENDED|ยังไม่ใช่ OWNER_APPROVED สำหรับผลิตภัณฑ์ Nuxt ยังคงเป็นทางเลือกตามประวัติ D04|
|P02 · [รุ่นและความเสี่ยง](../security/RUNTIME-SECURITY-BASELINE.md)|แยกชุดทดลองได้ตามขอบเขต R00-R|อนุญาตเฉพาะ POC ชั่วคราว การ pin จริงของ R01 ยัง OPEN ห้ามอัปเกรดระบบโดยปริยาย|
|P03 · Git|main เก็บ baseline ที่ตรวจแล้ว, codex/r00-readiness ใช้ตรวจรอบนี้|วิธีเก็บ source ได้ข้อยุติตามคำสั่งครั้งนี้ สงวน codex/r01-foundation สำหรับ GO ใหม่ feature branch ต่อขอบเขตเมื่อจำเป็น ห้าม force push และห้าม merge งานที่ยังไม่รับ|
|P01/P04 · สิทธิ์ห้อง|ทดสอบเฉพาะตัวอย่างจำลองกับ transport จริง|ห้ามนำ fixture ไปเป็นระบบ Auth จริง การรับสัญญา v1, D03/D05–07 และ GO ของ R01 รอ Owner|

ข้อมูลส่วนบุคคล quota บัญชี และเส้นทางเครื่องตัดออกจาก public baseline ไม่แก้ไข AGENTS.md การเปลี่ยนสถานะหลังจากนี้ให้บันทึกคำอนุมัติพร้อม commit ที่อ้างอิง

## ADR-R01-01 · OWNER_APPROVED · 11 ธ.ค. 2026

อ้าง Master Execution Order R01 §§1–6 ของ Project Owner รับ R00 และ R00-R เพื่อเริ่ม implementation เฉพาะ R01 ฐาน `985a2ea2d145294d69565542dd69a9ba0623721a` บน `codex/r01-foundation` ไม่ merge main คำอนุมัตินี้แทนส่วนรอ GO ของเอกสารเดิมเฉพาะรายการต่อไปนี้

- D03/04/09d · Desktop 2–8 คน, Vue + Vite SPA, TypeScript, Node, Colyseus, PostgreSQL, Zod, Vitest, Playwright Chromium และ Edge หากมี ใช้ Vue SPA เพื่อให้ web กับ API อยู่ origin เดียว ไม่ต้องมี SSR
- D05–07 · server-issued identity เฉพาะ 127.0.0.1, หนึ่งตัวละคร/บัญชีใน PostgreSQL ทดสอบ, session/ห้องในหน่วยความจำ Bomb Tag เปิดเฉพาะ lobby ไม่ให้เล่น
- P01–04 · ใช้ส่วน R01 ของ CharacterSnapshotV1, owner, HTTP และ realtime v1 ที่ฐานข้างต้น สอง preset catalog-1, grant 15 วินาที, ป้องกัน replay และ server คุม roster/host/ready อนุมัติ dependencies ที่ประเมินหลัง revalidation และ 01A–01I ตาม matrix รวม migration ฐานทดสอบใหม่กับ regression ใน R01-PLAN ห้ามแตะฐานจริง
- เก็บผลที่ผ่าน public scan บน implementation branch เท่านั้น R02 และ Three.js ยังไม่เริ่ม ห้าม deploy หรือเปลี่ยน global tools

### ADR-R01-02 · OWNER_APPROVED · 11 ธ.ค. 2026

Owner อนุมัติให้ใช้ Playwright 1.65.2 ใน R01 แทน 1.66.0 ที่ยังไม่ผ่าน minimumReleaseAge 1440 นาที ตรวจ metadata ของ @playwright/test 1.65.2 เผยแพร่ 1 ธ.ค. 2026, Apache-2.0, Node ≥20 ตรึง Playwright กับ core รุ่นเดียวกัน ตรวจ lock และ audit ก่อนติดตั้ง ไม่ลดเงื่อนไขอายุ ไม่เปลี่ยน global environment
