# ข้อมูลถาวรและ HTTP v1 • PROPOSED

เจ้าของข้อมูลคือ Platform ฝั่ง server · [รายละเอียด appearance](CHARACTER-CONTRACT.md) · [การรับสมาชิก](REALTIME-PROTOCOL.md) · [นโยบายความปลอดภัย](../security/THREAT-MODEL.md)

## แหล่งข้อมูล

|หน่วย|ข้อมูลและข้อบังคับ|ผู้เขียน / อายุ|
|---|---|---|
|accounts|account_id UUID PK, issuer และ subject ข้อความไม่ว่าง UNIQUE คู่กัน, status active/disabled, created_at, updated_at|Identity service เท่านั้น เก็บข้าม restart|
|characters|character_id UUID PK, owner_account_id FK accounts UNIQUE ใน MVP, schema_version = 1, display_name, appearance JSONB object, revision integer ≥1, asset_catalog_version, created_at, updated_at|Character service เท่านั้น หนึ่งแถวปัจจุบันต่อบัญชี ห้าม cascade ลบบัญชีโดยปริยาย|
|asset catalog|manifest immutable เลือกด้วยคู่ version + assetId, hash ตรวจตอนเผยแพร่และโหลด|ผู้ดูแล asset ตาม release เก็บรุ่นที่ยังมีผู้ใช้|
|sessions|digest ของ opaque cookie, accountId, วันหมดอายุ, lastSeen, CSRF secret, revoked, socket ที่ผูก|Identity ในหน่วยความจำ process เดียว restart แล้ว login ใหม่|
|directory|roomId, ดัชนี code → room, account → ที่นั่ง/สิทธิ์ค้าง, hash grant, TTL, request ledger|Room service ลบเมื่อใช้ หมดอายุ หรือปิดห้อง|
|room, match|playerId → accountId ภายในเท่านั้น, characterId, ready revision, host, ลำดับเข้า, snapshot และผลตาม protocol|ห้องเดียวเป็นผู้เปลี่ยนสถานะ เก็บผลถึงจบช่วง RESULTS ไม่มีตาราง tick หรือ reward|

ข้อมูลเวลาแบบถาวรใช้ timestamptz ส่ง UTC ISO-8601 ลงท้าย Z ส่วน deadline ใช้ monotonic clock ข้อมูล account มาจากคู่ issuer + subject ที่ยืนยันแล้ว ห้ามรวมคนด้วยอีเมลหรือชื่อ ชื่อแสดงผลอยู่ที่ character ตัวตนของผู้เล่นในห้องใช้ playerId เกมเห็นเฉพาะข้อมูลสาธารณะ ไม่มี profile table จนมีข้อมูลที่ต้องใช้จริง

## Session และการเลือกตัว

1. R01 เสนอ session ทดสอบแยก browser context ให้ server สุ่ม secret 256 บิตใน HttpOnly cookie สำหรับจำบัญชีทดสอบ เก็บเฉพาะ digest → account ในตาราง dev_credentials ของฐานข้อมูลทดสอบ แยกจาก session cookie หมดอายุใน 24 ชม. ลบเมื่อ sign out ห้ามรับ accountId หรือชื่อ fixture เป็นสิทธิ์ ผู้ที่ลบ cookie ต้องเริ่มตัวทดสอบใหม่
2. กำหนด cookie นี้ Path=/v1/dev เท่านั้น ใช้ชื่อแยกจาก session และล้างเมื่อ logout ด้วย Path ตรงกัน บันทึกความสัมพันธ์ใน session เพื่อ revoke digest ได้แม้ logout route ไม่ได้รับ dev cookie หลัง restart ส่ง dev credential เดิมไปเส้นทาง dev เพื่อสร้าง session ใหม่ แล้วโหลดตัวเดิม ทดสอบการกู้คืนด้วย browser profile เดิมและทดสอบการปลอม cookie แยกกัน หากไม่พบ credential ที่เคยส่งให้แจ้งสูญเสียสิทธิ์ ห้ามสร้างบัญชีใหม่เงียบ ๆ
3. R06 เปลี่ยนไปใช้ผู้ให้บริการตัวตนที่อนุมัติ เก็บ mapping ตาม issuer/sub แยก DB และ issuer จาก dev ไม่ย้ายบัญชีทดสอบขึ้นจริง เสนอปิดบัญชีแล้วตัด session ทุกอันก่อนดำเนินการตามนโยบายลบข้อมูลที่ Owner ต้องกำหนด
4. เลือกตัวโดยส่ง characterId ตอนสร้างหรือเข้าห้อง ตรวจ owner ซ้ำเสมอ ไม่มี selected flag ถาวรที่สองแท็บอาจเขียนทับกัน หากเพิ่มหลายตัวในอนาคตจึงทบทวน UNIQUE และนโยบายเลือกตัว

