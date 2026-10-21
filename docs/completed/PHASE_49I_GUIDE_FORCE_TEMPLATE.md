# คู่มือ Phase 49I — สร้างเทมเพลต "Force ISO 7500-1" ในหน้า Template Builder

คู่มือนี้พาทำทีละขั้นบนหน้าจอ **Recorder Templates → Template Builder** เพื่อสร้างเทมเพลต
การสอบเทียบเครื่องทดสอบแรง (Force) ตาม ISO 7500-1 ให้คำนวณได้ตรงกับไฟล์ Excel
`docs/reference/FORCE_RECORD_FINAL.xlsm` ทุกค่า

รหัส (ID), ป้ายชื่อ (label) และสูตรทุกตัวในคู่มือนี้ **คัดลอกโดยโปรแกรม** จากไฟล์
`src/services/__tests__/fixtures/forceIso7500Template.ts` ซึ่งเป็นเทมเพลตชุดเดียวกับที่การทดสอบ
`phase49iForceTemplate.test.ts` ใช้เทียบกับ Excel แล้วตรงทุกค่า (ทั้ง Tension และ Compression)
ให้ **คัดลอกแล้ววาง (copy–paste)** จากกล่องโค้ด อย่าพิมพ์เอง เพราะสูตรยาวและมีอักขระพิเศษ เช่น `′`

## ข้อห้ามสำคัญ

- **ห้ามกด Publish** ตลอดทั้งคู่มือนี้ กดได้แค่ **Save** และ **Verify**
- ไม่ต้องผูกเทมเพลตนี้กับประเภทเครื่องมือ (ดูหมายเหตุในขั้นที่ 1)
- ห้ามสร้างบันทึก (record) จากเทมเพลตนี้

> ปุ่มและช่องบนหน้าจอเป็นภาษาอังกฤษ คู่มือจึงเขียนชื่อปุ่มเป็นภาษาอังกฤษตัวหนาตามที่เห็นบนจอ

ระหว่างทำ ให้กด **Save** (มุมขวาบน) เป็นระยะ เพื่อไม่ให้งานหาย การกด Save เก็บเป็นฉบับร่าง (draft) เท่านั้น ไม่ใช่การ Publish

## ขั้นที่ 1 — สร้างเทมเพลตใหม่

1. ไปที่หน้า **Recorder Templates** แล้วกด **New template**
2. หน้าต่าง **New recorder template** จะเปิดขึ้น ที่ช่อง **Name** ให้วาง:

```text
Force ISO 7500-1
```

3. ช่อง **Equipment type**: หน้าต่างนี้ **บังคับให้เลือก** (ถ้าไม่เลือก ระบบจะขึ้นว่า "Select an equipment type" และไม่ยอมสร้าง)
   ให้เลือกประเภทใดก็ได้ เช่นประเภทที่ระบบเลือกไว้ให้แล้ว
   - เทมเพลตที่ยังเป็น **draft** จะ **ไม่ถูกใช้** กับบันทึกใดเลย บันทึกจะใช้เฉพาะเทมเพลตที่ **active** (คือ Publish แล้ว) เท่านั้น
   - ดังนั้นตราบใดที่ไม่กด Publish เทมเพลตนี้ก็ไม่ได้ผูกกับประเภทเครื่องมือนั้นจริง ตรงกับที่ตัดสินใจไว้ว่า "ยังไม่ผูกกับประเภทใด"
4. กด **Create** ระบบจะเปิดหน้า Template Builder ของเทมเพลตใหม่

## ขั้นที่ 2 — แท็บ Settings: ค่าพื้นฐาน

กดแท็บ **Settings** แล้วตั้งค่าในกล่องด้านบน:

- **Round count**: `16` (อุณหภูมิ 16 รอบ: Tension 8 รอบ และ Compression 8 รอบ)
- **Default row count**: `10` (จุดศูนย์ 1 จุด + จุดสอบเทียบ 9 จุด ตามไฟล์ Excel)
- **Technician may add rows**: เปิด (สวิตช์เป็นสีน้ำเงิน)
- **Equipment type**: ปล่อยไว้ตามขั้นที่ 1

## ขั้นที่ 3 — แท็บ Settings: Record inputs (ช่องติ๊ก 9 ช่อง)

ทำขั้นนี้ **ก่อน** Directions และ Environment rounds เพราะสองส่วนนั้นต้องเลือกช่องติ๊กเหล่านี้

