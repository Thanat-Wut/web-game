# เกณฑ์ตรวจรับ AC01–AC20 • PROPOSED

## R01

ผลเฉพาะขอบเขตที่ Owner อนุมัติเมื่อ 11 ธ.ค. 2026 ดู [คำสั่งและผลจาก checkout สะอาด](../evidence/R01/verification.md) และ [รายงาน](../reports/R01-SUPERVISOR-REPORT.md) เกณฑ์เดิมด้านล่างยังใช้กับรอบถัดไป

|เกณฑ์|ผล R01|สิ่งที่ตรวจและหลักฐาน|
|---|---|---|
|AC01|PASS|[เบราว์เซอร์](../../tests/e2e/journey.test.mjs) บันทึก teal ฉบับ 1 โหลดซ้ำ เปลี่ยนเป็น coral ฉบับ 2 และกลับ teal ฉบับ 3 โดย ID เดิม ตรวจ owner view ทั้งก้อนหลัง restart|
|AC02|PASS|[HTTP](../../tests/integration/data.test.ts) ไม่มี session ได้ 401 บัญชีอื่นอ่านหรือ PUT ได้ 404 และ[ใช้ตัวละครคนอื่นสร้างหรือเข้าห้อง](../../tests/integration/rooms.test.ts) ไม่ได้|
|AC03|PASS|PUT พร้อมกันสำเร็จ 200 หนึ่งคำขอ อีกคำขอ 409 ส่งซ้ำไม่เพิ่ม revision ปฏิเสธ URL, ชนิดข้อมูลและ key เกิน [หน้าแก้ไข](../../tests/e2e/journey.test.mjs) ยังเก็บร่างเมื่อเกิด conflict|
|AC04|PASS|[ภาพห้อง](../evidence/R01/lobby.png) สอง context ต่างคุกกี้ แสดงสองตัวละครและพร้อม/ยกเลิกตรงกัน เฉพาะ host เห็นรหัส [แยกห้อง](../../tests/integration/security.test.ts) ระหว่าง flood|
|AC05|PASS|[RT1–2](../../tests/integration/rooms.test.ts) ผู้เล่น 7 คน มีสองรายแข่งจองที่ 8 ได้ 200/409 อย่างละหนึ่ง คนที่ 9 เข้าไม่ได้ ยืนยัน grant ใช้ครั้งเดียว ผิด Origin หรือคัดลอก seat ข้าม session ไม่ผ่าน non-host ได้ FORBIDDEN และ host ได้ GAME_UNAVAILABLE|
|AC09|PASS|ออกเองและ revoke ถอดสมาชิก โอน host พร้อมรหัสไปยังผู้เข้าก่อนที่ยังอยู่ ไม่มี grace ใน R01|
|AC11|PASS|คนสุดท้ายออกแล้วรหัสใช้ไม่ได้ [ตรวจ directory ว่าง](../../tests/integration/security.test.ts) และปิด socket ที่ไม่ sync ภายใน 5 วินาที ที่นั่งค้างใช้ซ้ำได้หลัง native TTL|
|AC14|PASS|HTTP key เดิมต่างเนื้อหาได้ IDEMPOTENCY_CONFLICT, realtime ID ซ้ำเดิมรับ ack ซ้ำโดยไม่เปลี่ยนผล ต่างเนื้อหาได้ REQUEST_CONFLICT, version ผิดถูกปฏิเสธ|
|AC17|PASS|หยุด Node ขณะอยู่ในห้อง UI แจ้งขาดการเชื่อมต่อ เริ่ม process ใหม่ เข้าบัญชีเดิมทั้งสองฝั่ง ตรวจค่าเท่าก่อนหยุด ไม่มีห้องเดิม|
|AC19|PASS|[ผลตรวจ T01–T13](../reports/R01-SUPERVISOR-REPORT.md) ตรวจ dependency, provenance, CSP, bundle, secret และ regression หลังแก้สองข้อจากผู้ตรวจอิสระ|

ผลนี้ไม่ครอบคลุม 3D, gameplay, match results, reconnect grace, ระบบบัญชีจริง หรือการเปิดให้ใช้ออนไลน์

