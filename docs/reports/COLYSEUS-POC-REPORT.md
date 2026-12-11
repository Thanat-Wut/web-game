# R00-R • Colyseus authorization proof

**ผล 13/13 กรณีผ่านในขอบเขตทดลอง** · 11 ธ.ค. 2026 · commit [0ed9655](https://github.com/Thanat-Wut/web-game/commit/0ed9655f621d4e4f9d1c38ff9dc6dfe618286497) · [ผลและ hash](../evidence/R00-R-RESULTS.json) · [fixture](../../poc/colyseus/fixture.mjs) · [test](../../poc/colyseus/proof.test.mjs)

## สิ่งที่ทำจริง

สร้าง private room สองห้องด้วย Colyseus core 0.18.30, ws-transport 0.18.5, sdk 0.18.10 และ schema 5.0.53 บน Node 24.24.0 ใช้พอร์ตว่างของ 127.0.0.1 โดยระบบปฏิบัติการเลือก เปิดเฉพาะ HTTP route ที่ตรวจสิทธิ์และ WebSocket ผ่าน beforeUpgrade ไม่ mount default matchmaking router กำหนด maxClients=2 เพื่อทดสอบขอบจำนวนผู้เล่นได้เร็ว

A/B เข้า red, C เข้า blue, D มีสิทธิ์เข้าห้อง red แต่ไม่มีสิทธิ์สวมตัว B, E ทดสอบ revoke ระหว่างจองที่ blue ใช้ session สุ่มและรายการสิทธิ์ในหน่วยความจำทั้งหมด เครื่องมือทดสอบเลื่อนเวลาฝั่ง application เท่านั้น เวลาของ WebSocket และ Colyseus เดินจริง ตัวตนเหล่านี้ไม่มีการลงทะเบียนผู้ใช้หรือฐานข้อมูล

1. POST ทดสอบขอ grant ตรวจ cookie, CSRF, origin, host, membership และจำนวนที่นั่ง การ resume ต้องใช้ session และที่นั่งเดิม
2. POST ที่อนุญาตตรวจ grant ครั้งเดียว ผูกห้องกับ session แล้วเรียก matchMaker.joinById จริง ตามด้วย SDK consumeSeatReservation ทดลองใช้ข้อมูล seat เดียวกันจาก session อื่นก่อนของจริง
3. [WebSocketTransport](https://docs.colyseus.io/server/transport/ws) ตรวจ cookie, Origin, path, เวลา และ seat ก่อน upgrade ส่วน Room.onAuth ตรวจซ้ำ ผูก playerId ฝั่ง server เมื่อ sync สำเร็จจึงส่งข้อมูล รหัส transport sessionId ปรากฏใน query ตาม SDK และใช้เดี่ยว ๆ ไม่ได้ ห้ามบันทึก query
4. ใช้ typed messages และ full projection ในแต่ละห้อง ผู้เล่นเปลี่ยนได้เฉพาะ ready ของตนตาม schema แยกจากการแก้ state ฝั่ง server การเชื่อมกลับใช้ grant ใหม่ ปิดการ reconnect อัตโนมัติของ SDK

## สิ่งที่ตรวจในแต่ละกรณี

|ID|กรณี|หลักฐานยืนยันใน test ที่ผ่าน|
|---|---|---|
|01|ผู้เล่นมีสิทธิ์|A ได้ selfPlayerId ที่ server ออกให้และอยู่ใน red เพียงคนเดียว|
|02|ไม่มี session|ขอและแลก grant ไม่ได้ HTTP 401|
|03|grant ปลอม|403 BAD_GRANT|
|04|grant หมดเวลา|เลื่อนเวลาระบบทดสอบ 15,000 ms แล้วแลกไม่ได้ 403 EXPIRED|
|05|ห้อง private และช่องทางลัด|C ไม่มีสิทธิ์ใน red, สลับห้อง/บัญชี, Origin และ CSRF ผิด, replay, ใช้ seat ข้าม session ถูกปฏิเสธ ส่วน B เข้าได้ด้วย seat เดิมหลังการสวมสิทธิ์ล้มเหลว|
|06|สวม playerId|A แนบ ID ของ B ถูกปฏิเสธ ค่า ready ของ B ไม่เปลี่ยน|
|07|แก้ข้อมูล authoritative|ส่ง game.state พร้อม winner และ score หรือส่ง lobby.state เองถูกปฏิเสธ state จริงไม่เปลี่ยน|
|08|ห้องเต็ม|เมื่อ A/B อยู่ครบ framework รายงาน locked และ D ได้ 409 ROOM_FULL|
|09|ข้อความผิด|ready ไม่ใช่ boolean, ชนิดไม่รู้จัก, คีย์ว่างใน sync และ version 2 ได้ correlated error|
|10|ยึด reconnect|D ใช้ grant และ seat ของ B ไม่ได้ เส้นทาง native reconnect ปิด B ได้ ID เดิม เมื่อ upgrade ช้าแล้วขาด sync เส้นตายเดิมไม่ยืดและลองใหม่ได้|
|11|ตรวจ session และสิทธิ์กลับ|ไม่ให้ A ซ้ำ เพิกถอน E ก่อน upgrade แล้วเข้าไม่ได้ B หลุดเลย 30 วินาทีต้อง join ใหม่ ได้ playerId ใหม่|
|12|แยกห้อง|เปลี่ยน ready ทั้ง red และ blue แล้วตรวจ ID, roster และ message ทั้งสองทิศทาง|
|13|sync สอง client|สอง SDK เห็นสมาชิกและ ready ตรงกับ server ไม่มี field ลับที่ระบุใน events ปลดล็อกที่นั่ง native ที่ถูกทิ้งเมื่อ TTL จบ และเพิกถอน C ขณะเชื่อมต่อจริง|

ผล TAP วันที่ 11 ธ.ค. 2026 04:40:33 UTC ใช้ 16,957.3191 ms, exit 0 ตัวรันนับ parent 1 รายการรวมเป็น 14, ไม่มี fail หรือ skip ทั้ง 13 กรณีเป็นขั้นตอนต่อเนื่องใน harness เดียว จึงต้องรันทั้งไฟล์ มีข้อความ 1006 สามครั้งสำหรับการปฏิเสธ upgrade ที่ตั้งใจทดสอบ ตัวนับฝั่ง server ยืนยันการปฏิเสธ แยกจากการล้มเหลวเพราะ network ใช้งานไม่ได้

## การทำซ้ำ

ใช้เครื่องมือจาก [Runtime baseline](../security/RUNTIME-SECURITY-BASELINE.md) ที่แยกจากระบบ ตรวจเลขรุ่นและ digest ก่อนรัน จาก checkout สะอาดที่มีเครื่องมือที่ตรวจแล้วบน PATH ของ process เท่านั้น

```powershell
Set-Location poc/colyseus
node --version
pnpm --version
pnpm audit --json
pnpm install --frozen-lockfile --ignore-scripts
node --test --test-reporter=tap proof.test.mjs
```

หากใช้งานแบบแยกไฟล์ ให้แทน pnpm ด้วย node ตามด้วยตำแหน่ง bin/pnpm.cjs ที่ตรวจแล้วและกำหนด store-dir ในพื้นที่ local ที่ไม่ track ในการตรวจซ้ำใช้ git clone --no-local จาก local branch มายังไดเรกทอรีใหม่ ตรวจ HEAD, git fsck, install --offline --frozen-lockfile --ignore-scripts ด้วย store เดิม แล้วรัน pnpm test ได้ exit 0 ผ่าน 13/13 รวม parent 14 ใช้ 17,049.1027 ms working tree สะอาด ผลนี้ไม่ได้พิสูจน์การดาวน์โหลดแบบ cold install ในระบบอื่น

## ช่องว่างกับสัญญาและการตรวจอิสระ

- ครั้งแรก 12/13 เพราะ pending grant ไม่ถูกล้างเมื่อ sync สำเร็จ ทำให้เจ้าของกลับทันทีไม่ได้ แก้การแยกวงจร grant กับ grace แล้วทดสอบซ้ำ
- ผู้ตรวจอ่านโค้ดโดยไม่เขียนไฟล์ พบช่วง unconfirmed resume, สถานะหลัง revoke, คีย์ว่าง, รูปแบบ native token และทิศทางการตรวจ data leakage เพิ่ม regression cases แล้ว Lead ตรวจซ้ำหลังแก้ รวมถึงเปลี่ยน ID เมื่อ join ใหม่หลังหมด grace ผู้ตรวจไม่ได้เป็นผู้อนุมัติ
- **ข้อจำกัดที่วัดได้** ปิดสิทธิ์ E ก่อน upgrade ได้ทันที แต่ transport ยังนับ seat อยู่ เมื่อ C เข้า blue ห้องถูก lock ทั้งที่มีคน sync เพียงคนเดียว ต้องรอ timeout ของ Colyseus ประมาณ 15 วินาทีจึงปลด lock การเลื่อนเวลาจำลองไม่ปลด native seat ใน R01 ให้จัดการความจุทั้งสองชั้น คงสถานะ pending จน native capacity คืนหรือพิสูจน์วิธียกเลิกที่รองรับ ห้ามเพิ่มจำนวนคนเกินเพดานเพื่อแก้ปัญหา
- การตรวจหลังเพิ่มเวลา 15/30 วินาทีไม่พิสูจน์ equality ที่ระดับมิลลิวินาที ต้องทดสอบขอบเวลา deterministic แยกเมื่อทำระบบจริง fixture เก็บข้อมูลชั่วคราวสำหรับรันครั้งเดียว ยังไม่ทดสอบการกวาดข้อมูลระยะยาว การโจมตีแบบ flood หรือทรัพยากรหลายห้องต่อเนื่อง
- รูปแบบ /proof, session.state แบบย่อ, error ทดสอบ, ready revision คงที่ และตัวนับ server เป็นเครื่องมือทดลอง ไม่มี production session, room code, character ownership, idempotency ledger, game result หรือ lifecycle เต็ม ไม่มีการทดสอบ browser cookie policy, PostgreSQL, TLS, 8 คนหรือ deployment ห้ามนำ 13 กรณีไปปิด AC ของผลิตภัณฑ์
- **ข้อเสนอ** ใช้ transport นี้ต่อได้แบบมีเงื่อนไขใน 01E หลัง GO โดยพิสูจน์ browser upgrade และการคืนที่นั่งกับสัญญาจริงอีกครั้ง R01 ยังคืนที่เมื่อหลุด ไม่มีฟีเจอร์ resume สำหรับผู้ใช้จนกว่า R03