ในกล่อง **Record inputs** กด **+ Add record input** ทั้งหมด 9 ครั้ง แล้วกรอกทีละแถวตามลำดับนี้
(ช่อง **Label**, ช่อง **ID**, ช่องเลือกชนิดให้เป็น **Checkbox**):

### Record input 1: `INS1`

- **Label**:

```text
No cracks, severe rust, or loose mounting bolts. / ไม่มีรอยแตกร้าว สนิม หรือการหลวมของน็อตยึดเสาและคาน
```

- **ID**: `INS1`
- ชนิด: **Checkbox**
- **Must be ticked to commit**: **ติ๊ก**

### Record input 2: `INS2`

- **Label**:

```text
Free of pronounced wear or cracks. / ไม่มีการสึกหรอรุนแรงหรือรอยแตกร้าวที่เห็นได้ชัดรอบตัวเครื่อง
```

- **ID**: `INS2`
- ชนิด: **Checkbox**
- **Must be ticked to commit**: **ติ๊ก**

### Record input 3: `INS3`

- **Label**:

```text
Grips/platens visually centered and aligned / ปากจับ/แผ่นกดตั้งอยู่ตรงศูนย์กลางและได้แนวระดับด้วยสายตา
```

- **ID**: `INS3`
- ชนิด: **Checkbox**
- **Must be ticked to commit**: **ติ๊ก**

### Record input 4: `INS4`

- **Label**:

```text
Smooth, uniform travel without jerking or noise. / การเคลื่อนที่เรียบสม่ำเสมอ ไม่กระตุก หรือมีเสียงดัง
```

- **ID**: `INS4`
- ชนิด: **Checkbox**
- **Must be ticked to commit**: **ติ๊ก**

### Record input 5: `INS5`

- **Label**:

```text
Legible display, stable zero, responds to force. / หน้าจอแสดงผลชัดเจน อ่านง่าย ค่าศูนย์นิ่ง ตอบสนองต่อแรงกด
```

- **ID**: `INS5`
- ชนิด: **Checkbox**
- **Must be ticked to commit**: **ติ๊ก**

### Record input 6: `INS6`

- **Label**:

```text
Clean, stable room, no severe vibration/corrosion. / ห้องสะอาด ไม่มีแรงสั่นสะเทือนหรือสารกัดกร่อนรุนแรง
```

- **ID**: `INS6`
- ชนิด: **Checkbox**
- **Must be ticked to commit**: **ติ๊ก**

### Record input 7: `TENS`

- **Label**:

```text
Tension performed
```

- **ID**: `TENS`
- ชนิด: **Checkbox**
- **Must be ticked to commit**: ไม่ติ๊ก

### Record input 8: `COMP`

- **Label**:

```text
Compression performed
```

- **ID**: `COMP`
- ชนิด: **Checkbox**
- **Must be ticked to commit**: ไม่ติ๊ก

### Record input 9: `REV`

- **Label**:

```text
Customer requested reverse run 3′
```

- **ID**: `REV`
- ชนิด: **Checkbox**
- **Must be ticked to commit**: ไม่ติ๊ก

ช่องติ๊ก INS1–INS6 คือการตรวจสภาพเบื้องต้น 6 ข้อ (ข้อความจากแผ่น RawData ช่อง C4:C9 ของไฟล์ Excel)
ต้องติ๊กครบทั้ง 6 ข้อจึงจะ commit บันทึกได้ ส่วน TENS, COMP และ REV ไม่บังคับติ๊ก

## ขั้นที่ 4 — แท็บ Settings: Directions และ Direction inputs

ในกล่อง **Directions** กด **+ Add direction** 2 ครั้ง แล้วกรอก (ช่อง **ID**, ช่อง **Label**, ช่อง **Turned on by**):

| ID | Label | Turned on by (เลือกรายการที่ขึ้นต้นด้วย) |
|---|---|---|
| `T` | `Tension` | `TENS` — บนจอแสดงเป็น "TENS (Tension performed)" |
| `C` | `Compression` | `COMP` — บนจอแสดงเป็น "COMP (Compression performed)" |

ในส่วน **Direction inputs** (ด้านล่างของกล่องเดียวกัน) กด **+ Add direction input** 3 ครั้ง แล้วกรอก (ช่อง **ID**, ช่อง **Label**):

| ID | Label |
|---|---|
| `Z1` | `Zero after Run 1` |
| `Z2` | `Zero after Run 2` |
| `Z3` | `Zero after Run 3` |

