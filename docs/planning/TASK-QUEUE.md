# R00 • คิวตาม dependency

งาน P0 ต้องครบก่อนปิดรอบ เริ่มงานพร้อมกันได้เมื่อไม่มีผู้เขียนทับไฟล์เดียวกัน ทุกเส้นทางอ้างจาก docs/ งานทั้งหมดเป็นเอกสาร

|ID|Priority|ต้องใช้|เจ้าของและขอบเขตไฟล์|ผลที่ตรวจได้|สถานะ|
|---|---|---|---|---|---|
|A|P0|คำสั่ง Owner|Lead · planning/*|baseline, คิว, checkpoint และ register|DONE|
|B|P0|A|Research · architecture/TECHNOLOGY-EVALUATION.md|เทียบ stack พร้อมหลักฐานและต้นทุน|DONE|
|C|P0|A|Avatar · architecture/CHARACTER-*.md|schema, ตัวอย่างและ asset gates|DONE|
|D|P0|A|Realtime · architecture/REALTIME-PROTOCOL.md และ GAME-MODULE-SPEC.md|วงจรห้อง การกู้คืนและเกมสองแบบ|DONE|
|E|P0|A|Lead · product/*, architecture/SYSTEM-ARCHITECTURE.md และ DATA-MODEL.md|flow, ownership, data, integration|DONE|
|F|P0|E + ร่าง B/C/D|Lead · security/*, testing/*, product/REQUIREMENTS-TRACEABILITY.md|ภัยคุกคามและวิธีพิสูจน์แต่ละ FR/AC|DONE|
|G|P0|B–F|Lead · planning/*|roadmap, task packets และ gate R01|DONE|
|H|P1|B–F, รวมผลเมื่อ G เสร็จ|Reviewer อ่านอย่างเดียว, Lead รวมผล|ค้นหาความขัดแย้งและทบทวนความซับซ้อน|DONE|
|I|P0|G และผล review ที่มี|Lead · evidence/*, reports/* และ planning/*|ตรวจส่งมอบและจุดกู้คืนสุดท้าย|DONE|
