# ห้อง การซิงก์สถานะ และการกลับมาเล่น

R00-D · 11 ธ.ค. 2026 · **PROPOSED v1** ตาม [Decision Register](../planning/DECISION-REGISTER.md) และ [baseline §§5–6](../../AGENTS.md) ตัวเลขทุกค่าเป็นสมมติฐานสำหรับทดสอบและตัดสินก่อนใช้จริง ยังไม่มี implementation หรือผลวัด

| รอบที่เสนอ | ขอบเขต |
|---|---|
| R01–R02 | เปิดห้องทดสอบ `bomb-tag` แบบ lobbyEnabled=true, playable=false ทำ create/join/leave, host, ready และปฏิเสธ start ปล่อยที่นั่งทันทีเมื่อหลุด ไม่มี resume หรือ match |
| R03 | เปิดการจองสิทธิ์กลับและ full resync ทดลองเดินใน fixture `playground` เฉพาะ loopback 2–8 คน ใช้ flow เดียวกับ match แต่ไม่มีผู้ชนะหรือเกมจริง |
| R04–R05 | เปิดเกมตาม [Game Module Spec](GAME-MODULE-SPEC.md) ทีละเกมหลัง GO แยกรอบ |
| R06 | เปิดออนไลน์ได้หลังผ่าน [Threat Model](../security/THREAT-MODEL.md) และ Owner อนุมัติเท่านั้น |

## 1. เข้าห้องแบบผูกสิทธิ์

1. HTTP ตาม [Data Model](DATA-MODEL.md) ตรวจ session, Origin, `X-CSRF-Token`, `Idempotency-Key` แบบ UUID v4 และสิทธิ์ตัวละครก่อนเปลี่ยนสถานะ `POST /v1/rooms` รับ `{gameId,characterId}` ส่วน `POST /v1/rooms/join` รับ `{code,characterId}` แทน message room.join ส่วน `POST /v1/rooms/{roomId}/resume` รับ object ว่างแทน session.resume ต้องมีสิทธิ์จองคงเหลือ ห้ามกำหนด actor หรือเปลี่ยนตัวละครในคำขอกลับ
2. Server สร้าง roomId, playerId ประจำสมาชิก และ matchId เมื่อเริ่มแต่ละรอบเป็น UUID v4 แยกจาก accountId, characterId และ transport sessionId รหัสชวนสุ่มด้วย CSPRNG จาก `0123456789ABCDEFGHJKMNPQRSTVWXYZ` จำนวน 10 ตัว (50 บิต) สุ่มซ้ำถ้าชนรหัสห้องที่ใช้อยู่ ให้ UI ตัดช่องว่างหัวท้ายและแปลง ASCII เป็นตัวใหญ่ก่อนส่ง ห้ามเผยรายชื่อห้องหรือใช้ code ยืนยันตัวตน
3. ประมวลผลตามลำดับที่เจ้าของห้องฝั่ง server และตรวจเงื่อนไขหนึ่งบัญชีต่อหนึ่งห้องทั้ง process แบบ atomic ก่อนจอง นับสมาชิกที่เชื่อมต่อ + หลุดใน grace + ที่นั่งใหม่ที่รอแลกสิทธิ์รวมกันไม่เกิน 8 การ resume ใช้ที่เดิม ปฏิเสธแท็บซ้ำด้วย ALREADY_CONNECTED ผู้สร้างได้สิทธิ์เข้าคนแรก ก่อนเข้าจริงยังไม่เปิดรับเพื่อน ห้องไม่พบหรือไม่มีสิทธิ์เห็นคืน ROOM_NOT_FOUND เมื่อได้สิทธิ์แล้วจึงแยก ROOM_FULL หรือ ROOM_NOT_OPEN
4. ตอบ `{roomId,admissionGrant,expiresAt}` เพิ่ม code เฉพาะผู้สร้าง expiresAt เป็น UTC ISO-8601 ประทับ `Cache-Control: no-store` ค่า grant สุ่ม opaque 256 บิต เก็บในหน่วยความจำ client ใช้ครั้งเดียวภายใน 15 วินาทีหรือก่อนหมด grace ถ้าเร็วกว่านั้น ฝั่ง server เทียบ digest ผูก session, account, room, player, character และเจตนาเข้าใหม่/กลับมา การส่งซ้ำด้วย key เดิมไม่สร้างการจองเพิ่มและไม่ต่ออายุ
5. อนุญาตเฉพาะเส้นทางแลกสิทธิ์เข้าห้อง private ที่ระบุผ่าน `joinById` ตรวจ session cookie เดิม, Origin และ CSRF ที่ HTTP matchmaking POST รับ options `{protocolVersion:1,admissionGrant}` ตรวจและใช้ grant แบบ atomic ก่อนออก transport seat ใช้เวลาได้เพียงส่วนที่เหลือจากขั้น 4 ก่อนผูก socket ตรวจ Origin, session เดิมและสิทธิ์ที่ยังใช้ได้ซ้ำ รวมถึงตรวจ roomId จริงตรงกับที่จอง จึงอนุญาตให้ขอ sync เพื่อยืนยันสมาชิกและรับข้อมูล ห้ามใช้ transport sessionId เพียงอย่างเดียวขอข้อมูล
6. ผิดเงื่อนไขให้ปฏิเสธแบบไม่เผยรายละเอียด grant หรือสมาชิก หากเชื่อมไม่ทันให้คืนที่นั่งใหม่เมื่อหมดเวลา ปิดห้องสร้างใหม่ที่ค้าง สำหรับ resume ล้มเหลวให้คงกำหนดเดิม ออก grant ใหม่ได้หลังยกเลิก grant และ transport seat เก่าเท่านั้น ตรวจ session ทุกคำสั่งและเมื่อหมดอายุ/ถูกเพิกถอนให้หยุดส่งข้อมูล ตัด socket ยกเลิกสิทธิ์ทั้งหมดเสมือนออกเอง

