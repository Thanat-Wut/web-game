# สัญญา Game Module และกติกาที่ทดสอบซ้ำได้

R00-D · 11 ธ.ค. 2026 · **PROPOSED v1** · D03/D04/D06/D07 ใน [Decision Register](../planning/DECISION-REGISTER.md) รอ Owner เลือกเกมและรับรองค่าทดลองทั้งหมด เกมแรกเสนอ R04 เกมที่สอง R05 ส่วน R01 แสดงรายการและทดสอบห้องเท่านั้น ตัวอย่างด้านล่างเป็นข้อกำหนดสำหรับทดสอบในอนาคต ยังไม่มีเกมหรือ SDK ให้รัน

## 1. การลงทะเบียนและขอบเขต

Platform ใช้ registry ที่ตรวจตอน build โดยจับคู่ `(gameId, version, protocolVersion)` กับ manifest, schema ของ config/input/view/standing และ factory ฝั่ง server กับ client แยก entrypoint โหลดเฉพาะ module ที่ติดตั้งและผ่าน review ห้าม resolve import จาก string หรือ URL ที่ผู้เล่นส่งมา ถ้า ID ซ้ำ ขาด adapter ที่ต้องใช้ หรือ schema ไม่ตรง ให้ปิดเกมนั้นพร้อมเหตุผลใน catalog ก่อนรับ match รายการใน catalog มี availability แยกจาก manifest เพื่อให้เปิด lobby ทดสอบได้ก่อนเกมพร้อม

| GameManifestV1 | เกม A | เกม B |
|---|---|---|
| gameId, title | `bomb-tag`, Bomb Tag | `obstacle-race`, Obstacle Race |
| version, protocolVersion, mode | `0.1.0`, 1, `realtime` | `0.1.0`, 1, `realtime` |
| minPlayers, maxPlayers | 2, 8 | 2, 8 |
| supportedAvatarRigIds | [`humanoid-v1`] | [`humanoid-v1`] |
| requiredAnimationIds | idle, walk, run | idle, walk, run, jump, land |
| config ที่ยอมรับทั้ง object | `{"arenaId":"court-1"}` | `{"trackId":"straight-1"}` |

ค่า version ระบุกติกาสมมุติชุดเดียวสำหรับ fixtures ไม่มี release จริง ฟิลด์รายชื่อเป็น array ของ ID ไม่ซ้ำ Manifest ไม่รับ key เพิ่ม จำนวนผู้เล่นเป็นจำนวนเต็มเรียงจากน้อยไปมาก ตัวเลือก mode แบบ turn-based สงวนไว้และปฏิเสธใน v1 การแก้กฎให้สร้าง gameVersion ใหม่และตรึงรอบเดิมจนจบ การแก้รูปแบบข้อความแบบเข้ากันไม่ได้ต้องเพิ่ม protocolVersion และ fixture ทดสอบการปฏิเสธ

เจ้าของห้องฝั่ง server ดูแล membership, สิทธิ์, เวลา, การโหลด, การจบรอบและการส่งผลตาม [Realtime Protocol](REALTIME-PROTOCOL.md) ตัวเกมอ่าน roster แบบ immutable ที่มีเพียง `{playerId, character: CharacterSnapshotV1}` ตาม [Character Contract](CHARACTER-CONTRACT.md) ลำดับ array ตอนตรึงเป็น slot 0 ถึง N−1 เรียงตามลำดับเข้าห้อง คง slot เดิมแม้ออกกลางเกม Character ไม่เก็บความเร็ว hitbox หรืออันดับ ห้ามเกมเรียกฐานข้อมูล บริการบัญชี หรือ internals ของเกมอื่น ทั้งสองเกมใช้ renderer เดียวตาม [Asset Standard](CHARACTER-ASSET-STANDARD.md)

## 2. SDK ที่เล็กพอสำหรับสองเกม

ชื่อในตารางเป็น logical signature ไม่ใช่ API ของ framework ให้ C = config, I = intent, S = private state ของหนึ่ง match, V = public view ตามผู้รับ, R = ข้อสรุปของเกม การคืน `Result<T>` หมายถึงสำเร็จพร้อมค่า T หรือปฏิเสธพร้อมรหัสที่กำหนด ไม่มี partial mutation

