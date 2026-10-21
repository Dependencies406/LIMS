# วิธีแก้สูตรใน FORCE_RECORD_FINAL.xlsm (4 จุด)

ทำตามที่คุณตัดสินใจไว้เมื่อ 08/10/2026 แก้ในไฟล์ Excel ของคุณเองทีละขั้น
แต่ละสูตรให้ copy ไปวางทั้งบรรทัด แก้เสร็จแล้วส่งไฟล์กลับมา ผมจะตรวจให้ว่าตัวเลขตรงกับตารางท้ายไฟล์นี้

> Reversibility (v) ยังคงใช้สูตรเดิมใน Excel ตามที่คุณเลือก

---

## แก้ที่ 1: ช่วง CMC ต้องเทียบเป็นนิวตัน (ชีท UncBudget)

**ทิศที่ 1 (Tension)**
1. คลิกเซลล์ **AF7**
2. วางสูตรนี้ แล้วกด **Ctrl+Shift+Enter** (เป็นสูตรแบบ array เหมือนของเดิม)
   ```
   =IF($A7="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A7*RelErr!$S$3>=CMC!$B:$B)*($A7*RelErr!$S$3<=CMC!$C:$C),0)),"-"))
   ```
3. copy AF7 แล้ววางลงที่ **AF8:AF26**

**ทิศที่ 2 (Compression)**
1. คลิกเซลล์ **AF32**
2. วางสูตรนี้ แล้วกด **Ctrl+Shift+Enter**
   ```
   =IF($A32="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A32*RelErr!$S$5>=CMC!$B:$B)*($A32*RelErr!$S$5<=CMC!$C:$C),0)),"-"))
   ```
3. copy AF32 แล้ววางลงที่ **AF33:AF51**

ตรงขอบช่วงพอดี (เช่น 2000 N) สูตรจะใช้ช่วงล่างตามที่คุณเลือก

## แก้ที่ 2: Resolution เป็นหน่วยของเครื่องลูกค้า (JobSetup B28)

**ชีท RawData**
- **H13** วาง:
  ```
  =JobSetup!$B$27*IFERROR(INDEX($Q$3:$Q$7,MATCH(JobSetup!$B$28,$P$3:$P$7,0)),1)/RelErr!$S$3
  ```
- **H39** วาง:
  ```
  =JobSetup!$B$27*IFERROR(INDEX($Q$3:$Q$7,MATCH(JobSetup!$B$28,$P$3:$P$7,0)),1)/RelErr!$S$5
  ```

**ชีท UncBudget**
1. เลือกช่วง **J7:K26** → กด **Ctrl+H**
   - Find what: `JobSetup!$B$27`
   - Replace with: `RawData!$H$13`
   - กด **Replace All** (ควรขึ้นว่าแก้ไป 40 จุด)
2. เลือกช่วง **J32:K51** → กด **Ctrl+H**
   - Find what: `JobSetup!$B$27`
   - Replace with: `RawData!$H$39`
   - กด **Replace All** (ควรได้ 40 จุด)

## แก้ที่ 3: Zero error (f0) ตาม ISO (ชีท RelErr)

f0 ใช้ค่าค้างที่หน้าจอเครื่องลูกค้า (UUC) ของรอบที่แย่ที่สุด เทียบกับ F_N

- **F46** วาง:
  ```
  =IF(D46=0,"-",IF(MAX(RawData!C36,RawData!F36,RawData!I36)>=-MIN(RawData!C36,RawData!F36,RawData!I36),MAX(RawData!C36,RawData!F36,RawData!I36),MIN(RawData!C36,RawData!F36,RawData!I36))*$S$2/(D46*$S$3)*100)
  ```
- **F78** วาง:
  ```
  =IF(D78=0,"-",IF(MAX(RawData!C62,RawData!F62,RawData!I62)>=-MIN(RawData!C62,RawData!F62,RawData!I62),MAX(RawData!C62,RawData!F62,RawData!I62),MIN(RawData!C62,RawData!F62,RawData!I62))*$S$4/(D78*$S$5)*100)
  ```

## แก้ที่ 4: ทิศที่ 2 ต้องใช้หน่วยของตัวเอง (ชีท RawData)

เลือกช่วง **A40:N63** แล้วกด Ctrl+H สองรอบ กด **Replace All** ทุกรอบ:
1. Find `$F$13` → Replace `$F$39`
2. Find `$D$13` → Replace `$D$39`

**ห้าม** เลือกทั้งชีท ให้เลือกเฉพาะช่วงนี้ เพราะทิศที่ 1 ต้องยังใช้ `$F$13` และ `$D$13`
อีกเรื่อง: ในข้อมูลตัวอย่าง ช่อง **RawData B39** (ชื่อทิศที่ 2) ว่างอยู่ ให้พิมพ์ `Compression`
หัวตารางจึงจะขึ้นว่า "2nd Direction (Compression)"

---

## ตัวเลขที่ควรได้หลังแก้ (ข้อมูลตัวอย่างในไฟล์)

ผมคำนวณใหม่ด้วยโปรแกรมแยกต่างหาก ก่อนแก้ ผลตรงกับ Excel ของคุณทุกเซลล์

**Report U (%), UncBudget คอลัมน์ AG**

| จุด (kN) | Tension ก่อน → หลัง | Compression ก่อน → หลัง |
|---|---|---|
| 2 | 0.61 → **0.21** | 0.61 → **0.59** |
| 5 | 0.31 → **0.26** | 0.31 → **0.29** |
| 10 | 0.26 → 0.26 | 0.26 → **0.29** |
| 15 | 0.26 → 0.26 | 0.26 → **0.29** |
| 20 | 0.26 → 0.26 | 0.26 → **0.29** |
| 25 | 0.26 → 0.26 | 0.26 → **0.29** |
| 30 | 0.26 → 0.26 | 0.26 → **0.29** |
| 40 | 0.26 → 0.26 | 0.26 → **0.29** |
| 50 | 0.26 → 0.26 | 0.26 → **0.29** |

**ค่าอื่นที่เปลี่ยน**
- RawData **H13** และ **H39**: 0.01 → **0.00001** (0.01 N เขียนเป็น kN)
- RelErr คอลัมน์ **O** (a): ลดลง 1000 เท่า เช่น จุด 2 kN: 0.5 → **0.0005**
- RelErr **P25** และ **P57** (Class ของจุด 2 kN): 1 → **0.5**
- RelErr **F46** และ **F78** (f0): 0.0300 → **0.06**
- RelErr **H46**, **H78**, **D50**, **D82** (Class ของ f0): 0.5 → **1**
- RelErr **D51** และ **D83** (Class รวมของแต่ละทิศ): ยังเป็น **2** เท่าเดิม
