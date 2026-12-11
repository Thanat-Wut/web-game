# Threat model • R00

**ขอบเขต** ตรวจแบบและเครื่องมือเท่านั้น ยังไม่มีระบบให้โจมตี ทุก control ด้านล่างเป็น PROPOSED และการทดสอบผลิตภัณฑ์เป็น NOT_RUN รหัส H หมายถึงเสี่ยงสูง M หมายถึงปานกลางในการประเมินก่อนควบคุม การเปิดจริงต้องประเมินความเสี่ยงคงเหลือใหม่

## เขตความไว้ใจ

เบราว์เซอร์ ผู้ได้รหัสห้อง แท็บอื่น และ payload ทั้งหมดอยู่ภายนอกขอบเขตความไว้ใจ ทางเข้าคือ HTTP, matchmaking handshake, WS upgrade และข้อความต่อเนื่อง Server ตรวจสิทธิ์ทุกชั้นก่อนเข้าถึง account, character หรือ room ข้อมูลจากผู้ให้บริการตัวตนและ asset ผ่านการตรวจแยก DB รับคำสั่งเฉพาะ server ผ่าน role จำกัดสิทธิ์ ผู้ดูแล migration แยก credentials ห้ามส่ง secrets, PII หรือ session ให้เกมหรือผู้ให้บริการ AI

|ID / ระดับ|เหตุการณ์และผลเสีย|วิธีลดความเสี่ยงและหลักฐานทดสอบที่ต้องได้|ผู้รับผิดชอบ / AC|
|---|---|---|---|
|T01 H|ปลอมบัญชีหรือเปิด dev login ภายนอก|แยก build และ DB ตั้งค่า bind ผิดต้องหยุด boot พิสูจน์ dev route หายจาก pilot และ cookie ปลอมได้ 401|Identity · AC02, AC20|
|T02 H|แก้ characterId ของคนอื่นหรือเขียนทับคนที่แก้ก่อน|owner predicate + CAS เทียบแถวก่อนและหลังกับบัญชีอิสระ รวมการเลือกตอนเข้าและตอน start|Data · AC02, AC03, AC13|
|T03 H|เว็บไซต์อื่นใช้ cookie เปิดห้องหรือ socket|ตรวจ Host ทุกครั้ง ตรวจ Origin แบบตรงและ CSRF ใน mutation หลัง login ทดสอบ origin ว่าง, null, คล้ายของจริง, ต่าง port และไม่มี header ที่ต้องใช้|API · AC05, AC19|
|T04 H|เดารหัส ใช้ roomId ลัดขั้นตอน หรือแย่ง slot สุดท้าย|สุ่มรหัส, throttle, ปิด matchmaking สาธารณะ, ผูก grant และตรวจซ้ำตอน upgrade ยิงพร้อมกันสองคนรับได้หนึ่งคน|Room · AC04, AC05|
|T05 H|ขโมยสิทธิ์ resume หรือแท็บเก่าส่งหลังถูกแทน|ตรวจ session เดิม, TTL, generation และสถานะสมาชิก ย้อนใช้ grant และส่งคำสั่งจาก socket เก่าแล้วไม่มีผล|Realtime · AC08, AC09, AC14|
|T06 H|อ้าง host ส่งคะแนน กระโดดเกินกฎหรือส่งซ้ำ|server ตรวจ role, phase, seq, matchId, bounds คุมเวลาและ RNG เปรียบเทียบ state กับ control replay|Game · AC05, AC07, AC10, AC14|
|T07 H|ส่ง frame ใหญ่ ถี่ ถอดรหัสหนักหรืออ่าน state ไม่ทัน|จำกัดขนาดก่อน decode, ปิด compression จน review, จำกัดคิวและอัตรา ตัดเฉพาะต้นทางที่ผิด วัดผลต่ออีกห้อง|Realtime · AC16, AC18|
|T08 H|หลุดข้อมูลข้ามห้องหรือ role|สร้าง projection ใหม่แบบ allowlist ทดสอบผู้รับสองห้อง ตรวจทุก frame ว่าไม่มีข้อมูล auth, owner หรือของห้องอื่น|QA · AC04, AC07, AC19|
|T09 H|ชื่อทำให้เกิด XSS หรือ asset ชี้แหล่งอื่น|แสดงข้อความ escaped ทุกหน้า CSP จำกัดต้นทาง ทดสอบชื่อ markup และ manifest แอบอ้าง path ทั้งกรณี optional และ critical|Web/Avatar · AC03, AC06, AC15|
|T10 H|token รั่วผ่าน URL, log, trace หรือ bundle|ปิด query/body/header logging ที่ proxy และ app ใช้ sentinel ใน test แล้วค้นในไฟล์ส่งมอบ ตรวจ bundle และภาพก่อนแชร์|Ops · AC19, AC20|
|T11 H|แพ็กเกจหรือไฟล์ที่ไม่ผ่าน review เข้ามาระหว่าง build|ตรวจ advisory, lockfile, integrity, lifecycle scripts, dependency ทางอ้อม และสิทธิ์แจกจ่ายก่อน merge|Tooling · AC19|
|T12 M|restart หรือ crash ทำข้อมูลและผลเกมไม่ตรง|DB backup/restore test, ปิด session และแสดง interrupted ตรวจว่าตัวละครคงเดิม ไม่มีผู้ชนะสมมติ|Ops · AC11, AC17|
|T13 M|โหลดไม่จบหรือห้องร้างใช้ทรัพยากรค้าง|deadline, abort, dispose และเพดานห้อง ตรวจ timer และจำนวน reservation กลับฐานเดิม|Room · AC15, AC18|

