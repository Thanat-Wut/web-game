# สถาปัตยกรรม Multiplayer Game Hub • PROPOSED

**ข้อเสนอหลัก** ให้ทีมเล็กดูแล SPA และ Node process เดียวที่ถือห้องและให้บริการ HTTP ต่อกับ PostgreSQL ที่เก็บบัญชีและตัวละคร ใช้ระบบห้องเดิมทุกเกม เริ่มจากเส้นทางที่พิสูจน์สิทธิ์และการบันทึกก่อนลงแรงทำภาพ อ่าน [ตัวเลือกเทคโนโลยี](TECHNOLOGY-EVALUATION.md) และ [สถานะการตัดสินใจ](../planning/DECISION-REGISTER.md) ก่อนเลือก dependency

```mermaid
flowchart LR
  UI[Vue SPA] -->|HTTP same origin| API[Session and platform API]
  UI <-->|WebSocket| Room[Colyseus room owner]
  API --> Directory[Admission directory]
  Directory --> Room
  API --> Characters[Character service]
  Characters --> DB[(PostgreSQL)]
  API --> DB
  Room -->|freeze roster| Characters
  Room --> Registry[Reviewed server adapters]
  Registry --> A[Bomb Tag]
  Registry --> B[Obstacle Race]
  UI --> Shell[Client shell]
  Shell --> View[Game client and avatar renderer]
  View --> Assets[Versioned manifest and assets]
  Characters --> Assets
```

API, directory, room และ server adapter อยู่ใน process เดียว เส้นจาก API ไป DB เป็นงาน identity เท่านั้น Character service อ่าน metadata ของ catalog ที่บรรจุไว้กับ release ไม่มีการดึง URL จากผู้เล่น Web และ server เลือก adapter จากทะเบียนเดียวกันโดยแยก entrypoint ไม่ประมวลผลโค้ดจาก manifest

## ขอบเขตการเปลี่ยนแปลง

|พื้นที่เป้าหมาย|รับผิดชอบ|ขอบเขต import|
|---|---|---|
|apps/web|เมนูและร่างแก้ไข, HTTP client, connection, input, render loop และการออกจาก scene|contracts, character rules และ client entries เท่านั้น|
|apps/server|ตรวจ session, data access, catalog, admission, room queue, match orchestration และบันทึกเหตุการณ์|server entries และ shared pure rules ห้ามจำลองผ่าน renderer|
|packages/contracts|wire schemas, DTO, version, error และตัวอย่างที่ตรวจได้|ไม่มี app, database, game หรือ secret|
|packages/character|กฎเลือกของตาม catalog และสร้าง public projection|contracts และ metadata ที่ตรวจแล้ว ไม่มี I/O|
|packages/avatar-renderer ใน R02|ประกอบและคืนทรัพยากรจาก snapshot|character, client 3D และ trusted loader|
|packages/game-sdk เมื่อมี adapter จริง|lifecycle, context, clock และ per-player view|contracts ไม่ขึ้นกับเกมเฉพาะ|
|packages/games/{game-id}|กติกาใน server, ภาพใน client, config และ schema ที่ใช้ร่วมใน shared|ห้าม import อีกเกม, account repository หรือ credential|
|assets/manifests|assetId, catalog version, digest และสิทธิ์เผยแพร่|แยก source กับ runtime ตาม storage policy|

R01 ใช้ชื่อเกมและจำนวนคนใน catalog เท่านั้น ยังไม่สร้างแพ็กเกจที่ไม่มีผู้ใช้ กฎทั้งสองเกมไม่เปลี่ยน API ตัวละคร การเพิ่มเกมที่สามต้องผ่าน review ของ manifest, supported rig, authorization, snapshot leakage, cleanup และ test vectors ก่อนลงทะเบียน ทดสอบว่า build ของ browser ไม่รวม server imports, env หรือ connection string

## เส้นทางข้อมูลกับจุดล้มเหลว

1. หน้าเว็บโหลด session และรายการตัวละครผ่าน [HTTP v1](DATA-MODEL.md) เขียนด้วย expectedRevision และอ่านกลับจากฐานข้อมูล หาก DB ล่มปฏิเสธ save/join/start ที่ต้องอ่าน ห้ามคืนข้อมูลตัวอย่างแทน
2. รับตัวตนจาก session ก่อนตรวจ owner และสิทธิ์ห้อง Directory จอง account และที่นั่งใน critical section เดียว นับ pending รวมใน capacity ยืนยันเป็นสมาชิกเมื่อช่องทาง realtime ผ่านการตรวจแล้วเท่านั้น คำขอที่ค้างข้าม await ต้องตรวจ room generation อีกครั้ง ปล่อยการจองเมื่อหมดเวลา
3. เปิดทางเข้าผ่าน [Realtime v1](REALTIME-PROTOCOL.md) เท่านั้น แม้ private ก็ยังต้องตรวจ joinById ปิด route อื่นที่สร้างหรือเข้าห้องโดยตรง ต้องพิสูจน์ว่า upgrade เชื่อมกับ session ที่ขอสิทธิ์และตรวจหมดอายุได้ด้วยเวอร์ชันที่เลือก ถ้าทำไม่ได้ให้หยุดที่จุดนี้
4. Start ตรวจ roster และอ่าน character ชุดเดียว ตรึง [snapshot](CHARACTER-CONTRACT.md) รวม catalog version ก่อนเตรียม scene สร้าง matchId ใหม่และยืนยัน loaded ครบก่อนเดินเวลา ห้ามทำ DB query ใน tick อาการ DB ล่มระหว่างเล่นไม่แก้ snapshot ปฏิเสธงานใหม่ที่ต้องยืนยันข้อมูลจนกว่าจะฟื้น
5. เกมใช้ [adapter](GAME-MODULE-SPEC.md) ประมวลผล intent บน server และส่งเฉพาะ view ที่ได้รับอนุญาต UI interpolate ข้อมูลที่ยืนยัน เก็บผล immutable ครั้งเดียวและปล่อย resource เมื่อออก การเปลี่ยนเกมให้ออกจากห้องก่อน ใช้ session เดิมกับ characterId เดิม
6. เมื่อ restart ทิ้ง room, reservation และผลใน memory บังคับ login ใหม่ ไม่จำลองผลย้อนหลัง การกู้ข้อมูลถาวรใช้ขั้นตอนใน [data model](DATA-MODEL.md) ป้องกันการเขียนทับด้วย revision และ schema validation