| Server adapter | ผู้เรียกและผลที่ต้องได้ |
|---|---|
| `validateConfig(unknown) → Result<C>` | registry ตรวจ server preset กับ schema ก่อนสร้าง match ถ้าผิดส่ง CONFIG_INVALID และห้องยัง OPEN |
| `createMatch(context, C) → S` | เรียกครั้งเดียวต่อ matchId เมื่อ roster ตรึงแล้ว context มี matchId, manifest, roster, dtMs=50 และฟังก์ชันสุ่มจำนวนเต็มใน [0,n) ของ server เท่านั้น เริ่ม tick 0 ไม่เดินเวลาช่วง LOADING |
| `onPlayerInput(S, playerId, I) → Result<void>` | หลัง platform ตรวจซองและตัวผู้ส่ง เก็บ intent ล่าสุดในช่องของผู้เล่น ไม่ขยับตำแหน่งทันที ปฏิเสธ INVALID_INPUT หรือ PLAYER_INACTIVE |
| `onDisconnect(S, playerId, reason)` และ `onReconnect(S, playerId)` | reason เป็น drop, leave หรือ expired เรียกตาม transition ที่เกิดจริงเท่านั้น ล้าง intent ที่ค้าง การกลับมาไม่คืนสถานะที่จบแล้ว |
| `tick(S, tick) → void` | เรียก 1 ครั้งต่อ tick ตามลำดับ ใช้ input ที่ผ่านการตรวจ ณ ขอบ tick ห้ามตั้ง timer เองหรือใช้เวลาฝั่ง client |
| `getSnapshotForPlayer(S, playerId) → V` | คืนสำเนาจาก allowlist ข้างล่าง ห้ามส่ง S, RNG หรือข้อมูลส่วนตัว แม้สองเกมแรกให้ทุกคนเห็นตำแหน่งเหมือนกัน |
| `getResult(S) → R หรือ null` | หลังทุก tick อ่านซ้ำได้ null เมื่อยังเล่นอยู่ มิฉะนั้นคืน outcome, reason, standings ให้ platform ตรวจเทียบ roster และ finalize ครั้งเดียว |
| `dispose(S)` | หลัง finalize หรือ abort ปลดทรัพยากรได้แม้สร้างไม่ครบ เรียกซ้ำได้ ไม่มี callback ที่เปลี่ยนผลภายหลัง |

Client ใช้ `preload(context, signal) → Promise<Result<Assets>>` โดย context มี manifest, config, roster, localPlayerId และตัวโหลดจาก trusted catalog เท่านั้น จากนั้น `mount(container, Assets)` ก่อนแจ้ง loaded ใช้ `applySnapshot(V, tick)` แทนข้อมูลตาม tick, `handleInput(keys) → I` ให้ shell ส่ง และ `render(frameTime)` เพื่อวาดภาพ Shell เป็นเจ้าของรอบวาดและ transport การออก เปลี่ยนเกม หรือโหลดเสียต้องยกเลิกงานผ่าน signal และเรียก `unmount()` ที่ปลด input, scene และสิทธิ์ใช้ cache ของตนซ้ำได้ ทิ้ง callback ของ matchId เก่า Critical asset ขาดให้แจ้งโหลดล้มเหลว ส่วน cosmetic ที่มี fallback รับรองให้รายงาน degraded และคง snapshot เดิม

ถ้า adapter ฝั่ง server โยน exception, คืนผลตกหล่น/ซ้ำ/นอก roster หรือ view ผิด schema ให้หยุด match และออกผล aborted ด้วย MODULE_ERROR เก็บเฉพาะรหัสกับ correlation ใน log และ dispose ในทุกทางออก หาก client เสียระหว่าง RUNNING ให้หยุดรับ input แล้วเข้าสู่การกู้คืนของ platform โดยเวลาเกมเดินต่อ ไม่มีสิทธิ์ขอยกเลิกผลเกมจาก client

## 3. กฎเวลาและการเคลื่อนที่ร่วมของสองต้นแบบ

