# R00 • หลักฐานตรวจเอกสารและข้อค้นพบ

11 ธ.ค. 2026 · R00-I · ขอบเขตเฉพาะเอกสาร ผลิตภัณฑ์ทุก AC เป็น NOT_RUN ไม่มีการติดตั้ง package สร้าง DB เปิดเว็บหรือทดสอบเกม

## การสำรวจที่ทำจริง

|วิธีตรวจ|ผลและขอบเขต|
|---|---|
|`Get-ChildItem -Force -Recurse`, `Get-Content -Encoding UTF8`, `Get-FileHash .\AGENTS.md`|เริ่มที่ AGENTS.md ไฟล์เดียว ตรวจ hash เดิมหลังสร้าง docs ดูผลเครื่องและ SHA-256 ที่ [baseline](../planning/PROJECT-STATUS.md)|
|`git status --short --branch` และ `git rev-parse --verify HEAD`|ทั้งสองแจ้ง not a git repository ไม่มี branch, HEAD หรือข้อมูล staging จึงตรวจ diff ไม่ได้ ใช้รายการไฟล์กับ hash แทน|
|`Get-Command`, `Get-CimInstance`, FileVersionInfo และ `--version`|ตรวจ executable และเวอร์ชันในเครื่องเท่านั้น ไม่ได้ยืนยัน DB daemon, build, การ์ดจอที่ใช้หรือความเร็ว|
|อ่านคู่มือทางการ, metadata registry, advisory และ source archive แบบ stream|แหล่งข้อมูลอ้างข้างข้อสรุปใน [Technology](../architecture/TECHNOLOGY-EVALUATION.md) และ [Protocol §1](../architecture/REALTIME-PROTOCOL.md) ไม่ได้ติดตั้งหรือประเมินช่องโหว่ของ dependency graph จริง|
|Python 3.14 อ่าน Markdown ผ่าน stdin|รอบก่อนรวมรายงาน 20 ไฟล์ ลิงก์ภายใน 95 จุด ตาราง 38 ชุด JSON 2 ตัวอย่าง exit 0 ตรวจซ้ำชุดส่งมอบด้วยรายการด้านล่าง|

**ตรวจ URL** แยก https URL แบบไม่ซ้ำจาก Markdown ใช้ urllib HEAD หากไม่สำเร็จจึง GET ภายใต้ timeout รอบแรก 88/91 ตอบรับ รอบรวมเอกสารเพิ่มเครื่องมือ lint 96/100 ตอบรับโดยตรง อีก 4 เปิดผ่าน web สำเร็จ ได้แก่ Khronos glTF 2.0 และหัวข้อ materials กับ W3C Resource Timing ที่เครื่องได้ 403 และ GitHub language-tools v3.4.1 บรรทัด 81 ที่ได้ 429 ตรวจซ้ำ source ตรง พบการ resolve typescript/lib/tsc จริง การเปิด URL ยืนยันการเข้าถึงในวันตรวจ ไม่พิสูจน์ว่าเวอร์ชันทำงานร่วมกันครบ

## Review แยกผู้เขียน

ผู้ตรวจอ่านสถาปัตยกรรม สัญญา ความปลอดภัย และแผนทดสอบโดยไม่แก้ไฟล์ Lead แก้ข้อค้นพบด้านล่างแล้วตรวจข้อความและเลขตัวอย่างซ้ำ ไม่มีการอ้างว่าผู้ตรวจรับรอง implementation หรือให้ GO

