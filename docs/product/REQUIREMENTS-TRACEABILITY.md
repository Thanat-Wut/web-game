# การตรวจย้อนกลับจากเป้าหมายสู่หลักฐาน

อ้าง [baseline](../../AGENTS.md), [ข้อกำหนด](REQUIREMENTS.md) และ [เกณฑ์ตรวจรับ](../testing/ACCEPTANCE-MATRIX.md) ตัวเลขแสดงขอบเขตการออกแบบ สถานะทดสอบผลิตภัณฑ์ทุกข้อเป็น NOT_RUN

|เป้าหมาย CONFIRMED|เส้นทางที่ต้องใช้|ข้อพิสูจน์สำคัญ|
|---|---|---|
|V01|FR-01, FR-05, FR-06, FR-08, FR-09, FR-10|AC04, AC08, AC10 และ AC20 จึงถือว่าเล่นผ่านอินเทอร์เน็ตได้|
|V02|FR-04, FR-08, FR-11|AC10, AC12, AC18 ต้องเข้าถึงเกมต่างกติกาจากคลังเดียว|
|V03|FR-01, FR-02, FR-03|AC01, AC02, AC03, AC06, AC17 ยืนยันทั้งสิทธิ์และสิ่งที่เห็น|
|V04|FR-07, FR-11|AC12 และ AC13 แยกกรณีไม่มีการแก้กับกรณีแก้กลางเกม|

|FR|เจ้าของและสัญญาหลัก|รอบพิสูจน์|AC และการตรวจเสริม|
|---|---|---|---|
|FR-01|Identity · [Data](../architecture/DATA-MODEL.md)|R01, R06|AC02, AC08, AC17, AC19, AC20 ตรวจ sign out ทำให้ session เดิมใช้ไม่ได้|
|FR-02|Character · [Contract](../architecture/CHARACTER-CONTRACT.md)|R01|AC01, AC02, AC03 ปลอม ID ทั้ง read, write, join|
|FR-03|Avatar · [Asset](../architecture/CHARACTER-ASSET-STANDARD.md)|R01–R02|AC01, AC03, AC06, AC15, AC17 ตรวจ preview ก่อน save ไม่เปลี่ยน DB|
|FR-04|Web · [UX](UI-UX-PLAN.md)|R01, R04–R05|AC04, AC05, AC12 และ UX1 ตรวจจำนวนคนกับ manifest และ unavailable|
|FR-05|Room · [Protocol](../architecture/REALTIME-PROTOCOL.md)|R01|AC04, AC05, AC11, AC14 ตรวจขอบ 8 และ 9|
|FR-06|Room · Protocol|R01, R04|AC04, AC05, AC09 รวม host เปลี่ยนและ ready reset|
|FR-07|Character + Room · Contract|R03–R05|AC06, AC12, AC13 เทียบทุก field ก่อนและหลัง resume|
|FR-08|Game · [SDK](../architecture/GAME-MODULE-SPEC.md)|R03–R05|AC07, AC10, AC14, AC16 ตรวจ input, tick และผล|
|FR-09|Room + Game · Protocol|R03–R05|AC10, AC11, AC15, AC17, AC18 แยก completed/aborted|
|FR-10|Realtime · Protocol|R03–R05|AC08, AC09, AC14, AC17 ตรวจ grace และ full resync|
|FR-11|Architect · [System](../architecture/SYSTEM-ARCHITECTURE.md)|R05|AC10, AC12, AC13, AC18 ตรวจ import graph และ snapshot|
|FR-12|Product|DEFERRED|ไม่มี AC ใน MVP ขอขอบเขต social แยกก่อนเริ่ม|
|FR-13|Product|DEFERRED|ไม่มี AC ใน MVP ต้องตัดสิน persistence และสิทธิ์เพิ่ม|
|FR-14|Product|DEFERRED|ไม่มี AC ใน MVP ต้องอนุมัติ AI/privacy/cost แยก|

## ช่องว่างที่ต้องตรวจเพิ่มใน AC เดิม

- UX1 ผูก AC04/05/12 ตรวจ GET games กับ manifest ทุก entry, ชื่อ จำนวนคน และปุ่มตามสิทธิ์ ทดสอบ catalog ว่าง เกมปิด และลิงก์ตรงที่ server ต้องปฏิเสธ
- UX2 ผูก AC03/08/15 ตรวจ keyboard, reduced motion, focus หลัง error, loading ที่ออกได้ และการแจ้ง reconnect ตาม [แผน UX](UI-UX-PLAN.md)
- ความปลอดภัย T01–T13 ผูก AC19 และ AC รายจุดตาม [Threat Model](../security/THREAT-MODEL.md) ประสิทธิภาพและการคืนทรัพยากรผูก AC16/18 ตาม [วิธีวัด](../testing/TEST-STRATEGY.md)
- ขอบเขตที่ตรวจได้จากเอกสารคือ 4 เป้าหมาย, 11 Must, 3 Later และ 20 AC การเปลี่ยนสัญญาต้องตรวจแถวที่อ้างถึงและ fixture ทุกครั้ง