- หน่วยคำนวณเป็นมิลลิเมตรจำนวนเต็ม จุดอ้างอิงที่พื้น +Y ขึ้น +Z ไปข้างหน้า renderer หาร 1,000 เพื่อแปลงเป็นเมตร ความสูง/เครื่องแต่งกายไม่มีผลต่อการชน
- ปุ่ม WASD หรือลูกศรให้แกน X และ Z เป็น −1, 0 หรือ 1 กดสวนกันได้ 0 ปุ่ม Space ส่ง jump เฉพาะจังหวะกดสำหรับเกม B เท่านั้น เกม A ต้องส่ง false เคลื่อนตรง 250 มม./tick เคลื่อนทแยง 176 มม./แกน/tick ตามเครื่องหมาย ไม่สะสมระยะตามจำนวนข้อความ ไม่มีการดันกัน
- Server รับเหตุการณ์สมาชิกตามลำดับจากห้องก่อนขยับใน tick นั้น จากนั้นคำนวณ movement ทุกคนจากสถานะก่อนหน้าเดียวกัน จึงค่อยตรวจเหตุการณ์เกมและจบรอบ เมื่อหลุดให้แกนหยุดทันทีและล้าง jump เมื่อหมดสิทธิ์หรือออกเองให้ตัดสิทธิ์ตามเกมก่อนคิดผลของ tick นั้น ผู้หมดสิทธิ์หลายรายใน tick เดียวกันตัดพร้อมกัน

## 4. เกม A · Bomb Tag

ผู้เล่นไล่แตะกันเพื่อส่งสัญลักษณ์จับเวลา คนที่ถืออยู่เมื่อหมดเวลารอบย่อยออกจากการแข่ง คงภาพเป็นสัญลักษณ์บนหัวและนาฬิกาบน HUD มีข้อความบอกผู้ถือและสถานะพักส่งต่อ

1. สนามราบ บังคับศูนย์กลางตัวผู้เล่นใน X,Z ระหว่าง −9,500 ถึง 9,500 ทั้งสองข้าง จุดเกิดตาม slot เป็นคู่ (X,Z) หน่วยเมตรเรียง `(-6,-6), (6,6), (-6,6), (6,-6), (0,-6), (0,6), (-6,0), (6,0)` เลือกผู้ถือจาก slot ที่ยังเล่นด้วย RNG server หนึ่งครั้งที่ tick 0
2. รอบย่อยเริ่มที่ฐาน b=0 หรือ tick ที่จบรอบย่อยก่อนหน้า ตั้ง deadline ที่ b+300 และอนุญาตสัมผัสครั้งแรกที่ b+20 (ก่อนถึงจุดนี้เป็นช่วงคุ้มกัน) เมื่อเริ่มรอบย่อยใหม่ ย้ายผู้ที่เหลือไปจุดเกิดเดิม ล้าง intent และสุ่มผู้ถือใหม่ตามลำดับ slot ที่เหลือ
3. ณ tick t หลังขยับ ถ้า t ถึง deadline ให้ตัดผู้ถือทันที **ก่อน** ตรวจสัมผัส มิฉะนั้นเมื่อถึงเวลาส่งต่อและผู้ถือเชื่อมต่ออยู่ ให้หาคนอื่นที่ยังอยู่ในการแข่งและระยะกำลังสองบน XZ ≤ 1,000,000 มม.² เลือกระยะต่ำสุด ถ้าเท่ากันเลือก slot ต่ำสุด ส่งได้หนึ่งครั้งต่อ tick เปิดส่งครั้งถัดไปที่ t+10 และคง deadline เดิม
4. ผู้หลุดยังถูกแตะและถูกตัดได้แต่ส่งต่อเองไม่ได้ เมื่อออกเองหรือหมด grace ให้ลงสถานะ forfeited เฉพาะผู้ที่ยัง active ตรึง status และ outTick หลัง eliminated หรือ forfeited ตลอดเกม หากเป็นผู้ถือและยังเหลืออย่างน้อยสองคน ให้คนที่ยังเล่น slot ต่ำสุดรับต่อโดยคง deadline และห้ามส่งจนถึงอย่างน้อย t+10 หากตรง deadline ให้จบรอบย่อยด้วยการออกของผู้ถือเพียงคนเดียวและเริ่มรอบใหม่ ห้ามตัดคนรับต่อซ้ำ
5. ตรวจจำนวนที่เหลือหลังตัดสิทธิ์และหลังตัดตาม deadline ศูนย์คนให้ aborted/NO_CONTEST หนึ่งคนให้ completed/LAST_PLAYER แม้กำลังอยู่ใน grace ณ ขณะนั้น เมื่อ t=1,800 ให้คิด deadline ที่ตรงกันก่อน แล้วหากยังเหลือหลายคนให้ completed/TIME_LIMIT และครองที่หนึ่งร่วมกัน ไม่เริ่มรอบย่อยใหม่หลังจบเกม