## ค่าตั้งต้นที่เสนอให้ทดสอบ

- Local ใช้ 127.0.0.1 เท่านั้น ไม่เปิด LAN, proxy, tunnel หรือ debug ต่อภายนอก ปฏิเสธ Host ผิดค่า ไม่เชื่อ X-Forwarded-* จนกำหนด IP proxy ชัดเจน Internet ต้อง HTTPS/WSS เท่านั้น Origin เป็น allowlist แบบเต็ม scheme, host, port ปฏิเสธ wildcard และ cross-site credentials
- Cookie session สุ่มอย่างน้อย 256 บิต HttpOnly, SameSite=Lax, Path=/, ไม่มี Domain, pilot ใช้ Secure และชื่อขึ้นต้น __Host- แยกชื่อ dev บน HTTP loopback เสนอ idle 30 นาที absolute 8 ชม. หมุน session และ CSRF token เมื่อ login หรือเปลี่ยนสิทธิ์ ตรวจการเพิกถอนทุก mutation และทุกข้อความ ปิด socket เมื่อหมดอายุแม้ไม่มี input อย่านับ ping เป็นกิจกรรม
- HTTP ตรวจ Origin ก่อน parse สำหรับ mutation, matchmaking POST และ WS upgrade ส่วน private GET ตรวจ Host กับ session เสมอ ยอมให้ไม่มี Origin ตามพฤติกรรมเบราว์เซอร์ หากมีต้องตรง allowlist ทดสอบ GET /v1/session แบบไม่มี Origin ด้วย เส้นทาง OIDC callback แยกตรวจ state และ nonce ตามข้อถัดไป และใช้ CSRF token ผูก session ตาม [HTTP v1](../architecture/DATA-MODEL.md) ตัด CORS ที่ไม่จำเป็น เริ่มจำกัด dev session 10 ครั้ง/นาที/IP, save 10 ครั้ง/นาที/บัญชี, private reads 120 ครั้ง/นาที/บัญชี ห้องและ input ใช้ [ตาราง protocol](../architecture/REALTIME-PROTOCOL.md) จำกัดขนาด ledger มี TTL เสนอ local cap 8 ห้อง 64 sockets และ 16 pending upgrades รวม ทดสอบขีดจำกัดจริงก่อนนำไปตั้ง pilot
- CSP สำหรับ build จริงเริ่ม default-src และ script-src เฉพาะตน, connect-src ระบุ API และ WSS ปลายทางที่อนุมัติ, object-src, base-uri และ frame-ancestors เป็น none ห้ามใช้ raw HTML กับชื่อ หลีกเลี่ยงข้อมูลผู้เล่นใน analytics และกำหนด Referrer-Policy no-referrer
- ข้อเสนอ pilot ใช้ OIDC authorization code + PKCE S256 ผ่าน server ตรวจ state, nonce, exact redirect URI, issuer, audience, signature, expiry และ subject ผูก allowlist ที่ server ไม่รับ user metadata กำหนด role ยกเลิก grant และ session เมื่อถอดสมาชิก ดู [OIDC Core](https://openid.net/specs/openid-connect-core-1_0.html) และ [OAuth Security BCP](https://www.rfc-editor.org/rfc/rfc9700.html)
- หากเลือก Supabase ให้คงตารางแอปใน schema ส่วนตัว ปิด Data API ถ้าไม่ใช้ ตรวจ grants ที่มีผลจริงและ RLS สำหรับทุก schema ที่เปิด ห้ามส่ง service key ไป browser ตรวจ [การเปลี่ยน default grants](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically) และ [ข้อกำหนด TLS](https://supabase.com/changelog/cbc-tls-ciphers-deprecated) ตาม environment ที่อนุมัติ

## สองประเด็นที่ต้องปิดก่อนใช้งาน

**ก่อนติดตั้งใน R01** เครื่องมี Node 24.16.0 ซึ่งเก่ากว่ารุ่น security update ตาม [ประกาศ Node](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases) และ pnpm 11.25.0 อยู่ในช่วงผลกระทบตาม [GHSA-vhr2-359g-qgjm](https://github.com/pnpm/pnpm/security/advisories/GHSA-vhr2-359g-qgjm) กับ [GHSA-xwqh-w7q3-hm98](https://github.com/pnpm/pnpm/security/advisories/GHSA-xwqh-w7q3-hm98) ต้องเลือกคู่ที่แก้แล้ว ตรวจ digest/รุ่นและ advisory ใหม่ ขออนุมัติแล้วจึงใช้ ไม่ได้พิสูจน์ว่ามีการโจมตีเครื่อง

**ก่อนให้ห้องรับสมาชิก** [private room](https://docs.colyseus.io/matchmaker/visibility) ยังรับ joinById และ [source ของ SDK](https://github.com/colyseus/colyseus/blob/master/packages/sdk/src/Client.ts) แสดงการสร้าง query จาก authToken ในสาขาที่ตรวจ ห้ามส่ง session หรือ admissionGrant ผ่าน URL ห้ามพึ่ง sessionId ของ transport เพียงตัวเดียว ทดสอบใช้ grant คนอื่น, ใช้ซ้ำ, เกิน 15 วินาที, สลับ cookie ระหว่างจองกับ upgrade และเรียก route ที่ถูกปิด ต้องไม่มีสมาชิกใหม่ การปิดบันทึก query รวมถึง reverse proxy และ monitoring เป็นส่วนของ gate หาก SDK รุ่นที่ pin ทำไม่ได้ต้องทบทวน adapter ก่อนต่อ

## กติกาเปิดใช้

ตรวจตาม [OWASP WebSocket](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html), [Session](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) และ [CSRF](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) ค่าจำกัดเป็นข้อเสนอของโครงการ ต้องมีผลทดสอบจริงและผู้ตรวจที่แยกจากผู้พัฒนา ก่อน R06 ระบุผู้ดูแลเหตุผิดปกติ นโยบายลบข้อมูลและ log อายุการเก็บ การ revoke, backup, restore และ rollback หากพบสิทธิ์รั่วให้ปิดทางเข้าก่อน เพิกถอนข้อมูลที่รั่ว ตรวจขอบเขตและทดสอบซ้ำ ห้ามยกเว้นการหลุด access control สู่ภายนอก
