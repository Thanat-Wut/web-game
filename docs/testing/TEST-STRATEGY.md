# กลยุทธ์ทดสอบ • PROPOSED

[เกณฑ์แต่ละข้อ](ACCEPTANCE-MATRIX.md) · [สเปกเกมและตัวอย่าง replay](../architecture/GAME-MODULE-SPEC.md) · [ขอบเขตภัยคุกคาม](../security/THREAT-MODEL.md)

## ชั้นทดสอบ

1. **Unit / contract** fixture จาก [Character](../architecture/CHARACTER-CONTRACT.md) และ [Protocol](../architecture/REALTIME-PROTOCOL.md) สลับ field/ชนิดทีละค่า ตรวจ unknown keys ทุกระดับ ทดสอบทั้งสองทิศ encode/decode ด้วยชุดเดียวกัน เวลาเสมือนและ RNG คงที่เฉพาะการทดสอบกฎ
2. **Integration** เริ่ม PostgreSQL ทดสอบที่แยกจากข้อมูลจริง ทดสอบ migration ฐานว่างกับ upgrade จาก fixture รุ่นก่อน ตรวจ read-back ผ่าน connection อิสระ ใช้ HTTP, matchmaking และ WS จริง เปิดสองห้องเพื่อตรวจ leakage ปิด server ที่ชุดทดสอบเริ่มเองแล้วเปิดใหม่พร้อม DB เดิม
3. **Browser** ใช้ [Playwright BrowserContext](https://playwright.dev/docs/browser-contexts) แยก cookie/storage A มะลิ B นที ชื่อกับสีใช้ fixture A/B เปิด tab เพิ่มใน context A เพื่อทดสอบ duplicate แยกจากการทดสอบผู้เล่นคนที่สอง ตรวจทั้ง DOM, state และข้อมูลถาวร บันทึก trace ที่ไม่เผย session และดูผลจริงใน Chrome กับ Edge บนเครื่องอ้างอิงก่อนประกาศรองรับ
4. **Failure injection** ทิ้ง response หลังเขียนสำเร็จ ตัดสายระหว่างจองที่/โหลด/รับผล สลับ token, เลื่อนเวลาเสมือนผ่าน deadline ทั้งสองด้าน แล้วทดสอบจริงหนึ่งครั้งต่อกรณีหลัก จำลอง DB ล่ม, GLB ผิด hash, cache catalog เก่า, renderer เสียและ client ช้า ระบุการจำลองทุกครั้ง
5. **Pilot** ต้องได้รับ GO ก่อน ใช้สองอุปกรณ์จากเครือข่ายภายนอกสองแห่งกับ staging ที่ควบคุมสิทธิ์ ทดสอบ invite, join, เตรียม, เล่น, ผล, reconnect, revoke และ restore/rollback แยกจากผลในเครื่อง

## วิธีวัดที่เสนอให้ Owner ตกลง

เครื่องอ้างอิงตาม [baseline](../planning/PROJECT-STATUS.md) เสียบไฟ ใช้ Chrome และ Edge เป็นผู้สมัครรอบแรก ระบุ build จริงใหม่ทุกครั้ง 1920×1080, DPR 1, หน้าต่าง foreground 60 Hz บันทึก GPU ที่ browser ใช้จริง, driver, power profile และสถานะ acceleration หากใช้ software renderer แยกผล ไม่ใช้แทน GPU ที่ตกลง

|มิติ|การทดลองและเกณฑ์เสนอ|
|---|---|
|กลุ่มผู้เล่น|รัน 2 และ 8 สมาชิก ใช้ client ที่ render จริงหนึ่งตัวและ peers ผ่าน transport จริงที่ส่ง input ตาม trace ระบุจำนวน browser จริง ทำซ้ำด้วยสอง browser ที่ render ทั้งคู่สำหรับความถูกต้อง แยกผล server ที่รันเครื่องเดียวกับ client ออกจากเครื่องแยก|
|เครือข่าย|ใช้ตัวจำลองระดับ network ที่ได้รับอนุมัติและมีผลต่อ WS ตรวจ RTT จาก ping ก่อนวัด เพิ่ม delay ขาไป/กลับ 0/0, 50/50 และ 100/100 ms วัดเพิ่มอีกกรณีที่ 100 ms RTT + packet loss 1% สองทิศ และกรณีตัดสาย 5 กับ 31 วินาทีตามเวลา server ตรวจพบ หากทำได้เพียงปิด connection ให้ระบุ loss NOT_RUN ห้ามแทน packet loss ด้วยทิ้ง message ใน TCP|
|ระยะ|warm up 30 วินาที แล้วเก็บช่วง RUNNING สะสม 120 วินาทีต่อ profile ทำ 3 ซ้ำด้วย trace เดิม ตัดเวลาโหลดออกจาก FPS แต่บันทึกแยก ทดสอบ cache ว่างและอุ่นแยกกัน ครอบคลุมสองเกมและ benchmark playground|
|ภาพ|นับ frame ต่อวินาทีจาก render loop ขณะมองเห็นหน้า รายงาน median, ต่ำสุดรายวินาที, frame time p95 และสัดส่วนช่วงต่ำกว่า 30 FPS เป้า 60 ขั้นต่ำ 30 FPS ต่อช่วง 1 วินาที ห้ามซ่อนช่วงสะดุด|
|งบฉาก|ตาม [มาตรฐานตัวละคร](../architecture/CHARACTER-ASSET-STANDARD.md) ต่อชุด ≤5,000,000 ไบต์ที่ส่งจริง เฉพาะ 8 ตัว ≤160k สามเหลี่ยม / 64 draws เสนอเผื่อฉากอีก 80k / 36 draws รวม main pass ≤240k / 100 draws วัดเงาและ UI แยก ห้ามปรับ threshold ตามผล|
|เวลาโหลด|ทดสอบ cold 10 และ 25 Mbit/s กับ warm cache วัดเวลาจาก prepare ถึง mount และส่ง loaded จริง บันทึก bytes หลังหักของใช้ร่วม, decode และ GPU upload ถ้าแปดชุดไม่มีอะไรซ้ำเลย 8 × 5,000,000 × 8 ÷ 20 = 16 Mbit/s สำหรับตัวละครอย่างเดียว นี่เป็นเพดานของกรณีทดสอบที่คำนวณจากงบ ไม่ใช่ค่าที่วัดหรือความเร็วขั้นต่ำของผู้เล่น หากเกิน 20 วินาทีให้ตรวจ abort และพิจารณาลดขนาดหรือ preload ก่อนเปลี่ยน deadline|
|Server|เก็บ monotonic start/end ต่อ tick วัด validation, simulation และการสร้าง view แยกจากเวลารอ scheduler บันทึก tick rate จริง, event-loop lag, p50/p95/p99 (nearest rank), catch-up และ abort เป้า 20 Hz และ p95 งาน <50 ms ดู [Node performance APIs](https://nodejs.org/api/perf_hooks.html)|
|เครือข่ายและต้นทุน|บันทึก bytes รับ/ส่งที่ transport ต่อ client และทั้งห้อง, RTT จริง, stale/reject แยกเหตุ, time-to-resync, backlog สูงสุด คิด egress GB/เดือนจาก bytes ขาออกต่อผู้เล่นต่อวินาที × player-hours × 3,600 ÷ 10⁹ บวก asset cache misses แยกต่างหาก ไม่มี SLA bandwidth ที่ตกลงไว้|
|ทรัพยากร|เก็บ baseline หลัง warm cache สลับเข้าออก 20 รอบและกรณียกเลิกระหว่างโหลด รอ cleanup ครบ TTL แล้วต้องเหลือ 0 orphan นับ cache ที่มี owner แยก ดู heap, textures, geometry, listener, animation loop, room และ grant ไม่ใช้ heap ภาพเดียวตัดสิน leak|

## วิธีส่งหลักฐาน

เสนอจัดเก็บที่ `docs/evidence/<round>/<AC>/<run-id>/` แยก environment, commit/hash, UTC start/end, duration, versions, command, exit, fixture, run count, actual vs expected และผู้ตรวจ ใช้สถานะ PASS / FAIL / NOT_RUN ต่อกรณี ระบุ flaky และเหตุผล rerun เก็บ raw metrics แบบไม่มีข้อมูลลับพร้อมสรุป ไม่ commit trace ดิบที่มี cookie, URL query, token หรือรหัสห้อง ตรวจ access logs ด้วย sentinel ทดสอบ

ทุกรอบต้องตรวจใหม่บน revision ที่ส่งจริง ผลจาก mock แสดงขอบเขตแยกชัด ห้ามสรุปจากจำนวน unit tests หรือ screenshot อย่างเดียว คำสั่งที่เสนอสำหรับรอบแรกอยู่ใน [R01](../planning/R01-PLAN.md) ยังไม่มี scripts หรือผลรัน