|ประเด็นจาก review|การตัดสินใจในร่างและหลักฐานที่ยังต้องทำ|
|---|---|
|สูง · ผูก socket แล้วไม่ sync อาจได้เวลาใหม่เรื่อย ๆ|คง deadline เดิมจนยืนยัน sync สำเร็จ คืนที่นั่งใหม่เมื่อ sync ล้มเหลว ปฏิเสธ host/ready ก่อน sync ตรวจ RT7|
|สูง · ผลล้างใน 10 วินาทีแต่กลับได้ 30 วินาที|ยอมรับว่าผลเก่าอาจหมดอายุ แจ้งผู้กลับมาว่าไม่มีผลให้ดู ส่งเฉพาะ phase ปัจจุบัน AC08|
|สูง · ปฏิเสธ GET ที่ไม่มี Origin จะโหลด session ไม่ได้|แยก private GET จาก mutation ตรวจ Host/session และ Origin เมื่อมี แยก OAuth callback ตรวจ AC19|
|สูง · malformed/replay อาจข้าม throttle ราย action|วัดจำนวนและ bytes ก่อน decode จำกัด error และปิดผู้ทำผิดซ้ำ ตรวจ RT8 คู่กับห้องปกติ|
|กลาง · 8 คน IP เดียวลองใหม่ 9 ครั้งถึง 27.5 วินาที รวม 72 ครั้งก่อน jitter|ขยับข้อเสนอ resume จาก 50 เป็น 100/IP/นาที พร้อมจำกัด 10/account และเคารพ Retry-After ทดสอบ RT7 และวัดจริงก่อนใช้งาน|
|กลาง · ออกจากเกมหลังตกรอบอาจเลื่อนอันดับ|ตรึง status และ outTick ที่สิ้นสิทธิ์ครั้งแรก เพิ่ม BT5 ใน [เกม](../architecture/GAME-MODULE-SPEC.md)|
|กลาง · ส่ง input ตาม FPS หรือเฉพาะเมื่อเปลี่ยนอาจโดน throttle หรือหยุดเอง|ส่งทุก 50 ms ระหว่างเล่น เก็บ jump เป็นขอบการกดและล้างเมื่อเสีย focus ตรวจ RT8|
|เวลาโหลดแปดตัวอาจเกินงบ|stress case ส่งข้อมูล 40 MB ใน 20 วินาทีต้องการ 16 Mbit/s ก่อนรวมฉากและ decode เพิ่ม profile ใน [วิธีวัด](../testing/TEST-STRATEGY.md)|

**ทบทวนความจำเป็น** เสนอคงเพียงหนึ่ง server process, หนึ่ง transport, ชุดข้อมูลตัวละครร่วม, หนึ่ง rig และสองเกมที่ใช้ adapter เดียว แยกชั้น renderer และกฎชน ไม่เพิ่ม shared physics engine, event bus, cache ภายนอก, ตาราง tick หรือระบบรางวัล จุดทบทวนใหม่คือผลวัดแปดคนไม่ผ่านหรือเกมที่สองต้องใช้ข้อมูลนอก contract ให้แสดงหลักฐานก่อนขยาย

## ตรวจซ้ำแบบอ่านอย่างเดียว

ใช้เฉพาะ snapshot ส่งมอบ R00 ก่อนมี .git หรือไฟล์อื่น จากราก game-web ใน PowerShell อ่านบล็อก Python ด้านล่างเข้า stdin ด้วยคำสั่งนี้ ไม่มีการสร้างสคริปต์บนดิสก์ หากเพิ่มไฟล์ในรอบอื่นให้ตรวจเทียบ baseline ของรอบนั้นแทน

```powershell
$doc = Get-Content -Raw -Encoding UTF8 .\docs\evidence\R00-VERIFICATION.md
$check = [regex]::Match($doc, '(?ms)^\x60{3}python\r?\n(.*?)^\x60{3}').Groups[1].Value
if (-not $check) { throw 'Missing verification block' }
$check | python -X utf8 -
```