View A มี `holderId, deadlineTick, nextTagTick, players[]` โดยแถวเป็น `{playerId,x,z,connected,status,outTick}` สถานะ active/eliminated/forfeited ใช้ null เมื่อยังไม่มี outTick หรือตอนจบไม่มีผู้ถือ Standing A มี `{playerId,status,outTick,rank}` เรียงผู้เหลือก่อน แล้วตาม outTick จากมากไปน้อย ผู้ถูกตัด tick เดียวกันได้อันดับร่วม (rank = 1 + จำนวนที่ดีกว่า) ใช้ slot เรียงเพื่อแสดงผลเท่านั้น

## 5. เกม B · Obstacle Race

แข่งข้ามช่องว่างตามทางตรง +Z จำนวนสามช่วงแล้วเข้าเส้นชัย HUD แสดง checkpoint ล่าสุด เวลาที่เหลือ และสถานะเข้าเส้นชัย

1. เริ่มที่ `x=(2×slot−(N−1))×500, y=z=0` พื้นสนามจาก z=0 ถึง 80,000 และ |x| ≤ 4,000 ห้ามวิ่งถอยหลังเลย z=0 พื้นหายเต็มความกว้างในช่วง z แบบรวมต้นไม่รวมปลาย [10,000,12,000), [30,000,32,000), [50,000,52,000) เคลื่อนแนวนอนได้เท่ากันในอากาศ
2. ถ้าอยู่บนพื้นและรับ jump ให้ตั้ง vy=400 มม./tick ก่อนขยับ ใช้ y ใหม่ = y เดิม + vy แล้วลด vy ลง 40 ต่อ tick ขณะลอย ลงบนพื้นเมื่อ y ≤ 0 และมีพื้น ให้ y=vy=0 และ grounded=true หาก y ≤ 0 เหนือช่องว่างหรือออกนอกขอบ X ไม่ว่าความสูงใด ให้กลับจุดเกิด X เดิมและ z ของ checkpoint ล่าสุดทันที (เริ่มที่ 0) ล้าง vy และ input ไม่มีคะแนนเพิ่มใน tick ที่ตก แรงโน้มถ่วงยังทำงานเมื่อหลุด
3. หลังตรวจการตก ตรวจการข้ามระนาบ `zเดิม < เป้าหมาย ≤ zใหม่` ตามลำดับ 20,000 → 40,000 → 60,000 → 80,000 โดยรับได้เพียงเป้าหมายถัดไปต่อ tick ผ่านกลางอากาศได้ ถ้าข้ามเส้นสุดท้ายหลังครบสามจุด ให้ตรึง finishTick และหยุดเคลื่อนที่ เวลาแสดงผล = finishTick × 50 มิลลิวินาที
4. หลุดแล้วหยุดเคลื่อนแนวนอน กลับภายใน grace เล่นต่อจาก state จริง ผู้ที่ยังวิ่งแล้วออกหรือหมด grace ได้ DNF ผู้เข้าเส้นชัยแล้วคงผลเดิม ปิดรอบเมื่อไม่มีคนวิ่งหรือหลังตรวจเส้นชัย tick 2,400 ให้ผู้ที่เหลือ DNF ไม่มีคนเข้าเส้นชัยให้ aborted/NO_FINISHER มิฉะนั้น completed/ALL_RESOLVED หรือ TIME_LIMIT ถ้าต้องตัดคนด้วยเวลา