## HTTP ที่เสนอ

ทุก path ใต้ `/v1`, JSON UTF-8, ปฏิเสธ key เกิน schema, UUID v4 ออกโดย server สำหรับ domain IDs, requestId จากชั้น HTTP สำหรับติดตาม ส่งคืนใน X-Request-Id และเมื่อผิดพลาดเป็น `{code,requestId}` ไม่ส่ง stack หรือ private ID ตั้ง no-store ข้อมูลเฉพาะบุคคล บังคับตรวจขนาดก่อน parse (เสนอ 8 KiB สำหรับ request JSON) และตรวจ session ทุก private read/write

|คำสั่ง|ข้อมูลเข้า|ผลสำเร็จและกรณีเฉพาะ|
|---|---|---|
|POST /dev/session|{} เฉพาะ build ทดสอบและ loopback, ตรวจ Host, Origin และ custom header X-Dev-Session: 1|200 ตั้ง cookie, ส่ง csrfToken ใหม่ ไม่มี route ใน pilot|
|GET /session|cookie|200 {authenticated:true, csrfToken, activeRoomId} ค่า room เป็น null ได้, 401 เมื่อหมดอายุ|
|DELETE /session|cookie + CSRF|204 ตัดสิทธิ์ ยกเลิก grant ปิด socket และออกจากห้อง|
|GET /characters|บัญชีจาก session|200 {items} ว่างหรือมีหนึ่งตัวเฉพาะเจ้าของ|
|GET /characters/{characterId}|ID ใน path|200 owner view ตามสัญญา, 404 NOT_FOUND สำหรับไม่มีหรือเป็นของผู้อื่น|
|POST /characters|{displayName,appearance}|201 owner view revision 1, 409 CHARACTER_EXISTS หากสร้างซ้ำ|
|PUT /characters/{characterId}|{displayName,appearance,expectedRevision}|200 owner view ฉบับใหม่, 409 REVISION_CONFLICT หรือ 422 INVALID_APPEARANCE|
|GET /games|session|200 {items} แต่ละรายการมี gameId, title, version, minPlayers, maxPlayers, lobbyEnabled, playable และเหตุผลเมื่อปิด|
|POST /rooms|{gameId,characterId}|201 {roomId,code,admissionGrant,expiresAt} สงวนที่นั่งก่อนยืนยัน socket|
|POST /rooms/join|{code,characterId}|200 {roomId,admissionGrant,expiresAt} เฉพาะผู้เข้าได้|
|POST /rooms/{roomId}/resume|{} เฉพาะ R03+|200 รูปเดียวกับ join หลังตรวจ session และที่นั่งเดิม ห้ามสร้างสมาชิกใหม่|

ทุก mutation หลังมี session ใช้ X-CSRF-Token สำหรับ HTTP และ Idempotency-Key เป็น UUID v4 สำหรับ POST/PUT ข้อมูลตัวละครและคำขอห้อง ยกเว้น dev bootstrap ที่มีเงื่อนไขเฉพาะข้างต้น ข้อผิดพลาดทั่วไป 400 INVALID_REQUEST, 401 UNAUTHENTICATED, 403 FORBIDDEN, 404 ROOM_NOT_FOUND, 409 ROOM_FULL / ROOM_NOT_OPEN / ALREADY_CONNECTED / GAME_UNAVAILABLE, 413 PAYLOAD_TOO_LARGE, 429 RATE_LIMITED พร้อม Retry-After และ 503 UNAVAILABLE การปฏิเสธ realtime ใช้ [protocol](REALTIME-PROTOCOL.md)

