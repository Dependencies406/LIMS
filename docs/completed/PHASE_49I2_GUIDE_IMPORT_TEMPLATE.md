# คู่มือ Phase 49I2 — นำเข้าเทมเพลต "Force ISO 7500-1" เข้า LIMS ด้วยสคริปต์

คู่มือนี้ใช้สคริปต์ `scripts/importRecorderTemplate.ts` สร้างเทมเพลต "Force ISO 7500-1" ใน LIMS
แทนการพิมพ์เองตามคู่มือ 49I โดยเทมเพลตที่ได้จะเป็น **ฉบับร่าง (draft)** ผูกกับประเภทเครื่องมือ
**Universal Testing Machine** และเป็นเอกสารแบบเดียวกับที่ปุ่ม **New template → Create** ในหน้า
Recorder Templates สร้าง (การทดสอบ `phase49i2ImportTemplate.test.ts` ยืนยันว่าตรงกันทุกช่อง)

สิ่งที่สคริปต์ **ไม่ทำ** เด็ดขาด:

- ไม่ Publish
- ไม่แก้หรือเขียนทับเทมเพลตที่มีอยู่ ถ้ามีเทมเพลตชื่อเดียวกันอยู่แล้ว (ไม่ว่าสถานะใด) สคริปต์จะหยุด
- ไม่เขียนข้อมูลใดๆ เลย ถ้าไม่ได้ใส่ `--apply` ท้ายคำสั่ง
- เขียนเพิ่มเพียง **1 เอกสาร** ใน `recorderTemplates` เท่านั้น ไม่แตะส่วนอื่นของฐานข้อมูล

---

## ขั้นที่ 1 — ดาวน์โหลดกุญแจ (service-account key)

กุญแจนี้คือไฟล์ที่ให้สคริปต์เข้าถึงฐานข้อมูล LIMS ได้เต็มสิทธิ์ ต้องเก็บเป็นความลับ

