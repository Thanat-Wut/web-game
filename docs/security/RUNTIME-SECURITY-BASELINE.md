# R00-R • Runtime และความเข้ากันได้

ตรวจ 11 ธ.ค. 2026 · สถานะ SUPERVISOR_RECOMMENDED สำหรับ stack เท่านั้น ชุดทดลองมีสิทธิ์เฉพาะ POC ไม่มีการอัปเกรดระบบหรืออนุมัติ dependencies ผลิตภัณฑ์

## ชุดที่ใช้จริง

|ขอบเขต|หลักฐาน|ผลตัดสิน|
|---|---|---|
|เครื่องเดิม|Node 24.16.0, pnpm 11.25.0 จากคำสั่ง version|เก็บไว้ตามเดิม งดใช้คู่นี้ติดตั้งงานโครงการ|
|POC Windows x64|[Node 24.24.0 LTS](https://nodejs.org/en/blog/release/v24.24.0) สาย [24 Krypton ยังรองรับ](https://nodejs.org/en/about/previous-releases) กับ [pnpm 11.29.1](https://registry.npmjs.org/pnpm/11.29.1) ต้องการ Node ≥22.13|ตรวจเวอร์ชันจาก executable แยกใน .local/rr เรียก node กับ bin/pnpm.cjs โดยตรง กำหนด PATH เฉพาะ process ของคำสั่ง|
|Archive|ตรวจ ZIP และ node.exe กับ [SHASUMS256](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt) ตรงกัน Get-AuthenticodeSignature ของ executable ให้ Valid, OpenJS Foundation|ZIP SHA-256 `97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc` และ exe `48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e`|
|Package manager|ตรวจ SHA-512 tarball เทียบ dist.integrity ใน registry ที่อ้างข้างบนก่อนแตกไฟล์|เทียบสำเร็จ เป็นการตรวจ integrity จากต้นทางเดียว ยังไม่ได้ตรวจลายเซ็นอิสระของ pnpm|
|Lock ของ POC|[manifest](../../poc/colyseus/package.json) · [policy](../../poc/colyseus/pnpm-workspace.yaml) · [lockfile](../../poc/colyseus/pnpm-lock.yaml) · [ผลตรวจ](../evidence/R00-R-RESULTS.json)|ตรวจ 96 SHA-512 ไม่มี Git, file, link หรือ custom tarball ใน resolution คำสั่ง audit ก่อนติดตั้งและหลังติดตั้งไม่รายงานช่องโหว่ 87 ปกติ + 9 optional ติดตั้งได้ 91 packages ตาม platform|

## ประกาศที่ใช้ตัดสิน

[Node security release 9 ธ.ค. 2026](https://nodejs.org/en/blog/vulnerability/december-2026-security-releases) ระบุผลกระทบสาย 24.x และการแก้ใน 24.24.0 ระบุเฉพาะรหัสที่ประกาศครอบคลุมสายนี้ การอยู่ในสายที่ได้รับผลกระทบไม่พิสูจน์ว่า process ใดถูกโจมตี หรือใช้ API เสี่ยงทุกตัว

|ขอบเขตในประกาศ|CVE ในสาย 24.x|ผลต่อโครงการ|
|---|---|---|
|HTTP/2, memory และ session|CVE-2026-143941, CVE-2026-143884, CVE-2026-143936|ห้ามอาศัย proxy เป็นเหตุข้าม patch สำหรับ server ที่จะเปิดรับ traffic|
|TLS, การตรวจชื่อและสิทธิ์ certificate|CVE-2026-143942, CVE-2026-143943, CVE-2026-143937, CVE-2026-143938, CVE-2026-143940, CVE-2026-144276, CVE-2026-144277, CVE-2026-143947, CVE-2026-144283|เชื่อม DB, OIDC และ endpoint ภายนอกในอนาคตต้องทดสอบ TLS จริง POC ใช้ HTTP/WS เฉพาะ loopback|
|PEM, proxy, worker และ snapshot|CVE-2026-143948, CVE-2026-144275, CVE-2026-143949, CVE-2026-123873|ความเสี่ยงการค้าง เปิดเผยข้อมูล หรือข้ามข้อจำกัดบาง configuration ไม่ log การตั้งค่า proxy ตรวจใหม่ก่อนใช้ worker|

CVE-2026-143946 ระบุเฉพาะ 26.x จึงไม่ใช้เป็นเหตุปรับสาย 24.x สำหรับ pnpm ตรวจ GitHub repository advisory และช่วงเวอร์ชันของผู้เผยแพร่ ช่อง cve_id สำหรับสามรายการด้านล่างไม่มีค่าเมื่ออ่าน จึงอ้างด้วย GHSA โดยตรง

- [GHSA-vhr2-359g-qgjm](https://github.com/pnpm/pnpm/security/advisories/GHSA-vhr2-359g-qgjm) ระดับสูง ช่วง ≥11.5.3 และ <11.28.5 กระทบการตรวจ tarball จาก lockfile
- [GHSA-xwqh-w7q3-hm98](https://github.com/pnpm/pnpm/security/advisories/GHSA-xwqh-w7q3-hm98) ระดับกลาง ช่วง ≥11.0.9 และ <11.28.5 การนำไฟล์จาก symlink ใน Git dependency เข้ามา
- [GHSA-8phr-vrxr-cgqc](https://github.com/pnpm/pnpm/security/advisories/GHSA-8phr-vrxr-cgqc) ระดับกลาง แก้ใน 11.28.1 จำกัดการขยายไฟล์ ส่วน [GHSA-pr7v-3fmr-r8wp](https://github.com/pnpm/pnpm/security/advisories/GHSA-pr7v-3fmr-r8wp) กระทบ 12.25.0–12.25.1 เท่านั้นตามประกาศที่ตรวจ

## Dependency compatibility matrix

อ่าน engines และ peerDependencies ของเวอร์ชันระบุจาก npm และ [ตารางใบอนุญาตเดิม](../architecture/TECHNOLOGY-EVALUATION.md) เฉพาะแถว POC ได้ติดตั้งและทดสอบร่วมกันจริง การไม่มี engines เป็นเพียงการไม่ประกาศข้อจำกัด

|ชุดที่เสนอให้ pin|เหตุผลที่เข้าช่วง|หลักฐาน / ขอบเขต|
|---|---|---|
|[core 0.18.30](https://registry.npmjs.org/@colyseus/core/0.18.30), [ws-transport 0.18.5](https://registry.npmjs.org/@colyseus/ws-transport/0.18.5), [sdk 0.18.10](https://registry.npmjs.org/@colyseus/sdk/0.18.10), [schema 5.0.53](https://registry.npmjs.org/@colyseus/schema/5.0.53)|core และ transport ใช้ Node ≥22, ws ขอ core ^0.18.5, SDK ขอ core 0.18.x, schema อยู่ใน ^5.0.8|POC ผ่าน typed messages บน HTTP/WS ไม่ได้ทดสอบ binary schema delta หรือ umbrella package|
|[Vue 3.5.47](https://registry.npmjs.org/vue/3.5.47), [Vite 8.4.2](https://registry.npmjs.org/vite/8.4.2), [plugin-vue 6.1.1](https://registry.npmjs.org/@vitejs/plugin-vue/6.1.1)|Vite และ plugin ขอ Node ^20.19 หรือ ≥22.12 plugin รับ Vue ^3.2.25 และ Vite ^8|metadata เท่านั้น ทดสอบ build SFC จริงใน 01A|
|[TypeScript 6.0.3](https://registry.npmjs.org/typescript/6.0.3), vue-tsc 3.4.1, [Zod 4.6.7](https://registry.npmjs.org/zod/4.6.7)|schema รับ TS ≥5, core ระบุ peer Zod ^4.1.12, lint ที่เสนอรับ TS <6.1|metadata เท่านั้น ต้องลอง strict typecheck และ runtime validation|
|[Three.js 0.187.0](https://registry.npmjs.org/three/0.187.0)|ไม่มี engines ที่ยืนยัน GPU ได้|รอ R02 ทดสอบ WebGL และ asset บนเครื่องอ้างอิง|
|[PostgreSQL 18.7](https://www.postgresql.org/support/versioning/), [pg 8.23.1](https://registry.npmjs.org/pg/8.23.1)|driver ขอ Node ≥16 สาย PG 18 อยู่ใน support|รอทดสอบ handshake, สิทธิ์, migration และ CAS ไม่มีการสร้าง DB|
|[Vitest 5.1.2](https://registry.npmjs.org/vitest/5.1.2), [Playwright Test 1.66.0](https://registry.npmjs.org/@playwright/test/1.66.0)|Vitest รับ Node ^24 และ Vite ^8, Playwright ขอ Node ≥20|metadata เท่านั้น POC ใช้ node:test ยังไม่ได้ทดสอบ browser|

## นโยบายก่อนติดตั้งรอบใหม่

1. ตรวจ advisory และรุ่นที่ยังรองรับใหม่เมื่อทำ PR เปลี่ยนรุ่นหรือเริ่มรอบ ตรึง Node, packageManager และ direct dependencies เป็นเลข exact ห้ามใช้ latest แทนการอนุมัติ เลือกวิธีแยกระดับโครงการ ห้ามเปลี่ยน global
2. สร้าง lock-only ในขอบเขตที่อนุมัติ ปิด lifecycle scripts ตรวจแหล่งที่มา integrity, peer, license และ diff ทั้ง lockfile ก่อนติดตั้ง ใช้ [strictPeerDependencies และ minimumReleaseAge](https://pnpm.io/settings) ทดสอบรุ่นที่เผยแพร่อย่างน้อย 1,440 นาทีใน POC
3. รัน [pnpm audit](https://pnpm.io/cli/audit) ครบ dependency รวม dev ก่อนและหลัง install หาก advisory service ล้มเหลวให้ถือว่ายังตรวจไม่ครบ กรณีพบความเสี่ยงให้ตรวจ reachability และ remediation ก่อนรับ ห้ามใช้ auto-fix ที่เปลี่ยนรุ่นโดยไม่มี review
4. หลัง review จึงใช้ frozen lockfile ทั้งเครื่องและ CI ห้ามแก้ไขอัตโนมัติ ถ้า build จำเป็นต้องรัน script ให้เสนอ allowlist รายแพ็กเกจที่ตรวจแล้ว แยก lock ของ POC ออกจาก root เสมอ ผล audit ศูนย์ไม่ใช่การรับรองว่าไม่มีช่องโหว่