## การเขียนพร้อมกันและผลซ้ำ

- Create อาศัย UNIQUE ที่ฐานข้อมูลเพื่อป้องกันการสร้างสองตัวจากคำขอแข่งกัน อ่านและเขียนด้วย predicate owner + character เสมอ ไม่รับค่า owner, revision ใหม่ หรือ catalog จาก client
- Update ตรวจ schema และ compatibility กับ catalog ที่ server เลือก แล้วแก้ทั้งแถวด้วยเงื่อนไข owner ตรง, ID ตรง, revision = expectedRevision ในคำสั่งเดียว เพิ่ม revision หนึ่งและคืนแถวที่เขียน หากไม่พบให้ตรวจซ้ำในขอบเขตเจ้าของเพื่อเลือก 404 หรือ 409 สองคำขอจาก revision 4 ต้องได้ revision 5 เพียงหนึ่งครั้ง อีกคำขอรับ conflict ไม่มีการ merge อัตโนมัติ อ้าง [PostgreSQL isolation](https://www.postgresql.org/docs/current/transaction-iso.html) และ [constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)
- HTTP ledger ใช้ (session, method, path, key) + digest ของ body ที่ตรวจแล้ว จองก่อนทำงาน request แข่งกันรอผลเดิม key เดิมต่าง body ให้ 409 IDEMPOTENCY_CONFLICT เสนอเก็บ 120 วินาที จำกัด 128 รายการต่อ session เมื่อเต็มปฏิเสธคำขอใหม่ ไม่ evict งานที่กำลังทำ
- ผลห้องมีความลับ เก็บ grant สำหรับส่งซ้ำเฉพาะในหน่วยความจำที่จำกัดสิทธิ์จนถูกใช้หรือครบ 15 วินาที แล้วคืน 409 GRANT_EXPIRED สำหรับ key เดิม ไม่ต่ออายุอัตโนมัติ ก่อนลองด้วย key ใหม่โหลด session/ห้องและตรวจสมาชิก หาก process ตาย session เดิมใช้ไม่ได้ ฝั่ง character ให้ GET ตรวจผลก่อน retry การสร้างและ CAS ยังป้องกันการเขียนซ้ำหลัง ledger หาย
- Start อ่านตัวที่เลือกทั้ง roster ด้วย query เดียวพร้อมเงื่อนไข owner และ ID ของแต่ละคู่ ใช้จุดอ่านนั้นเป็นขอบเขต snapshot ตรวจ room generation และ ready revisions ก่อนเปลี่ยนเป็น LOADING ถ้ามีคนออกหรือ revision ไม่ตรง ยกเลิก start และให้ยืนยันใหม่ การบันทึกหลังจุดอ่านมีผลรอบหน้าเท่านั้น

## แผนฐานข้อมูล

เสนอ migration 001 สร้าง accounts และ characters โดย role แยกจาก runtime, dev-only migration สร้าง credentials เฉพาะ test database ทดสอบฐานว่างและรันซ้ำโดย migration ledger ยืนยันว่าไม่ทำซ้ำ R02 ทดสอบ upgrade จาก catalog-1 เป็น catalog-2 ในสำเนา ตรึงการเขียนก่อนเปลี่ยน ตรวจจำนวน, owner, ID, appearance และ revision ตาม [แผนย้าย catalog](CHARACTER-CONTRACT.md) หากล้มเหลว rollback transaction และใช้ build/catalog เดิม ห้ามลบข้อมูลจริงหรือ downgrade แบบสูญเสียข้อมูล

ก่อน pilot ต้องกำหนด retention และทดสอบ restore ใน DB แยก เสนอสำรองรายวันเข้ารหัสและก่อน migration เป้ากู้ข้อมูลย้อนหลังไม่เกิน 24 ชม. เวลากู้ไม่เกิน 4 ชม. เป็นเป้าหมายรออนุมัติ ไม่มี backup หรือ DB ถูกสร้างใน R00