```python
from pathlib import Path
from collections import Counter
import re, json, hashlib, uuid, unicodedata
base=Path('AGENTS.md')
assert hashlib.sha256(base.read_bytes()).hexdigest()=='6e72a5a80df28e65edf7a860e75a5bdfec9148796f6d72798e1638b14cb7633b'
required='PROJECT-STATUS DECISION-REGISTER REQUIREMENTS REQUIREMENTS-TRACEABILITY TECHNOLOGY-EVALUATION SYSTEM-ARCHITECTURE CHARACTER-CONTRACT CHARACTER-ASSET-STANDARD GAME-MODULE-SPEC REALTIME-PROTOCOL DATA-MODEL UI-UX-PLAN THREAT-MODEL TEST-STRATEGY ACCEPTANCE-MATRIX DEVELOPMENT-ROADMAP R01-PLAN AGENT-TASK-MATRIX SESSION-CHECKPOINT R00-SUPERVISOR-REPORT TASK-QUEUE R00-VERIFICATION'.split()
files=sorted(Path('docs').rglob('*.md'))
assert Counter(f.stem for f in files)==Counter(required),set(required)^{f.stem for f in files}
assert all(f==base or f in files for f in Path('.').rglob('*') if f.is_file())
d={f.stem:f.read_text(encoding='utf-8') for f in files}
refs=0
urls=set()
samples={}
tables=0
for f in files:
 s=d[f.stem]
 assert s.startswith('# ') and '\ufffd' not in s and '\x00' not in s,f
 assert len(re.findall(r'^\x60{3}',s,re.M))%2==0,f
 for j in re.findall(r'\x60{3}json\n(.*?)\n\x60{3}',s,re.S):samples[f.stem]=json.loads(j)
 body=re.sub(r'^\x60{3}.*?^\x60{3}','',s,flags=re.M|re.S)
 for url in re.findall(r'\]\(([^)]+)\)',body):
  if url.startswith('https://'):urls.add(url)
  else:
   p=(f.parent/url.split('#')[0]).resolve()
   assert p.is_file() and p.is_relative_to(Path.cwd()),(f,url)
   refs+=1
 count=0
 for i,line in enumerate(body.splitlines(),1):
  if not line.startswith('|'):
   count=0
   continue
  n=line.count('|')
  if not count:count=n;tables+=1
  assert n==count and line.endswith('|'),(f,i,line)
def ids(k,prefix,n):
 found=re.findall(r'^\|\s*('+prefix+r'\d{2})\s*\|',d[k],re.M)
 assert Counter(found)==Counter(prefix+str(i).zfill(2) for i in range(1,n+1)),(k,found)
ids('REQUIREMENTS','FR-',14)
ids('REQUIREMENTS-TRACEABILITY','FR-',14)
ids('REQUIREMENTS-TRACEABILITY','V',4)
ids('ACCEPTANCE-MATRIX','AC',20)
ids('DECISION-REGISTER','D',10)
ids('DECISION-REGISTER','P',5)
assert set(re.findall(r'AC\d{2}',d['REQUIREMENTS-TRACEABILITY']))=={f'AC{i:02d}' for i in range(1,21)}
assert len(re.findall(r'^\|T\d\d [HM]\|',d['THREAT-MODEL'],re.M))==13
for key in ['R01-PLAN','AGENT-TASK-MATRIX']:
 assert set(re.findall(r'01[A-I]',d[key]))=={'01'+c for c in 'ABCDEFGHI'}
c=samples['CHARACTER-CONTRACT']
assert set(c)==set('schemaVersion characterId revision displayName appearance assetCatalogVersion'.split())
assert c['revision']==c['schemaVersion']==1 and c['assetCatalogVersion']=='catalog-1'
assert uuid.UUID(c['characterId']).version==4 and unicodedata.is_normalized('NFC',c['displayName'])
assert len(c['appearance'])==7 and c['appearance']['outfit']['topId']=='top-teal'
g=samples['REALTIME-PROTOCOL']
assert g['protocolVersion']==1 and g['seq']==42 and set(g['payload'])=={'moveX','moveZ','jump'}
assert all(uuid.UUID(g[k]).version==4 for k in ('requestId','matchId'))
assert 'catalog-2' in d['GAME-MODULE-SPEC'] and c['characterId'] in d['GAME-MODULE-SPEC']
assert sum(400-40*t for t in range(21))==0 and 9750+21*250==15000
assert 8-1800//300==2 and 8*5000000*8/20==16000000
print('docs',len(files),'local links',refs,'external unique',len(urls),'tables',tables,'JSON',len(samples))
print('PASS baseline, inventory, markdown structure, V/FR/AC/D/P/T, R01 task IDs, fixture checks and arithmetic')
```

ผลรันชุดส่งมอบจาก PowerShell ที่อ่านบล็อกข้างต้นเมื่อ 11:23 น. ได้ exit 0 และรายงาน docs 22, local links 126, external unique 100, tables 41, JSON 2 รวมทั้ง PASS สำหรับ hash, inventory, ชุด ID และตัวอย่าง

เกณฑ์ผ่านคือ exit 0 ชุดไฟล์ 22 ฉบับรวมหลักฐานนี้ ลิงก์ภายในชี้ไปยังไฟล์ที่มีอยู่ และตรวจชุด ID กับตัวอย่างได้ครบ การตรวจตารางนับจำนวนช่อง ไม่ได้ render Markdown ทุกโปรแกรม หรือพิสูจน์ schema และการทำงานของระบบจริง