**ข้อจำกัด Colyseus ที่ต้องพิสูจน์ก่อนรับ R01** ตรวจแหล่งทางการเมื่อ 11 ธ.ค. 2026 หน้า [Visibility](https://docs.colyseus.io/matchmaker/visibility) ระบุว่า private ยังเข้าแบบเจาะจง ID ได้ ส่วน [Room Authentication](https://docs.colyseus.io/auth/room) อธิบายว่า static onAuth ที่คืนข้อมูลอาจทำให้ข้าม instance hook ให้ตรวจ grant ในเส้นทางที่ทุกคำขอต้องผ่าน ปิด create/join/joinOrCreate/reconnect และ listing จากภายนอก รวมทั้งปิด joinById ที่ข้ามขั้น 5 ปฏิเสธก่อนจองทรัพยากร

[SDK source](https://github.com/colyseus/colyseus/blob/master/packages/sdk/src/Client.ts) ใน consumeSeatReservation และ buildEndpoint ส่ง sessionId ใน query และอาจแนบ _authToken ด้วย จึงห้ามตั้ง client.auth.token จาก grant หรือ session ห้ามส่งความลับใน URL และตัด query ทั้งหมดออกจาก access log, proxy, metrics และ error reporter ตรวจ handshake กับรุ่นที่ pin จริง ทดสอบนำ URL เดียวกันไปใช้จากอีก session แล้วต้องไม่ได้สิทธิ์ หากผูก upgrade กับ cookie เดิมไม่ได้หรือมี credential ใน URL ให้หยุดรับรอง transport และทบทวน adapter ก่อนใช้

หลักฐานระดับรุ่นที่เสนอ ตรวจไฟล์จาก archive ทางการตาม dist.tarball ใน npm ด้วย curl และ tar อ่านจาก stream โดยไม่ติดตั้งหรือรันแพ็กเกจ [@colyseus/sdk 0.18.10](https://registry.npmjs.org/@colyseus/sdk/0.18.10) ใน `package/src/Client.ts` บรรทัด 316–320 และ 460–493 ยืนยันการประกอบ query ข้างต้น ส่วน `package/src/Room.ts` บรรทัด 831 ตรวจ reconnection.enabled และ [@colyseus/core 0.18.30](https://registry.npmjs.org/@colyseus/core/0.18.30) ใน `package/src/Room.ts` บรรทัด 276–277 ตั้ง autoDispose เริ่มต้นเป็น true ข้อเท็จจริงเหล่านี้ยังไม่พิสูจน์พฤติกรรมของระบบที่เชื่อมต่อจริง

**ข้อค้นพบ R00-R สำหรับ 01E** [การทดลองกับ SDK และ transport](../reports/COLYSEUS-POC-REPORT.md) ยืนยันการตรวจซ้ำสองชั้นใน Node แบบ loopback เมื่อเพิกถอนก่อน upgrade สิทธิ์ต้องหยุดทันที แต่ที่นั่งภายใน framework อาจถูกนับต่อจนหมด native TTL ให้ตรวจทั้งสองชั้นก่อนตอบว่าว่าง จำกัดการลองซ้ำและทดสอบว่าคืนที่นั่งเอง บังคับไม่ให้ connection ที่ยังไม่ sync เป็นสมาชิก และล้าง pending เมื่อ sync สำเร็จ การลอง resume ที่ไม่สำเร็จต้องไม่เปลี่ยนเวลา grace เดิม ข้อเสนอนี้รอการตรวจ browser และการอนุมัติเวอร์ชันสัญญา

## 2. สัญญาข้อความ v1

ใช้ WebSocket หนึ่ง connection ต่อผู้เล่น ให้ Colyseus ระบุชื่อ message และ room จาก connection โดยตรง ใช้ typed messages สำหรับคำสั่งและ full state ไม่มีช่อง sync ซ้ำอีกชุด ห้าม client ส่ง type, roomId หรือผู้กระทำซ้ำใน body เซิร์ฟเวอร์ตรวจขนาดก่อน decode จากนั้นตรวจ schema แบบปิดทั้ง object และ nested fields ไม่แปลงชนิดโดยปริยาย ปฏิเสธค่าที่ไม่ finite, array แทน object, field เกิน, ชื่อข้อความไม่รู้จัก และ version ที่ไม่ใช่ 1

- คำสั่ง C→S ใช้ `{protocolVersion,requestId,payload}` requestId เป็น UUID v4 ที่ผู้ส่งสร้างเพื่อจับคู่ผล เพิ่ม `matchId` ระดับบนเฉพาะคำสั่งเกี่ยวกับ match และเพิ่ม `seq` เฉพาะ game.input ห้ามส่ง key ที่ไม่ใช้
- เหตุการณ์ S→C ใช้ `{protocolVersion,roomId,roomRevision,payload}` เพิ่ม matchId เมื่อเกี่ยวกับ match และเพิ่ม requestId เฉพาะ ack/error ที่อ่าน ID ได้ roomRevision เป็น safe integer เริ่ม 1 เพิ่มเมื่อ roster, host, ready, การจองที่กระทบ start, loaded หรือ phase เปลี่ยน เกมใช้ tick เพิ่มแยกกัน
- หลัง upgrade ให้ถือว่า socket รอยืนยัน ยังไม่โอน host ไม่นับเป็น connected และรับเฉพาะ sync จนสำเร็จ Client ติด listener ก่อนยืนยันรับข้อมูล ส่ง `session.sync` เมื่อเชื่อมสำเร็จทุกครั้ง ต้องได้ full state ก่อนอนุญาต input ระหว่างนั้น server ยังไม่ส่งเกมให้ socket ใหม่ ยืนยันสมาชิกและออก full state ในคิวห้องเดียวก่อนเส้นตายที่ถึงก่อนระหว่าง 5 วินาทีหลัง upgrade, สิทธิ์จอง และ grace เดิม หากไม่ทันหรือหลุดก่อน sync ให้ตัด socket คืนที่นั่งใหม่ทันที ส่วนการ resume ที่ไม่สำเร็จคง deadline เดิม ห้ามเริ่ม grace ใหม่จน sync สำเร็จ คำสั่ง sync ขอซ้ำได้เมื่อข้อมูลไม่สัมพันธ์กัน

| C→S | payload ที่อนุญาต | เงื่อนไขและผล |
|---|---|---|
| session.sync | `{}` | เฉพาะสมาชิกที่ผ่าน auth ตอบ session.state |
| room.leave | `{}` | ทุก phase ยืนยันแล้วถอดสมาชิกทันที ไม่จองกลับ |
| lobby.ready | `{ready:boolean,revision:int≥1}` | OPEN เท่านั้น revision ของตัวละครต้องตรงกับ roster ตั้งค่าแบบระบุค่า ไม่ toggle |
| lobby.start | `{roomRevision:int≥1}` | OPEN ตรวจ host ก่อน playable แล้วตรวจ revision และเงื่อนไขใน §3 |
| match.loaded | `{degraded:boolean}` | LOADING ตรง matchId ตรึงค่าแรกต่อสมาชิก ตอบซ้ำได้โดยไม่นับเพิ่ม |
| match.loadFailed | `{reason:"CRITICAL_ASSET" หรือ "CANCELLED"}` | LOADING เฉพาะผู้ที่ยังไม่ loaded ยุติการโหลดรอบนี้ |
| game.input | `{moveX,moveZ,jump}` | IN_MATCH ของ matchId ปัจจุบันเท่านั้น แกนเป็นจำนวนเต็ม −1,0,1 jump เป็น boolean ตามกฎเกม |
| results.return | `{}` | RESULTS ของ matchId นั้น บันทึกความพร้อมกลับห้องคนละครั้ง |

| S→C | payload ที่ต้องตรวจ |
|---|---|
| ack / error | ack มี `{accepted:true}` หมายถึงคำสั่งได้รับการประมวลผล ดูสถานะจริงจาก state ส่วน error มี `{code}` เพิ่ม retryAfterMs เมื่อถูกจำกัด และ seq ถ้าอ่านจาก input ได้ ห้ามส่ง stack หรือ payload ดิบ |
| lobby.state | `{phase,gameId,hostPlayerId,canStart,members}` เรียงสมาชิกตามลำดับเข้า แต่ละแถว `{playerId,character,connected,ready,loaded}` ใช้ [CharacterSnapshotV1](CHARACTER-CONTRACT.md) โดยไม่มี ownerAccountId ค่า canStart เฉพาะผู้รับ |
| session.state | `{selfPlayerId,lobby,prepare,game,result,returnInMs}` ส่งเฉพาะผู้รับ เพิ่ม code ให้ host เท่านั้น lobby ใช้รูป lobby.state, ช่องอื่นใช้ payload ข้างล่างหรือ null เมื่อไม่เกี่ยวข้อง เพิ่ม matchId ในซองเมื่อมีรอบ ใช้สำหรับ join, resume, host ใหม่และ resync |
| match.prepare | `{gameId,gameVersion,config,roster,loadRemainingMs}` roster เรียงตาม slot เป็นคู่ playerId และ character ที่ตรึงแล้ว เวลาคงเหลือจาก server เป็น ms ≥ 0 |
| match.start | `{tick:0,tickMs:50}` ตามด้วย game.state ตั้งต้น ก่อนส่ง input |
| game.state | `{tick,lastProcessedSeq,view}` tick และ lastProcessedSeq เป็นจำนวนเต็ม ≥ 0 ค่าสุดท้ายของผู้รับเริ่ม 0 ส่วน view เป็นข้อมูลเกมที่กรองตามผู้รับ |
| match.result | `{matchId,gameId,gameVersion,outcome,participants,standings,reason,timestamp}` matchId ตรงซอง participants เป็น playerId ตาม roster ตรึง timestamp เป็น UTC ISO-8601 ถ้า completed ตรวจ standings ครบหนึ่งแถวต่อคนตามกฎเกม ถ้า aborted ใช้ [] ไม่มีผู้ชนะ |
| room.closed | `{reason}` เช่น EMPTY, SHUTDOWN แจ้งเมื่อส่งได้แล้วปิด transport |

ตัวอย่าง body ของ game.input ณ tick ใดก็ได้ที่ยังเล่นอยู่ ชื่อ message มาจาก transport

```json
{
  "protocolVersion": 1,
  "requestId": "d1cc9e49-62b8-420e-b6e6-e0de189d3293",
  "matchId": "efcc405e-b4ee-4afe-915f-7ea13cb3eeae",
  "seq": 42,
  "payload": {"moveX": 0, "moveZ": 1, "jump": false}
}
```

ตรวจสิทธิ์เชื่อมต่อและขอบเขตก่อนดู cache เสมอ คำสั่งนอกจาก game.input ที่รับแล้วตอบ ack หรือ error พร้อม requestId เก็บผลคำสั่งควบคุมตาม membership + requestId และ fingerprint ของชื่อ/เนื้อหา 60 วินาที ไม่เกิน 512 รายการต่อสมาชิก ส่งซ้ำตรงกันคืนผลเดิมเท่านั้น เปลี่ยนเนื้อหาใช้ ID เดิมคืน REQUEST_CONFLICT ถ้าเต็มให้ปฏิเสธคำสั่งใหม่ก่อนมีผล ล้างเมื่อสมาชิกออก ห้าม replay ข้อมูลส่วนตัวจาก cache การ sync ต้องใช้ ID ใหม่เมื่อขอ state ใหม่

ก่อน decode และก่อนดู cache จำกัดต่อ connection ที่ 40 ข้อความ/วินาที burst 10 และ 40 KiB/วินาที burst 10 KiB นับรวมข้อความผิดและ replay ปิดเมื่อเกินเพดาน จำกัด error ขาออก 3 ครั้ง/วินาทีและปิดเมื่อผิด schema 5 ครั้งใน 10 วินาที ทดสอบ flood คู่กับห้องปกติ

ลำดับปฏิเสธที่ต้องแยกทดสอบคือ ขนาดเกิน → ปิด socket, schema/version ผิด → INVALID_MESSAGE / UNSUPPORTED_VERSION, ไม่มีสิทธิ์ → FORBIDDEN, เกินอัตรา → RATE_LIMITED, matchId ผิด → STALE_MATCH, phase ผิด → INVALID_STATE, เงื่อนไขเฉพาะคำสั่งไม่ผ่าน → รหัสในตารางหรือ §3–4 ไม่แก้ canonical game state เมื่อปฏิเสธ

## 3. การเปลี่ยนสถานะ

จัดคิวคำสั่งและ event ตามห้องทีละรายการ เมื่อรอ async ให้ตรวจ roomRevision, สมาชิกและ deadline ซ้ำก่อน commit ห้ามรอบเก่าย้อนเปลี่ยนรอบใหม่

| สถานะเริ่ม | เหตุการณ์และการตรวจ | ผล |
|---|---|---|
| OPEN | คนแรกเข้าจริงเป็น host คนต่อไปเข้าตามลำดับ เปลี่ยนตัวละครที่บันทึกแล้วให้ refresh เฉพาะเจ้าของและล้าง ready | broadcast lobby.state ใหม่ทุกการเปลี่ยน |
| OPEN | start ตรวจ host → playable → roomRevision → ไม่มีจองรอเข้า → จำนวนตาม manifest → ทุกคนเชื่อมต่อและพร้อมรวม host → config และ assets รองรับ | กรณีผิดคืน FORBIDDEN, GAME_UNAVAILABLE, STALE_ROOM, NOT_READY, CONFIG_INVALID หรือ ASSET_UNAVAILABLE ตามสาเหตุ |
| OPEN | อ่านตัวละครทั้ง roster ใน snapshot ฐานข้อมูลเดียว ตรวจ ownership และ revision ที่กดพร้อมอีกครั้ง | ถ้าล้าสมัย refresh และล้าง ready รายที่เปลี่ยน คืน STALE_CHARACTER ไม่สร้าง match ถ้าผ่าน ออก matchId ใหม่ CREATED → LOADING ตรึงสำเนา roster ส่ง match.prepare และเริ่มเวลา 20 วินาที |
| LOADING | loaded ครบทุกคนขณะเชื่อมต่อก่อน deadline | ห้อง IN_MATCH และ match RUNNING ส่ง match.start พร้อม state ตั้งต้น |
| LOADING | รับ loadFailed, มีคนออกเอง, โหลดไม่ครบเมื่อถึง deadline หรือสร้างเกมล้มเหลว | ABORTED ด้วยสาเหตุ CRITICAL_ASSET, CANCELLED, PLAYER_LEFT, LOAD_TIMEOUT หรือ MODULE_ERROR แล้วเข้า RESULTS การหลุดชั่วคราวล้าง loaded รายที่หลุด กู้คืนได้โดยไม่ต่อเวลา |
| IN_MATCH | server ตรวจจบตามกฎหรือความผิดพลาดของระบบ | FINISHED หรือ ABORTED จัดเก็บผล immutable ในห้อง ส่ง match.result แล้ว dispose match ครั้งเดียว เข้า RESULTS |
| RESULTS | สมาชิกที่เชื่อมต่อทุกคนส่ง results.return และมีอย่างน้อยหนึ่งคน หรือครบ 10 วินาที | OPEN โหลด revision ปัจจุบัน ล้าง ready/loaded และผลเดิม ขอเริ่มใหม่ด้วย matchId ใหม่เท่านั้น ถ้าอ่านตัวละครไม่ได้ปิด start จน refresh สำเร็จ |
| ทุกสถานะ | ไม่มีสมาชิกและการจอง หรือ server ปิด | CLOSED ยุติ match ที่ยังอยู่เป็น aborted ก่อน dispose ยกเลิก timer, listener, สิทธิ์จอง, code, cache, registry entry และ connection แบบ idempotent |

## 4. เวลา การหลุด และขีดจำกัด

- ใช้ monotonic clock กับ deadline ทุกชนิด เงื่อนไขสำเร็จคือ server รับและยืนยันก่อน deadline เท่านั้น เมื่อเท่ากันให้ timeout ก่อน นาฬิกาของ client ใช้แสดงผล จำลอง 20 Hz แบบ fixed step 50 ms ตามตัวสะสมเวลา ไล่ตามได้สูงสุด 4 steps ต่อรอบ scheduler หากค้างเกิน 1 วินาทีให้ abort ด้วย SERVER_OVERLOAD แทนการข้ามกติกา วัด p95 งานต่อ tick เป้าหมาย < 50 ms
- Client เก็บ intent แยกจาก render ส่งหนึ่งชุดทุก 50 ms ระหว่างเล่น รวมแกนที่ยังกดค้างและ latch การกด jump จนถึงการส่งครั้งถัดไป ไม่ยิงย้อนหลังเมื่อ tab ตื่น ส่ง neutral เมื่อเสีย focus แล้วล้างปุ่มค้าง
- seq เป็น uint32 เริ่ม 1 ต่อ (matchId,playerId) ไม่วนรอบ รับเมื่อมากกว่าค่าที่รับล่าสุดเท่านั้น ยอมให้มีช่องว่าง คืน STALE_INPUT เมื่อซ้ำหรือย้อน หนึ่ง tick ใช้แกนล่าสุดและรวม jump ที่ผ่านตรวจเป็นหนึ่งครั้ง ล้าง jump หลังใช้ ถ้าไม่มี input ใหม่ 3 ticks ให้แกนเป็นศูนย์ ส่งผลสะสมผ่าน lastProcessedSeq แทน ack ราย input เมื่อหลุดล้างคิวและเลื่อน watermark ผ่าน input ที่ทิ้งเพื่อไม่ให้เล่นซ้ำ หลัง resume เริ่มส่งที่ watermark+1
- ส่ง full view สูงสุด 20 Hz แยกจากการวาดภาพ เก็บสอง snapshot สำหรับ interpolation หน่วงเริ่มต้น 50 ms ไม่ทำนายผลเกม ใช้เฉพาะ tick ใหม่ของ match ปัจจุบัน กรณีค้างให้รวม view ที่ยังไม่ได้ส่งให้เหลือล่าสุด ห้ามทิ้งผลหรือ transition ถ้า queue เกิน 256 KiB ให้ตัดการเชื่อมต่อแล้วกู้ด้วย full state
- Host ออกหรือหลุด โอนไปผู้เชื่อมต่อที่เข้าก่อนสุดทันที หากไม่มีให้ hostPlayerId=null เมื่อมีผู้กลับมาขณะว่างให้เขาเป็น host คนเดิมกลับมาไม่ยึดสิทธิ์คืน ส่ง session.state ส่วนตัวไป host ใหม่ การเล่นไม่หยุดเพราะ host เปลี่ยน
- R03+ หลุดโดยไม่สมัครใจให้จอง 30 วินาทีนับจาก server ตรวจพบ ล้าง ready ใน OPEN ปล่อยเกมดำเนินต่อด้วยกติกาของ module ผู้เล่นที่หมดเวลาถูกนำออกจากสมาชิกโดยไม่แก้ roster ที่ตรึงไว้ ใช้ HTTP resume และ grant ใหม่ตาม §1 เท่านั้น เชื่อมใหม่คง playerId เดิม เปลี่ยน connection generation และทิ้งข้อความจาก socket เดิม ส่ง session.state ครบก่อน state ถัดไป ถ้า LOADING ต้องแจ้ง loaded ใหม่ ถ้า RUNNING ต้องเตรียม scene จาก prepare แล้วใช้ view ล่าสุดก่อนส่ง input ถ้า RESULTS ให้ดูผลเท่านั้น หากกลับหลังล้างผลแล้วให้ส่ง phase ปัจจุบันเท่านั้นและแสดง “หมดเวลาแสดงผลรอบก่อน” สำหรับ client ที่รอผล matchId เก่า ห้ามสรุปชัยชนะเองหรือส่งผลให้ผู้เข้าทีหลัง
- เสนอ retry หน่วง 0.5, 1, 2, 4 แล้วคง 4 วินาทีพร้อม jitter ±20% จำกัด 10 ครั้งต่อบัญชีใน 60 วินาที ทำครั้งละคำขอ หยุดรอตาม Retry-After หากเวลาที่ต้องรอเกิน grace ให้แจ้งหมดสิทธิ์เมื่อถึง deadline หยุดเมื่อออกเอง สิทธิ์หมด หรือพ้น grace ห้ามสร้างสมาชิกแทนแบบเงียบ ถ้า process restart ไม่มีห้องใน memory ให้แจ้งว่าเกมขัดจังหวะและกลับคลังได้ คงข้อมูล Character ในฐานข้อมูล ห้ามแต่งผลย้อนหลัง
- ใช้การจองระดับ platform แบบเดียว ปิดทางกลับอัตโนมัติของ SDK ที่ข้ามการตรวจ session ตาม [Reconnection](https://docs.colyseus.io/room/reconnection) และควบคุม [autoDispose](https://github.com/colyseus/colyseus/blob/master/packages/core/src/Room.ts) ให้ห้องอยู่ได้ช่วงที่ทุกคนหลุดและมีการจอง แต่ต้องปิดหลังสิทธิ์สุดท้ายหมด

| ขอบเขต | ค่าตั้งต้นสำหรับทดสอบ |
|---|---|
| HTTP ต่อบัญชี / ต่อ IP ใน 60 วินาทีแบบเลื่อน | create 3/15, join 10/50, resume 10/100 เพื่อให้ 8 บัญชีหลัง NAT เดียวลองได้ถึง 80 ครั้ง นับทั้งสำเร็จและล้มเหลว ใช้ IP จาก peer หรือ trusted proxy เท่านั้น |
| ข้อความขาเข้าต่อสมาชิก | token bucket แยก game.input 25/s burst 5, ready 2/s burst 4, start 1/s burst 2, sync 1/s burst 2, ที่เหลือรวม 3/s burst 6 ห้าม reset ด้วย reconnect |
| ขนาด | ข้อความเกมจาก client ≤ 1,024 ไบต์หลังประกอบ frame และก่อน decode ไม่เปิด compression ขาเข้า จำกัด full state 64 KiB และตรวจ fixture 8 คน ถ้าผิดให้หยุดส่งและรายงาน ไม่ตัด roster ให้ขาด |

## 5. กรณีพิสูจน์ก่อนรับงาน

R03 fixture ใช้ `playground` รุ่นทดสอบ 0.1.0, config ว่าง, พื้นและจุดเกิดตามเกม A ใน [Game Module Spec](GAME-MODULE-SPEC.md) §4 ใช้เฉพาะแกนเดินตาม §3, jump=false, view มี players แต่ละแถวให้ playerId,x,z,connected ไม่มีการแตะหรืออันดับ จบที่ tick 1,200 ด้วย aborted/FIXTURE_END ทดสอบวงจรผลและคืนทรัพยากรเท่านั้น

| กรณี | สิ่งที่ต้องสังเกตจาก server และ browser แยก context |
|---|---|
| RT1 · AC04/05 | ห้องมีผู้เล่น 7 คน เกิดคำขอใหม่สองรายแข่งกันเข้าที่นั่งสุดท้าย ต้องรับเพียงหนึ่งราย ผู้เล่นที่ 9 ได้ ROOM_FULL ทดสอบปลอม characterId และข้าม grant ต้องไม่มี roster รั่ว |
| RT2 · AC05/14 | R01 non-host start ได้ FORBIDDEN ส่วน host ได้ GAME_UNAVAILABLE ทดสอบ duplicate key, grant replay, grant อายุ 15,000 ms, ผิด Origin และ URL ที่ถูกคัดลอก ต้องไม่สร้างที่นั่งซ้ำ |
| RT3 · AC07/14 | seq 42 → 41 → 42 → 44 รับเฉพาะ 42 ครั้งแรกและ 44 กระโดดได้ไม่เกินหนึ่งครั้งใน tick เดียวกัน ส่ง position, score, winner, แกนเกิน 1, version 2 หรือ matchId เก่า ต้องไม่เปลี่ยนเกม |
| RT4 · AC08/09 | ตัดทุก socket พร้อมกัน ยืนยัน resume เสร็จที่ 29,999 ms ได้สิทธิ์เดิม ที่ 30,000 ms หมดสิทธิ์ ทดสอบ host หลุดแล้วกลับ ไม่แย่งสิทธิ์ใหม่และไม่มีสมาชิกซ้ำ |
| RT5 · AC11/13/15 | สอง start ชนกับ save ต้องได้รอบเดียวที่มี snapshot สอดคล้องกัน หรือ reject ก่อนเริ่ม loaded สุดท้ายที่ 20,000 ms ได้ LOAD_TIMEOUT และไม่มี match.start มีผลเดียวแม้ callback มาช้า |
| RT7 · AC08/09 | หลุดซ้ำก่อน sync ต้องไม่ต่อ grace กลับหลัง RESULTS ล้างแล้วได้เฉพาะ phase ปัจจุบัน ทดสอบ reconnect แปดบัญชีหลัง IP เดียวพร้อม 429 และห้ามเกินเพดาน |
| RT8 · AC07/16 | ส่ง frame ผิดและ replay ถี่กว่าเพดาน ต้องตัดต้นทางโดยอีกห้องไม่เสีย tick ทดสอบกดแกนค้าง 1 วินาทีได้ 20 ตัวอย่างแม้วาด 60 FPS |
| RT6 · AC16–18 | วัด tick, bytes, queue และการคืน resource เมื่อมี 8 คน RTT 0/100/200 ms ทดสอบหลุดและ restart เปรียบเทียบจำนวน timer/room/connection ก่อนและหลัง ห้ามสรุปความพร้อมออนไลน์จากเครื่องเดียว |