## เส้นทางจากเครื่องเดียวสู่เพื่อนภายนอก

|ช่วง|สภาพแวดล้อมและขอบเขตพิสูจน์|เงื่อนไขหยุด|
|---|---|---|
|R01–R02|เสนอให้ Node เสิร์ฟไฟล์ build, HTTP และ WS จาก 127.0.0.1:3100 ฐานทดสอบเฉพาะเครื่อง 127.0.0.1:5432 ใช้สอง context|ถ้า port ชนให้หยุดรายงาน ห้ามปิด process ของคนอื่นหรือ bind 0.0.0.0 แทน|
|R03–R05|เครือข่ายจำลองในเครื่อง ทดสอบหลุดและโหลดจริง เก็บหลักฐานแยกจากการเล่นผ่านอินเทอร์เน็ต|หากต้องลองจากบ้านเพื่อนเร็วขึ้น เสนอ gate ทดลองเฉพาะ staging หลัง R03 พร้อมข้อบังคับ R06 ครบ ห้ามเปิด tunnel เอง|
|R06 หลัง GO|หนึ่ง instance ที่รองรับ WSS แบบค้าง, HTTPS same origin ผ่าน proxy ที่กำหนด, managed PG แบบ private, OIDC และ allowlist สมาชิก, ไฟล์ versioned จาก origin เดียวก่อน|ไม่มีงบ ผู้ให้บริการ วิธีเพิกถอน สิทธิ์ asset หรือหลักฐานกู้ข้อมูลให้ระงับการเปิดใช้|

เริ่มหนึ่ง process เพื่อไม่ต้องกระจายตัวตนผู้ถือห้อง ปิด autoscale แนวนอนและหลีกเลี่ยงการ deploy ซ้อนที่รับผู้เล่นพร้อมกัน หากต้องแยกหลาย instance ให้ทำ ADR เรื่อง routing, reservation และการย้ายสถานะก่อน ดู [WebSocket บน Render](https://render.com/docs/websocket) สำหรับตัวอย่างการตัดการเชื่อมต่อเมื่อเปลี่ยน instance การอยู่รอดของ match ข้ามการ restart ยังนอกขอบเขต

## การปฏิบัติการที่ต้องพิสูจน์

- ตรวจ env ฝั่ง server สำหรับ mode, bind address, exact public origin, trusted proxy, DB URL, session secret, catalog version และ auth issuer ห้ามส่งค่าลับผ่านตัวแปร build ฝั่ง client แยก test DB ออกจาก pilot โดยสิทธิ์และ network
- ก่อนรับ traffic ตรวจ schema, registry และ manifest ให้พร้อม readiness คืน 503 เมื่อ draining หรือ DB ใช้ไม่ได้ liveness บอกเพียง process ทำงาน ห้ามเผยรายละเอียดบัญชีหรือ infra
- เก็บ structured events ที่ stdout มี UTC, level, event, correlationId, code, roomId/matchId เท่าที่จำเป็น วัด connections, active rooms, grants, tick p95, reject แยกเหตุผล, disconnect, abort, asset error และ backlog ทำ redaction ก่อนส่งออก ห้าม log ทุก tick หรือ payload
- ก่อนเปลี่ยนรุ่นหยุดรับห้องและการเริ่มใหม่ รอห้องจบตามเพดานที่ host อนุญาต ถ้าต้องตัดให้แจ้ง interruption, abort, dispose, ปิด DB pool แล้วค่อยเปลี่ยนรุ่น ย้อนกลับด้วย build + manifest ที่ยังอ่าน schema ได้ หากไม่ได้ให้คง maintenance และ restore ใน DB แยกก่อนสลับ ตรวจ 2 บัญชีและ revision หลัง restore
- ประมาณงบโดยรวม compute + DB + disk + traffic ส่วนเกิน + backup + identity และภาษีตาม [ตารางเทคโนโลยี](TECHNOLOGY-EVALUATION.md) เก็บ egress จริงจากการทดสอบแปดคนก่อนเลือกแผน แยกค่าใช้จ่ายประจำและค่าแปรผัน ห้ามสร้างทรัพยากรจนกว่า Owner ยืนยันวงเงิน
