# R01 Implementation Plan • ห้องทดสอบสองบัญชี

**R01 · รับ GO จาก Owner แล้ว** แผนตั้งต้นและ checklists ต่อไปนี้เก็บเป็นประวัติ ติดตามผลจริงที่ [รายงาน](../reports/R01-SUPERVISOR-REPORT.md) และ [เกณฑ์ตรวจรับ](../testing/ACCEPTANCE-MATRIX.md#r01) · [ขอบเขตไฟล์และผู้ตรวจ](AGENT-TASK-MATRIX.md)

**เป้าหมาย** ให้ผู้ใช้สองคนใน browser context แยกกันบันทึกตัวละครจาก preset โหลดกลับหลัง refresh และ server restart เข้าห้องเดียวกัน เห็น roster และ ready ที่ server ยืนยัน แล้วออกได้โดยข้อมูลไม่รั่ว

**โครงสร้างที่เสนอ** Vue/Vite SPA กับ Node process เดียวให้บริการไฟล์ build, HTTP และ Colyseus ที่ loopback บันทึกบัญชีและตัวละครใน PostgreSQL เก็บห้องและ session ชั่วคราวในหน่วยความจำ ใช้ TypeScript strict, runtime schema, Vitest และ Playwright ตาม [รุ่นที่ประเมิน](../architecture/TECHNOLOGY-EVALUATION.md)

## จุดเริ่มที่ต้องมี GO

- [ ] Owner บันทึกขอบเขต D03–D07, P01–P04 ตามส่วน R01, อนุญาต dependency, local test DB และ browser สำหรับทดสอบ รายละเอียดอยู่ใน [ทะเบียน](DECISION-REGISTER.md) เมื่อได้รับ GO จึงสร้าง codex/r01-foundation จาก commit ที่ Owner ระบุหลังตรวจต้นทาง ห้ามแยกจาก branch ที่ยังไม่ผ่านเกณฑ์เอง
- [ ] ตรวจตำแหน่งโครงการ, AGENTS.md, เอกสารที่อนุมัติ, งานคงค้าง, branch/HEAD จริงอีกครั้งก่อนแตะไฟล์ แยกข้อมูลทดสอบจากข้อมูลจริง ระบุ root ที่แก้ได้กับผู้เขียนต่อไฟล์ตาม matrix
- [ ] ตรวจ advisory และแหล่งเผยแพร่ซ้ำ เสนอ Node 24.24.0, pnpm 11.29.1 และ PostgreSQL 18.7 เป็นจุดเริ่มตรวจ ระบุ exact versions, digest ถ้าใช้ image, license และ scripts ทั้งชุดที่ขออนุมัติ ห้ามติดตั้งด้วยคู่เดิมเพื่อทดลองให้ผ่าน

**ไม่รวม** 3D, model download, animation, physics, match runtime, reconnect grace, คะแนน, เกมจริง, auth ผู้ใช้ภายนอก, LAN, tunnel, cloud, deploy, CI ภายนอก หรือการซื้อบริการ หากพบว่า adapter ต้องเปลี่ยนสัญญาหรือ dependency ให้หยุดส่วนนั้นและเสนอทางเลือกพร้อมผลกระทบ

## ขอบเขตส่งมอบและลำดับสาธิต

ให้ทดสอบด้วยสอง browser context อิสระ เปิดหน้าเดียวกันในเครื่อง แต่ละคนสร้าง dev session ตั้งชื่อ เลือกหนึ่งในสอง preset และกดบันทึก อ่านค่าที่โหลดกลับแล้ว refresh ให้ A สร้างห้องจาก catalog ที่ระบุว่าทดลอง lobby เท่านั้น B กรอกรหัส เห็นชื่อและชุดทั้งสองคน เมื่อกดพร้อมให้รอการยืนยันจาก server เปลี่ยนเจ้าห้องเมื่อ A ออก ปิดห้องเมื่อ B ออก เริ่ม server ใหม่แล้วทั้งคู่กลับมาเห็นตัวละครที่บันทึกไว้

- สัญญาร่วมที่ต้องรับก่อนเขียน client คือ CharacterSnapshotV1 กับ owner view, HTTP v1 ของ session/characters/games/rooms และ realtime v1 เฉพาะ OPEN, CLOSED และ start rejection ระบุผู้แก้ใน [matrix](AGENT-TASK-MATRIX.md)
- เส้นทางวิกฤต 01A → 01B → 01C → 01D → 01E → 01G → 01H → 01I เริ่ม 01F หลัง 01B แต่รอข้อมูลจริงจาก D/E ก่อนรวมที่ G ทดสอบผ่านสิทธิ์ก่อนเพิ่มงานตกแต่ง
- ใช้ [ผล POC](../reports/COLYSEUS-POC-REPORT.md) เป็นกรณีอ้างอิง ห้าม import poc/ เข้าผลิตภัณฑ์ ห้ามเก็บ node_modules หรือค่าลับใน Git แยก root workspace และ lockfile ออกจาก POC โดยกำหนด workspace globs เฉพาะ apps และ packages ที่สร้างจริง

## ลำดับงานที่ทำซ้ำได้หลัง GO

ทุกงานเริ่มด้วยกรณีทดสอบที่แสดงปัญหา ตรวจว่า fail ด้วยเหตุที่คาด แล้วทำงานขั้นต่ำจนผ่านทั้ง positive และ negative case เก็บผลตาม [test strategy](../testing/TEST-STRATEGY.md) ห้ามสร้าง test ผ่านเปล่า

### 01A · Toolchain และโครงการขั้นต่ำ

- [ ] สร้างเฉพาะ apps/web, apps/server, packages/contracts, packages/character กับ workspace ที่ใช้งานจริง แยก TypeScript ฝั่ง server จาก DOM ตรวจว่า import server-only จาก web ถูกปฏิเสธ
- [ ] ให้ Lead สร้าง manifest และ lock ครั้งแรกจากรายการที่อนุมัติ ตรวจ resolutions, integrity, peers และ postinstall ก่อนอนุญาตรัน scripts เพิ่ม ตรวจซ้ำด้วย frozen install ในสภาพแวดล้อมสะอาด
- [ ] กำหนดคำสั่ง root ตามตารางท้ายแผนและทดสอบ smoke ของ build และ health ไม่ประกาศ README ว่ารันได้จนกว่าจะตรวจจริง ยังไม่เปิด route ที่ไม่มีสิทธิ์ควบคุม

### 01B · Freeze สัญญาเฉพาะส่วน R01

- [ ] แยก schema ของ create, update, owner view และ public snapshot ตาม [Character §1–3](../architecture/CHARACTER-CONTRACT.md) ตรวจ fixture A/B, ownerAccountId หลุด, string revision, unknown key, ชื่อเกิน 24 code points
- [ ] นิยาม HTTP และ error ตาม [Data Model](../architecture/DATA-MODEL.md) และซอง v1 เฉพาะ sync, leave, ready, start rejection, lobby.state, session.state, ack/error, closed ตาม [Protocol](../architecture/REALTIME-PROTOCOL.md) ตรวจการปฏิเสธ version และ message ที่ยังไม่รองรับ
- [ ] ให้ผู้ใช้สัญญาฝั่ง web และ server ทบทวน fixtures ก่อนทำงานต่อ บันทึก revision ที่ใช้ร่วมและผล round-trip ข้ามฝั่ง

### 01C–01D · ยืนยันตัวตน เก็บข้อมูล และทดสอบการแก้ไขพร้อมกัน

- [ ] ทดสอบการเปิด dev session จาก Host หรือ Origin ผิดและจาก non-loopback ให้ถูกปฏิเสธ พร้อมทดสอบ GET session แบบ same-origin ที่ไม่มี Origin และ mutation ไม่มี CSRF
- [ ] เปิด test DB เฉพาะที่อนุมัติ ตรวจ target ก่อน migration 001 และ dev-only credentials รัน migration ซ้ำต้องไม่สร้างข้อมูลซ้ำ ทดสอบ restart ที่เสีย session แล้ว bootstrap ด้วย credential เดิม
- [ ] ให้ A สร้าง preset เสื้อ teal และ B เสื้อ coral, revision 1 ทั้งคู่ ลองให้ A อ่าน แก้ และเข้าห้องด้วยตัว B ต้องไม่สำเร็จ ตรวจข้อมูล B ผ่าน connection อิสระ
- [ ] ส่ง PUT สองคำขอคนละ key ที่ expectedRevision=1 พร้อมกัน ต้องได้ 200 และ 409 อย่างละหนึ่งและ revision จบที่ 2 จากนั้นส่งค่าที่ไม่อยู่ใน catalog และ retry คำขอเดิม ตรวจว่าไม่มี revision 3

### 01E · ตรวจ transport ก่อนนำไปใช้กับ lobby

- [ ] ให้ server ลงทะเบียน bomb-tag แบบ lobbyEnabled=true, playable=false ตรวจจำกัด capacity และ private join ก่อนเปิดรับสมาชิกจริง ทดสอบ SDK ที่ pin กับ cookie, CSRF, Origin, session binding ทั้ง matchmaking และ upgrade
- [ ] ใช้สิทธิ์ครั้งเดียวแล้วลองซ้ำจากบัญชีเดิมและบัญชีอื่น ลองคัดลอก URL, เรียก generic matchmaking, ข้าม sync และรอครบ 15,000 ms ยืนยันว่าไม่มี grant/session secret ใน URL หรือ log และไม่มีสมาชิกค้าง หากผูก transport กับ session ไม่ได้ให้หยุด
- [ ] ตรวจ browser ส่ง cookie แบบ same-origin ผ่าน HTTP และ upgrade จริง ใช้ sessionId ของ transport เดี่ยว ๆ ไม่ได้ ปิด default routes รวม reconnect และห้ามใช้ cookie/token ใน URL ทดสอบ session ถูก revoke ก่อน/หลัง upgrade และกรณี sync ช้า
- [ ] จำลอง abandoned transport seat ขณะคนรอเต็มห้อง ต้องไม่รับเกิน 8 และไม่ค้างถาวร หาก platform คืนสิทธิ์แล้วแต่ transport ยัง lock ให้แสดงสถานะรอชั่วคราวและระยะ retry ที่จำกัด รอผลทดสอบ return-to-capacity ก่อนรับ 01E ห้ามทิ้ง grant/room ใหม่เมื่อเกิด timeout
- [ ] เปิด A/B คนละ context ยืนยัน host และ roster ทั้งคู่ กด ready/unready และส่งซ้ำ ทดสอบ non-host start → FORBIDDEN, host start → GAME_UNAVAILABLE ไม่มี match ถูกสร้าง
- [ ] ใช้ client จริงเพิ่มจำนวนถึง 7 แข่งเข้าอีก 2 คน รับหนึ่งคน ทดสอบรหัสผิด host ออกและหลุด คืนที่นั่งทันทีใน R01 ออกคนสุดท้ายแล้วตรวจ directory, timer และ socket เป็นศูนย์

### 01F–01G · ประกอบหน้าทดสอบและตรวจระบบ

- [ ] ทำเมนูทดสอบตาม [UX](../product/UI-UX-PLAN.md) เชื่อมข้อมูลจริงทั้งหมด ตั้งชื่อ เลือกชุด บันทึก refresh เปิดห้อง คัดลอกรหัส เข้าห้อง และดู ready ปุ่ม Start ต้องปิดและบอกเหตุผล
- [ ] ทดสอบ loading, ว่าง, conflict, offline, session หมดอายุ, เกมไม่พร้อม, เต็ม, รหัสผิด และการเดินด้วยแป้นพิมพ์ ห้ามแสดงผลสำเร็จเมื่อ API ล้มเหลว
- [ ] ให้ 01G ประกอบ server และ browser build ตรวจ bundle ไม่มี secrets หรือ DB client ปิด server ระหว่างอยู่ lobby แล้วเริ่มใหม่ ตรวจข้อมูลตัวละครเดิมและการแจ้งว่าห้องหาย

### 01H–01I · Gate

- [ ] QA รันชุดต่อไปนี้จาก project root ด้วยค่าทดสอบที่ผ่านการตรวจ ไม่มีการดึงแพ็กเกจเฉพาะกิจจาก npx หรือ dlx
- [ ] ส่งหลักฐานแยก AC01–05, AC09, AC11, AC14, AC17, AC19 เฉพาะขอบเขตรอบนี้ ระบุส่วนที่ยังไม่รับรองและข้อผิดพลาดจริง Reviewer ตรวจ T01–T13 ตามส่วนที่มีแล้ว จากนั้น Supervisor ส่งข้อเสนอให้ Owner

## ข้อเสนอการตั้งค่าเดิมก่อน implementation

ให้ใช้ [คู่มือที่ทดสอบแล้ว](../../README.md) แทนการตั้งค่าด้านล่าง R01 ตรึง loopback และพอร์ต 3100/55432 อ่านคีย์ใน checkout ฝั่ง server เท่านั้นและปฏิเสธ TEST_DATABASE_URL หรือ DATABASE_URL จากภายนอก

1. ตรวจ `git status --short --branch`, `git rev-parse HEAD`, `git remote -v` เทียบ commit ที่ได้รับอนุมัติและตรวจความว่างพอร์ต 3100/5432 หากมีงานคนอื่นให้แยก checkout หรือหยุดเฉพาะส่วนนั้น
2. ใช้ [runtime ที่อนุมัติหลังตรวจซ้ำ](../security/RUNTIME-SECURITY-BASELINE.md) กำหนดค่าจริงใน environment เฉพาะ process ฝั่ง server ได้แก่ APP_MODE=test, HOST=127.0.0.1, PORT=3100, PUBLIC_ORIGIN=http://127.0.0.1:3100, TEST_DATABASE_URL ชี้ฐานสังเคราะห์ชื่อ game_hub_test และ SESSION_SECRET สุ่มเฉพาะการรัน ห้ามส่ง URL หรือ secret ให้ Vite ตรวจชื่อ DB, host และ role ก่อน migrate ห้าม fallback ไประบบจริง
3. ใช้ตารางคำสั่งตามลำดับเมื่อ scaffold เสร็จแล้ว ให้บริการหน้าเว็บผ่าน Node origin เดียวกันหลัง build เปิดสอง context อิสระเพื่อเดินตามขั้นสาธิต สิ้นสุดการสาธิตให้ shutdown เฉพาะ process ที่เริ่มเอง
4. เมื่อล้มเหลว เก็บ commit, คำสั่งและผลที่ล้างข้อมูลลับ แยกชั้น runtime, DB, session, matchmaking และ upgrade ตรวจ log ตาม requestId หาก migration ค้างให้หยุด writes ตรวจ ledger และกู้จาก snapshot ฐานทดสอบใน DB แยกก่อนลองใหม่ หาก lock ไม่ตรงให้ทบทวน diff ห้ามสร้าง lock ใหม่เพื่อหลบข้อผิดพลาด
5. โหลด checkpoint, ตรวจ branch/HEAD และไฟล์ที่มีเจ้าของอีกครั้งก่อนทำต่อ รันกรณีที่เคยล้มเหลวและ regression ที่เกี่ยวข้องก่อนส่งต่อ ห้ามปิด AC จาก POC หรือรัน browser เดียว

## คำสั่งเป้าหมายหลัง scaffold เท่านั้น

คำสั่งต่อไปนี้ยังไม่มีในโครงการ ไม่มีการรันใน R00 สร้าง lockfile ครั้งแรกด้วย `pnpm install --lockfile-only --ignore-scripts` เฉพาะเมื่อได้รับอนุมัติแล้ว ตรวจรายการทั้งหมดก่อนขั้น frozen install

|คำสั่งที่เสนอ|ผู้จัดเตรียมและเกณฑ์สำเร็จ|
|---|---|
|`pnpm install --frozen-lockfile`|01A ติดตั้งจาก lock ที่ตรวจแล้ว ไม่ขยับ resolution|
|`pnpm run lint` และ `pnpm run typecheck`|01A กำหนดคำสั่งให้ 01G รวมเข้าชุดตรวจ ESLint, strict TS และ vue-tsc ทุก workspace ที่เกี่ยวข้อง ไม่มี error|
|`pnpm run test:unit`|01B–E รัน Vitest แบบจบครั้งเดียว รวม rejection ไม่ยอมผ่านเมื่อไม่มี tests|
|`pnpm run db:migrate:test`|01C ตรวจ DB allowlist และ dev role ก่อนเชื่อม ใช้ migration ledger ยืนยัน schema และรันซ้ำได้|
|`pnpm run test:integration`|01H เปิด server และ DB ทดสอบจริง ตรวจ AC02–05, restart และ RT1–2 เก็บ exit code และ cleanup|
|`pnpm run build`|01G สร้าง web และ server แยก ตรวจ import graph และ scan sensitive strings|
|`pnpm run test:e2e`|01H Playwright เริ่ม build ที่ 127.0.0.1:3100 ด้วย test config เท่านั้น แยก context สองราย ตรวจ UI และ persistence หลัง restart ไม่มี process ค้าง|
|`pnpm run start:test`|01G สำหรับสาธิตด้วย build เดิมหลังจบ E2E เท่านั้น หยุดเมื่อทดสอบเสร็จ ไม่ใช้พอร์ตที่คนอื่นจับอยู่|

คำสั่งตรวจต้องจบด้วย exit 0 และมี assertion ที่สอดคล้องกัน การเริ่ม server สำหรับสาธิตตรวจด้วย readiness และ graceful shutdown หากต้องเพิ่ม dependency, แก้ baseline, เปิด network, ใช้ DB ที่ระบุตัวไม่ได้ หรือมีข้อมูลลับรั่ว ให้หยุดจุดนั้น เก็บหลักฐานที่ปลอดภัยและรายงาน ห้ามให้ R02 เริ่มจากผล R01 โดยอัตโนมัติ