View B มี `limitTick, players[]` แต่ละแถวมี `{playerId,x,y,z,vy,grounded,connected,checkpoint,status,finishTick}` ใช้ checkpoint 0–3, สถานะ racing/finished/dnf, finishTick เป็น null จนกว่าจะเข้าเส้นชัย Standing B มี `{playerId,status,finishTick,rank}` เวลา tick น้อยกว่าดีกว่า เสมอ tick เดียวกันให้อันดับร่วมแบบเดียวกับเกม A ไม่มี tie-break จากเวลาที่ packet ถึง server ผู้ได้ DNF มี rank=null เรียงหลังผู้จบ

## 6. ชุดกรณีตรวจข้อเสนอ

ให้ A/B/C เป็นผู้เล่น slot 0/1/2 ใน fixture เท่านั้น ใช้เวลาเสมือนและกำหนด RNG ให้คืน index 0 แทนการพึ่ง seed ของระบบจริง เก็บลำดับ intent + membership ต่อ tick แล้วเล่นซ้ำสองครั้ง เปรียบเทียบ view และผลก่อนใส่ timestamp

| กรณี | เงื่อนไขทดสอบ | ผลคาดหวัง |
|---|---|---|
| BT1 | A ถือที่ (0,0) B/C ห่าง 1,000 มม. คนละข้าง ทุกคนอยู่นิ่ง tick 19,20,29,30 | ผู้ถือ A,B,B,A ตามลำดับ deadline=300 คงเดิม |
| BT2 | เหลือ A/B ผู้ถือ A แตะ B ครั้งแรก tick 300 | A ออก B ที่หนึ่ง ไม่ส่งต่อก่อนตัด |
| BT3 | A ถือ ออกเอง tick 300 เหลือ B/C | ตัด A คนเดียว ฐานใหม่ 300 ผู้ถือ B deadline=600 เริ่มแตะที่ 320 |
| BT4 | เริ่ม 8 คน ไม่ขยับและไม่หลุด | ตัด 6 รายที่ tick 300 ถึง 1,800 อีก 2 รายอันดับ 1 ร่วม ผู้ถูกตัดล่าสุดอันดับ 3 |
| BT5 | เริ่ม 4 คน A ถูกตัด tick 300, B ถูกตัด 600 แล้ว A ออก 610 | A ยัง eliminated ที่ 300 อันดับต่ำกว่า B ไม่มีการตัดซ้ำ |
| OR1 | บนพื้น z=9,750 วิ่งตรงหนึ่ง tick โดยไม่กระโดด เทียบกับกด jump | กรณีแรกกลับ z=0 กรณีหลัง y=400 ที่ z=10,000 และลงพื้น tick ที่ 21 ของการกระโดดที่ z=15,000 |
| OR2 | checkpoint=1 ข้าม z=60,000 ใน fixture ที่ข้ามจุด 2 ไปแล้ว แล้วส่ง finish จาก client | checkpoint คง 1 ปฏิเสธข้อความ ไม่มี finishTick |
| OR3 | A/B ครบ 3 จุด วิ่งจาก z=79,750 ใน tick 2,400 ส่วน C ยังวิ่งไม่ถึง | A/B ที่ 1 ร่วม เวลา 120,000 ms ส่วน C ได้ DNF ถ้าทุกคนตกค้างให้ NO_FINISHER |
| SDK1 | A ใช้ characterId `8a8280cb-9b4d-4b35-a19c-e4b303fb2c8a` ที่ย้ายใน R02 จาก catalog-1 revision 1 เป็น catalog-2 revision 2 เข้าเกม A แล้ว B โดยไม่แก้ appearance | ตรวจค่า snapshot ทุกฟิลด์เท่ากันทั้งสองเกมรวม catalog-2 และ revision 2 ไม่มี holderId หรือ checkpoint ในข้อมูล Character |
| SDK2 | แก้ revision 2 → 3 ระหว่างเล่น ทดสอบโหลดเสียและ unmount ซ้ำ สลับเกมหลังจบ | รอบเดิมคง revision 2 รอบใหม่ยืนยัน revision 3 อีกครั้ง ไม่มี callback เก่าเปลี่ยน state และจำนวน resource ที่ถือคืนสู่ baseline |

ก่อน GO รายเกมให้ทบทวนความสนุก ความยุติธรรมเมื่อเครือข่ายช้า และตัวเลขเวลาจาก playtest แยกจากการตรวจความถูกต้องของผล AC07–AC16 และการคืนทรัพยากร AC18