## เกณฑ์ตั้งต้นสำหรับทุกระยะ

**สถานะผลิตภัณฑ์ทุกแถว NOT_RUN** รอบแรกคือจุดเริ่มตรวจ ส่วนรอบถัดไปเพิ่มหลักฐานที่ต้องใช้ก่อนปิดข้อ อ้าง [วิธีทดสอบและรูปแบบหลักฐาน](TEST-STRATEGY.md) ทุกกรณีต้องเทียบผลจริงกับผลคาดหวัง รวม negative paths

|AC|รอบ|ผู้ตรวจและสิ่งที่ทำ|ผลที่ต้องเห็นและหลักฐานขั้นต่ำ|
|---|---|---|---|
|AC01|R01 → R02|Data/QA สร้าง A, refresh, เปลี่ยนเสื้อแล้วโหลดซ้ำ|ID เดิม revision 1 แล้ว 2 เมื่อแก้หนึ่งครั้ง รูปลักษณ์ตรง DB, HTTP และ UI ทั้งสองครั้ง เก็บ projection ก่อนหลัง|
|AC02|R01 → R06|Security ให้ B อ่าน PUT และเลือกตัว A รวมกรณีไม่มี session|404 แบบเดียวกับ ID ที่ไม่มี หรือ 401 เมื่อไม่มี session, DB ไม่เปลี่ยน ไม่มีข้อมูล A ใน response ทำซ้ำกับ auth จริง|
|AC03|R01 → R02|Data ส่ง ID ผิดประเภท, URL, key เกิน และแก้พร้อมกันสองครั้งด้วย revision เดียว|invalid ไม่เปลี่ยน DB, เมื่อแข่งกันสำเร็จหนึ่ง อีกคำขอ 409 และ UI เก็บร่าง ส่งผลคำขอกับค่า revision|
|AC04|R01|QA เปิด A/B คนละ context สร้างและเข้าห้องเดียวกัน กดพร้อมและยกเลิก|roster ตรงทั้งสองฝั่งและ state server, รหัสแสดงเฉพาะ host อีกห้องไม่เห็น event เก็บ trace ที่ตัดความลับแล้ว|
|AC05|R01 → R04|Realtime ทดสอบ RT1–RT2, รหัสผิด, ผู้เล่นที่ 9, non-host และ host เริ่มเมื่อยังไม่พร้อม|ไม่มีการเริ่มหรือรับคนเกินสิทธิ์ R01 host ถูกปิดเกม R04 เริ่มได้เมื่อครบเงื่อนไขเท่านั้น เก็บ rejection + membership count|
|AC06|R02|Avatar สองบัญชีเลือก top-teal และ top-coral แล้วเปิดดูพร้อมกัน|ทั้งสองจอเห็นสีตรง snapshot ที่บันทึก ภาพคู่กับค่า manifest, ID และ slot หลัง reload|
|AC07|R03 → R05|Security ปลอมตำแหน่ง ผล คะแนน jump และค่าที่เกินขอบเขต|ไม่มี mutation จากคำสั่งนั้น เทียบ state หลัง tick เดียวกันกับ control ที่ไม่มีคำสั่งผิดและตรวจ error|
|AC08|R03 → R05|Realtime ตัดเครือข่ายก่อน 30 วินาที เชื่อมกลับใน OPEN, LOADING, RUNNING, RESULTS ตามเวลาของแต่ละ phase|playerId เดิม, ไม่ซ้ำ, full state ก่อน input, snapshot เดิมและ seq ต่อถูก เก็บ timeline สองฝั่ง กรณีกลับหลังล้างผลต้องไม่ส่งผลย้อนหลัง|
|AC09|R01 → R03–R05|QA host ออกและหลุด ทดสอบ 29,999 กับ 30,000 ms หลังตรวจพบใน R03+|R01 คืนที่ทันที R03+ โอน host ตามลำดับ หมดอายุที่ขอบเวลา ไม่แย่งสิทธิ์กลับ เกมไม่หยุด เก็บ event + counters|
|AC10|R04 → R05|Game เล่นครบจริงและตรวจ replay BT1–BT5, OR1–OR3|server และสอง context มีผลเท่ากัน รวม tie, timeout, DNF เก็บ inputs/ticks ที่ล้างข้อมูลส่วนตัวและผล canonical|
|AC11|R01 → R04|Room ออกคนสุดท้าย แล้วทดสอบกลับจากผล กด rematch และส่ง return ซ้ำ|ห้องว่างถูกล้าง รอพร้อมใหม่ matchId ไม่ซ้ำ ผลแรกไม่เปลี่ยน เก็บ state transitions และจำนวน timer|
|AC12|R05|QA จบเกม A ออก สร้างห้องเกม B โดยไม่แก้ตัวละคร เล่นจบ|เทียบ snapshot แยกตาม characterId ทุก field รวม revision/catalog, matchId ต่าง ตรวจ import graph และทะเบียนว่าใช้ service ชุดเดิม|
|AC13|R04 → R05|Data แก้รูปลักษณ์ระหว่าง match แล้ว disconnect/resume และเล่นรอบถัดไป|DB เพิ่มหนึ่ง revision, prepare/resume เดิมไม่เปลี่ยน รอบใหม่ใช้ฉบับใหม่หลัง ready เก็บสาม projection|
|AC14|R01 → R03–R05|Realtime ส่ง version ผิด, key ซ้ำต่าง body, seq เก่า และ matchId ก่อนหน้า|reject ตามลำดับที่กำหนดหรือคืนผลเดิม ไม่มีผลซ้ำ รวม HTTP และ WS แสดง frame, code และ counter|
|AC15|R02 → R03–R05|Avatar จำลอง cosmetic เสีย, critical asset เสีย, ค้างก่อนและที่ 20,000 ms|fallback เฉพาะที่อนุมัติ ไม่เปลี่ยน DB ส่วน critical/timeout ไม่เริ่มเกม มี aborted และกลับห้อง เก็บ timeline และข้อความ UI|
|AC16|R03 → R05|Performance วัดที่ 2 และ 8 คนทุก network profile ด้วย scene จริงก่อนปิดข้อ|รายงาน raw samples กับ p95, FPS, egress, lag และ error แยกเงื่อนไข เปรียบเทียบเกณฑ์ที่ Owner รับรอง|
|AC17|R01 → R04|Ops หยุดและเริ่ม server ระหว่าง lobby และ gameplay โดยเก็บ DB เดิม|login ใหม่โหลด character ID และ revision เดิม ไม่มีห้องหรือชัยชนะปลอม เก็บ before/after และ interruption UI|
|AC18|R03 → R05|QA เล่นซ้ำและสลับสองเกมตามแผน รวม loader ล้มเหลวและ unmount ซ้ำ|ไม่มี timer, socket, listener, loop, handle, ห้อง หรือ resource อ้างอิงโดยไม่มีเจ้าของ เก็บกราฟจำนวนหลังแต่ละรอบ|
|AC19|ทุก R01–R06|Security ตรวจ dependency/lock, advisory, asset provenance, CSP, secret scan และ T01–T13 ตามรอบ|รายการรุ่นและ license, ผลทดสอบเชิงลบ, ผู้รับผิดชอบและหลักฐานแก้ความเสี่ยง ไม่มี blocker ค้างใน scope ที่จะเปิด|
|AC20|R06 เท่านั้น|Ops/QA สองอุปกรณ์นอกเครือข่าย server ใช้บัญชีที่อนุญาตเล่นครบ แล้วทดสอบ revoke|เห็นผลตรงกันผ่าน TLS/WSS, session ที่เพิกถอนใช้ต่อไม่ได้ ไม่มีข้อมูลลับรั่ว เก็บเวลา build, trace ตัดข้อมูลและหลักฐาน rollback|

การตรวจร่างเอกสาร R00 ไม่ปิด AC ใด ถ้า feature ในรอบต่อไปยังไม่มีให้ระบุส่วนที่พิสูจน์แล้วกับส่วนค้างแยกกัน โดยเฉพาะ AC05, AC09, AC11, AC14, AC17 และ AC19