1. เปิด **Firebase Console** แล้วเลือกโปรเจกต์ของ LIMS
2. กดไอคอนรูปเฟือง แล้วเลือก **Project settings**
3. ไปที่แท็บ **Service accounts**
4. กดปุ่ม **Generate new private key** แล้วยืนยัน ระบบจะดาวน์โหลดไฟล์ `.json` มาให้
5. ย้ายไฟล์ไปเก็บ **นอกโฟลเดอร์โปรเจกต์** เช่นสร้างโฟลเดอร์ `C:\Users\seela\keys\` แล้วเก็บไว้ที่นั่น
6. ตั้งชื่อไฟล์ให้มีคำว่า `service-account` อยู่ในชื่อ เช่น `lims-service-account.json`

ข้อห้าม:

- **ห้าม** เก็บไฟล์นี้ไว้ในโฟลเดอร์ `C:\Users\seela\Desktop\LIMS-New`
- **ห้าม** commit ไฟล์นี้ และ **ห้าม** ส่งไฟล์หรือเนื้อหาในไฟล์ให้ใคร (รวมถึงห้ามวางในแชต)
- (โปรเจกต์ตั้ง `.gitignore` ให้ไม่รับไฟล์ที่ชื่อมี `service-account` และลงท้าย `.json` ไว้แล้ว แต่ให้เก็บนอกโฟลเดอร์ไว้ก่อนเสมอ)

## ขั้นที่ 2 — รันสคริปต์ (ดูรายงานก่อน แล้วค่อยเขียนจริง)

**สำคัญ:** ใน PowerShell ให้พิมพ์ **`npm.cmd`** ไม่ใช่ `npm`
เพราะ PowerShell จะตัดเครื่องหมาย `--` ทิ้งเมื่อพิมพ์ `npm` เฉยๆ ทำให้ค่าที่ส่งไปหายหมด
(ถ้าเผลอพิมพ์ `npm` สคริปต์จะหยุดพร้อมข้อความ "Missing --file, ..." และไม่เขียนอะไร)

1. เปิด PowerShell แล้วเข้าโฟลเดอร์โปรเจกต์:

   ```powershell
   cd C:\Users\seela\Desktop\LIMS-New
   ```

2. บอกตำแหน่งกุญแจ (เปลี่ยน `<file>` เป็นชื่อไฟล์จริงของคุณ) ค่านี้ใช้ได้เฉพาะหน้าต่าง PowerShell นี้
   ถ้าปิดหน้าต่างแล้วเปิดใหม่ ต้องพิมพ์บรรทัดนี้ใหม่:

   ```powershell
   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\Users\seela\keys\<file>.json"
   ```

3. รันแบบ **รายงานอย่างเดียว** (ยังไม่เขียน) เปลี่ยน `<your LIMS login email>` เป็นอีเมลที่คุณใช้เข้าระบบ LIMS:

   ```powershell
   npm.cmd run import:template -- --file src/services/__tests__/fixtures/forceIso7500Template.ts --export FORCE_TEMPLATE --equipment-type "Universal Testing Machine" --by <your LIMS login email>
   ```

4. อ่านรายงาน ด้านบนจะแสดงค่าที่สคริปต์ได้รับ (`--file`, `--export`, `--equipment-type`, `--by`, `--apply`)
   ตามด้วยรายงานแบบนี้ (ตัวเลขด้านล่างคือของเทมเพลต Force ต้องตรงตามนี้):

   ```text
   Template:          Force ISO 7500-1
   Equipment type:    Universal Testing Machine (id ...)
   createdBy:         ... (อีเมลของคุณ)
   Status / version:  draft / 0
   Sections:          1
   Columns:           39
   Custom functions:  6
   Summary fields:    7
   Rounds:            16 (labelled settings: 16)
   Record inputs:     9
   Directions:        2
   Direction inputs:  3
   Report only - nothing written. Add --apply to write.
   ```

   บรรทัดสุดท้าย "Report only - nothing written." แปลว่ายังไม่มีอะไรถูกเขียน

5. ถ้ารายงานถูกต้อง ให้รันบรรทัดเดิมอีกครั้งโดยเติม `--apply` ท้ายสุด:

   ```powershell
   npm.cmd run import:template -- --file src/services/__tests__/fixtures/forceIso7500Template.ts --export FORCE_TEMPLATE --equipment-type "Universal Testing Machine" --by <your LIMS login email> --apply
   ```

   บรรทัดสุดท้ายต้องเป็น `Written: recorderTemplates/<id> (draft). Not published.`
   **รัน `--apply` เพียงครั้งเดียว** (ถ้ารันซ้ำ สคริปต์จะหยุดเองเพราะชื่อซ้ำ และไม่เขียนอะไรเพิ่ม)

## ขั้นที่ 3 — ตรวจใน LIMS

1. เข้า LIMS ไปที่เมนู **Settings** แล้วกดการ์ด **Recorder Templates**
2. ในรายการจะมี **Force ISO 7500-1** ป้ายสถานะ **draft** และใต้ชื่อเขียนว่า **Universal Testing Machine**
3. กด **Edit** ที่แถวนั้น เพื่อเปิด Template Builder
4. กด **Verify** (มุมขวาบน) ต้องได้กล่องสีเขียว **"No issues found — this template is publishable."**
   คำว่า publishable แปลแค่ว่า "พร้อม Publish ได้" — **ห้ามกด Publish**
5. ทำการทดสอบใน **Test Data** ตาม `docs/PHASE_49I_GUIDE_FORCE_TEMPLATE.md` **ขั้นที่ 10**
   (ทิศทาง Tension, พิมพ์แถว 2 kN และ 50 kN) ค่าที่เห็นต้องตรงกับตารางในขั้นนั้น
6. **ห้ามกด Publish** และไม่ต้องกด Save (ไม่มีอะไรต้องแก้)

## ขั้นที่ 4 — ข้อความหยุด (STOPPED) แต่ละแบบ แปลว่าอะไร และต้องทำอะไร

ทุกครั้งที่สคริปต์หยุด จะมีบรรทัด **`STOPPED - nothing written.`** แปลว่าไม่มีอะไรถูกเขียนลงฐานข้อมูล แก้ตามตารางแล้วรันใหม่ได้เลย

| ข้อความที่เห็น | แปลว่า | ทำอย่างไร |
|---|---|---|
| `Missing --file, --export, --equipment-type, --by.` | สคริปต์ไม่ได้รับค่าที่ส่งไป | ส่วนใหญ่เกิดจากพิมพ์ `npm` แทน `npm.cmd` ให้พิมพ์ `npm.cmd` และตรวจว่ามี `--` หลัง `import:template` |
| `... has no template export named '...'. Exports found: ...` | ไฟล์หรือชื่อ export ผิด | ตรวจ `--file` (พาธจากโฟลเดอร์โปรเจกต์) และ `--export` ต้องเป็น `FORCE_TEMPLATE` ตัวพิมพ์ใหญ่ทั้งหมด |
| `GOOGLE_APPLICATION_CREDENTIALS is not set.` | ยังไม่ได้บอกตำแหน่งกุญแจในหน้าต่างนี้ | พิมพ์บรรทัด `$env:GOOGLE_APPLICATION_CREDENTIALS=...` ในขั้นที่ 2 ข้อ 2 ใหม่ ในหน้าต่าง PowerShell เดียวกัน |
| `Verify found N issue(s) in 'Force ISO 7500-1':` | เทมเพลตในไฟล์ไม่ผ่าน Verify | ไม่ใช่สิ่งที่ผู้ใช้แก้เองได้ ส่งข้อความทั้งหมดให้ผู้พัฒนา |
| `The template has no name.` | เทมเพลตในไฟล์ไม่มีชื่อ | ส่งให้ผู้พัฒนา |
| `Equipment type '...': 0 active match(es) ...` | ไม่พบประเภทเครื่องมือที่ใช้งานอยู่ (active) ชื่อนี้แบบตรงทุกตัวอักษร | ตรวจตัวสะกด ช่องว่าง และตัวพิมพ์ใหญ่-เล็ก ต้องเป็น `"Universal Testing Machine"` ในเครื่องหมายคำพูด ถ้าข้อความแสดงว่าพบแต่ `isActive=false` แปลว่าประเภทนั้นถูกปิดใช้งานอยู่ |
| `Equipment type '...': 2 active match(es) ...` | มีประเภทเครื่องมือที่ใช้งานอยู่ชื่อซ้ำกัน 2 รายการ | สคริปต์ไม่เดาให้ ให้แก้ชื่อซ้ำใน LIMS ก่อน (รายการที่แสดงบอกรหัส id ของทั้งสอง) หรือแจ้งผู้พัฒนา |
| `User '...': 0 match(es) in users ...` | ไม่พบผู้ใช้ที่มีอีเมลนี้ | ใช้อีเมลเดียวกับที่ใช้เข้าระบบ LIMS ทุกตัวอักษร (ลองพิมพ์เป็นตัวพิมพ์เล็กทั้งหมด) |
| `User '...': 2 match(es) in users ...` | มีผู้ใช้ 2 คนใช้อีเมลเดียวกัน | สคริปต์ไม่เดาให้ แจ้งผู้พัฒนา |
| `A recorder template named 'Force ISO 7500-1' already exists, so nothing is created:` | มีเทมเพลตชื่อนี้อยู่แล้ว (รายการแสดงสถานะ) | ถ้าเป็น **draft** ที่คุณพิมพ์เองตามคู่มือ 49I จะใช้ฉบับนั้นต่อก็ได้ หรือกด **Delete** ที่แถวนั้นในหน้า Recorder Templates แล้วรันใหม่ ถ้าเป็น **active** หรือ **archived** อย่าลบ ให้แจ้งผู้พัฒนา |
| `Import failed: ...` | ข้อผิดพลาดจาก Firebase เช่น หาไฟล์กุญแจไม่เจอ หรือกุญแจไม่มีสิทธิ์ | ตรวจพาธในบรรทัด `$env:...` ว่าตรงกับไฟล์จริง ถ้ายังไม่ได้ ส่งข้อความ (ไม่ใช่ไฟล์กุญแจ) ให้ผู้พัฒนา |

## ขั้นที่ 5 — ลบกุญแจเมื่อไม่ต้องใช้แล้ว

เมื่อนำเข้าเสร็จและไม่ต้องใช้สคริปต์อีก ควรยกเลิกกุญแจ เพื่อไม่ให้ไฟล์นั้นใช้งานได้อีก:

1. เปิด **Google Cloud Console** แล้วเลือกโปรเจกต์เดียวกับ LIMS
2. ไปที่เมนู **IAM & Admin → Service accounts**
3. กดบัญชีที่ใช้ (ชื่อมักขึ้นต้นด้วย `firebase-adminsdk-`)
4. ไปที่แท็บ **Keys** หากุญแจที่สร้างในขั้นที่ 1 (ดูจากวันที่สร้าง) แล้วกดไอคอนถังขยะเพื่อลบ
5. ลบไฟล์ `.json` ในเครื่อง (`C:\Users\seela\keys\...`) และลบออกจากถังขยะ (Recycle Bin) ด้วย

ถ้าต้องใช้สคริปต์อีกในอนาคต ให้สร้างกุญแจใหม่ตามขั้นที่ 1