สามช่องนี้คือค่าที่เครื่องแสดงเมื่อปลดแรงกลับสู่ศูนย์ หลังรอบที่ 1, 2 และ 3 (residual zero) ใช้คำนวณ f0

## ขั้นที่ 5 — แท็บ Settings: Environment rounds (16 รอบ)

ในกล่อง **Environment rounds** จะมีแถว Round 1 ถึง Round 16 (เพราะตั้ง Round count = 16 แล้ว)
ให้วางป้ายชื่อในช่อง **Label** และติ๊กช่องใต้หัวข้อ **Needed only when ticked** ตามตาราง
ถ้าติ๊กหลายช่องในแถวเดียวกัน รอบนั้นจะบังคับกรอกเฉพาะเมื่อ **ติ๊กครบทุกช่อง** ในบันทึก

| Round | Label | Needed only when ticked (ติ๊กช่องเหล่านี้) |
|---|---|---|
| Round 1 | `Tension Run 1 start` | `TENS` |
| Round 2 | `Tension Run 1 end` | `TENS` |
| Round 3 | `Tension Run 2 start` | `TENS` |
| Round 4 | `Tension Run 2 end` | `TENS` |
| Round 5 | `Tension Run 3 start` | `TENS` |
| Round 6 | `Tension Run 3 end` | `TENS` |
| Round 7 | `Tension Run 3′ start` | `TENS` และ `REV` |
| Round 8 | `Tension Run 3′ end` | `TENS` และ `REV` |
| Round 9 | `Compression Run 1 start` | `COMP` |
| Round 10 | `Compression Run 1 end` | `COMP` |
| Round 11 | `Compression Run 2 start` | `COMP` |
| Round 12 | `Compression Run 2 end` | `COMP` |
| Round 13 | `Compression Run 3 start` | `COMP` |
| Round 14 | `Compression Run 3 end` | `COMP` |
| Round 15 | `Compression Run 3′ start` | `COMP` และ `REV` |
| Round 16 | `Compression Run 3′ end` | `COMP` และ `REV` |

ผลคือ: รอบ Run 1–3 ของ Tension บังคับกรอกเมื่อติ๊ก TENS ส่วนรอบ Run 3′ บังคับเมื่อติ๊ก TENS **และ** REV
(Compression ทำนองเดียวกันกับ COMP)

## ขั้นที่ 6 — แท็บ Sections: หมวด M และคอลัมน์ทั้งหมด

1. กดแท็บ **Sections** แล้วกด **+ Add section**
2. ช่อง **Section ID**: `M` และช่อง **Display label**: `Measurement`
3. กด **+ Add column** ทีละคอลัมน์ ทั้งหมด 39 คอลัมน์ **ตามลำดับด้านล่าง**
   แต่ละคอลัมน์กรอก **Column ID**, **Display label** และเลือก **Type**
   ช่อง **Unit** ปล่อยเป็น None และไม่ต้องตั้ง number format

### 6.1 คอลัมน์ที่กรอกค่าเอง (10 คอลัมน์)

| ลำดับ | Column ID | Display label | Type |
|---|---|---|---|
| 1 | `PT` | `Cal. point` | `number` |
| 2 | `STD` | `Standard` | `standard` |
| 3 | `U1` | `UUC Run 1` | `number` |
| 4 | `S1` | `Std Run 1 (mV/V)` | `number` |
| 5 | `U2` | `UUC Run 2` | `number` |
| 6 | `S2` | `Std Run 2 (mV/V)` | `number` |
| 7 | `U3` | `UUC Run 3` | `number` |
| 8 | `S3` | `Std Run 3 (mV/V)` | `number` |
| 9 | `U3R` | `UUC Run 3′` | `number` |
| 10 | `S3R` | `Std Run 3′ (mV/V)` | `number` |

U = ค่าที่เครื่องของลูกค้าแสดง (UUC) ในหน่วยรายงานของทิศทางนั้น · S = ค่าที่เครื่องมาตรฐานอ่านได้ (mV/V)
คอลัมน์ `STD` (Type `standard`) คือช่องเลือกเครื่องมาตรฐานและช่วง (equation) ของแต่ละแถว

### 6.2 คอลัมน์สูตร (29 คอลัมน์, Type = `formula`)

แต่ละคอลัมน์: วาง Column ID และ Display label เลือก Type เป็น `formula` แล้ววางสูตรในช่อง **Formula**

#### คอลัมน์ที่ 11: `F1`

- **Column ID**: `F1`
- **Display label**: `Ref. force Run 1`
- **Type**: `formula`
- **Formula**:

```text
poly(STD_C0, STD_C1, STD_C2, STD_C3, STD_C4, STD_C5, M_S1) * STD_TO_N / REPORT_TO_N
```

#### คอลัมน์ที่ 12: `F2`

- **Column ID**: `F2`
- **Display label**: `Ref. force Run 2`
- **Type**: `formula`
- **Formula**:

```text
poly(STD_C0, STD_C1, STD_C2, STD_C3, STD_C4, STD_C5, M_S2) * STD_TO_N / REPORT_TO_N
```

#### คอลัมน์ที่ 13: `F3`

- **Column ID**: `F3`
- **Display label**: `Ref. force Run 3`
- **Type**: `formula`
- **Formula**:

```text
poly(STD_C0, STD_C1, STD_C2, STD_C3, STD_C4, STD_C5, M_S3) * STD_TO_N / REPORT_TO_N
```

#### คอลัมน์ที่ 14: `F3R`

- **Column ID**: `F3R`
- **Display label**: `Ref. force Run 3′`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 or REC_REV == 0 else poly(STD_C0, STD_C1, STD_C2, STD_C3, STD_C4, STD_C5, M_S3R) * STD_TO_N / REPORT_TO_N
```

#### คอลัมน์ที่ 15: `Q1`

- **Column ID**: `Q1`
- **Display label**: `q Run 1 (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else (M_U1 - M_F1) / M_F1 * 100
```

#### คอลัมน์ที่ 16: `Q2`

- **Column ID**: `Q2`
- **Display label**: `q Run 2 (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else (M_U2 - M_F2) / M_F2 * 100
```

#### คอลัมน์ที่ 17: `Q3`

- **Column ID**: `Q3`
- **Display label**: `q Run 3 (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else (M_U3 - M_F3) / M_F3 * 100
```

#### คอลัมน์ที่ 18: `QM`

- **Column ID**: `QM`
- **Display label**: `q mean (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else AVERAGE(M_Q1, M_Q2, M_Q3)
```

#### คอลัมน์ที่ 19: `B`

- **Column ID**: `B`
- **Display label**: `b repeatability (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else MAX(M_Q1, M_Q2, M_Q3) - MIN(M_Q1, M_Q2, M_Q3)
```

#### คอลัมน์ที่ 20: `V`

- **Column ID**: `V`
- **Display label**: `v reversibility (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 or REC_REV == 0 else (AVERAGE(M_F1, M_F2, M_F3) - M_F3R) / AVERAGE(M_F1, M_F2, M_F3) * 100
```

#### คอลัมน์ที่ 21: `A`

- **Column ID**: `A`
- **Display label**: `a resolution (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else UUC_RES * UUC_TO_N / REPORT_TO_N / M_PT * 100
```

#### คอลัมน์ที่ 22: `CLS`

- **Column ID**: `CLS`
- **Display label**: `Class`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else cls(M_QM, M_B, M_V, M_A)
```

#### คอลัมน์ที่ 23: `CLSN`

- **Column ID**: `CLSN`
- **Display label**: `Class (number)`
- **Type**: `formula`
- **Formula**:

```text
0 if M_PT == 0 else (99 if M_CLS == "N/A" else M_CLS)
```

#### คอลัมน์ที่ 24: `UREP`

- **Column ID**: `UREP`
- **Display label**: `u repeatability (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else STDEV(M_Q1, M_Q2, M_Q3) / SQRT(3)
```

#### คอลัมน์ที่ 25: `AZ`

- **Column ID**: `AZ`
- **Display label**: `a at zero (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else UUC_RES * UUC_TO_N / REPORT_TO_N / SUMMARY_FN * 100
```

#### คอลัมน์ที่ 26: `AF`

- **Column ID**: `AF`
- **Display label**: `a at force (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else UUC_RES * UUC_TO_N / REPORT_TO_N / M_PT * 100
```

#### คอลัมน์ที่ 27: `URES`

- **Column ID**: `URES`
- **Display label**: `u resolution (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else RSS(M_AZ, M_AF) / SQRT(3)
```

#### คอลัมน์ที่ 28: `DT`

- **Column ID**: `DT`
- **Display label**: `Temperature change (°C)`
- **Type**: `formula`
- **Formula**:

```text
(MAX(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6, ENV_TEMP_R7, ENV_TEMP_R8) - MIN(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6, ENV_TEMP_R7, ENV_TEMP_R8) if REC_REV == 1 else MAX(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6) - MIN(ENV_TEMP_R1, ENV_TEMP_R2, ENV_TEMP_R3, ENV_TEMP_R4, ENV_TEMP_R5, ENV_TEMP_R6)) if DIR_IS_T == 1 else (MAX(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14, ENV_TEMP_R15, ENV_TEMP_R16) - MIN(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14, ENV_TEMP_R15, ENV_TEMP_R16) if REC_REV == 1 else MAX(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14) - MIN(ENV_TEMP_R9, ENV_TEMP_R10, ENV_TEMP_R11, ENV_TEMP_R12, ENV_TEMP_R13, ENV_TEMP_R14))
```

#### คอลัมน์ที่ 29: `UCAL`

- **Column ID**: `UCAL`
- **Display label**: `u calibration (%)`
- **Type**: `formula`
- **Formula**:

```text
STD_K4 / 2
```

#### คอลัมน์ที่ 30: `UTEMP`

- **Column ID**: `UTEMP`
- **Display label**: `u temperature (%)`
- **Type**: `formula`
- **Formula**:

```text
M_DT * STD_K1 / SQRT(3)
```

#### คอลัมน์ที่ 31: `UDRIFT`

- **Column ID**: `UDRIFT`
- **Display label**: `u drift (%)`
- **Type**: `formula`
- **Formula**:

```text
STD_K2 / SQRT(3)
```

#### คอลัมน์ที่ 32: `ULIN`

- **Column ID**: `ULIN`
- **Display label**: `u interpolation (%)`
- **Type**: `formula`
- **Formula**:

```text
STD_K3 / SQRT(3)
```

#### คอลัมน์ที่ 33: `USTD`

- **Column ID**: `USTD`
- **Display label**: `u standard (%)`
- **Type**: `formula`
- **Formula**:

```text
RSS(M_UCAL, M_UTEMP, M_UDRIFT, M_ULIN)
```

#### คอลัมน์ที่ 34: `UC`

- **Column ID**: `UC`
- **Display label**: `u combined (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else RSS(M_UREP, M_URES, M_USTD)
```

#### คอลัมน์ที่ 35: `NU`

- **Column ID**: `NU`
- **Display label**: `Effective DoF`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else (1000000 if M_UREP == 0 else MIN(1000000, M_UC**4 / (M_UREP**4 / 2)))
```

#### คอลัมน์ที่ 36: `K`

- **Column ID**: `K`
- **Display label**: `Coverage factor k`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else TINV(0.0455, M_NU)
```

#### คอลัมน์ที่ 37: `U`

- **Column ID**: `U`
- **Display label**: `U expanded (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else M_K * M_UC
```

#### คอลัมน์ที่ 38: `CMC`

- **Column ID**: `CMC`
- **Display label**: `CMC (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else cmc(DIR_IS_T, M_PT * REPORT_TO_N)
```

#### คอลัมน์ที่ 39: `REPU`

- **Column ID**: `REPU`
- **Display label**: `Reported U (%)`
- **Type**: `formula`
- **Formula**:

```text
"-" if M_PT == 0 else sig2(M_U if M_CMC == "-" else MAX(M_U, M_CMC))
```

หมายเหตุ: `"-" if M_PT == 0 else ...` ที่ขึ้นต้นสูตรส่วนใหญ่ ทำให้แถวจุดศูนย์ (PT = 0) แสดง "-" เหมือนในไฟล์ Excel
ส่วน UCAL, UTEMP, UDRIFT, ULIN และ USTD ไม่มีส่วนนี้ เพราะ Excel คำนวณค่าเหล่านี้ในแถวศูนย์ด้วย

## ขั้นที่ 7 — แท็บ Custom Functions: ฟังก์ชัน 6 ตัว

กดแท็บ **Custom Functions** แล้วกด **+ Add function** ทีละตัว แต่ละตัวกรอก **Function name**,
**Parameters** (คั่นด้วยจุลภาค) และ **Returns** (สูตรบรรทัดเดียว)

### ฟังก์ชันที่ 1: `poly`

- **Function name**: `poly`
- **Parameters**:

```text
c0, c1, c2, c3, c4, c5, x
```

- **Returns**:

```text
c0 + c1*x + c2*x**2 + c3*x**3 + c4*x**4 + c5*x**5
```

### ฟังก์ชันที่ 2: `cls`

- **Function name**: `cls`
- **Parameters**:

```text
q, b, v, a
```

- **Returns**:

```text
0.5 if ABS(q) <= 0.5 and ABS(b) <= 0.5 and (v == "-" or ABS(v) <= 0.75) and ABS(a) <= 0.25 else (1 if ABS(q) <= 1 and ABS(b) <= 1 and (v == "-" or ABS(v) <= 1.5) and ABS(a) <= 0.5 else (2 if ABS(q) <= 2 and ABS(b) <= 2 and (v == "-" or ABS(v) <= 3) and ABS(a) <= 1 else (3 if ABS(q) <= 3 and ABS(b) <= 3 and (v == "-" or ABS(v) <= 4.5) and ABS(a) <= 1.5 else "N/A")))
```

### ฟังก์ชันที่ 3: `cmc`

- **Function name**: `cmc`
- **Parameters**:

```text
t, fn
```

- **Returns**:

```text
"-" if fn < 1 or fn > 247000 else (0.26 if fn <= 100 else ((0.21 if t == 1 else 0.59) if fn <= 2000 else (0.26 if t == 1 else 0.29)))
```

### ฟังก์ชันที่ 4: `sig2`

- **Function name**: `sig2`
- **Parameters**:

```text
x
```

- **Returns**:

```text
ROUND(x, 1 - INT(LOG10(ABS(x))))
```

### ฟังก์ชันที่ 5: `f0cls`

- **Function name**: `f0cls`
- **Parameters**:

```text
f
```

- **Returns**:

```text
0.5 if ABS(f) <= 0.05 else (1 if ABS(f) <= 0.1 else (2 if ABS(f) <= 0.2 else (3 if ABS(f) <= 0.3 else 99)))
```

### ฟังก์ชันที่ 6: `llv`

- **Function name**: `llv`
- **Parameters**:

```text
c
```

- **Returns**:

```text
400 if c == 0.5 else (200 if c == 1 else (100 if c == 2 else 67))
```

ความหมาย:

- `poly` = พหุนามของเครื่องมาตรฐาน
- `cls` = ชั้น (class) ของแต่ละจุดตามตาราง 2 ของ ISO 7500-1 ("N/A" ถ้าไม่เข้าชั้นใด)
- `cmc` = CMC ของห้องปฏิบัติการ (%) ตามขนาดแรงในหน่วยนิวตัน
- `sig2` = ปัดเป็นเลขนัยสำคัญ 2 ตัวแบบ Excel
- `f0cls` = ชั้นจากความคลาดเคลื่อนศูนย์ f0 (99 = ไม่เข้าชั้น)
- `llv` = ตัวคูณของขีดจำกัดล่างของการทวนสอบ ตามชั้น

## ขั้นที่ 8 — แท็บ Custom Functions: Summary Fields (7 ช่อง)

ในแท็บเดียวกัน เลื่อนลงไปที่หัวข้อ **Summary Fields** แล้วกด **+ Add summary field** ทีละช่อง
แต่ละช่องกรอก **Field ID**, **Display label**, เลือก **Type** และวางสูตรในช่อง **Formula**
ค่าสรุปเหล่านี้คำนวณแยกกันในแต่ละทิศทาง (Tension และ Compression มีค่าของตัวเอง)

### Summary field ที่ 1: `SUMMARY_FN`

- **Field ID**: `FN`
- **Display label**: `Highest point F_N`
- **Type**: `number`
- **Formula**:

```text
col_max(M_PT)
```

### Summary field ที่ 2: `SUMMARY_F0`

- **Field ID**: `F0`
- **Display label**: `Relative zero error f0 (%)`
- **Type**: `number`
- **Formula**:

```text
(MAX(DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3) if MAX(DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3) >= -MIN(DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3) else MIN(DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3)) / SUMMARY_FN * 100
```

### Summary field ที่ 3: `SUMMARY_F0CLSN`

- **Field ID**: `F0CLSN`
- **Display label**: `Class from f0`
- **Type**: `number`
- **Formula**:

```text
f0cls(SUMMARY_F0)
```

### Summary field ที่ 4: `SUMMARY_WORSTN`

- **Field ID**: `WORSTN`
- **Display label**: `Worst point class`
- **Type**: `number`
- **Formula**:

```text
col_max(M_CLSN)
```

### Summary field ที่ 5: `SUMMARY_CLSN`

- **Field ID**: `CLSN`
- **Display label**: `Direction class (number)`
- **Type**: `number`
- **Formula**:

```text
MAX(SUMMARY_WORSTN, SUMMARY_F0CLSN)
```

### Summary field ที่ 6: `SUMMARY_CLS`

- **Field ID**: `CLS`
- **Display label**: `Direction class`
- **Type**: `text`
- **Formula**:

```text
"N/A" if SUMMARY_CLSN >= 99 else SUMMARY_CLSN
```

### Summary field ที่ 7: `SUMMARY_LLV`

- **Field ID**: `LLV`
- **Display label**: `Lower limit of verification`
- **Type**: `number`
- **Formula**:

```text
"-" if SUMMARY_CLSN >= 99 else llv(SUMMARY_CLSN) * UUC_RES * UUC_TO_N / REPORT_TO_N
```

## ขั้นที่ 9 — Save แล้ว Verify

1. กด **Save** (มุมขวาบน)
2. กด **Verify** (มุมขวาบน)
3. ผลที่ต้องได้: กล่องสีเขียว **"No issues found — this template is publishable."**
   - คำว่า publishable แปลว่า "พร้อม Publish ได้" เท่านั้น **ห้ามกด Publish**
   - ถ้ามีกล่องสีแดงแสดงรายการปัญหา ให้ตรวจว่าวางรหัสหรือสูตรถูกช่องหรือไม่ โดยเฉพาะ Column ID และ Function name
   - ต้องไม่มีกล่องสีเหลือง "conversion-factor warning"

## ขั้นที่ 10 — ทดสอบในแท็บ Test Data (ทิศทาง Tension, 2 แถว)

**ก่อนเริ่ม ให้ตรวจเครื่องมาตรฐาน:** ช่อง M_STD ในแท็บ Test Data ดึงเครื่องมาตรฐานจริงจากหน้า Equipment
ค่าที่คาดไว้ด้านล่างจะตรงก็ต่อเมื่อสมการ (Conversion Equation) และค่าคงที่ (Constants) ของเครื่องในระบบ
ตรงกับแผ่น RefStd ของไฟล์ Excel ดังนี้ (หน่วยผลลัพธ์ kN) ถ้าไม่ตรง ตัวเลขจะต่างไป ซึ่งไม่ใช่ปัญหาของเทมเพลต

| เครื่อง — ช่วง | ค่าคงที่ (x⁰) | x¹ | x² | x³ | k1 | k2 | k3 | k4 |
|---|---|---|---|---|---|---|---|---|
| CAL-FRC-003 — Tensile 2-20 kN | 0 | -9.9843932910607 | -0.0016699665217 | -0.001309719197 | 0.01 | 0.13 | 0.02 | 0.13 |
| CAL-FRC-004 — Tensile 10-100 kN | 0 | -125.01507375942 | -0.0013649195817 | 0.0138082758396 | 0.01 | 0.11 | 0.02 | 0.11 |

**ทำไมต้อง 2 แถว:** Test Data คำนวณเฉพาะแถวที่พิมพ์ ถ้าพิมพ์แค่แถว 2 kN ค่า FN (จุดสูงสุด) จะเป็น 2 แทนที่จะเป็น 50
ทำให้ URES, F0, CLS และ LLV ไม่ตรงกับ Excel จึงต้องพิมพ์แถว 50 kN ด้วย (เจ้าของระบบตัดสินเมื่อ 2026-10-11)

ขั้นตอน:

1. กดแท็บ **Test Data** แล้วกด **Test with sample data** (ถ้ายังซ่อนอยู่ ให้กด **Show**)
2. ช่องอุณหภูมิด้านบน กรอกเฉพาะ R1–R8 (R9–R16 ปล่อยว่าง):

| ช่อง | ค่า |
|---|---|
| `ENV_TEMP_R1` | `25` |
| `ENV_TEMP_R2` | `25.3` |
| `ENV_TEMP_R3` | `25` |
| `ENV_TEMP_R4` | `25.3` |
| `ENV_TEMP_R5` | `25.1` |
| `ENV_TEMP_R6` | `25.4` |
| `ENV_TEMP_R7` | `25.1` |
| `ENV_TEMP_R8` | `25.4` |

3. ช่องอื่นด้านบน:

- **REPORT_TO_N (unit)**: `kN`
- **UUC_RES**: `0.01`
- **UUC_TO_N (unit)**: `N`
- ติ๊กเฉพาะ **REC_REV** (ช่องอื่นไม่ต้องติ๊ก)
- **Preview as direction**: `T — Tension`
- **DIR_IN_Z1**: `0.02` · **DIR_IN_Z2**: `0.02` · **DIR_IN_Z3**: `0.03`

4. ตารางด้านล่าง: แถวแรกกรอกจุด 2 kN แล้วกด **+ Add row** แล้วกรอกจุด 50 kN ในแถวที่สอง

| คอลัมน์ | แถว 1 (2 kN) | แถว 2 (50 kN) |
|---|---|---|
| `M_PT` | `2` | `50` |
| `M_STD` (เลือกจากรายการ) | CAL-FRC-003 — Tensile 2-20 kN | CAL-FRC-004 — Tensile 10-100 kN |
| `M_U1` | `2` | `50.79` |
| `M_S1` | `-0.20028` | `-0.39988` |
| `M_U2` | `2` | `50.8` |
| `M_S2` | `-0.20032` | `-0.39996` |
| `M_U3` | `2` | `50.81` |
| `M_S3` | `-0.20036` | `-0.40004` |
| `M_U3R` | `2` | `50.77` |
| `M_S3R` | `-0.2002` | `-0.39972` |

   รายการในช่อง M_STD แสดงเป็น "รหัสเครื่อง — ชื่อสมการ" ให้เลือกสมการช่วง Tensile ที่ตรงกับตารางข้างบน

5. กด **Evaluate**

### ค่าที่ต้องเห็น

คอลัมน์สูตรบนจอแสดงทศนิยมไม่เกิน 4 ตำแหน่ง ตารางนี้จึงให้ทั้ง "ค่าบนจอ" และ "ค่าเต็ม"
(ค่าเต็มอาจต่างจาก Excel ที่หลักท้ายๆ เท่านั้น ไม่เกิน 1 ส่วนในพันล้าน ซึ่งการทดสอบยอมรับ)

**แถวที่ 1 (2 kN):**

| คอลัมน์ | ค่าบนจอ | ค่าเต็ม | ค่าใน Excel |
|---|---|---|---|
| `M_F1` | **1.9996** | 1.9996178243273723 | 1.9996178243273723 |
| `M_Q1` | **0.0191** | 0.019112435785383936 | 0.019112435785385 |
| `M_CLS` | **0.5** | 0.5 | 0.5 |
| `M_URES` | **0.0003** | 0.0002889059824002727 | 0.0002889059824002727 |
| `M_U` | **0.2013** | 0.2013175353093462 | 0.2013175353092975 |
| `M_CMC` | **0.21** | 0.21 | 0.21 |
| `M_REPU` | **0.21** | 0.21 | 0.21 |

**Summary** (แสดงค่าเต็ม):

| ช่องสรุป | ค่าบนจอ | ค่าใน Excel |
|---|---|---|
| `SUMMARY_FN` | **50** | 50 |
| `SUMMARY_F0` | **0.06** | 0.06 |
| `SUMMARY_CLS` | **2** | 2 |
| `SUMMARY_LLV` | **0.001** | 0.001 (เจ้าของระบบตัดสิน: 100 × 0.00001 kN; ไม่ได้มาจาก Excel) |

ค่าทั้งหมดในตารางนี้มาจากการทดสอบ `phase49iForceTemplate.test.ts` กรณีที่ 5 ("Test Data check of the guide")
ซึ่งจำลองหน้าจอ Test Data ด้วยข้อมูลชุดเดียวกันนี้ และตรวจว่าค่าบนจอเป็นตามตารางนี้

ถ้าค่าตรงทั้งหมด แปลว่าพิมพ์เทมเพลตถูกต้อง **เสร็จแล้ว ไม่ต้อง Publish**

### ถ้าค่าไม่ตรง

- ช่องสูตรแสดง `…` สีเทา = ยังขาดค่าที่ต้องกรอก ให้ชี้เมาส์ที่ `…` เพื่อดูว่าขาดอะไร (เช่นลืมเลือก REPORT_TO_N หรือ M_STD)
- ช่องสูตรแสดง `⚠` สีแดง = สูตรผิด ให้ชี้เมาส์เพื่อดูข้อความ แล้วกลับไปตรวจสูตรของคอลัมน์นั้นกับคู่มือ
- F1 ไม่ตรงแต่สูตรถูก = สัมประสิทธิ์ของเครื่องมาตรฐานในระบบไม่ตรงกับ Excel (ดูตารางเครื่องมาตรฐานด้านบน)
- UCAL, UDRIFT หรือ ULIN ไม่ตรง = ค่าคงที่ k2–k4 ของเครื่องในหน้า Equipment แท็บ Constants ไม่ตรงกับ Excel
