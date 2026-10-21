# FORCE_RECORD_FINAL.xlsm - every non-empty cell

Generated from docs/reference/FORCE_RECORD_FINAL.xlsm on 2026-10-08. One line per cell: the address, then the formula or typed value, then "=>" and the value Excel last calculated (formulas only).
Named ranges: Accs=JobSetup!$B$30, CalDate=JobSetup!$B$26, CerNumber=JobSetup!$B$33, Customer=JobSetup!$B$12, ID=JobSetup!$B$24, JobID=JobSetup!$B$2, Manufacturer=JobSetup!$B$21, Model=JobSetup!$B$22, SerialNumber=JobSetup!$B$23, UUC=JobSetup!$B$20

## Sheet: JobSetup (A1:J33, visible)
```
A1	'Job Information'
D1	'Note:'
E1	'นำข้อมูลงานจาก'
G1	'https://scs-lims.web.app'
J1	'โดยดำเนินการดังต่อไปนี้'
A2	'Job ID'
B2	'SCS-CAL-26040'
E2	'1. Log in เข้าเว็บไซต์โดยใช้รหัสผ่านที่ได้รับ'
A3	'Title'
B3	'CAL UTM SCG FIBER'
E3	'2. คลิกแถบเมนู Jobs (กดบริเวณโลโก้ 🛢 มุมบนซ้ายเมนูเพื่อขยายแถบเมนู)'
A4	'Status'
B4	'Completed'
E4	'3. เลือกงานที่ต้องการดึงข้อมูล > คลิกแถบ equipments > คลิกปุ่ม Copy (ไอคอน ⿻) '
A5	'Staff'
B5	'Nattawat Rooplor'
E5	'> คลิกที่ Job Information (Highlight สีเหลือง) > กดปุ่ม Crtl + V'
A6	'Contact'
B6	'K.Somkid'
E6	'4. ข้อมูลจะปรากฎในคอลัมน์ B ของหน้านี้ และจะถูกลิงค์ไปยังชีทอื่นที่ตั้งค่าไว้'
A7	'Received'
B7	datetime.datetime(2026, 9, 11, 0, 0)
A8	'Appointment'
B8	datetime.datetime(2026, 9, 11, 0, 0)
E8	'กรณีที่มีการอัพเดทข้อมูล เช่น เพิ่มเติมข้อมูลโหลดเซลล์, เปลี่ยนแปลง Serial Number, เพิ่ม Certificate No.'
A9	'Completed'
E9	'ให้ดำเนินการตามข้อ 3 อีกครั้ง'
A11	'Customer Information'
A12	'Company / Organization'
B12	'SIAM FIBRE CEMENT GROUP COMPANY LIMITED'
A13	'Customer Code'
B13	'CM-26041'
A14	'Address'
B14	'11 Moo 1 Nong Khae Industrial Estate, Nong Khai Nam, Nong Khae, Saraburi 18140'
A15	'Contact Person'
B15	'K.Somkid'
A16	'Phone'
B16	'0867996592'
A17	'Email'
A19	'Equipment'
A20	'Name'
B20	'Universal Testing Machine'
A21	'Manufacturer'
B21	'Zwick/Roell'
A22	'Model'
B22	'Z050'
A23	'Serial Number'
B23	'DO748487'
A24	'Asset tag / ID tag'
B24	'-'
A25	'Calibration Point'
B25	'1000, 2000, 4000, 6000, 8000, 10000, 20000, 30000, 40000, 50000'
A26	'Calibration Date'
B26	datetime.datetime(2026, 9, 11, 0, 0)
A27	'Resolution'
B27	0.01
A28	'Unit'
B28	'N'
A29	'Calibration Methods'
B29	'SCS-CP-01'
A30	'Accessories'
B30	'Load Cell 50 kN, Model: Xforce K, Serial No.:834479'
A31	'Location'
B31	'QC Laboratory'
A32	'Remark'
A33	'Certificate Number'
B33	'SCS-UTM-26084'
```

## Sheet: RawData (A1:Z66, visible)
```
A1	'Request No.'
B1	'Cal. Date'
C1	'UUC Name'
D1	'Manufact.'
E1	'Model'
F1	'S/N'
G1	'ID'
H1	'Accessory'
I1	'Recorded by'
K1	'Recorded Date'
L1	'Reviewed By'
N1	'Reviewed Date'
P1	'Unit Conversion Table'
A2	=IF(JobID="","-",JobID)	=> 'SCS-CAL-26040'
B2	=IF(CalDate="","-",CalDate)	=> datetime.datetime(2026, 9, 11, 0, 0)
C2	=IF(UUC="","-",UUC)	=> 'Universal Testing Machine'
D2	=IF(Manufacturer="","-",Manufacturer)	=> 'Zwick/Roell'
E2	=IF(Model="","-",Model)	=> 'Z050'
F2	=IF(SerialNumber="","-",SerialNumber)	=> 'DO748487'
G2	=IF(ID="","-",ID)	=> '-'
H2	=IF(Accs="","-",Accs)	=> 'Load Cell 50 kN, Model: Xforce K, Serial No.:834479'
I2	=IF(JobSetup!B5="","",JobSetup!B5)	=> 'Nattawat Rooplor'
L2	'Surasit Tangtaweekiat'
P2	'Unit'
Q2	'Factor to N'
R2	'Source'
P3	'N'
Q3	1
R3	'Base unit'
A4	'Preliminary'
B4	True
C4	'No cracks, severe rust, or loose mounting bolts. / ไม่มีรอยแตกร้าว สนิม หรือการหลวมของน็อตยึดเสาและคาน'
H4	'Usage Standard Reference'
P4	'kN'
Q4	1000
R4	'1 kN = 1000 N'
A5	'inspection'
B5	True
C5	'Free of pronounced wear or cracks. / ไม่มีการสึกหรอรุนแรงหรือรอยแตกร้าวที่เห็นได้ชัดรอบตัวเครื่อง'
H5	'Standard ID'
I5	'Name / Serial No. / Capacity'
J5	'Conversion Equation Coefficient (Input→Output Unit)'
M5	'Unit Conversion Used'
N5	'Due Date (Next Cal.)'
P5	'kgF'
Q5	9.80665
R5	'1 kgF = 9.80665 N (standard gravity)'
B6	True
C6	'Grips/platens visually centered and aligned / ปากจับ/แผ่นกดตั้งอยู่ตรงศูนย์กลางและได้แนวระดับด้วยสายตา'
H6	=IF(RefStd!$AA2="","",RefStd!$AA2)	=> 'CAL-TMP-001'
I6	=IF(RefStd!$AA2="","",RefStd!$AB2&" / S/N "&RefStd!$AC2&" / "&RefStd!$AD2)	=> 'Thermo-Hygrometer / S/N SMART1704050462A / -20 to 70 ℃'
J6	=IF(RefStd!$AA2="","",IF(RefStd!$AH2="","n/a",RefStd!$AH2&" ("&RefStd!$AF2&"→"&RefStd!$AG2&")"))	=> 'n/a'
M6	=IF(RefStd!$AA2="","",RefStd!$AI2)	=> 'None'
N6	=IF(RefStd!$AA2="","",TEXT(RefStd!$AE2,"[$-en-US]mmmm d, yyyy;@"))	=> 'December 4, 2026'
P6	'lbf'
Q6	4.4482216153
R6	'1 lbf = 4.4482216153 N'
B7	True
C7	'Smooth, uniform travel without jerking or noise. / การเคลื่อนที่เรียบสม่ำเสมอ ไม่กระตุก หรือมีเสียงดัง'
H7	=IF(RefStd!$AA3="","",RefStd!$AA3)	=> 'CAL-FRC-003'
I7	=IF(RefStd!$AA3="","",RefStd!$AB3&" / S/N "&RefStd!$AC3&" / "&RefStd!$AD3)	=> 'Standard Load Cell / S/N 66841 / 20 kN'
J7	=IF(RefStd!$AA3="","",IF(RefStd!$AH3="","n/a",RefStd!$AH3&" ("&RefStd!$AF3&"→"&RefStd!$AG3&")"))	=> 'Compressive 0.4-2 kN: y=0.000E+00 + 9.991E+00x + -1.081E-01x^2 + 3.418E-01x^3; Tensile 0.4-2 kN: y=0.000E+00 + -9.980E+00x + 2.241E-02x^2 + 5.784E-02x^3; Compressive 2-20 kN: y=0.000E+00 + 9.983E+00x + -1.677E-03x^2 + 9.699E-04x^3; Tensile 2-20 kN: y=0.000E+00 + -9.984E+00x + -1.670E-03x^2 + -1.310E-03x^3 (mV/V→kN)'
M7	=IF(RefStd!$AA3="","",RefStd!$AI3)	=> 'None'
N7	=IF(RefStd!$AA3="","",TEXT(RefStd!$AE3,"[$-en-US]mmmm d, yyyy;@"))	=> 'December 16, 2026'
P7	'gF'
Q7	0.00980665
R7	'1 gF = 0.00980665 N (standard gravity)'
B8	True
C8	'Legible display, stable zero, responds to force. / หน้าจอแสดงผลชัดเจน อ่านง่าย ค่าศูนย์นิ่ง ตอบสนองต่อแรงกด'
H8	=IF(RefStd!$AA4="","",RefStd!$AA4)	=> 'CAL-FRC-004'
I8	=IF(RefStd!$AA4="","",RefStd!$AB4&" / S/N "&RefStd!$AC4&" / "&RefStd!$AD4)	=> 'Standard Load Cell / S/N 66782 / 250 kN'
J8	=IF(RefStd!$AA4="","",IF(RefStd!$AH4="","n/a",RefStd!$AH4&" ("&RefStd!$AF4&"→"&RefStd!$AG4&")"))	=> 'Compressive 10-100 kN: y=0.000E+00 + 1.250E+02x + 2.298E-02x^2 + -3.465E-02x^3; Tensile 10-100 kN: y=0.000E+00 + -1.250E+02x + -1.365E-03x^2 + 1.381E-02x^3; Compressive 100-250 kN: y=0.000E+00 + 1.250E+02x + -2.325E-02x^2 + 5.431E-03x^3; Tensile 100-250 kN: y=0.000E+00 + -1.250E+02x + -3.988E-02x^2 + -1.438E-02x^3 (mV/V→kN)'
M8	=IF(RefStd!$AA4="","",RefStd!$AI4)	=> 'None'
N8	=IF(RefStd!$AA4="","",TEXT(RefStd!$AE4,"[$-en-US]mmmm d, yyyy;@"))	=> 'December 16, 2026'
B9	True
C9	'Clean, stable room, no severe vibration/corrosion. / ห้องสะอาด ไม่มีแรงสั่นสะเทือนหรือสารกัดกร่อนรุนแรง'
H9	=IF(RefStd!$AA5="","",RefStd!$AA5)	=> None
I9	=IF(RefStd!$AA5="","",RefStd!$AB5&" / S/N "&RefStd!$AC5&" / "&RefStd!$AD5)	=> None
J9	=IF(RefStd!$AA5="","",IF(RefStd!$AH5="","n/a",RefStd!$AH5&" ("&RefStd!$AF5&"→"&RefStd!$AG5&")"))	=> None
M9	=IF(RefStd!$AA5="","",RefStd!$AI5)	=> None
N9	=IF(RefStd!$AA5="","",TEXT(RefStd!$AE5,"[$-en-US]mmmm d, yyyy;@"))	=> None
A10	'Note (if any)'
H10	=IF(RefStd!$AA6="","",RefStd!$AA6)	=> None
I10	=IF(RefStd!$AA6="","",RefStd!$AB6&" / S/N "&RefStd!$AC6&" / "&RefStd!$AD6)	=> None
J10	=IF(RefStd!$AA6="","",IF(RefStd!$AH6="","n/a",RefStd!$AH6&" ("&RefStd!$AF6&"→"&RefStd!$AG6&")"))	=> None
M10	=IF(RefStd!$AA6="","",RefStd!$AI6)	=> None
N10	=IF(RefStd!$AA6="","",TEXT(RefStd!$AE6,"[$-en-US]mmmm d, yyyy;@"))	=> None
A11	'Condition of Machine'
C11	=IF(COUNTIF($B$4:$B$9,TRUE)=6,"Normal","Abnormal")	=> 'Normal'
H11	=IF(RefStd!$AA7="","",RefStd!$AA7)	=> None
I11	=IF(RefStd!$AA7="","",RefStd!$AB7&" / S/N "&RefStd!$AC7&" / "&RefStd!$AD7)	=> None
J11	=IF(RefStd!$AA7="","",IF(RefStd!$AH7="","n/a",RefStd!$AH7&" ("&RefStd!$AF7&"→"&RefStd!$AG7&")"))	=> None
M11	=IF(RefStd!$AA7="","",RefStd!$AI7)	=> None
N11	=IF(RefStd!$AA7="","",TEXT(RefStd!$AE7,"[$-en-US]mmmm d, yyyy;@"))	=> None
A13	'1st Direction'
B13	'Tension'
C13	'UUC-Unit (Input)'
D13	'kN'
E13	'STD-Unit (Output)'
F13	'kN'
G13	'Resolution, r'
H13	=JobSetup!$B$27	=> 0.01
B14	'Standard'
C14	=IF($D$13="","UUC-Run-1","UUC-Run-1("&$D$13&")")	=> 'UUC-Run-1(kN)'
D14	'STD-Run-1 (mV/V)'
E14	=IF($F$13="","STD-Force-1","STD-Force-1("&$F$13&")")	=> 'STD-Force-1(kN)'
F14	=IF($D$13="","UUC-Run-2","UUC-Run-2("&$D$13&")")	=> 'UUC-Run-2(kN)'
G14	'STD-Run-2 (mV/V)'
H14	=IF($F$13="","STD-Force-2","STD-Force-2("&$F$13&")")	=> 'STD-Force-2(kN)'
I14	=IF($D$13="","UUC-Run-3","UUC-Run-3("&$D$13&")")	=> 'UUC-Run-3(kN)'
J14	'STD-Run-3 (mV/V)'
K14	=IF($F$13="","STD-Force-3","STD-Force-3("&$F$13&")")	=> 'STD-Force-3(kN)'
L14	=IF($D$13="","UUC-Run-3'","UUC-Run-3'("&$D$13&")")	=> "UUC-Run-3'(kN)"
M14	"STD-Run-3' (mV/V)"
N14	=IF($F$13="","STD-Force-3'","STD-Force-3'("&$F$13&")")	=> "STD-Force-3'(kN)"
A15	=IF($F$13="","Cal. Point","Cal. Point("&$F$13&")")	=> 'Cal. Point(kN)'
B15	'Start Temp. (°C)'
C15	25
F15	25
I15	25.1
L15	25.1
A16	0
B16	=IF(B17="","",B17)	=> 'CAL-FRC-003 - Tensile 2-20 kN'
C16	0
D16	0
E16	=IF(OR(D16="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B16,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B16,RefStd!$A:$A,0))*D16+IFERROR(INDEX(RefStd!$P:$P,MATCH($B16,RefStd!$A:$A,0))*D16^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B16,RefStd!$A:$A,0))*D16^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B16,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0
F16	0
G16	0
H16	=IF(OR(G16="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B16,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B16,RefStd!$A:$A,0))*G16+IFERROR(INDEX(RefStd!$P:$P,MATCH($B16,RefStd!$A:$A,0))*G16^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B16,RefStd!$A:$A,0))*G16^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B16,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0
I16	0
J16	0
K16	=IF(OR(J16="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B16,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B16,RefStd!$A:$A,0))*J16+IFERROR(INDEX(RefStd!$P:$P,MATCH($B16,RefStd!$A:$A,0))*J16^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B16,RefStd!$A:$A,0))*J16^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B16,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0
N16	=IF(OR(M16="",$F$13=""),"",IF(M16="-","-",(INDEX(RefStd!$N:$N,MATCH($B16,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B16,RefStd!$A:$A,0))*M16+IFERROR(INDEX(RefStd!$P:$P,MATCH($B16,RefStd!$A:$A,0))*M16^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B16,RefStd!$A:$A,0))*M16^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B16,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
A17	2
B17	'CAL-FRC-003 - Tensile 2-20 kN'
C17	2
D17	-0.20028
E17	=IF(OR(D17="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B17,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B17,RefStd!$A:$A,0))*D17+IFERROR(INDEX(RefStd!$P:$P,MATCH($B17,RefStd!$A:$A,0))*D17^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B17,RefStd!$A:$A,0))*D17^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B17,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 1.9996178243273723
F17	2
G17	-0.20032
H17	=IF(OR(G17="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B17,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B17,RefStd!$A:$A,0))*G17+IFERROR(INDEX(RefStd!$P:$P,MATCH($B17,RefStd!$A:$A,0))*G17^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B17,RefStd!$A:$A,0))*G17^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B17,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 2.000017179604997
I17	2
J17	-0.20036
K17	=IF(OR(J17="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B17,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B17,RefStd!$A:$A,0))*J17+IFERROR(INDEX(RefStd!$P:$P,MATCH($B17,RefStd!$A:$A,0))*J17^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B17,RefStd!$A:$A,0))*J17^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B17,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 2.0004165348797973
L17	2
M17	-0.2002
N17	=IF(OR(M17="",$F$13=""),"",IF(M17="-","-",(INDEX(RefStd!$N:$N,MATCH($B17,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B17,RefStd!$A:$A,0))*M17+IFERROR(INDEX(RefStd!$P:$P,MATCH($B17,RefStd!$A:$A,0))*M17^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B17,RefStd!$A:$A,0))*M17^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B17,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 1.998819113763644
A18	5
B18	'CAL-FRC-003 - Tensile 2-20 kN'
C18	5.01
D18	-0.50071
E18	=IF(OR(D18="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B18,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B18,RefStd!$A:$A,0))*D18+IFERROR(INDEX(RefStd!$P:$P,MATCH($B18,RefStd!$A:$A,0))*D18^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B18,RefStd!$A:$A,0))*D18^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B18,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 4.999031299934427
F18	5.01
G18	-0.50081
H18	=IF(OR(G18="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B18,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B18,RefStd!$A:$A,0))*G18+IFERROR(INDEX(RefStd!$P:$P,MATCH($B18,RefStd!$A:$A,0))*G18^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B18,RefStd!$A:$A,0))*G18^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B18,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 5.00002967054083
I18	5.01
J18	-0.50091
K18	=IF(OR(J18="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B18,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B18,RefStd!$A:$A,0))*J18+IFERROR(INDEX(RefStd!$P:$P,MATCH($B18,RefStd!$A:$A,0))*J18^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B18,RefStd!$A:$A,0))*J18^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B18,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 5.001028041153187
L18	5
M18	-0.50051
N18	=IF(OR(M18="",$F$13=""),"",IF(M18="-","-",(INDEX(RefStd!$N:$N,MATCH($B18,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B18,RefStd!$A:$A,0))*M18+IFERROR(INDEX(RefStd!$P:$P,MATCH($B18,RefStd!$A:$A,0))*M18^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B18,RefStd!$A:$A,0))*M18^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B18,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 4.99703455873946
A19	10
B19	'CAL-FRC-003 - Tensile 2-20 kN'
C19	10.02
D19	-1.0014
E19	=IF(OR(D19="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B19,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B19,RefStd!$A:$A,0))*D19+IFERROR(INDEX(RefStd!$P:$P,MATCH($B19,RefStd!$A:$A,0))*D19^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B19,RefStd!$A:$A,0))*D19^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B19,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 9.99801202368946
F19	10.02
G19	-1.0016
H19	=IF(OR(G19="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B19,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B19,RefStd!$A:$A,0))*G19+IFERROR(INDEX(RefStd!$P:$P,MATCH($B19,RefStd!$A:$A,0))*G19^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B19,RefStd!$A:$A,0))*G19^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B19,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 10.00000902154987
I19	10.03
J19	-1.0018
K19	=IF(OR(J19="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B19,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B19,RefStd!$A:$A,0))*J19+IFERROR(INDEX(RefStd!$P:$P,MATCH($B19,RefStd!$A:$A,0))*J19^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B19,RefStd!$A:$A,0))*J19^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B19,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 10.002006019591512
L19	10.02
M19	-1.001
N19	=IF(OR(M19="",$F$13=""),"",IF(M19="-","-",(INDEX(RefStd!$N:$N,MATCH($B19,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B19,RefStd!$A:$A,0))*M19+IFERROR(INDEX(RefStd!$P:$P,MATCH($B19,RefStd!$A:$A,0))*M19^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B19,RefStd!$A:$A,0))*M19^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B19,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 9.994018028512107
A20	15
B20	'CAL-FRC-003 - Tensile 2-20 kN'
C20	15.05
D20	-1.50198
E20	=IF(OR(D20="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B20,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B20,RefStd!$A:$A,0))*D20+IFERROR(INDEX(RefStd!$P:$P,MATCH($B20,RefStd!$A:$A,0))*D20^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B20,RefStd!$A:$A,0))*D20^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B20,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 14.997029514288364
F20	15.05
G20	-1.50228
H20	=IF(OR(G20="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B20,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B20,RefStd!$A:$A,0))*G20+IFERROR(INDEX(RefStd!$P:$P,MATCH($B20,RefStd!$A:$A,0))*G20^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B20,RefStd!$A:$A,0))*G20^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B20,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 15.00002598689052
I20	15.06
J20	-1.50258
K20	=IF(OR(J20="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B20,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B20,RefStd!$A:$A,0))*J20+IFERROR(INDEX(RefStd!$P:$P,MATCH($B20,RefStd!$A:$A,0))*J20^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B20,RefStd!$A:$A,0))*J20^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B20,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 15.00302246025457
L20	15.04
M20	-1.50138
N20	=IF(OR(M20="",$F$13=""),"",IF(M20="-","-",(INDEX(RefStd!$N:$N,MATCH($B20,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B20,RefStd!$A:$A,0))*M20+IFERROR(INDEX(RefStd!$P:$P,MATCH($B20,RefStd!$A:$A,0))*M20^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B20,RefStd!$A:$A,0))*M20^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B20,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 14.991036571368872
A21	20
B21	'CAL-FRC-004 - Tensile 10-100 kN'
C21	20.09
D21	-0.15995
E21	=IF(OR(D21="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B21,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B21,RefStd!$A:$A,0))*D21+IFERROR(INDEX(RefStd!$P:$P,MATCH($B21,RefStd!$A:$A,0))*D21^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B21,RefStd!$A:$A,0))*D21^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B21,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 19.996069622022613
F21	20.09
G21	-0.15998
H21	=IF(OR(G21="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B21,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B21,RefStd!$A:$A,0))*G21+IFERROR(INDEX(RefStd!$P:$P,MATCH($B21,RefStd!$A:$A,0))*G21^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B21,RefStd!$A:$A,0))*G21^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B21,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 19.999820029334686
I21	20.09
J21	-0.16001
K21	=IF(OR(J21="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B21,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B21,RefStd!$A:$A,0))*J21+IFERROR(INDEX(RefStd!$P:$P,MATCH($B21,RefStd!$A:$A,0))*J21^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B21,RefStd!$A:$A,0))*J21^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B21,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 20.00357043663237
L21	20.08
M21	-0.15989
N21	=IF(OR(M21="",$F$13=""),"",IF(M21="-","-",(INDEX(RefStd!$N:$N,MATCH($B21,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B21,RefStd!$A:$A,0))*M21+IFERROR(INDEX(RefStd!$P:$P,MATCH($B21,RefStd!$A:$A,0))*M21^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B21,RefStd!$A:$A,0))*M21^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B21,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 19.988568807355325
A22	25
B22	'CAL-FRC-004 - Tensile 10-100 kN'
C22	25.13
D22	-0.19994
E22	=IF(OR(D22="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B22,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B22,RefStd!$A:$A,0))*D22+IFERROR(INDEX(RefStd!$P:$P,MATCH($B22,RefStd!$A:$A,0))*D22^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B22,RefStd!$A:$A,0))*D22^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B22,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 24.99534891661137
F22	25.14
G22	-0.19998
H22	=IF(OR(G22="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B22,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B22,RefStd!$A:$A,0))*G22+IFERROR(INDEX(RefStd!$P:$P,MATCH($B22,RefStd!$A:$A,0))*G22^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B22,RefStd!$A:$A,0))*G22^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B22,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 25.000349431474184
I22	25.14
J22	-0.20002
K22	=IF(OR(J22="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B22,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B22,RefStd!$A:$A,0))*J22+IFERROR(INDEX(RefStd!$P:$P,MATCH($B22,RefStd!$A:$A,0))*J22^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B22,RefStd!$A:$A,0))*J22^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B22,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 25.005349946306126
L22	25.12
M22	-0.19986
N22	=IF(OR(M22="",$F$13=""),"",IF(M22="-","-",(INDEX(RefStd!$N:$N,MATCH($B22,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B22,RefStd!$A:$A,0))*M22+IFERROR(INDEX(RefStd!$P:$P,MATCH($B22,RefStd!$A:$A,0))*M22^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B22,RefStd!$A:$A,0))*M22^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B22,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 24.985347886793132
A23	30
B23	'CAL-FRC-004 - Tensile 10-100 kN'
C23	30.22
D23	-0.23993
E23	=IF(OR(D23="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B23,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B23,RefStd!$A:$A,0))*D23+IFERROR(INDEX(RefStd!$P:$P,MATCH($B23,RefStd!$A:$A,0))*D23^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B23,RefStd!$A:$A,0))*D23^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B23,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 29.99459735495533
F23	30.22
G23	-0.23997
H23	=IF(OR(G23="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B23,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B23,RefStd!$A:$A,0))*G23+IFERROR(INDEX(RefStd!$P:$P,MATCH($B23,RefStd!$A:$A,0))*G23^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B23,RefStd!$A:$A,0))*G23^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B23,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 29.999597836301668
I23	30.23
J23	-0.24002
K23	=IF(OR(J23="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B23,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B23,RefStd!$A:$A,0))*J23+IFERROR(INDEX(RefStd!$P:$P,MATCH($B23,RefStd!$A:$A,0))*J23^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B23,RefStd!$A:$A,0))*J23^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B23,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 30.005848437933725
L23	30.21
M23	-0.23983
N23	=IF(OR(M23="",$F$13=""),"",IF(M23="-","-",(INDEX(RefStd!$N:$N,MATCH($B23,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B23,RefStd!$A:$A,0))*M23+IFERROR(INDEX(RefStd!$P:$P,MATCH($B23,RefStd!$A:$A,0))*M23^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B23,RefStd!$A:$A,0))*M23^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B23,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 29.982096151431232
A24	40
B24	'CAL-FRC-004 - Tensile 10-100 kN'
C24	40.37
D24	-0.3199
E24	=IF(OR(D24="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B24,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B24,RefStd!$A:$A,0))*D24+IFERROR(INDEX(RefStd!$P:$P,MATCH($B24,RefStd!$A:$A,0))*D24^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B24,RefStd!$A:$A,0))*D24^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B24,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 39.99173036968948
F24	40.38
G24	-0.31997
H24	=IF(OR(G24="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B24,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B24,RefStd!$A:$A,0))*G24+IFERROR(INDEX(RefStd!$P:$P,MATCH($B24,RefStd!$A:$A,0))*G24^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B24,RefStd!$A:$A,0))*G24^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B24,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 40.0004810669041
I24	40.39
J24	-0.32003
K24	=IF(OR(J24="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B24,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B24,RefStd!$A:$A,0))*J24+IFERROR(INDEX(RefStd!$P:$P,MATCH($B24,RefStd!$A:$A,0))*J24^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B24,RefStd!$A:$A,0))*J24^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B24,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 40.007981664402614
L24	40.36
M24	-0.31977
N24	=IF(OR(M24="",$F$13=""),"",IF(M24="-","-",(INDEX(RefStd!$N:$N,MATCH($B24,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B24,RefStd!$A:$A,0))*M24+IFERROR(INDEX(RefStd!$P:$P,MATCH($B24,RefStd!$A:$A,0))*M24^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B24,RefStd!$A:$A,0))*M24^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B24,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 39.97547907448228
A25	50
B25	'CAL-FRC-004 - Tensile 10-100 kN'
C25	50.79
D25	-0.39988
E25	=IF(OR(D25="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B25,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B25,RefStd!$A:$A,0))*D25+IFERROR(INDEX(RefStd!$P:$P,MATCH($B25,RefStd!$A:$A,0))*D25^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B25,RefStd!$A:$A,0))*D25^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B25,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 49.989926504260794
F25	50.8
G25	-0.39996
H25	=IF(OR(G25="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B25,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B25,RefStd!$A:$A,0))*G25+IFERROR(INDEX(RefStd!$P:$P,MATCH($B25,RefStd!$A:$A,0))*G25^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B25,RefStd!$A:$A,0))*G25^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B25,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 49.999927092798444
I25	50.81
J25	-0.40004
K25	=IF(OR(J25="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B25,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B25,RefStd!$A:$A,0))*J25+IFERROR(INDEX(RefStd!$P:$P,MATCH($B25,RefStd!$A:$A,0))*J25^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B25,RefStd!$A:$A,0))*J25^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B25,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 50.009927681106554
L25	50.77
M25	-0.39972
N25	=IF(OR(M25="",$F$13=""),"",IF(M25="-","-",(INDEX(RefStd!$N:$N,MATCH($B25,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B25,RefStd!$A:$A,0))*M25+IFERROR(INDEX(RefStd!$P:$P,MATCH($B25,RefStd!$A:$A,0))*M25^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B25,RefStd!$A:$A,0))*M25^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B25,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 49.96992532649703
E26	=IF(OR(D26="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B26,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B26,RefStd!$A:$A,0))*D26+IFERROR(INDEX(RefStd!$P:$P,MATCH($B26,RefStd!$A:$A,0))*D26^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B26,RefStd!$A:$A,0))*D26^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B26,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H26	=IF(OR(G26="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B26,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B26,RefStd!$A:$A,0))*G26+IFERROR(INDEX(RefStd!$P:$P,MATCH($B26,RefStd!$A:$A,0))*G26^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B26,RefStd!$A:$A,0))*G26^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B26,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K26	=IF(OR(J26="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B26,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B26,RefStd!$A:$A,0))*J26+IFERROR(INDEX(RefStd!$P:$P,MATCH($B26,RefStd!$A:$A,0))*J26^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B26,RefStd!$A:$A,0))*J26^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B26,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N26	=IF(OR(M26="",$F$13=""),"",IF(M26="-","-",(INDEX(RefStd!$N:$N,MATCH($B26,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B26,RefStd!$A:$A,0))*M26+IFERROR(INDEX(RefStd!$P:$P,MATCH($B26,RefStd!$A:$A,0))*M26^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B26,RefStd!$A:$A,0))*M26^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B26,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E27	=IF(OR(D27="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B27,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B27,RefStd!$A:$A,0))*D27+IFERROR(INDEX(RefStd!$P:$P,MATCH($B27,RefStd!$A:$A,0))*D27^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B27,RefStd!$A:$A,0))*D27^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B27,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H27	=IF(OR(G27="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B27,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B27,RefStd!$A:$A,0))*G27+IFERROR(INDEX(RefStd!$P:$P,MATCH($B27,RefStd!$A:$A,0))*G27^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B27,RefStd!$A:$A,0))*G27^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B27,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K27	=IF(OR(J27="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B27,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B27,RefStd!$A:$A,0))*J27+IFERROR(INDEX(RefStd!$P:$P,MATCH($B27,RefStd!$A:$A,0))*J27^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B27,RefStd!$A:$A,0))*J27^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B27,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N27	=IF(OR(M27="",$F$13=""),"",IF(M27="-","-",(INDEX(RefStd!$N:$N,MATCH($B27,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B27,RefStd!$A:$A,0))*M27+IFERROR(INDEX(RefStd!$P:$P,MATCH($B27,RefStd!$A:$A,0))*M27^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B27,RefStd!$A:$A,0))*M27^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B27,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E28	=IF(OR(D28="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B28,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B28,RefStd!$A:$A,0))*D28+IFERROR(INDEX(RefStd!$P:$P,MATCH($B28,RefStd!$A:$A,0))*D28^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B28,RefStd!$A:$A,0))*D28^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B28,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H28	=IF(OR(G28="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B28,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B28,RefStd!$A:$A,0))*G28+IFERROR(INDEX(RefStd!$P:$P,MATCH($B28,RefStd!$A:$A,0))*G28^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B28,RefStd!$A:$A,0))*G28^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B28,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K28	=IF(OR(J28="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B28,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B28,RefStd!$A:$A,0))*J28+IFERROR(INDEX(RefStd!$P:$P,MATCH($B28,RefStd!$A:$A,0))*J28^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B28,RefStd!$A:$A,0))*J28^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B28,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N28	=IF(OR(M28="",$F$13=""),"",IF(M28="-","-",(INDEX(RefStd!$N:$N,MATCH($B28,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B28,RefStd!$A:$A,0))*M28+IFERROR(INDEX(RefStd!$P:$P,MATCH($B28,RefStd!$A:$A,0))*M28^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B28,RefStd!$A:$A,0))*M28^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B28,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E29	=IF(OR(D29="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B29,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B29,RefStd!$A:$A,0))*D29+IFERROR(INDEX(RefStd!$P:$P,MATCH($B29,RefStd!$A:$A,0))*D29^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B29,RefStd!$A:$A,0))*D29^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B29,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H29	=IF(OR(G29="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B29,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B29,RefStd!$A:$A,0))*G29+IFERROR(INDEX(RefStd!$P:$P,MATCH($B29,RefStd!$A:$A,0))*G29^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B29,RefStd!$A:$A,0))*G29^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B29,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K29	=IF(OR(J29="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B29,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B29,RefStd!$A:$A,0))*J29+IFERROR(INDEX(RefStd!$P:$P,MATCH($B29,RefStd!$A:$A,0))*J29^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B29,RefStd!$A:$A,0))*J29^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B29,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N29	=IF(OR(M29="",$F$13=""),"",IF(M29="-","-",(INDEX(RefStd!$N:$N,MATCH($B29,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B29,RefStd!$A:$A,0))*M29+IFERROR(INDEX(RefStd!$P:$P,MATCH($B29,RefStd!$A:$A,0))*M29^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B29,RefStd!$A:$A,0))*M29^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B29,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E30	=IF(OR(D30="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B30,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B30,RefStd!$A:$A,0))*D30+IFERROR(INDEX(RefStd!$P:$P,MATCH($B30,RefStd!$A:$A,0))*D30^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B30,RefStd!$A:$A,0))*D30^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B30,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H30	=IF(OR(G30="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B30,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B30,RefStd!$A:$A,0))*G30+IFERROR(INDEX(RefStd!$P:$P,MATCH($B30,RefStd!$A:$A,0))*G30^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B30,RefStd!$A:$A,0))*G30^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B30,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K30	=IF(OR(J30="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B30,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B30,RefStd!$A:$A,0))*J30+IFERROR(INDEX(RefStd!$P:$P,MATCH($B30,RefStd!$A:$A,0))*J30^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B30,RefStd!$A:$A,0))*J30^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B30,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N30	=IF(OR(M30="",$F$13=""),"",IF(M30="-","-",(INDEX(RefStd!$N:$N,MATCH($B30,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B30,RefStd!$A:$A,0))*M30+IFERROR(INDEX(RefStd!$P:$P,MATCH($B30,RefStd!$A:$A,0))*M30^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B30,RefStd!$A:$A,0))*M30^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B30,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E31	=IF(OR(D31="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B31,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B31,RefStd!$A:$A,0))*D31+IFERROR(INDEX(RefStd!$P:$P,MATCH($B31,RefStd!$A:$A,0))*D31^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B31,RefStd!$A:$A,0))*D31^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B31,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H31	=IF(OR(G31="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B31,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B31,RefStd!$A:$A,0))*G31+IFERROR(INDEX(RefStd!$P:$P,MATCH($B31,RefStd!$A:$A,0))*G31^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B31,RefStd!$A:$A,0))*G31^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B31,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K31	=IF(OR(J31="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B31,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B31,RefStd!$A:$A,0))*J31+IFERROR(INDEX(RefStd!$P:$P,MATCH($B31,RefStd!$A:$A,0))*J31^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B31,RefStd!$A:$A,0))*J31^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B31,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N31	=IF(OR(M31="",$F$13=""),"",IF(M31="-","-",(INDEX(RefStd!$N:$N,MATCH($B31,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B31,RefStd!$A:$A,0))*M31+IFERROR(INDEX(RefStd!$P:$P,MATCH($B31,RefStd!$A:$A,0))*M31^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B31,RefStd!$A:$A,0))*M31^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B31,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E32	=IF(OR(D32="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B32,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B32,RefStd!$A:$A,0))*D32+IFERROR(INDEX(RefStd!$P:$P,MATCH($B32,RefStd!$A:$A,0))*D32^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B32,RefStd!$A:$A,0))*D32^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B32,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H32	=IF(OR(G32="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B32,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B32,RefStd!$A:$A,0))*G32+IFERROR(INDEX(RefStd!$P:$P,MATCH($B32,RefStd!$A:$A,0))*G32^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B32,RefStd!$A:$A,0))*G32^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B32,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K32	=IF(OR(J32="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B32,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B32,RefStd!$A:$A,0))*J32+IFERROR(INDEX(RefStd!$P:$P,MATCH($B32,RefStd!$A:$A,0))*J32^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B32,RefStd!$A:$A,0))*J32^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B32,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N32	=IF(OR(M32="",$F$13=""),"",IF(M32="-","-",(INDEX(RefStd!$N:$N,MATCH($B32,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B32,RefStd!$A:$A,0))*M32+IFERROR(INDEX(RefStd!$P:$P,MATCH($B32,RefStd!$A:$A,0))*M32^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B32,RefStd!$A:$A,0))*M32^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B32,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E33	=IF(OR(D33="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B33,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B33,RefStd!$A:$A,0))*D33+IFERROR(INDEX(RefStd!$P:$P,MATCH($B33,RefStd!$A:$A,0))*D33^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B33,RefStd!$A:$A,0))*D33^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B33,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H33	=IF(OR(G33="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B33,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B33,RefStd!$A:$A,0))*G33+IFERROR(INDEX(RefStd!$P:$P,MATCH($B33,RefStd!$A:$A,0))*G33^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B33,RefStd!$A:$A,0))*G33^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B33,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K33	=IF(OR(J33="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B33,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B33,RefStd!$A:$A,0))*J33+IFERROR(INDEX(RefStd!$P:$P,MATCH($B33,RefStd!$A:$A,0))*J33^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B33,RefStd!$A:$A,0))*J33^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B33,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N33	=IF(OR(M33="",$F$13=""),"",IF(M33="-","-",(INDEX(RefStd!$N:$N,MATCH($B33,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B33,RefStd!$A:$A,0))*M33+IFERROR(INDEX(RefStd!$P:$P,MATCH($B33,RefStd!$A:$A,0))*M33^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B33,RefStd!$A:$A,0))*M33^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B33,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E34	=IF(OR(D34="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B34,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B34,RefStd!$A:$A,0))*D34+IFERROR(INDEX(RefStd!$P:$P,MATCH($B34,RefStd!$A:$A,0))*D34^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B34,RefStd!$A:$A,0))*D34^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B34,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H34	=IF(OR(G34="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B34,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B34,RefStd!$A:$A,0))*G34+IFERROR(INDEX(RefStd!$P:$P,MATCH($B34,RefStd!$A:$A,0))*G34^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B34,RefStd!$A:$A,0))*G34^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B34,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K34	=IF(OR(J34="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B34,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B34,RefStd!$A:$A,0))*J34+IFERROR(INDEX(RefStd!$P:$P,MATCH($B34,RefStd!$A:$A,0))*J34^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B34,RefStd!$A:$A,0))*J34^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B34,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N34	=IF(OR(M34="",$F$13=""),"",IF(M34="-","-",(INDEX(RefStd!$N:$N,MATCH($B34,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B34,RefStd!$A:$A,0))*M34+IFERROR(INDEX(RefStd!$P:$P,MATCH($B34,RefStd!$A:$A,0))*M34^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B34,RefStd!$A:$A,0))*M34^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B34,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E35	=IF(OR(D35="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B35,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B35,RefStd!$A:$A,0))*D35+IFERROR(INDEX(RefStd!$P:$P,MATCH($B35,RefStd!$A:$A,0))*D35^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B35,RefStd!$A:$A,0))*D35^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B35,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H35	=IF(OR(G35="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B35,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B35,RefStd!$A:$A,0))*G35+IFERROR(INDEX(RefStd!$P:$P,MATCH($B35,RefStd!$A:$A,0))*G35^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B35,RefStd!$A:$A,0))*G35^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B35,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K35	=IF(OR(J35="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B35,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B35,RefStd!$A:$A,0))*J35+IFERROR(INDEX(RefStd!$P:$P,MATCH($B35,RefStd!$A:$A,0))*J35^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B35,RefStd!$A:$A,0))*J35^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B35,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N35	=IF(OR(M35="",$F$13=""),"",IF(M35="-","-",(INDEX(RefStd!$N:$N,MATCH($B35,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B35,RefStd!$A:$A,0))*M35+IFERROR(INDEX(RefStd!$P:$P,MATCH($B35,RefStd!$A:$A,0))*M35^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B35,RefStd!$A:$A,0))*M35^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B35,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
A36	0
B36	=IF(B17="","",B17)	=> 'CAL-FRC-003 - Tensile 2-20 kN'
C36	0.02
D36	-0.0015
E36	=IF(OR(D36="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B36,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B36,RefStd!$A:$A,0))*D36+IFERROR(INDEX(RefStd!$P:$P,MATCH($B36,RefStd!$A:$A,0))*D36^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B36,RefStd!$A:$A,0))*D36^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B36,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0.014976586183586679
F36	0.02
G36	-0.00148
H36	=IF(OR(G36="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B36,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B36,RefStd!$A:$A,0))*G36+IFERROR(INDEX(RefStd!$P:$P,MATCH($B36,RefStd!$A:$A,0))*G36^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B36,RefStd!$A:$A,0))*G36^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B36,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0.014776898417121005
I36	0.03
J36	-0.00152
K36	=IF(OR(J36="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B36,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B36,RefStd!$A:$A,0))*J36+IFERROR(INDEX(RefStd!$P:$P,MATCH($B36,RefStd!$A:$A,0))*J36^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B36,RefStd!$A:$A,0))*J36^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B36,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0.015176273948721095
N36	=IF(OR(M36="",$F$13=""),"",IF(M36="-","-",(INDEX(RefStd!$N:$N,MATCH($B36,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B36,RefStd!$A:$A,0))*M36+IFERROR(INDEX(RefStd!$P:$P,MATCH($B36,RefStd!$A:$A,0))*M36^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B36,RefStd!$A:$A,0))*M36^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B36,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
B37	'End Temp. (°C)'
C37	25.3
F37	25.3
I37	25.4
L37	25.4
A39	'2nd Direction'
C39	'UUC-Unit (Input)'
D39	'kN'
E39	'STD-Unit (Output)'
F39	'kN'
G39	'Resolution, r'
H39	=JobSetup!$B$27	=> 0.01
B40	'Standard'
C40	=IF($D$13="","UUC-Run-1","UUC-Run-1("&$D$13&")")	=> 'UUC-Run-1(kN)'
D40	'STD-Run-1 (mV/V)'
E40	=IF($F$13="","STD-Force-1","STD-Force-1("&$F$13&")")	=> 'STD-Force-1(kN)'
F40	=IF($D$13="","UUC-Run-2","UUC-Run-2("&$D$13&")")	=> 'UUC-Run-2(kN)'
G40	'STD-Run-2 (mV/V)'
H40	=IF($F$13="","STD-Force-2","STD-Force-2("&$F$13&")")	=> 'STD-Force-2(kN)'
I40	=IF($D$13="","UUC-Run-3","UUC-Run-3("&$D$13&")")	=> 'UUC-Run-3(kN)'
J40	'STD-Run-3 (mV/V)'
K40	=IF($F$13="","STD-Force-3","STD-Force-3("&$F$13&")")	=> 'STD-Force-3(kN)'
L40	=IF($D$13="","UUC-Run-3'","UUC-Run-3'("&$D$13&")")	=> "UUC-Run-3'(kN)"
M40	"STD-Run-3' (mV/V)"
N40	=IF($F$13="","STD-Force-3'","STD-Force-3'("&$F$13&")")	=> "STD-Force-3'(kN)"
A41	=IF($F$13="","Cal. Point","Cal. Point("&$F$13&")")	=> 'Cal. Point(kN)'
B41	'Start Temp. (°C)'
C41	25.3
F41	25.3
I41	25.4
L41	25.4
A42	0
B42	=IF(B43="","",B43)	=> 'CAL-FRC-003 - Compressive 2-20 kN'
C42	0
D42	0
E42	=IF(OR(D42="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B42,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B42,RefStd!$A:$A,0))*D42+IFERROR(INDEX(RefStd!$P:$P,MATCH($B42,RefStd!$A:$A,0))*D42^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B42,RefStd!$A:$A,0))*D42^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B42,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0
F42	0
G42	0
H42	=IF(OR(G42="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B42,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B42,RefStd!$A:$A,0))*G42+IFERROR(INDEX(RefStd!$P:$P,MATCH($B42,RefStd!$A:$A,0))*G42^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B42,RefStd!$A:$A,0))*G42^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B42,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0
I42	0
J42	0
K42	=IF(OR(J42="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B42,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B42,RefStd!$A:$A,0))*J42+IFERROR(INDEX(RefStd!$P:$P,MATCH($B42,RefStd!$A:$A,0))*J42^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B42,RefStd!$A:$A,0))*J42^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B42,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0
N42	=IF(OR(M42="",$F$13=""),"",IF(M42="-","-",(INDEX(RefStd!$N:$N,MATCH($B42,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B42,RefStd!$A:$A,0))*M42+IFERROR(INDEX(RefStd!$P:$P,MATCH($B42,RefStd!$A:$A,0))*M42^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B42,RefStd!$A:$A,0))*M42^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B42,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
A43	2
B43	'CAL-FRC-003 - Compressive 2-20 kN'
C43	2
D43	0.2003
E43	=IF(OR(D43="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B43,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B43,RefStd!$A:$A,0))*D43+IFERROR(INDEX(RefStd!$P:$P,MATCH($B43,RefStd!$A:$A,0))*D43^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B43,RefStd!$A:$A,0))*D43^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B43,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 1.9995637190284472
F43	2
G43	0.20034
H43	=IF(OR(G43="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B43,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B43,RefStd!$A:$A,0))*G43+IFERROR(INDEX(RefStd!$P:$P,MATCH($B43,RefStd!$A:$A,0))*G43^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B43,RefStd!$A:$A,0))*G43^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B43,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 1.9999630224762812
I43	2
J43	0.20038
K43	=IF(OR(J43="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B43,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B43,RefStd!$A:$A,0))*J43+IFERROR(INDEX(RefStd!$P:$P,MATCH($B43,RefStd!$A:$A,0))*J43^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B43,RefStd!$A:$A,0))*J43^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B43,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 2.000362325920614
L43	2
M43	0.20022
N43	=IF(OR(M43="",$F$13=""),"",IF(M43="-","-",(INDEX(RefStd!$N:$N,MATCH($B43,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B43,RefStd!$A:$A,0))*M43+IFERROR(INDEX(RefStd!$P:$P,MATCH($B43,RefStd!$A:$A,0))*M43^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B43,RefStd!$A:$A,0))*M43^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B43,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 1.998765112122274
A44	5
B44	'CAL-FRC-003 - Compressive 2-20 kN'
C44	5.01
D44	0.50077
E44	=IF(OR(D44="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B44,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B44,RefStd!$A:$A,0))*D44+IFERROR(INDEX(RefStd!$P:$P,MATCH($B44,RefStd!$A:$A,0))*D44^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B44,RefStd!$A:$A,0))*D44^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B44,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 4.998958928442137
F44	5.01
G44	0.50087
H44	=IF(OR(G44="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B44,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B44,RefStd!$A:$A,0))*G44+IFERROR(INDEX(RefStd!$P:$P,MATCH($B44,RefStd!$A:$A,0))*G44^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B44,RefStd!$A:$A,0))*G44^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B44,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 4.999957147577677
I44	5.01
J44	0.50097
K44	=IF(OR(J44="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B44,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B44,RefStd!$A:$A,0))*J44+IFERROR(INDEX(RefStd!$P:$P,MATCH($B44,RefStd!$A:$A,0))*J44^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B44,RefStd!$A:$A,0))*J44^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B44,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 5.000955366708824
L44	5
M44	0.50057
N44	=IF(OR(M44="",$F$13=""),"",IF(M44="-","-",(INDEX(RefStd!$N:$N,MATCH($B44,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B44,RefStd!$A:$A,0))*M44+IFERROR(INDEX(RefStd!$P:$P,MATCH($B44,RefStd!$A:$A,0))*M44^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B44,RefStd!$A:$A,0))*M44^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B44,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 4.996962490157857
A45	10
B45	'CAL-FRC-003 - Compressive 2-20 kN'
C45	10.02
D45	1.00156
E45	=IF(OR(D45="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B45,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B45,RefStd!$A:$A,0))*D45+IFERROR(INDEX(RefStd!$P:$P,MATCH($B45,RefStd!$A:$A,0))*D45^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B45,RefStd!$A:$A,0))*D45^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B45,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 9.998007213994239
F45	10.02
G45	1.00176
H45	=IF(OR(G45="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B45,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B45,RefStd!$A:$A,0))*G45+IFERROR(INDEX(RefStd!$P:$P,MATCH($B45,RefStd!$A:$A,0))*G45^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B45,RefStd!$A:$A,0))*G45^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B45,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 10.000003754218165
I45	10.03
J45	1.00196
K45	=IF(OR(J45="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B45,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B45,RefStd!$A:$A,0))*J45+IFERROR(INDEX(RefStd!$P:$P,MATCH($B45,RefStd!$A:$A,0))*J45^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B45,RefStd!$A:$A,0))*J45^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B45,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 10.002000294541125
L45	10.02
M45	1.00116
N45	=IF(OR(M45="",$F$13=""),"",IF(M45="-","-",(INDEX(RefStd!$N:$N,MATCH($B45,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B45,RefStd!$A:$A,0))*M45+IFERROR(INDEX(RefStd!$P:$P,MATCH($B45,RefStd!$A:$A,0))*M45^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B45,RefStd!$A:$A,0))*M45^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B45,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 9.994014133843285
A46	15
B46	'CAL-FRC-003 - Compressive 2-20 kN'
C46	15.05
D46	1.50228
E46	=IF(OR(D46="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B46,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B46,RefStd!$A:$A,0))*D46+IFERROR(INDEX(RefStd!$P:$P,MATCH($B46,RefStd!$A:$A,0))*D46^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B46,RefStd!$A:$A,0))*D46^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B46,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 14.996977178152246
F46	15.05
G46	1.50258
H46	=IF(OR(G46="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B46,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B46,RefStd!$A:$A,0))*G46+IFERROR(INDEX(RefStd!$P:$P,MATCH($B46,RefStd!$A:$A,0))*G46^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B46,RefStd!$A:$A,0))*G46^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B46,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 14.999972579246576
I46	15.06
J46	1.50288
K46	=IF(OR(J46="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B46,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B46,RefStd!$A:$A,0))*J46+IFERROR(INDEX(RefStd!$P:$P,MATCH($B46,RefStd!$A:$A,0))*J46^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B46,RefStd!$A:$A,0))*J46^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B46,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 15.002967980826039
L46	15.04
M46	1.50168
N46	=IF(OR(M46="",$F$13=""),"",IF(M46="-","-",(INDEX(RefStd!$N:$N,MATCH($B46,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B46,RefStd!$A:$A,0))*M46+IFERROR(INDEX(RefStd!$P:$P,MATCH($B46,RefStd!$A:$A,0))*M46^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B46,RefStd!$A:$A,0))*M46^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B46,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 14.990986377418348
A47	20
B47	'CAL-FRC-004 - Compressive 10-100 kN'
C47	20.09
D47	0.15994
E47	=IF(OR(D47="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B47,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B47,RefStd!$A:$A,0))*D47+IFERROR(INDEX(RefStd!$P:$P,MATCH($B47,RefStd!$A:$A,0))*D47^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B47,RefStd!$A:$A,0))*D47^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B47,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 19.995929483345424
F47	20.09
G47	0.15997
H47	=IF(OR(G47="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B47,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B47,RefStd!$A:$A,0))*G47+IFERROR(INDEX(RefStd!$P:$P,MATCH($B47,RefStd!$A:$A,0))*G47^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B47,RefStd!$A:$A,0))*G47^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B47,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 19.999680183717278
I47	20.09
J47	0.16
K47	=IF(OR(J47="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B47,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B47,RefStd!$A:$A,0))*J47+IFERROR(INDEX(RefStd!$P:$P,MATCH($B47,RefStd!$A:$A,0))*J47^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B47,RefStd!$A:$A,0))*J47^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B47,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 20.003430884100574
L47	20.08
M47	0.15988
N47	=IF(OR(M47="",$F$13=""),"",IF(M47="-","-",(INDEX(RefStd!$N:$N,MATCH($B47,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B47,RefStd!$A:$A,0))*M47+IFERROR(INDEX(RefStd!$P:$P,MATCH($B47,RefStd!$A:$A,0))*M47^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B47,RefStd!$A:$A,0))*M47^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B47,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 19.988428082636055
A48	25
B48	'CAL-FRC-004 - Compressive 10-100 kN'
C48	25.13
D48	0.19993
E48	=IF(OR(D48="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B48,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B48,RefStd!$A:$A,0))*D48+IFERROR(INDEX(RefStd!$P:$P,MATCH($B48,RefStd!$A:$A,0))*D48^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B48,RefStd!$A:$A,0))*D48^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B48,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 24.995621022238517
F48	25.14
G48	0.19997
H48	=IF(OR(G48="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B48,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B48,RefStd!$A:$A,0))*G48+IFERROR(INDEX(RefStd!$P:$P,MATCH($B48,RefStd!$A:$A,0))*G48^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B48,RefStd!$A:$A,0))*G48^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B48,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 25.00062196975262
I48	25.14
J48	0.20001
K48	=IF(OR(J48="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B48,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B48,RefStd!$A:$A,0))*J48+IFERROR(INDEX(RefStd!$P:$P,MATCH($B48,RefStd!$A:$A,0))*J48^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B48,RefStd!$A:$A,0))*J48^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B48,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 25.005622917273737
L48	25.12
M48	0.19985
N48	=IF(OR(M48="",$F$13=""),"",IF(M48="-","-",(INDEX(RefStd!$N:$N,MATCH($B48,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B48,RefStd!$A:$A,0))*M48+IFERROR(INDEX(RefStd!$P:$P,MATCH($B48,RefStd!$A:$A,0))*M48^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B48,RefStd!$A:$A,0))*M48^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B48,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 24.985619127231462
A49	30
B49	'CAL-FRC-004 - Compressive 10-100 kN'
C49	30.22
D49	0.23991
E49	=IF(OR(D49="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B49,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B49,RefStd!$A:$A,0))*D49+IFERROR(INDEX(RefStd!$P:$P,MATCH($B49,RefStd!$A:$A,0))*D49^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B49,RefStd!$A:$A,0))*D49^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B49,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 29.994069361709613
F49	30.22
G49	0.23996
H49	=IF(OR(G49="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B49,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B49,RefStd!$A:$A,0))*G49+IFERROR(INDEX(RefStd!$P:$P,MATCH($B49,RefStd!$A:$A,0))*G49^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B49,RefStd!$A:$A,0))*G49^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B49,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 30.000320546581847
I49	30.23
J49	0.24001
K49	=IF(OR(J49="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B49,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B49,RefStd!$A:$A,0))*J49+IFERROR(INDEX(RefStd!$P:$P,MATCH($B49,RefStd!$A:$A,0))*J49^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B49,RefStd!$A:$A,0))*J49^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B49,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 30.006571731444275
L49	30.21
M49	0.23981
N49	=IF(OR(M49="",$F$13=""),"",IF(M49="-","-",(INDEX(RefStd!$N:$N,MATCH($B49,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B49,RefStd!$A:$A,0))*M49+IFERROR(INDEX(RefStd!$P:$P,MATCH($B49,RefStd!$A:$A,0))*M49^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B49,RefStd!$A:$A,0))*M49^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B49,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 29.981566991935832
A50	40
B50	'CAL-FRC-004 - Compressive 10-100 kN'
C50	40.37
D50	0.31988
E50	=IF(OR(D50="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B50,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B50,RefStd!$A:$A,0))*D50+IFERROR(INDEX(RefStd!$P:$P,MATCH($B50,RefStd!$A:$A,0))*D50^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B50,RefStd!$A:$A,0))*D50^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B50,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 39.99218422511264
F50	40.38
G50	0.31994
H50	=IF(OR(G50="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B50,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B50,RefStd!$A:$A,0))*G50+IFERROR(INDEX(RefStd!$P:$P,MATCH($B50,RefStd!$A:$A,0))*G50^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B50,RefStd!$A:$A,0))*G50^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B50,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 39.99968558827141
I50	40.39
J50	0.32001
K50	=IF(OR(J50="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B50,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B50,RefStd!$A:$A,0))*J50+IFERROR(INDEX(RefStd!$P:$P,MATCH($B50,RefStd!$A:$A,0))*J50^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B50,RefStd!$A:$A,0))*J50^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B50,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 40.00843717852981
L50	40.36
M50	0.31975
N50	=IF(OR(M50="",$F$13=""),"",IF(M50="-","-",(INDEX(RefStd!$N:$N,MATCH($B50,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B50,RefStd!$A:$A,0))*M50+IFERROR(INDEX(RefStd!$P:$P,MATCH($B50,RefStd!$A:$A,0))*M50^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B50,RefStd!$A:$A,0))*M50^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B50,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 39.97593127134838
A51	50
B51	'CAL-FRC-004 - Compressive 10-100 kN'
C51	50.79
D51	0.39985
E51	=IF(OR(D51="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B51,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B51,RefStd!$A:$A,0))*D51+IFERROR(INDEX(RefStd!$P:$P,MATCH($B51,RefStd!$A:$A,0))*D51^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B51,RefStd!$A:$A,0))*D51^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B51,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 49.9901677439879
F51	50.8
G51	0.39993
H51	=IF(OR(G51="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B51,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B51,RefStd!$A:$A,0))*G51+IFERROR(INDEX(RefStd!$P:$P,MATCH($B51,RefStd!$A:$A,0))*G51^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B51,RefStd!$A:$A,0))*G51^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B51,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 50.000169376884756
I51	50.81
J51	0.40001
K51	=IF(OR(J51="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B51,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B51,RefStd!$A:$A,0))*J51+IFERROR(INDEX(RefStd!$P:$P,MATCH($B51,RefStd!$A:$A,0))*J51^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B51,RefStd!$A:$A,0))*J51^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B51,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 50.010171009543654
L51	50.77
M51	0.39969
N51	=IF(OR(M51="",$F$13=""),"",IF(M51="-","-",(INDEX(RefStd!$N:$N,MATCH($B51,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B51,RefStd!$A:$A,0))*M51+IFERROR(INDEX(RefStd!$P:$P,MATCH($B51,RefStd!$A:$A,0))*M51^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B51,RefStd!$A:$A,0))*M51^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B51,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> 49.97016447748073
E52	=IF(OR(D52="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B52,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B52,RefStd!$A:$A,0))*D52+IFERROR(INDEX(RefStd!$P:$P,MATCH($B52,RefStd!$A:$A,0))*D52^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B52,RefStd!$A:$A,0))*D52^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B52,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H52	=IF(OR(G52="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B52,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B52,RefStd!$A:$A,0))*G52+IFERROR(INDEX(RefStd!$P:$P,MATCH($B52,RefStd!$A:$A,0))*G52^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B52,RefStd!$A:$A,0))*G52^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B52,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K52	=IF(OR(J52="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B52,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B52,RefStd!$A:$A,0))*J52+IFERROR(INDEX(RefStd!$P:$P,MATCH($B52,RefStd!$A:$A,0))*J52^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B52,RefStd!$A:$A,0))*J52^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B52,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N52	=IF(OR(M52="",$F$13=""),"",IF(M52="-","-",(INDEX(RefStd!$N:$N,MATCH($B52,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B52,RefStd!$A:$A,0))*M52+IFERROR(INDEX(RefStd!$P:$P,MATCH($B52,RefStd!$A:$A,0))*M52^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B52,RefStd!$A:$A,0))*M52^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B52,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E53	=IF(OR(D53="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B53,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B53,RefStd!$A:$A,0))*D53+IFERROR(INDEX(RefStd!$P:$P,MATCH($B53,RefStd!$A:$A,0))*D53^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B53,RefStd!$A:$A,0))*D53^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B53,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H53	=IF(OR(G53="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B53,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B53,RefStd!$A:$A,0))*G53+IFERROR(INDEX(RefStd!$P:$P,MATCH($B53,RefStd!$A:$A,0))*G53^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B53,RefStd!$A:$A,0))*G53^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B53,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K53	=IF(OR(J53="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B53,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B53,RefStd!$A:$A,0))*J53+IFERROR(INDEX(RefStd!$P:$P,MATCH($B53,RefStd!$A:$A,0))*J53^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B53,RefStd!$A:$A,0))*J53^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B53,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N53	=IF(OR(M53="",$F$13=""),"",IF(M53="-","-",(INDEX(RefStd!$N:$N,MATCH($B53,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B53,RefStd!$A:$A,0))*M53+IFERROR(INDEX(RefStd!$P:$P,MATCH($B53,RefStd!$A:$A,0))*M53^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B53,RefStd!$A:$A,0))*M53^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B53,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E54	=IF(OR(D54="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B54,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B54,RefStd!$A:$A,0))*D54+IFERROR(INDEX(RefStd!$P:$P,MATCH($B54,RefStd!$A:$A,0))*D54^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B54,RefStd!$A:$A,0))*D54^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B54,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H54	=IF(OR(G54="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B54,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B54,RefStd!$A:$A,0))*G54+IFERROR(INDEX(RefStd!$P:$P,MATCH($B54,RefStd!$A:$A,0))*G54^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B54,RefStd!$A:$A,0))*G54^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B54,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K54	=IF(OR(J54="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B54,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B54,RefStd!$A:$A,0))*J54+IFERROR(INDEX(RefStd!$P:$P,MATCH($B54,RefStd!$A:$A,0))*J54^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B54,RefStd!$A:$A,0))*J54^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B54,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N54	=IF(OR(M54="",$F$13=""),"",IF(M54="-","-",(INDEX(RefStd!$N:$N,MATCH($B54,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B54,RefStd!$A:$A,0))*M54+IFERROR(INDEX(RefStd!$P:$P,MATCH($B54,RefStd!$A:$A,0))*M54^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B54,RefStd!$A:$A,0))*M54^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B54,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E55	=IF(OR(D55="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B55,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B55,RefStd!$A:$A,0))*D55+IFERROR(INDEX(RefStd!$P:$P,MATCH($B55,RefStd!$A:$A,0))*D55^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B55,RefStd!$A:$A,0))*D55^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B55,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H55	=IF(OR(G55="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B55,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B55,RefStd!$A:$A,0))*G55+IFERROR(INDEX(RefStd!$P:$P,MATCH($B55,RefStd!$A:$A,0))*G55^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B55,RefStd!$A:$A,0))*G55^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B55,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K55	=IF(OR(J55="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B55,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B55,RefStd!$A:$A,0))*J55+IFERROR(INDEX(RefStd!$P:$P,MATCH($B55,RefStd!$A:$A,0))*J55^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B55,RefStd!$A:$A,0))*J55^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B55,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N55	=IF(OR(M55="",$F$13=""),"",IF(M55="-","-",(INDEX(RefStd!$N:$N,MATCH($B55,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B55,RefStd!$A:$A,0))*M55+IFERROR(INDEX(RefStd!$P:$P,MATCH($B55,RefStd!$A:$A,0))*M55^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B55,RefStd!$A:$A,0))*M55^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B55,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E56	=IF(OR(D56="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B56,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B56,RefStd!$A:$A,0))*D56+IFERROR(INDEX(RefStd!$P:$P,MATCH($B56,RefStd!$A:$A,0))*D56^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B56,RefStd!$A:$A,0))*D56^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B56,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H56	=IF(OR(G56="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B56,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B56,RefStd!$A:$A,0))*G56+IFERROR(INDEX(RefStd!$P:$P,MATCH($B56,RefStd!$A:$A,0))*G56^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B56,RefStd!$A:$A,0))*G56^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B56,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K56	=IF(OR(J56="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B56,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B56,RefStd!$A:$A,0))*J56+IFERROR(INDEX(RefStd!$P:$P,MATCH($B56,RefStd!$A:$A,0))*J56^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B56,RefStd!$A:$A,0))*J56^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B56,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N56	=IF(OR(M56="",$F$13=""),"",IF(M56="-","-",(INDEX(RefStd!$N:$N,MATCH($B56,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B56,RefStd!$A:$A,0))*M56+IFERROR(INDEX(RefStd!$P:$P,MATCH($B56,RefStd!$A:$A,0))*M56^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B56,RefStd!$A:$A,0))*M56^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B56,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E57	=IF(OR(D57="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B57,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B57,RefStd!$A:$A,0))*D57+IFERROR(INDEX(RefStd!$P:$P,MATCH($B57,RefStd!$A:$A,0))*D57^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B57,RefStd!$A:$A,0))*D57^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B57,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H57	=IF(OR(G57="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B57,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B57,RefStd!$A:$A,0))*G57+IFERROR(INDEX(RefStd!$P:$P,MATCH($B57,RefStd!$A:$A,0))*G57^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B57,RefStd!$A:$A,0))*G57^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B57,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K57	=IF(OR(J57="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B57,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B57,RefStd!$A:$A,0))*J57+IFERROR(INDEX(RefStd!$P:$P,MATCH($B57,RefStd!$A:$A,0))*J57^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B57,RefStd!$A:$A,0))*J57^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B57,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N57	=IF(OR(M57="",$F$13=""),"",IF(M57="-","-",(INDEX(RefStd!$N:$N,MATCH($B57,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B57,RefStd!$A:$A,0))*M57+IFERROR(INDEX(RefStd!$P:$P,MATCH($B57,RefStd!$A:$A,0))*M57^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B57,RefStd!$A:$A,0))*M57^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B57,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E58	=IF(OR(D58="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B58,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B58,RefStd!$A:$A,0))*D58+IFERROR(INDEX(RefStd!$P:$P,MATCH($B58,RefStd!$A:$A,0))*D58^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B58,RefStd!$A:$A,0))*D58^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B58,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H58	=IF(OR(G58="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B58,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B58,RefStd!$A:$A,0))*G58+IFERROR(INDEX(RefStd!$P:$P,MATCH($B58,RefStd!$A:$A,0))*G58^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B58,RefStd!$A:$A,0))*G58^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B58,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K58	=IF(OR(J58="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B58,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B58,RefStd!$A:$A,0))*J58+IFERROR(INDEX(RefStd!$P:$P,MATCH($B58,RefStd!$A:$A,0))*J58^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B58,RefStd!$A:$A,0))*J58^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B58,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N58	=IF(OR(M58="",$F$13=""),"",IF(M58="-","-",(INDEX(RefStd!$N:$N,MATCH($B58,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B58,RefStd!$A:$A,0))*M58+IFERROR(INDEX(RefStd!$P:$P,MATCH($B58,RefStd!$A:$A,0))*M58^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B58,RefStd!$A:$A,0))*M58^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B58,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E59	=IF(OR(D59="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B59,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B59,RefStd!$A:$A,0))*D59+IFERROR(INDEX(RefStd!$P:$P,MATCH($B59,RefStd!$A:$A,0))*D59^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B59,RefStd!$A:$A,0))*D59^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B59,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H59	=IF(OR(G59="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B59,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B59,RefStd!$A:$A,0))*G59+IFERROR(INDEX(RefStd!$P:$P,MATCH($B59,RefStd!$A:$A,0))*G59^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B59,RefStd!$A:$A,0))*G59^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B59,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K59	=IF(OR(J59="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B59,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B59,RefStd!$A:$A,0))*J59+IFERROR(INDEX(RefStd!$P:$P,MATCH($B59,RefStd!$A:$A,0))*J59^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B59,RefStd!$A:$A,0))*J59^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B59,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N59	=IF(OR(M59="",$F$13=""),"",IF(M59="-","-",(INDEX(RefStd!$N:$N,MATCH($B59,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B59,RefStd!$A:$A,0))*M59+IFERROR(INDEX(RefStd!$P:$P,MATCH($B59,RefStd!$A:$A,0))*M59^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B59,RefStd!$A:$A,0))*M59^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B59,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E60	=IF(OR(D60="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B60,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B60,RefStd!$A:$A,0))*D60+IFERROR(INDEX(RefStd!$P:$P,MATCH($B60,RefStd!$A:$A,0))*D60^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B60,RefStd!$A:$A,0))*D60^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B60,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H60	=IF(OR(G60="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B60,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B60,RefStd!$A:$A,0))*G60+IFERROR(INDEX(RefStd!$P:$P,MATCH($B60,RefStd!$A:$A,0))*G60^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B60,RefStd!$A:$A,0))*G60^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B60,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K60	=IF(OR(J60="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B60,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B60,RefStd!$A:$A,0))*J60+IFERROR(INDEX(RefStd!$P:$P,MATCH($B60,RefStd!$A:$A,0))*J60^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B60,RefStd!$A:$A,0))*J60^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B60,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N60	=IF(OR(M60="",$F$13=""),"",IF(M60="-","-",(INDEX(RefStd!$N:$N,MATCH($B60,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B60,RefStd!$A:$A,0))*M60+IFERROR(INDEX(RefStd!$P:$P,MATCH($B60,RefStd!$A:$A,0))*M60^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B60,RefStd!$A:$A,0))*M60^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B60,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
E61	=IF(OR(D61="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B61,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B61,RefStd!$A:$A,0))*D61+IFERROR(INDEX(RefStd!$P:$P,MATCH($B61,RefStd!$A:$A,0))*D61^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B61,RefStd!$A:$A,0))*D61^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B61,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
H61	=IF(OR(G61="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B61,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B61,RefStd!$A:$A,0))*G61+IFERROR(INDEX(RefStd!$P:$P,MATCH($B61,RefStd!$A:$A,0))*G61^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B61,RefStd!$A:$A,0))*G61^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B61,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
K61	=IF(OR(J61="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B61,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B61,RefStd!$A:$A,0))*J61+IFERROR(INDEX(RefStd!$P:$P,MATCH($B61,RefStd!$A:$A,0))*J61^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B61,RefStd!$A:$A,0))*J61^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B61,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> None
N61	=IF(OR(M61="",$F$13=""),"",IF(M61="-","-",(INDEX(RefStd!$N:$N,MATCH($B61,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B61,RefStd!$A:$A,0))*M61+IFERROR(INDEX(RefStd!$P:$P,MATCH($B61,RefStd!$A:$A,0))*M61^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B61,RefStd!$A:$A,0))*M61^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B61,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
A62	0
B62	=IF(B43="","",B43)	=> 'CAL-FRC-003 - Compressive 2-20 kN'
C62	0.02
D62	0.0015
E62	=IF(OR(D62="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B62,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B62,RefStd!$A:$A,0))*D62+IFERROR(INDEX(RefStd!$P:$P,MATCH($B62,RefStd!$A:$A,0))*D62^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B62,RefStd!$A:$A,0))*D62^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B62,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0.014974708227706779
F62	0.02
G62	0.00148
H62	=IF(OR(G62="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B62,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B62,RefStd!$A:$A,0))*G62+IFERROR(INDEX(RefStd!$P:$P,MATCH($B62,RefStd!$A:$A,0))*G62^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B62,RefStd!$A:$A,0))*G62^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B62,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0.014775045500893121
I62	0.03
J62	0.00152
K62	=IF(OR(J62="",$F$13=""),"",(INDEX(RefStd!$N:$N,MATCH($B62,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B62,RefStd!$A:$A,0))*J62+IFERROR(INDEX(RefStd!$P:$P,MATCH($B62,RefStd!$A:$A,0))*J62^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B62,RefStd!$A:$A,0))*J62^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B62,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0)))	=> 0.01517437095318227
N62	=IF(OR(M62="",$F$13=""),"",IF(M62="-","-",(INDEX(RefStd!$N:$N,MATCH($B62,RefStd!$A:$A,0))+INDEX(RefStd!$O:$O,MATCH($B62,RefStd!$A:$A,0))*M62+IFERROR(INDEX(RefStd!$P:$P,MATCH($B62,RefStd!$A:$A,0))*M62^2,0)+IFERROR(INDEX(RefStd!$Q:$Q,MATCH($B62,RefStd!$A:$A,0))*M62^3,0))*INDEX($Q:$Q,MATCH(INDEX(RefStd!$M:$M,MATCH($B62,RefStd!$A:$A,0)),$P:$P,0))/INDEX($Q:$Q,MATCH($F$13,$P:$P,0))))	=> None
B63	'End Temp. (°C)'
C63	25.6
F63	25.6
I63	25.7
L63	25.7
A64	'Note/Remark'
```

## Sheet: RelErr (A1:S83, visible)
```
A1	'Request No.'
C1	'UUC Name'
D1	'Manufact.'
E1	'Model'
F1	'S/N'
G1	'ID'
H1	'Accessory'
I1	'Recorded by'
K1	'Recorded Date'
L1	'Reviewed By'
N1	'Reviewed Date'
R1	'Unit conversion factors (helper — outside print area)'
A2	=IF(JobID="","-",JobID)	=> 'SCS-CAL-26040'
C2	=IF(UUC="","-",UUC)	=> 'Universal Testing Machine'
D2	=IF(Manufacturer="","-",Manufacturer)	=> 'Zwick/Roell'
E2	=IF(Model="","-",Model)	=> 'Z050'
F2	=IF(SerialNumber="","-",SerialNumber)	=> 'DO748487'
G2	=IF(ID="","-",ID)	=> '-'
H2	=IF(Accs="","-",Accs)	=> 'Load Cell 50 kN, Model: Xforce K, Serial No.:834479'
I2	=IF(JobSetup!B5="","",JobSetup!B5)	=> 'Nattawat Rooplor'
L2	'Surasit Tangtaweekiat'
R2	'Dir1 UUC factor (→N)'
S2	=IFERROR(INDEX(RawData!$Q$3:$Q$7,MATCH(RawData!$D$13,RawData!$P$3:$P$7,0)),1)	=> 1000
R3	'Dir1 STD factor (→N)'
S3	=IFERROR(INDEX(RawData!$Q$3:$Q$7,MATCH(RawData!$F$13,RawData!$P$3:$P$7,0)),1)	=> 1000
A4	'Table 1 — Symbols and Classification Reference (ISO 7500-1:2018)'
R4	'Dir2 UUC factor (→N)'
S4	=IFERROR(INDEX(RawData!$Q$3:$Q$7,MATCH(RawData!$D$39,RawData!$P$3:$P$7,0)),1)	=> 1000
A5	'Name'
C5	'Unit'
D5	'Meaning'
R5	'Dir2 STD factor (→N)'
S5	=IFERROR(INDEX(RawData!$Q$3:$Q$7,MATCH(RawData!$F$39,RawData!$P$3:$P$7,0)),1)	=> 1000
A6	'Relative indication error (per run)'
C6	'%'
D6	'qᵢ = (Fᵢ − F) / F × 100, for each of the 3 increasing-force runs'
A7	'Mean relative indication error'
C7	'%'
D7	'q = (q1 + q2 + q3) / 3'
A8	'Relative repeatability error'
C8	'%'
D8	'b = qmax − qmin (across the 3 runs)'
A9	'Relative reversibility error'
C9	'%'
D9	'v = (F − F\') / F × 100. Shown as "-" if no backward (reverse) reading was recorded. Not used in point classification per ISO 7500-1 Note (a).'
A10	'Relative zero error'
C10	'%'
D10	'f0 = F0 / FN × 100. F0 = residual reading after force removal (RawData row 37/64). FN = highest calibration point tested in that direction/range.'
A11	'Relative resolution'
C11	'%'
D11	'a = r / Fi × 100. r = resolution of the force indicator (RawData!H13 or H40).'
A13	'Table 2 — Maximum Permissible Values (ISO 7500-1:2018, Table 2)'
A14	'Class'
B14	'q (indication)'
C14	'b (repeatability)'
D14	'v (reversibility)'
E14	'f0 (zero)'
F14	'a (resolution)'
A15	0.5
B15	0.5
C15	0.5
D15	0.75
E15	0.05
F15	0.25
A16	1
B16	1
C16	1
D16	1.5
E16	0.1
F16	0.5
A17	2
B17	2
C17	2
D17	3
E17	0.2
F17	1
A18	3
B18	3
C18	3
D18	4.5
E18	0.3
F18	1.5
A19	'All values are maximum permissible (absolute value of the metric must not exceed these). v is informational only per ISO 7500-1 Note (a) — not used for classification.'
A21	'1st Direction'
B21	=RawData!B13	=> 'Tension'
A22	'Cal. Point'
B22	'F1 (UUC)'
C22	'F1 (STD)'
D22	'q1'
E22	'F2 (UUC)'
F22	'F2 (STD)'
G22	'q2'
H22	'F3 (UUC)'
I22	'F3 (STD)'
J22	'q3'
K22	'q (mean)'
L22	'b'
M22	"F' (Rev.)"
N22	'v'
O22	'a'
P22	'Point Class'
A23	'N'
B23	'N'
C23	'N'
D23	'%'
E23	'N'
F23	'N'
G23	'%'
H23	'N'
I23	'N'
J23	'%'
K23	'%'
L23	'%'
M23	'N'
N23	'%'
O23	'%'
P23	'-'
A24	=IF(RawData!A16="","-",RawData!A16)	=> 0
B24	=IF($A24="-","-",RawData!C16)	=> 0
C24	=IF($A24="-","-",RawData!E16)	=> 0
D24	=IF(OR($C24=0,$C24="-",$C24=""),"-",(($B24*$S$2-$C24*$S$3)/($C24*$S$3))*100)	=> '-'
E24	=IF($A24="-","-",RawData!F16)	=> 0
F24	=IF($A24="-","-",RawData!H16)	=> 0
G24	=IF(OR($F24=0,$F24="-",$F24=""),"-",(($E24*$S$2-$F24*$S$3)/($F24*$S$3))*100)	=> '-'
H24	=IF($A24="-","-",RawData!I16)	=> 0
I24	=IF($A24="-","-",RawData!K16)	=> 0
J24	=IF(OR($I24=0,$I24="-",$I24=""),"-",(($H24*$S$2-$I24*$S$3)/($I24*$S$3))*100)	=> '-'
K24	=IF(OR(D24="-",G24="-",J24="-"),"-",AVERAGE(D24,G24,J24))	=> '-'
L24	=IF(OR(D24="-",G24="-",J24="-"),"-",MAX(D24,G24,J24)-MIN(D24,G24,J24))	=> '-'
M24	=IF(OR($A24="-",RawData!N16="-"),"-",RawData!N16)	=> None
N24	=IF(OR($A24="-",$M24="-",COUNT($C24,$F24,$I24)<3),"-",IFERROR((AVERAGE($C24,$F24,$I24)-$M24)/AVERAGE($C24,$F24,$I24)*100,"-"))	=> '-'
O24	=IF(OR($A24="-",$A24=0,RawData!$H$13=""),"-",RawData!$H$13/$A24*100)	=> '-'
P24	=IF(OR(K24="-",L24="-"),"-",IF(AND(ABS(K24)<=$B$15,ABS(L24)<=$C$15,IF(N24="-",TRUE,ABS(N24)<=$D$15),IF(O24="-",TRUE,ABS(O24)<=$F$15)),0.5,IF(AND(ABS(K24)<=$B$16,ABS(L24)<=$C$16,IF(N24="-",TRUE,ABS(N24)<=$D$16),IF(O24="-",TRUE,ABS(O24)<=$F$16)),1,IF(AND(ABS(K24)<=$B$17,ABS(L24)<=$C$17,IF(N24="-",TRUE,ABS(N24)<=$D$17),IF(O24="-",TRUE,ABS(O24)<=$F$17)),2,IF(AND(ABS(K24)<=$B$18,ABS(L24)<=$C$18,IF(N24="-",TRUE,ABS(N24)<=$D$18),IF(O24="-",TRUE,ABS(O24)<=$F$18)),3,"N/A")))))	=> '-'
A25	=IF(RawData!A17="","-",RawData!A17)	=> 2
B25	=IF($A25="-","-",RawData!C17)	=> 2
C25	=IF($A25="-","-",RawData!E17)	=> 1.9996178243273723
D25	=IF(OR($C25=0,$C25="-"),"-",(($B25*$S$2-$C25*$S$3)/($C25*$S$3))*100)	=> 0.019112435785385
E25	=IF($A25="-","-",RawData!F17)	=> 2
F25	=IF($A25="-","-",RawData!H17)	=> 2.000017179604997
G25	=IF(OR($F25=0,$F25="-"),"-",(($E25*$S$2-$F25*$S$3)/($F25*$S$3))*100)	=> -0.0008589728714290326
H25	=IF($A25="-","-",RawData!I17)	=> 2
I25	=IF($A25="-","-",RawData!K17)	=> 2.0004165348797973
J25	=IF(OR($I25=0,$I25="-"),"-",(($H25*$S$2-$I25*$S$3)/($I25*$S$3))*100)	=> -0.020822407360395624
K25	=IF(OR(D25="-",G25="-",J25="-"),"-",AVERAGE(D25,G25,J25))	=> -0.0008563148154798854
L25	=IF(OR(D25="-",G25="-",J25="-"),"-",MAX(D25,G25,J25)-MIN(D25,G25,J25))	=> 0.03993484314578062
M25	=IF(OR($A25="-",RawData!N17="-"),"-",RawData!N17)	=> 1.998819113763644
N25	=IF(OR($A25="-",$M25="-",COUNT($C25,$F25,$I25)<3),"-",IFERROR((AVERAGE($C25,$F25,$I25)-$M25)/AVERAGE($C25,$F25,$I25)*100,"-"))	=> 0.05990277746756952
O25	=IF(OR($A25="-",$A25=0,RawData!$H$13=""),"-",RawData!$H$13/$A25*100)	=> 0.5
P25	=IF(OR(K25="-",L25="-"),"-",IF(AND(ABS(K25)<=$B$15,ABS(L25)<=$C$15,IF(N25="-",TRUE,ABS(N25)<=$D$15),IF(O25="-",TRUE,ABS(O25)<=$F$15)),0.5,IF(AND(ABS(K25)<=$B$16,ABS(L25)<=$C$16,IF(N25="-",TRUE,ABS(N25)<=$D$16),IF(O25="-",TRUE,ABS(O25)<=$F$16)),1,IF(AND(ABS(K25)<=$B$17,ABS(L25)<=$C$17,IF(N25="-",TRUE,ABS(N25)<=$D$17),IF(O25="-",TRUE,ABS(O25)<=$F$17)),2,IF(AND(ABS(K25)<=$B$18,ABS(L25)<=$C$18,IF(N25="-",TRUE,ABS(N25)<=$D$18),IF(O25="-",TRUE,ABS(O25)<=$F$18)),3,"N/A")))))	=> 1
A26	=IF(RawData!A18="","-",RawData!A18)	=> 5
B26	=IF($A26="-","-",RawData!C18)	=> 5.01
C26	=IF($A26="-","-",RawData!E18)	=> 4.999031299934427
D26	=IF(OR($C26=0,$C26="-"),"-",(($B26*$S$2-$C26*$S$3)/($C26*$S$3))*100)	=> 0.2194165110691942
E26	=IF($A26="-","-",RawData!F18)	=> 5.01
F26	=IF($A26="-","-",RawData!H18)	=> 5.00002967054083
G26	=IF(OR($F26=0,$F26="-"),"-",(($E26*$S$2-$F26*$S$3)/($F26*$S$3))*100)	=> 0.19940540589015232
H26	=IF($A26="-","-",RawData!I18)	=> 5.01
I26	=IF($A26="-","-",RawData!K18)	=> 5.001028041153187
J26	=IF(OR($I26=0,$I26="-"),"-",(($H26*$S$2-$I26*$S$3)/($I26*$S$3))*100)	=> 0.17940229034875732
K26	=IF(OR(D26="-",G26="-",J26="-"),"-",AVERAGE(D26,G26,J26))	=> 0.19940806910270129
L26	=IF(OR(D26="-",G26="-",J26="-"),"-",MAX(D26,G26,J26)-MIN(D26,G26,J26))	=> 0.040014220720436866
M26	=IF(OR($A26="-",RawData!N18="-"),"-",RawData!N18)	=> 4.99703455873946
N26	=IF(OR($A26="-",$M26="-",COUNT($C26,$F26,$I26)<3),"-",IFERROR((AVERAGE($C26,$F26,$I26)-$M26)/AVERAGE($C26,$F26,$I26)*100,"-"))	=> 0.059901880602826044
O26	=IF(OR($A26="-",$A26=0,RawData!$H$13=""),"-",RawData!$H$13/$A26*100)	=> 0.2
P26	=IF(OR(K26="-",L26="-"),"-",IF(AND(ABS(K26)<=$B$15,ABS(L26)<=$C$15,IF(N26="-",TRUE,ABS(N26)<=$D$15),IF(O26="-",TRUE,ABS(O26)<=$F$15)),0.5,IF(AND(ABS(K26)<=$B$16,ABS(L26)<=$C$16,IF(N26="-",TRUE,ABS(N26)<=$D$16),IF(O26="-",TRUE,ABS(O26)<=$F$16)),1,IF(AND(ABS(K26)<=$B$17,ABS(L26)<=$C$17,IF(N26="-",TRUE,ABS(N26)<=$D$17),IF(O26="-",TRUE,ABS(O26)<=$F$17)),2,IF(AND(ABS(K26)<=$B$18,ABS(L26)<=$C$18,IF(N26="-",TRUE,ABS(N26)<=$D$18),IF(O26="-",TRUE,ABS(O26)<=$F$18)),3,"N/A")))))	=> 0.5
A27	=IF(RawData!A19="","-",RawData!A19)	=> 10
B27	=IF($A27="-","-",RawData!C19)	=> 10.02
C27	=IF($A27="-","-",RawData!E19)	=> 9.99801202368946
D27	=IF(OR($C27=0,$C27="-"),"-",(($B27*$S$2-$C27*$S$3)/($C27*$S$3))*100)	=> 0.219923483372908
E27	=IF($A27="-","-",RawData!F19)	=> 10.02
F27	=IF($A27="-","-",RawData!H19)	=> 10.00000902154987
G27	=IF(OR($F27=0,$F27="-"),"-",(($E27*$S$2-$F27*$S$3)/($F27*$S$3))*100)	=> 0.19990960415185938
H27	=IF($A27="-","-",RawData!I19)	=> 10.03
I27	=IF($A27="-","-",RawData!K19)	=> 10.002006019591512
J27	=IF(OR($I27=0,$I27="-"),"-",(($H27*$S$2-$I27*$S$3)/($I27*$S$3))*100)	=> 0.2798836588745745
K27	=IF(OR(D27="-",G27="-",J27="-"),"-",AVERAGE(D27,G27,J27))	=> 0.2332389154664473
L27	=IF(OR(D27="-",G27="-",J27="-"),"-",MAX(D27,G27,J27)-MIN(D27,G27,J27))	=> 0.07997405472271513
M27	=IF(OR($A27="-",RawData!N19="-"),"-",RawData!N19)	=> 9.994018028512107
N27	=IF(OR($A27="-",$M27="-",COUNT($C27,$F27,$I27)<3),"-",IFERROR((AVERAGE($C27,$F27,$I27)-$M27)/AVERAGE($C27,$F27,$I27)*100,"-"))	=> 0.05990987693337576
O27	=IF(OR($A27="-",$A27=0,RawData!$H$13=""),"-",RawData!$H$13/$A27*100)	=> 0.1
P27	=IF(OR(K27="-",L27="-"),"-",IF(AND(ABS(K27)<=$B$15,ABS(L27)<=$C$15,IF(N27="-",TRUE,ABS(N27)<=$D$15),IF(O27="-",TRUE,ABS(O27)<=$F$15)),0.5,IF(AND(ABS(K27)<=$B$16,ABS(L27)<=$C$16,IF(N27="-",TRUE,ABS(N27)<=$D$16),IF(O27="-",TRUE,ABS(O27)<=$F$16)),1,IF(AND(ABS(K27)<=$B$17,ABS(L27)<=$C$17,IF(N27="-",TRUE,ABS(N27)<=$D$17),IF(O27="-",TRUE,ABS(O27)<=$F$17)),2,IF(AND(ABS(K27)<=$B$18,ABS(L27)<=$C$18,IF(N27="-",TRUE,ABS(N27)<=$D$18),IF(O27="-",TRUE,ABS(O27)<=$F$18)),3,"N/A")))))	=> 0.5
A28	=IF(RawData!A20="","-",RawData!A20)	=> 15
B28	=IF($A28="-","-",RawData!C20)	=> 15.05
C28	=IF($A28="-","-",RawData!E20)	=> 14.997029514288364
D28	=IF(OR($C28=0,$C28="-"),"-",(($B28*$S$2-$C28*$S$3)/($C28*$S$3))*100)	=> 0.3532065177385184
E28	=IF($A28="-","-",RawData!F20)	=> 15.05
F28	=IF($A28="-","-",RawData!H20)	=> 15.00002598689052
G28	=IF(OR($F28=0,$F28="-"),"-",(($E28*$S$2-$F28*$S$3)/($F28*$S$3))*100)	=> 0.33315951021122175
H28	=IF($A28="-","-",RawData!I20)	=> 15.06
I28	=IF($A28="-","-",RawData!K20)	=> 15.00302246025457
J28	=IF(OR($I28=0,$I28="-"),"-",(($H28*$S$2-$I28*$S$3)/($I28*$S$3))*100)	=> 0.37977374156689553
K28	=IF(OR(D28="-",G28="-",J28="-"),"-",AVERAGE(D28,G28,J28))	=> 0.3553799231722119
L28	=IF(OR(D28="-",G28="-",J28="-"),"-",MAX(D28,G28,J28)-MIN(D28,G28,J28))	=> 0.046614231355673774
M28	=IF(OR($A28="-",RawData!N20="-"),"-",RawData!N20)	=> 14.991036571368872
N28	=IF(OR($A28="-",$M28="-",COUNT($C28,$F28,$I28)<3),"-",IFERROR((AVERAGE($C28,$F28,$I28)-$M28)/AVERAGE($C28,$F28,$I28)*100,"-"))	=> 0.059929334677932995
O28	=IF(OR($A28="-",$A28=0,RawData!$H$13=""),"-",RawData!$H$13/$A28*100)	=> 0.06666666666666667
P28	=IF(OR(K28="-",L28="-"),"-",IF(AND(ABS(K28)<=$B$15,ABS(L28)<=$C$15,IF(N28="-",TRUE,ABS(N28)<=$D$15),IF(O28="-",TRUE,ABS(O28)<=$F$15)),0.5,IF(AND(ABS(K28)<=$B$16,ABS(L28)<=$C$16,IF(N28="-",TRUE,ABS(N28)<=$D$16),IF(O28="-",TRUE,ABS(O28)<=$F$16)),1,IF(AND(ABS(K28)<=$B$17,ABS(L28)<=$C$17,IF(N28="-",TRUE,ABS(N28)<=$D$17),IF(O28="-",TRUE,ABS(O28)<=$F$17)),2,IF(AND(ABS(K28)<=$B$18,ABS(L28)<=$C$18,IF(N28="-",TRUE,ABS(N28)<=$D$18),IF(O28="-",TRUE,ABS(O28)<=$F$18)),3,"N/A")))))	=> 0.5
A29	=IF(RawData!A21="","-",RawData!A21)	=> 20
B29	=IF($A29="-","-",RawData!C21)	=> 20.09
C29	=IF($A29="-","-",RawData!E21)	=> 19.996069622022613
D29	=IF(OR($C29=0,$C29="-"),"-",(($B29*$S$2-$C29*$S$3)/($C29*$S$3))*100)	=> 0.46974420350055845
E29	=IF($A29="-","-",RawData!F21)	=> 20.09
F29	=IF($A29="-","-",RawData!H21)	=> 19.999820029334686
G29	=IF(OR($F29=0,$F29="-"),"-",(($E29*$S$2-$F29*$S$3)/($F29*$S$3))*100)	=> 0.4509039108004141
H29	=IF($A29="-","-",RawData!I21)	=> 20.09
I29	=IF($A29="-","-",RawData!K21)	=> 20.00357043663237
J29	=IF(OR($I29=0,$I29="-"),"-",(($H29*$S$2-$I29*$S$3)/($I29*$S$3))*100)	=> 0.43207068278847083
K29	=IF(OR(D29="-",G29="-",J29="-"),"-",AVERAGE(D29,G29,J29))	=> 0.4509062656964811
L29	=IF(OR(D29="-",G29="-",J29="-"),"-",MAX(D29,G29,J29)-MIN(D29,G29,J29))	=> 0.03767352071208763
M29	=IF(OR($A29="-",RawData!N21="-"),"-",RawData!N21)	=> 19.988568807355325
N29	=IF(OR($A29="-",$M29="-",COUNT($C29,$F29,$I29)<3),"-",IFERROR((AVERAGE($C29,$F29,$I29)-$M29)/AVERAGE($C29,$F29,$I29)*100,"-"))	=> 0.05625661609988578
O29	=IF(OR($A29="-",$A29=0,RawData!$H$13=""),"-",RawData!$H$13/$A29*100)	=> 0.05
P29	=IF(OR(K29="-",L29="-"),"-",IF(AND(ABS(K29)<=$B$15,ABS(L29)<=$C$15,IF(N29="-",TRUE,ABS(N29)<=$D$15),IF(O29="-",TRUE,ABS(O29)<=$F$15)),0.5,IF(AND(ABS(K29)<=$B$16,ABS(L29)<=$C$16,IF(N29="-",TRUE,ABS(N29)<=$D$16),IF(O29="-",TRUE,ABS(O29)<=$F$16)),1,IF(AND(ABS(K29)<=$B$17,ABS(L29)<=$C$17,IF(N29="-",TRUE,ABS(N29)<=$D$17),IF(O29="-",TRUE,ABS(O29)<=$F$17)),2,IF(AND(ABS(K29)<=$B$18,ABS(L29)<=$C$18,IF(N29="-",TRUE,ABS(N29)<=$D$18),IF(O29="-",TRUE,ABS(O29)<=$F$18)),3,"N/A")))))	=> 0.5
A30	=IF(RawData!A22="","-",RawData!A22)	=> 25
B30	=IF($A30="-","-",RawData!C22)	=> 25.13
C30	=IF($A30="-","-",RawData!E22)	=> 24.99534891661137
D30	=IF(OR($C30=0,$C30="-"),"-",(($B30*$S$2-$C30*$S$3)/($C30*$S$3))*100)	=> 0.5387045559469873
E30	=IF($A30="-","-",RawData!F22)	=> 25.14
F30	=IF($A30="-","-",RawData!H22)	=> 25.000349431474184
G30	=IF(OR($F30=0,$F30="-"),"-",(($E30*$S$2-$F30*$S$3)/($F30*$S$3))*100)	=> 0.558594466483749
H30	=IF($A30="-","-",RawData!I22)	=> 25.14
I30	=IF($A30="-","-",RawData!K22)	=> 25.005349946306126
J30	=IF(OR($I30=0,$I30="-"),"-",(($H30*$S$2-$I30*$S$3)/($I30*$S$3))*100)	=> 0.5384849801462741
K30	=IF(OR(D30="-",G30="-",J30="-"),"-",AVERAGE(D30,G30,J30))	=> 0.5452613341923368
L30	=IF(OR(D30="-",G30="-",J30="-"),"-",MAX(D30,G30,J30)-MIN(D30,G30,J30))	=> 0.02010948633747489
M30	=IF(OR($A30="-",RawData!N22="-"),"-",RawData!N22)	=> 24.985347886793132
N30	=IF(OR($A30="-",$M30="-",COUNT($C30,$F30,$I30)<3),"-",IFERROR((AVERAGE($C30,$F30,$I30)-$M30)/AVERAGE($C30,$F30,$I30)*100,"-"))	=> 0.060005339972887956
O30	=IF(OR($A30="-",$A30=0,RawData!$H$13=""),"-",RawData!$H$13/$A30*100)	=> 0.04
P30	=IF(OR(K30="-",L30="-"),"-",IF(AND(ABS(K30)<=$B$15,ABS(L30)<=$C$15,IF(N30="-",TRUE,ABS(N30)<=$D$15),IF(O30="-",TRUE,ABS(O30)<=$F$15)),0.5,IF(AND(ABS(K30)<=$B$16,ABS(L30)<=$C$16,IF(N30="-",TRUE,ABS(N30)<=$D$16),IF(O30="-",TRUE,ABS(O30)<=$F$16)),1,IF(AND(ABS(K30)<=$B$17,ABS(L30)<=$C$17,IF(N30="-",TRUE,ABS(N30)<=$D$17),IF(O30="-",TRUE,ABS(O30)<=$F$17)),2,IF(AND(ABS(K30)<=$B$18,ABS(L30)<=$C$18,IF(N30="-",TRUE,ABS(N30)<=$D$18),IF(O30="-",TRUE,ABS(O30)<=$F$18)),3,"N/A")))))	=> 1
A31	=IF(RawData!A23="","-",RawData!A23)	=> 30
B31	=IF($A31="-","-",RawData!C23)	=> 30.22
C31	=IF($A31="-","-",RawData!E23)	=> 29.99459735495533
D31	=IF(OR($C31=0,$C31="-"),"-",(($B31*$S$2-$C31*$S$3)/($C31*$S$3))*100)	=> 0.7514774823521038
E31	=IF($A31="-","-",RawData!F23)	=> 30.22
F31	=IF($A31="-","-",RawData!H23)	=> 29.999597836301668
G31	=IF(OR($F31=0,$F31="-"),"-",(($E31*$S$2-$F31*$S$3)/($F31*$S$3))*100)	=> 0.734683727765271
H31	=IF($A31="-","-",RawData!I23)	=> 30.23
I31	=IF($A31="-","-",RawData!K23)	=> 30.005848437933725
J31	=IF(OR($I31=0,$I31="-"),"-",(($H31*$S$2-$I31*$S$3)/($I31*$S$3))*100)	=> 0.7470262423338142
K31	=IF(OR(D31="-",G31="-",J31="-"),"-",AVERAGE(D31,G31,J31))	=> 0.7443958174837296
L31	=IF(OR(D31="-",G31="-",J31="-"),"-",MAX(D31,G31,J31)-MIN(D31,G31,J31))	=> 0.016793754586832743
M31	=IF(OR($A31="-",RawData!N23="-"),"-",RawData!N23)	=> 29.982096151431232
N31	=IF(OR($A31="-",$M31="-",COUNT($C31,$F31,$I31)<3),"-",IFERROR((AVERAGE($C31,$F31,$I31)-$M31)/AVERAGE($C31,$F31,$I31)*100,"-"))	=> 0.05972794315356563
O31	=IF(OR($A31="-",$A31=0,RawData!$H$13=""),"-",RawData!$H$13/$A31*100)	=> 0.03333333333333333
P31	=IF(OR(K31="-",L31="-"),"-",IF(AND(ABS(K31)<=$B$15,ABS(L31)<=$C$15,IF(N31="-",TRUE,ABS(N31)<=$D$15),IF(O31="-",TRUE,ABS(O31)<=$F$15)),0.5,IF(AND(ABS(K31)<=$B$16,ABS(L31)<=$C$16,IF(N31="-",TRUE,ABS(N31)<=$D$16),IF(O31="-",TRUE,ABS(O31)<=$F$16)),1,IF(AND(ABS(K31)<=$B$17,ABS(L31)<=$C$17,IF(N31="-",TRUE,ABS(N31)<=$D$17),IF(O31="-",TRUE,ABS(O31)<=$F$17)),2,IF(AND(ABS(K31)<=$B$18,ABS(L31)<=$C$18,IF(N31="-",TRUE,ABS(N31)<=$D$18),IF(O31="-",TRUE,ABS(O31)<=$F$18)),3,"N/A")))))	=> 1
A32	=IF(RawData!A24="","-",RawData!A24)	=> 40
B32	=IF($A32="-","-",RawData!C24)	=> 40.37
C32	=IF($A32="-","-",RawData!E24)	=> 39.99173036968948
D32	=IF(OR($C32=0,$C32="-"),"-",(($B32*$S$2-$C32*$S$3)/($C32*$S$3))*100)	=> 0.945869625579452
E32	=IF($A32="-","-",RawData!F24)	=> 40.38
F32	=IF($A32="-","-",RawData!H24)	=> 40.0004810669041
G32	=IF(OR($F32=0,$F32="-"),"-",(($E32*$S$2-$F32*$S$3)/($F32*$S$3))*100)	=> 0.9487859220020874
H32	=IF($A32="-","-",RawData!I24)	=> 40.39
I32	=IF($A32="-","-",RawData!K24)	=> 40.007981664402614
J32	=IF(OR($I32=0,$I32="-"),"-",(($H32*$S$2-$I32*$S$3)/($I32*$S$3))*100)	=> 0.9548553056284002
K32	=IF(OR(D32="-",G32="-",J32="-"),"-",AVERAGE(D32,G32,J32))	=> 0.9498369510699799
L32	=IF(OR(D32="-",G32="-",J32="-"),"-",MAX(D32,G32,J32)-MIN(D32,G32,J32))	=> 0.008985680048948175
M32	=IF(OR($A32="-",RawData!N24="-"),"-",RawData!N24)	=> 39.97547907448228
N32	=IF(OR($A32="-",$M32="-",COUNT($C32,$F32,$I32)<3),"-",IFERROR((AVERAGE($C32,$F32,$I32)-$M32)/AVERAGE($C32,$F32,$I32)*100,"-"))	=> 0.06146313238620484
O32	=IF(OR($A32="-",$A32=0,RawData!$H$13=""),"-",RawData!$H$13/$A32*100)	=> 0.025
P32	=IF(OR(K32="-",L32="-"),"-",IF(AND(ABS(K32)<=$B$15,ABS(L32)<=$C$15,IF(N32="-",TRUE,ABS(N32)<=$D$15),IF(O32="-",TRUE,ABS(O32)<=$F$15)),0.5,IF(AND(ABS(K32)<=$B$16,ABS(L32)<=$C$16,IF(N32="-",TRUE,ABS(N32)<=$D$16),IF(O32="-",TRUE,ABS(O32)<=$F$16)),1,IF(AND(ABS(K32)<=$B$17,ABS(L32)<=$C$17,IF(N32="-",TRUE,ABS(N32)<=$D$17),IF(O32="-",TRUE,ABS(O32)<=$F$17)),2,IF(AND(ABS(K32)<=$B$18,ABS(L32)<=$C$18,IF(N32="-",TRUE,ABS(N32)<=$D$18),IF(O32="-",TRUE,ABS(O32)<=$F$18)),3,"N/A")))))	=> 1
A33	=IF(RawData!A25="","-",RawData!A25)	=> 50
B33	=IF($A33="-","-",RawData!C25)	=> 50.79
C33	=IF($A33="-","-",RawData!E25)	=> 49.989926504260794
D33	=IF(OR($C33=0,$C33="-"),"-",(($B33*$S$2-$C33*$S$3)/($C33*$S$3))*100)	=> 1.6004694379196822
E33	=IF($A33="-","-",RawData!F25)	=> 50.8
F33	=IF($A33="-","-",RawData!H25)	=> 49.999927092798444
G33	=IF(OR($F33=0,$F33="-"),"-",(($E33*$S$2-$F33*$S$3)/($F33*$S$3))*100)	=> 1.600148147649576
H33	=IF($A33="-","-",RawData!I25)	=> 50.81
I33	=IF($A33="-","-",RawData!K25)	=> 50.009927681106554
J33	=IF(OR($I33=0,$I33="-"),"-",(($H33*$S$2-$I33*$S$3)/($I33*$S$3))*100)	=> 1.599826986343978
K33	=IF(OR(D33="-",G33="-",J33="-"),"-",AVERAGE(D33,G33,J33))	=> 1.6001481906377455
L33	=IF(OR(D33="-",G33="-",J33="-"),"-",MAX(D33,G33,J33)-MIN(D33,G33,J33))	=> 0.0006424515757041949
M33	=IF(OR($A33="-",RawData!N25="-"),"-",RawData!N25)	=> 49.96992532649703
N33	=IF(OR($A33="-",$M33="-",COUNT($C33,$F33,$I33)<3),"-",IFERROR((AVERAGE($C33,$F33,$I33)-$M33)/AVERAGE($C33,$F33,$I33)*100,"-"))	=> 0.060003619943810156
O33	=IF(OR($A33="-",$A33=0,RawData!$H$13=""),"-",RawData!$H$13/$A33*100)	=> 0.02
P33	=IF(OR(K33="-",L33="-"),"-",IF(AND(ABS(K33)<=$B$15,ABS(L33)<=$C$15,IF(N33="-",TRUE,ABS(N33)<=$D$15),IF(O33="-",TRUE,ABS(O33)<=$F$15)),0.5,IF(AND(ABS(K33)<=$B$16,ABS(L33)<=$C$16,IF(N33="-",TRUE,ABS(N33)<=$D$16),IF(O33="-",TRUE,ABS(O33)<=$F$16)),1,IF(AND(ABS(K33)<=$B$17,ABS(L33)<=$C$17,IF(N33="-",TRUE,ABS(N33)<=$D$17),IF(O33="-",TRUE,ABS(O33)<=$F$17)),2,IF(AND(ABS(K33)<=$B$18,ABS(L33)<=$C$18,IF(N33="-",TRUE,ABS(N33)<=$D$18),IF(O33="-",TRUE,ABS(O33)<=$F$18)),3,"N/A")))))	=> 2
A34	=IF(RawData!A26="","-",RawData!A26)	=> '-'
B34	=IF($A34="-","-",RawData!C26)	=> '-'
C34	=IF($A34="-","-",RawData!E26)	=> '-'
D34	=IF(OR($C34=0,$C34="-"),"-",(($B34*$S$2-$C34*$S$3)/($C34*$S$3))*100)	=> '-'
E34	=IF($A34="-","-",RawData!F26)	=> '-'
F34	=IF($A34="-","-",RawData!H26)	=> '-'
G34	=IF(OR($F34=0,$F34="-"),"-",(($E34*$S$2-$F34*$S$3)/($F34*$S$3))*100)	=> '-'
H34	=IF($A34="-","-",RawData!I26)	=> '-'
I34	=IF($A34="-","-",RawData!K26)	=> '-'
J34	=IF(OR($I34=0,$I34="-"),"-",(($H34*$S$2-$I34*$S$3)/($I34*$S$3))*100)	=> '-'
K34	=IF(OR(D34="-",G34="-",J34="-"),"-",AVERAGE(D34,G34,J34))	=> '-'
L34	=IF(OR(D34="-",G34="-",J34="-"),"-",MAX(D34,G34,J34)-MIN(D34,G34,J34))	=> '-'
M34	=IF(OR($A34="-",RawData!N26="-"),"-",RawData!N26)	=> '-'
N34	=IF(OR($A34="-",$M34="-",COUNT($C34,$F34,$I34)<3),"-",IFERROR((AVERAGE($C34,$F34,$I34)-$M34)/AVERAGE($C34,$F34,$I34)*100,"-"))	=> '-'
O34	=IF(OR($A34="-",$A34=0,RawData!$H$13=""),"-",RawData!$H$13/$A34*100)	=> '-'
P34	=IF(OR(K34="-",L34="-"),"-",IF(AND(ABS(K34)<=$B$15,ABS(L34)<=$C$15,IF(N34="-",TRUE,ABS(N34)<=$D$15),IF(O34="-",TRUE,ABS(O34)<=$F$15)),0.5,IF(AND(ABS(K34)<=$B$16,ABS(L34)<=$C$16,IF(N34="-",TRUE,ABS(N34)<=$D$16),IF(O34="-",TRUE,ABS(O34)<=$F$16)),1,IF(AND(ABS(K34)<=$B$17,ABS(L34)<=$C$17,IF(N34="-",TRUE,ABS(N34)<=$D$17),IF(O34="-",TRUE,ABS(O34)<=$F$17)),2,IF(AND(ABS(K34)<=$B$18,ABS(L34)<=$C$18,IF(N34="-",TRUE,ABS(N34)<=$D$18),IF(O34="-",TRUE,ABS(O34)<=$F$18)),3,"N/A")))))	=> '-'
A35	=IF(RawData!A27="","-",RawData!A27)	=> '-'
B35	=IF($A35="-","-",RawData!C27)	=> '-'
C35	=IF($A35="-","-",RawData!E27)	=> '-'
D35	=IF(OR($C35=0,$C35="-"),"-",(($B35*$S$2-$C35*$S$3)/($C35*$S$3))*100)	=> '-'
E35	=IF($A35="-","-",RawData!F27)	=> '-'
F35	=IF($A35="-","-",RawData!H27)	=> '-'
G35	=IF(OR($F35=0,$F35="-"),"-",(($E35*$S$2-$F35*$S$3)/($F35*$S$3))*100)	=> '-'
H35	=IF($A35="-","-",RawData!I27)	=> '-'
I35	=IF($A35="-","-",RawData!K27)	=> '-'
J35	=IF(OR($I35=0,$I35="-"),"-",(($H35*$S$2-$I35*$S$3)/($I35*$S$3))*100)	=> '-'
K35	=IF(OR(D35="-",G35="-",J35="-"),"-",AVERAGE(D35,G35,J35))	=> '-'
L35	=IF(OR(D35="-",G35="-",J35="-"),"-",MAX(D35,G35,J35)-MIN(D35,G35,J35))	=> '-'
M35	=IF(OR($A35="-",RawData!N27="-"),"-",RawData!N27)	=> '-'
N35	=IF(OR($A35="-",$M35="-",COUNT($C35,$F35,$I35)<3),"-",IFERROR((AVERAGE($C35,$F35,$I35)-$M35)/AVERAGE($C35,$F35,$I35)*100,"-"))	=> '-'
O35	=IF(OR($A35="-",$A35=0,RawData!$H$13=""),"-",RawData!$H$13/$A35*100)	=> '-'
P35	=IF(OR(K35="-",L35="-"),"-",IF(AND(ABS(K35)<=$B$15,ABS(L35)<=$C$15,IF(N35="-",TRUE,ABS(N35)<=$D$15),IF(O35="-",TRUE,ABS(O35)<=$F$15)),0.5,IF(AND(ABS(K35)<=$B$16,ABS(L35)<=$C$16,IF(N35="-",TRUE,ABS(N35)<=$D$16),IF(O35="-",TRUE,ABS(O35)<=$F$16)),1,IF(AND(ABS(K35)<=$B$17,ABS(L35)<=$C$17,IF(N35="-",TRUE,ABS(N35)<=$D$17),IF(O35="-",TRUE,ABS(O35)<=$F$17)),2,IF(AND(ABS(K35)<=$B$18,ABS(L35)<=$C$18,IF(N35="-",TRUE,ABS(N35)<=$D$18),IF(O35="-",TRUE,ABS(O35)<=$F$18)),3,"N/A")))))	=> '-'
A36	=IF(RawData!A28="","-",RawData!A28)	=> '-'
B36	=IF($A36="-","-",RawData!C28)	=> '-'
C36	=IF($A36="-","-",RawData!E28)	=> '-'
D36	=IF(OR($C36=0,$C36="-"),"-",(($B36*$S$2-$C36*$S$3)/($C36*$S$3))*100)	=> '-'
E36	=IF($A36="-","-",RawData!F28)	=> '-'
F36	=IF($A36="-","-",RawData!H28)	=> '-'
G36	=IF(OR($F36=0,$F36="-"),"-",(($E36*$S$2-$F36*$S$3)/($F36*$S$3))*100)	=> '-'
H36	=IF($A36="-","-",RawData!I28)	=> '-'
I36	=IF($A36="-","-",RawData!K28)	=> '-'
J36	=IF(OR($I36=0,$I36="-"),"-",(($H36*$S$2-$I36*$S$3)/($I36*$S$3))*100)	=> '-'
K36	=IF(OR(D36="-",G36="-",J36="-"),"-",AVERAGE(D36,G36,J36))	=> '-'
L36	=IF(OR(D36="-",G36="-",J36="-"),"-",MAX(D36,G36,J36)-MIN(D36,G36,J36))	=> '-'
M36	=IF(OR($A36="-",RawData!N28="-"),"-",RawData!N28)	=> '-'
N36	=IF(OR($A36="-",$M36="-",COUNT($C36,$F36,$I36)<3),"-",IFERROR((AVERAGE($C36,$F36,$I36)-$M36)/AVERAGE($C36,$F36,$I36)*100,"-"))	=> '-'
O36	=IF(OR($A36="-",$A36=0,RawData!$H$13=""),"-",RawData!$H$13/$A36*100)	=> '-'
P36	=IF(OR(K36="-",L36="-"),"-",IF(AND(ABS(K36)<=$B$15,ABS(L36)<=$C$15,IF(N36="-",TRUE,ABS(N36)<=$D$15),IF(O36="-",TRUE,ABS(O36)<=$F$15)),0.5,IF(AND(ABS(K36)<=$B$16,ABS(L36)<=$C$16,IF(N36="-",TRUE,ABS(N36)<=$D$16),IF(O36="-",TRUE,ABS(O36)<=$F$16)),1,IF(AND(ABS(K36)<=$B$17,ABS(L36)<=$C$17,IF(N36="-",TRUE,ABS(N36)<=$D$17),IF(O36="-",TRUE,ABS(O36)<=$F$17)),2,IF(AND(ABS(K36)<=$B$18,ABS(L36)<=$C$18,IF(N36="-",TRUE,ABS(N36)<=$D$18),IF(O36="-",TRUE,ABS(O36)<=$F$18)),3,"N/A")))))	=> '-'
A37	=IF(RawData!A29="","-",RawData!A29)	=> '-'
B37	=IF($A37="-","-",RawData!C29)	=> '-'
C37	=IF($A37="-","-",RawData!E29)	=> '-'
D37	=IF(OR($C37=0,$C37="-"),"-",(($B37*$S$2-$C37*$S$3)/($C37*$S$3))*100)	=> '-'
E37	=IF($A37="-","-",RawData!F29)	=> '-'
F37	=IF($A37="-","-",RawData!H29)	=> '-'
G37	=IF(OR($F37=0,$F37="-"),"-",(($E37*$S$2-$F37*$S$3)/($F37*$S$3))*100)	=> '-'
H37	=IF($A37="-","-",RawData!I29)	=> '-'
I37	=IF($A37="-","-",RawData!K29)	=> '-'
J37	=IF(OR($I37=0,$I37="-"),"-",(($H37*$S$2-$I37*$S$3)/($I37*$S$3))*100)	=> '-'
K37	=IF(OR(D37="-",G37="-",J37="-"),"-",AVERAGE(D37,G37,J37))	=> '-'
L37	=IF(OR(D37="-",G37="-",J37="-"),"-",MAX(D37,G37,J37)-MIN(D37,G37,J37))	=> '-'
M37	=IF(OR($A37="-",RawData!N29="-"),"-",RawData!N29)	=> '-'
N37	=IF(OR($A37="-",$M37="-",COUNT($C37,$F37,$I37)<3),"-",IFERROR((AVERAGE($C37,$F37,$I37)-$M37)/AVERAGE($C37,$F37,$I37)*100,"-"))	=> '-'
O37	=IF(OR($A37="-",$A37=0,RawData!$H$13=""),"-",RawData!$H$13/$A37*100)	=> '-'
P37	=IF(OR(K37="-",L37="-"),"-",IF(AND(ABS(K37)<=$B$15,ABS(L37)<=$C$15,IF(N37="-",TRUE,ABS(N37)<=$D$15),IF(O37="-",TRUE,ABS(O37)<=$F$15)),0.5,IF(AND(ABS(K37)<=$B$16,ABS(L37)<=$C$16,IF(N37="-",TRUE,ABS(N37)<=$D$16),IF(O37="-",TRUE,ABS(O37)<=$F$16)),1,IF(AND(ABS(K37)<=$B$17,ABS(L37)<=$C$17,IF(N37="-",TRUE,ABS(N37)<=$D$17),IF(O37="-",TRUE,ABS(O37)<=$F$17)),2,IF(AND(ABS(K37)<=$B$18,ABS(L37)<=$C$18,IF(N37="-",TRUE,ABS(N37)<=$D$18),IF(O37="-",TRUE,ABS(O37)<=$F$18)),3,"N/A")))))	=> '-'
A38	=IF(RawData!A30="","-",RawData!A30)	=> '-'
B38	=IF($A38="-","-",RawData!C30)	=> '-'
C38	=IF($A38="-","-",RawData!E30)	=> '-'
D38	=IF(OR($C38=0,$C38="-"),"-",(($B38*$S$2-$C38*$S$3)/($C38*$S$3))*100)	=> '-'
E38	=IF($A38="-","-",RawData!F30)	=> '-'
F38	=IF($A38="-","-",RawData!H30)	=> '-'
G38	=IF(OR($F38=0,$F38="-"),"-",(($E38*$S$2-$F38*$S$3)/($F38*$S$3))*100)	=> '-'
H38	=IF($A38="-","-",RawData!I30)	=> '-'
I38	=IF($A38="-","-",RawData!K30)	=> '-'
J38	=IF(OR($I38=0,$I38="-"),"-",(($H38*$S$2-$I38*$S$3)/($I38*$S$3))*100)	=> '-'
K38	=IF(OR(D38="-",G38="-",J38="-"),"-",AVERAGE(D38,G38,J38))	=> '-'
L38	=IF(OR(D38="-",G38="-",J38="-"),"-",MAX(D38,G38,J38)-MIN(D38,G38,J38))	=> '-'
M38	=IF(OR($A38="-",RawData!N30="-"),"-",RawData!N30)	=> '-'
N38	=IF(OR($A38="-",$M38="-",COUNT($C38,$F38,$I38)<3),"-",IFERROR((AVERAGE($C38,$F38,$I38)-$M38)/AVERAGE($C38,$F38,$I38)*100,"-"))	=> '-'
O38	=IF(OR($A38="-",$A38=0,RawData!$H$13=""),"-",RawData!$H$13/$A38*100)	=> '-'
P38	=IF(OR(K38="-",L38="-"),"-",IF(AND(ABS(K38)<=$B$15,ABS(L38)<=$C$15,IF(N38="-",TRUE,ABS(N38)<=$D$15),IF(O38="-",TRUE,ABS(O38)<=$F$15)),0.5,IF(AND(ABS(K38)<=$B$16,ABS(L38)<=$C$16,IF(N38="-",TRUE,ABS(N38)<=$D$16),IF(O38="-",TRUE,ABS(O38)<=$F$16)),1,IF(AND(ABS(K38)<=$B$17,ABS(L38)<=$C$17,IF(N38="-",TRUE,ABS(N38)<=$D$17),IF(O38="-",TRUE,ABS(O38)<=$F$17)),2,IF(AND(ABS(K38)<=$B$18,ABS(L38)<=$C$18,IF(N38="-",TRUE,ABS(N38)<=$D$18),IF(O38="-",TRUE,ABS(O38)<=$F$18)),3,"N/A")))))	=> '-'
A39	=IF(RawData!A31="","-",RawData!A31)	=> '-'
B39	=IF($A39="-","-",RawData!C31)	=> '-'
C39	=IF($A39="-","-",RawData!E31)	=> '-'
D39	=IF(OR($C39=0,$C39="-"),"-",(($B39*$S$2-$C39*$S$3)/($C39*$S$3))*100)	=> '-'
E39	=IF($A39="-","-",RawData!F31)	=> '-'
F39	=IF($A39="-","-",RawData!H31)	=> '-'
G39	=IF(OR($F39=0,$F39="-"),"-",(($E39*$S$2-$F39*$S$3)/($F39*$S$3))*100)	=> '-'
H39	=IF($A39="-","-",RawData!I31)	=> '-'
I39	=IF($A39="-","-",RawData!K31)	=> '-'
J39	=IF(OR($I39=0,$I39="-"),"-",(($H39*$S$2-$I39*$S$3)/($I39*$S$3))*100)	=> '-'
K39	=IF(OR(D39="-",G39="-",J39="-"),"-",AVERAGE(D39,G39,J39))	=> '-'
L39	=IF(OR(D39="-",G39="-",J39="-"),"-",MAX(D39,G39,J39)-MIN(D39,G39,J39))	=> '-'
M39	=IF(OR($A39="-",RawData!N31="-"),"-",RawData!N31)	=> '-'
N39	=IF(OR($A39="-",$M39="-",COUNT($C39,$F39,$I39)<3),"-",IFERROR((AVERAGE($C39,$F39,$I39)-$M39)/AVERAGE($C39,$F39,$I39)*100,"-"))	=> '-'
O39	=IF(OR($A39="-",$A39=0,RawData!$H$13=""),"-",RawData!$H$13/$A39*100)	=> '-'
P39	=IF(OR(K39="-",L39="-"),"-",IF(AND(ABS(K39)<=$B$15,ABS(L39)<=$C$15,IF(N39="-",TRUE,ABS(N39)<=$D$15),IF(O39="-",TRUE,ABS(O39)<=$F$15)),0.5,IF(AND(ABS(K39)<=$B$16,ABS(L39)<=$C$16,IF(N39="-",TRUE,ABS(N39)<=$D$16),IF(O39="-",TRUE,ABS(O39)<=$F$16)),1,IF(AND(ABS(K39)<=$B$17,ABS(L39)<=$C$17,IF(N39="-",TRUE,ABS(N39)<=$D$17),IF(O39="-",TRUE,ABS(O39)<=$F$17)),2,IF(AND(ABS(K39)<=$B$18,ABS(L39)<=$C$18,IF(N39="-",TRUE,ABS(N39)<=$D$18),IF(O39="-",TRUE,ABS(O39)<=$F$18)),3,"N/A")))))	=> '-'
A40	=IF(RawData!A32="","-",RawData!A32)	=> '-'
B40	=IF($A40="-","-",RawData!C32)	=> '-'
C40	=IF($A40="-","-",RawData!E32)	=> '-'
D40	=IF(OR($C40=0,$C40="-"),"-",(($B40*$S$2-$C40*$S$3)/($C40*$S$3))*100)	=> '-'
E40	=IF($A40="-","-",RawData!F32)	=> '-'
F40	=IF($A40="-","-",RawData!H32)	=> '-'
G40	=IF(OR($F40=0,$F40="-"),"-",(($E40*$S$2-$F40*$S$3)/($F40*$S$3))*100)	=> '-'
H40	=IF($A40="-","-",RawData!I32)	=> '-'
I40	=IF($A40="-","-",RawData!K32)	=> '-'
J40	=IF(OR($I40=0,$I40="-"),"-",(($H40*$S$2-$I40*$S$3)/($I40*$S$3))*100)	=> '-'
K40	=IF(OR(D40="-",G40="-",J40="-"),"-",AVERAGE(D40,G40,J40))	=> '-'
L40	=IF(OR(D40="-",G40="-",J40="-"),"-",MAX(D40,G40,J40)-MIN(D40,G40,J40))	=> '-'
M40	=IF(OR($A40="-",RawData!N32="-"),"-",RawData!N32)	=> '-'
N40	=IF(OR($A40="-",$M40="-",COUNT($C40,$F40,$I40)<3),"-",IFERROR((AVERAGE($C40,$F40,$I40)-$M40)/AVERAGE($C40,$F40,$I40)*100,"-"))	=> '-'
O40	=IF(OR($A40="-",$A40=0,RawData!$H$13=""),"-",RawData!$H$13/$A40*100)	=> '-'
P40	=IF(OR(K40="-",L40="-"),"-",IF(AND(ABS(K40)<=$B$15,ABS(L40)<=$C$15,IF(N40="-",TRUE,ABS(N40)<=$D$15),IF(O40="-",TRUE,ABS(O40)<=$F$15)),0.5,IF(AND(ABS(K40)<=$B$16,ABS(L40)<=$C$16,IF(N40="-",TRUE,ABS(N40)<=$D$16),IF(O40="-",TRUE,ABS(O40)<=$F$16)),1,IF(AND(ABS(K40)<=$B$17,ABS(L40)<=$C$17,IF(N40="-",TRUE,ABS(N40)<=$D$17),IF(O40="-",TRUE,ABS(O40)<=$F$17)),2,IF(AND(ABS(K40)<=$B$18,ABS(L40)<=$C$18,IF(N40="-",TRUE,ABS(N40)<=$D$18),IF(O40="-",TRUE,ABS(O40)<=$F$18)),3,"N/A")))))	=> '-'
A41	=IF(RawData!A33="","-",RawData!A33)	=> '-'
B41	=IF($A41="-","-",RawData!C33)	=> '-'
C41	=IF($A41="-","-",RawData!E33)	=> '-'
D41	=IF(OR($C41=0,$C41="-"),"-",(($B41*$S$2-$C41*$S$3)/($C41*$S$3))*100)	=> '-'
E41	=IF($A41="-","-",RawData!F33)	=> '-'
F41	=IF($A41="-","-",RawData!H33)	=> '-'
G41	=IF(OR($F41=0,$F41="-"),"-",(($E41*$S$2-$F41*$S$3)/($F41*$S$3))*100)	=> '-'
H41	=IF($A41="-","-",RawData!I33)	=> '-'
I41	=IF($A41="-","-",RawData!K33)	=> '-'
J41	=IF(OR($I41=0,$I41="-"),"-",(($H41*$S$2-$I41*$S$3)/($I41*$S$3))*100)	=> '-'
K41	=IF(OR(D41="-",G41="-",J41="-"),"-",AVERAGE(D41,G41,J41))	=> '-'
L41	=IF(OR(D41="-",G41="-",J41="-"),"-",MAX(D41,G41,J41)-MIN(D41,G41,J41))	=> '-'
M41	=IF(OR($A41="-",RawData!N33="-"),"-",RawData!N33)	=> '-'
N41	=IF(OR($A41="-",$M41="-",COUNT($C41,$F41,$I41)<3),"-",IFERROR((AVERAGE($C41,$F41,$I41)-$M41)/AVERAGE($C41,$F41,$I41)*100,"-"))	=> '-'
O41	=IF(OR($A41="-",$A41=0,RawData!$H$13=""),"-",RawData!$H$13/$A41*100)	=> '-'
P41	=IF(OR(K41="-",L41="-"),"-",IF(AND(ABS(K41)<=$B$15,ABS(L41)<=$C$15,IF(N41="-",TRUE,ABS(N41)<=$D$15),IF(O41="-",TRUE,ABS(O41)<=$F$15)),0.5,IF(AND(ABS(K41)<=$B$16,ABS(L41)<=$C$16,IF(N41="-",TRUE,ABS(N41)<=$D$16),IF(O41="-",TRUE,ABS(O41)<=$F$16)),1,IF(AND(ABS(K41)<=$B$17,ABS(L41)<=$C$17,IF(N41="-",TRUE,ABS(N41)<=$D$17),IF(O41="-",TRUE,ABS(O41)<=$F$17)),2,IF(AND(ABS(K41)<=$B$18,ABS(L41)<=$C$18,IF(N41="-",TRUE,ABS(N41)<=$D$18),IF(O41="-",TRUE,ABS(O41)<=$F$18)),3,"N/A")))))	=> '-'
A42	=IF(RawData!A34="","-",RawData!A34)	=> '-'
B42	=IF($A42="-","-",RawData!C34)	=> '-'
C42	=IF($A42="-","-",RawData!E34)	=> '-'
D42	=IF(OR($C42=0,$C42="-"),"-",(($B42*$S$2-$C42*$S$3)/($C42*$S$3))*100)	=> '-'
E42	=IF($A42="-","-",RawData!F34)	=> '-'
F42	=IF($A42="-","-",RawData!H34)	=> '-'
G42	=IF(OR($F42=0,$F42="-"),"-",(($E42*$S$2-$F42*$S$3)/($F42*$S$3))*100)	=> '-'
H42	=IF($A42="-","-",RawData!I34)	=> '-'
I42	=IF($A42="-","-",RawData!K34)	=> '-'
J42	=IF(OR($I42=0,$I42="-"),"-",(($H42*$S$2-$I42*$S$3)/($I42*$S$3))*100)	=> '-'
K42	=IF(OR(D42="-",G42="-",J42="-"),"-",AVERAGE(D42,G42,J42))	=> '-'
L42	=IF(OR(D42="-",G42="-",J42="-"),"-",MAX(D42,G42,J42)-MIN(D42,G42,J42))	=> '-'
M42	=IF(OR($A42="-",RawData!N34="-"),"-",RawData!N34)	=> '-'
N42	=IF(OR($A42="-",$M42="-",COUNT($C42,$F42,$I42)<3),"-",IFERROR((AVERAGE($C42,$F42,$I42)-$M42)/AVERAGE($C42,$F42,$I42)*100,"-"))	=> '-'
O42	=IF(OR($A42="-",$A42=0,RawData!$H$13=""),"-",RawData!$H$13/$A42*100)	=> '-'
P42	=IF(OR(K42="-",L42="-"),"-",IF(AND(ABS(K42)<=$B$15,ABS(L42)<=$C$15,IF(N42="-",TRUE,ABS(N42)<=$D$15),IF(O42="-",TRUE,ABS(O42)<=$F$15)),0.5,IF(AND(ABS(K42)<=$B$16,ABS(L42)<=$C$16,IF(N42="-",TRUE,ABS(N42)<=$D$16),IF(O42="-",TRUE,ABS(O42)<=$F$16)),1,IF(AND(ABS(K42)<=$B$17,ABS(L42)<=$C$17,IF(N42="-",TRUE,ABS(N42)<=$D$17),IF(O42="-",TRUE,ABS(O42)<=$F$17)),2,IF(AND(ABS(K42)<=$B$18,ABS(L42)<=$C$18,IF(N42="-",TRUE,ABS(N42)<=$D$18),IF(O42="-",TRUE,ABS(O42)<=$F$18)),3,"N/A")))))	=> '-'
A43	=IF(RawData!A35="","-",RawData!A35)	=> '-'
B43	=IF($A43="-","-",RawData!C35)	=> '-'
C43	=IF($A43="-","-",RawData!E35)	=> '-'
D43	=IF(OR($C43=0,$C43="-"),"-",(($B43*$S$2-$C43*$S$3)/($C43*$S$3))*100)	=> '-'
E43	=IF($A43="-","-",RawData!F35)	=> '-'
F43	=IF($A43="-","-",RawData!H35)	=> '-'
G43	=IF(OR($F43=0,$F43="-"),"-",(($E43*$S$2-$F43*$S$3)/($F43*$S$3))*100)	=> '-'
H43	=IF($A43="-","-",RawData!I35)	=> '-'
I43	=IF($A43="-","-",RawData!K35)	=> '-'
J43	=IF(OR($I43=0,$I43="-"),"-",(($H43*$S$2-$I43*$S$3)/($I43*$S$3))*100)	=> '-'
K43	=IF(OR(D43="-",G43="-",J43="-"),"-",AVERAGE(D43,G43,J43))	=> '-'
L43	=IF(OR(D43="-",G43="-",J43="-"),"-",MAX(D43,G43,J43)-MIN(D43,G43,J43))	=> '-'
M43	=IF(OR($A43="-",RawData!N35="-"),"-",RawData!N35)	=> '-'
N43	=IF(OR($A43="-",$M43="-",COUNT($C43,$F43,$I43)<3),"-",IFERROR((AVERAGE($C43,$F43,$I43)-$M43)/AVERAGE($C43,$F43,$I43)*100,"-"))	=> '-'
O43	=IF(OR($A43="-",$A43=0,RawData!$H$13=""),"-",RawData!$H$13/$A43*100)	=> '-'
P43	=IF(OR(K43="-",L43="-"),"-",IF(AND(ABS(K43)<=$B$15,ABS(L43)<=$C$15,IF(N43="-",TRUE,ABS(N43)<=$D$15),IF(O43="-",TRUE,ABS(O43)<=$F$15)),0.5,IF(AND(ABS(K43)<=$B$16,ABS(L43)<=$C$16,IF(N43="-",TRUE,ABS(N43)<=$D$16),IF(O43="-",TRUE,ABS(O43)<=$F$16)),1,IF(AND(ABS(K43)<=$B$17,ABS(L43)<=$C$17,IF(N43="-",TRUE,ABS(N43)<=$D$17),IF(O43="-",TRUE,ABS(O43)<=$F$17)),2,IF(AND(ABS(K43)<=$B$18,ABS(L43)<=$C$18,IF(N43="-",TRUE,ABS(N43)<=$D$18),IF(O43="-",TRUE,ABS(O43)<=$F$18)),3,"N/A")))))	=> '-'
A44	'0 (residual)'
B44	=RawData!C36	=> 0.02
C44	=RawData!E36	=> 0.014976586183586679
D44	'-'
E44	=RawData!F36	=> 0.02
F44	=RawData!H36	=> 0.014776898417121005
G44	'-'
H44	=RawData!I36	=> 0.03
I44	=RawData!K36	=> 0.015176273948721095
J44	'-'
K44	=F46	=> 0.02995317236628585
L44	'-'
M44	'-'
N44	'-'
O44	'-'
P44	=H46	=> 0.5
A45	'Zero Error Check (after force removal)'
A46	'F0 (residual)'
C46	'FN (max range)'
D46	=MAX($A$24:$A$43)	=> 50
E46	'f0'
F46	=IF(D46=0,"-",(AVERAGE(RawData!E36,RawData!H36,RawData!K36)*$S$3)/(D46*$S$2)*100)	=> 0.02995317236628585
G46	'Class (f0)'
H46	=IF(NOT(ISNUMBER(F46)),"-",IF(ABS(F46)<=$E$15,0.5,IF(ABS(F46)<=$E$16,1,IF(ABS(F46)<=$E$17,2,IF(ABS(F46)<=$E$18,3,"N/A")))))	=> 0.5
A48	="Range Summary — 1st Direction ("&$B$21&")"	=> 'Range Summary — 1st Direction (Tension)'
A49	'Worst-case point class (q,b,v,a)'
D49	=IF(COUNT(P24:P43)=0,"-",IF(COUNTIF(P24:P43,"N/A")>0,"N/A",MAX(P24:P43)))	=> 2
A50	'Zero error class (f0)'
D50	=H46	=> 0.5
A51	="Overall Class — "&$B$21	=> 'Overall Class — Tension'
D51	=IF(OR(D49="N/A",D50="N/A"),"N/A",IF(OR(D49="-",D50="-"),"-",MAX(D49,D50)))	=> 2
A53	'2nd Direction'
B53	=RawData!B39	=> 0
A54	'Cal. Point'
B54	'F1 (UUC)'
C54	'F1 (STD)'
D54	'q1'
E54	'F2 (UUC)'
F54	'F2 (STD)'
G54	'q2'
H54	'F3 (UUC)'
I54	'F3 (STD)'
J54	'q3'
K54	'q (mean)'
L54	'b'
M54	"F' (Rev.)"
N54	'v'
O54	'a'
P54	'Point Class'
A55	'N'
B55	'N'
C55	'N'
D55	'%'
E55	'N'
F55	'N'
G55	'%'
H55	'N'
I55	'N'
J55	'%'
K55	'%'
L55	'%'
M55	'N'
N55	'%'
O55	'%'
P55	'-'
A56	=IF(RawData!A42="","-",RawData!A42)	=> 0
B56	=IF($A56="-","-",RawData!C42)	=> 0
C56	=IF($A56="-","-",RawData!E42)	=> 0
D56	=IF(OR($C56=0,$C56="-",$C56=""),"-",(($B56*$S$4-$C56*$S$5)/($C56*$S$5))*100)	=> '-'
E56	=IF($A56="-","-",RawData!F42)	=> 0
F56	=IF($A56="-","-",RawData!H42)	=> 0
G56	=IF(OR($F56=0,$F56="-",$F56=""),"-",(($E56*$S$4-$F56*$S$5)/($F56*$S$5))*100)	=> '-'
H56	=IF($A56="-","-",RawData!I42)	=> 0
I56	=IF($A56="-","-",RawData!K42)	=> 0
J56	=IF(OR($I56=0,$I56="-",$I56=""),"-",(($H56*$S$4-$I56*$S$5)/($I56*$S$5))*100)	=> '-'
K56	=IF(OR(D56="-",G56="-",J56="-"),"-",AVERAGE(D56,G56,J56))	=> '-'
L56	=IF(OR(D56="-",G56="-",J56="-"),"-",MAX(D56,G56,J56)-MIN(D56,G56,J56))	=> '-'
M56	=IF(OR($A56="-",RawData!N42="-"),"-",RawData!N42)	=> None
N56	=IF(OR($A56="-",$M56="-",COUNT($C56,$F56,$I56)<3),"-",IFERROR((AVERAGE($C56,$F56,$I56)-$M56)/AVERAGE($C56,$F56,$I56)*100,"-"))	=> '-'
O56	=IF(OR($A56="-",$A56=0,RawData!$H$39=""),"-",RawData!$H$39/$A56*100)	=> '-'
P56	=IF(OR(K56="-",L56="-"),"-",IF(AND(ABS(K56)<=$B$15,ABS(L56)<=$C$15,IF(N56="-",TRUE,ABS(N56)<=$D$15),IF(O56="-",TRUE,ABS(O56)<=$F$15)),0.5,IF(AND(ABS(K56)<=$B$16,ABS(L56)<=$C$16,IF(N56="-",TRUE,ABS(N56)<=$D$16),IF(O56="-",TRUE,ABS(O56)<=$F$16)),1,IF(AND(ABS(K56)<=$B$17,ABS(L56)<=$C$17,IF(N56="-",TRUE,ABS(N56)<=$D$17),IF(O56="-",TRUE,ABS(O56)<=$F$17)),2,IF(AND(ABS(K56)<=$B$18,ABS(L56)<=$C$18,IF(N56="-",TRUE,ABS(N56)<=$D$18),IF(O56="-",TRUE,ABS(O56)<=$F$18)),3,"N/A")))))	=> '-'
A57	=IF(RawData!A43="","-",RawData!A43)	=> 2
B57	=IF($A57="-","-",RawData!C43)	=> 2
C57	=IF($A57="-","-",RawData!E43)	=> 1.9995637190284472
D57	=IF(OR($C57=0,$C57="-"),"-",(($B57*$S$4-$C57*$S$5)/($C57*$S$5))*100)	=> 0.02181880814304903
E57	=IF($A57="-","-",RawData!F43)	=> 2
F57	=IF($A57="-","-",RawData!H43)	=> 1.9999630224762812
G57	=IF(OR($F57=0,$F57="-"),"-",(($E57*$S$4-$F57*$S$5)/($F57*$S$5))*100)	=> 0.0018489103700065576
H57	=IF($A57="-","-",RawData!I43)	=> 2
I57	=IF($A57="-","-",RawData!K43)	=> 2.000362325920614
J57	=IF(OR($I57=0,$I57="-"),"-",(($H57*$S$4-$I57*$S$5)/($I57*$S$5))*100)	=> -0.018113014623351346
K57	=IF(OR(D57="-",G57="-",J57="-"),"-",AVERAGE(D57,G57,J57))	=> 0.0018515679632347473
L57	=IF(OR(D57="-",G57="-",J57="-"),"-",MAX(D57,G57,J57)-MIN(D57,G57,J57))	=> 0.03993182276640038
M57	=IF(OR($A57="-",RawData!N43="-"),"-",RawData!N43)	=> 1.998765112122274
N57	=IF(OR($A57="-",$M57="-",COUNT($C57,$F57,$I57)<3),"-",IFERROR((AVERAGE($C57,$F57,$I57)-$M57)/AVERAGE($C57,$F57,$I57)*100,"-"))	=> 0.05989662505647753
O57	=IF(OR($A57="-",$A57=0,RawData!$H$39=""),"-",RawData!$H$39/$A57*100)	=> 0.5
P57	=IF(OR(K57="-",L57="-"),"-",IF(AND(ABS(K57)<=$B$15,ABS(L57)<=$C$15,IF(N57="-",TRUE,ABS(N57)<=$D$15),IF(O57="-",TRUE,ABS(O57)<=$F$15)),0.5,IF(AND(ABS(K57)<=$B$16,ABS(L57)<=$C$16,IF(N57="-",TRUE,ABS(N57)<=$D$16),IF(O57="-",TRUE,ABS(O57)<=$F$16)),1,IF(AND(ABS(K57)<=$B$17,ABS(L57)<=$C$17,IF(N57="-",TRUE,ABS(N57)<=$D$17),IF(O57="-",TRUE,ABS(O57)<=$F$17)),2,IF(AND(ABS(K57)<=$B$18,ABS(L57)<=$C$18,IF(N57="-",TRUE,ABS(N57)<=$D$18),IF(O57="-",TRUE,ABS(O57)<=$F$18)),3,"N/A")))))	=> 1
A58	=IF(RawData!A44="","-",RawData!A44)	=> 5
B58	=IF($A58="-","-",RawData!C44)	=> 5.01
C58	=IF($A58="-","-",RawData!E44)	=> 4.998958928442137
D58	=IF(OR($C58=0,$C58="-"),"-",(($B58*$S$4-$C58*$S$5)/($C58*$S$5))*100)	=> 0.22086741891483375
E58	=IF($A58="-","-",RawData!F44)	=> 5.01
F58	=IF($A58="-","-",RawData!H44)	=> 4.999957147577677
G58	=IF(OR($F58=0,$F58="-"),"-",(($E58*$S$4-$F58*$S$5)/($F58*$S$5))*100)	=> 0.20085876990341783
H58	=IF($A58="-","-",RawData!I44)	=> 5.01
I58	=IF($A58="-","-",RawData!K44)	=> 5.000955366708824
J58	=IF(OR($I58=0,$I58="-"),"-",(($H58*$S$4-$I58*$S$5)/($I58*$S$5))*100)	=> 0.1808581086603144
K58	=IF(OR(D58="-",G58="-",J58="-"),"-",AVERAGE(D58,G58,J58))	=> 0.20086143249285535
L58	=IF(OR(D58="-",G58="-",J58="-"),"-",MAX(D58,G58,J58)-MIN(D58,G58,J58))	=> 0.04000931025451934
M58	=IF(OR($A58="-",RawData!N44="-"),"-",RawData!N44)	=> 4.996962490157857
N58	=IF(OR($A58="-",$M58="-",COUNT($C58,$F58,$I58)<3),"-",IFERROR((AVERAGE($C58,$F58,$I58)-$M58)/AVERAGE($C58,$F58,$I58)*100,"-"))	=> 0.05989366168480624
O58	=IF(OR($A58="-",$A58=0,RawData!$H$39=""),"-",RawData!$H$39/$A58*100)	=> 0.2
P58	=IF(OR(K58="-",L58="-"),"-",IF(AND(ABS(K58)<=$B$15,ABS(L58)<=$C$15,IF(N58="-",TRUE,ABS(N58)<=$D$15),IF(O58="-",TRUE,ABS(O58)<=$F$15)),0.5,IF(AND(ABS(K58)<=$B$16,ABS(L58)<=$C$16,IF(N58="-",TRUE,ABS(N58)<=$D$16),IF(O58="-",TRUE,ABS(O58)<=$F$16)),1,IF(AND(ABS(K58)<=$B$17,ABS(L58)<=$C$17,IF(N58="-",TRUE,ABS(N58)<=$D$17),IF(O58="-",TRUE,ABS(O58)<=$F$17)),2,IF(AND(ABS(K58)<=$B$18,ABS(L58)<=$C$18,IF(N58="-",TRUE,ABS(N58)<=$D$18),IF(O58="-",TRUE,ABS(O58)<=$F$18)),3,"N/A")))))	=> 0.5
A59	=IF(RawData!A45="","-",RawData!A45)	=> 10
B59	=IF($A59="-","-",RawData!C45)	=> 10.02
C59	=IF($A59="-","-",RawData!E45)	=> 9.998007213994239
D59	=IF(OR($C59=0,$C59="-"),"-",(($B59*$S$4-$C59*$S$5)/($C59*$S$5))*100)	=> 0.21997169570930178
E59	=IF($A59="-","-",RawData!F45)	=> 10.02
F59	=IF($A59="-","-",RawData!H45)	=> 10.000003754218165
G59	=IF(OR($F59=0,$F59="-"),"-",(($E59*$S$4-$F59*$S$5)/($F59*$S$5))*100)	=> 0.19996238274810563
H59	=IF($A59="-","-",RawData!I45)	=> 10.03
I59	=IF($A59="-","-",RawData!K45)	=> 10.002000294541125
J59	=IF(OR($I59=0,$I59="-"),"-",(($H59*$S$4-$I59*$S$5)/($I59*$S$5))*100)	=> 0.2799410581317064
K59	=IF(OR(D59="-",G59="-",J59="-"),"-",AVERAGE(D59,G59,J59))	=> 0.23329171219637126
L59	=IF(OR(D59="-",G59="-",J59="-"),"-",MAX(D59,G59,J59)-MIN(D59,G59,J59))	=> 0.07997867538360076
M59	=IF(OR($A59="-",RawData!N45="-"),"-",RawData!N45)	=> 9.994014133843285
N59	=IF(OR($A59="-",$M59="-",COUNT($C59,$F59,$I59)<3),"-",IFERROR((AVERAGE($C59,$F59,$I59)-$M59)/AVERAGE($C59,$F59,$I59)*100,"-"))	=> 0.059896181592386466
O59	=IF(OR($A59="-",$A59=0,RawData!$H$39=""),"-",RawData!$H$39/$A59*100)	=> 0.1
P59	=IF(OR(K59="-",L59="-"),"-",IF(AND(ABS(K59)<=$B$15,ABS(L59)<=$C$15,IF(N59="-",TRUE,ABS(N59)<=$D$15),IF(O59="-",TRUE,ABS(O59)<=$F$15)),0.5,IF(AND(ABS(K59)<=$B$16,ABS(L59)<=$C$16,IF(N59="-",TRUE,ABS(N59)<=$D$16),IF(O59="-",TRUE,ABS(O59)<=$F$16)),1,IF(AND(ABS(K59)<=$B$17,ABS(L59)<=$C$17,IF(N59="-",TRUE,ABS(N59)<=$D$17),IF(O59="-",TRUE,ABS(O59)<=$F$17)),2,IF(AND(ABS(K59)<=$B$18,ABS(L59)<=$C$18,IF(N59="-",TRUE,ABS(N59)<=$D$18),IF(O59="-",TRUE,ABS(O59)<=$F$18)),3,"N/A")))))	=> 0.5
A60	=IF(RawData!A46="","-",RawData!A46)	=> 15
B60	=IF($A60="-","-",RawData!C46)	=> 15.05
C60	=IF($A60="-","-",RawData!E46)	=> 14.996977178152246
D60	=IF(OR($C60=0,$C60="-"),"-",(($B60*$S$4-$C60*$S$5)/($C60*$S$5))*100)	=> 0.35355672825186013
E60	=IF($A60="-","-",RawData!F46)	=> 15.05
F60	=IF($A60="-","-",RawData!H46)	=> 14.999972579246576
G60	=IF(OR($F60=0,$F60="-"),"-",(($E60*$S$4-$F60*$S$5)/($F60*$S$5))*100)	=> 0.333516748041527
H60	=IF($A60="-","-",RawData!I46)	=> 15.06
I60	=IF($A60="-","-",RawData!K46)	=> 15.002967980826039
J60	=IF(OR($I60=0,$I60="-"),"-",(($H60*$S$4-$I60*$S$5)/($I60*$S$5))*100)	=> 0.38013824495825527
K60	=IF(OR(D60="-",G60="-",J60="-"),"-",AVERAGE(D60,G60,J60))	=> 0.3557372404172141
L60	=IF(OR(D60="-",G60="-",J60="-"),"-",MAX(D60,G60,J60)-MIN(D60,G60,J60))	=> 0.04662149691672829
M60	=IF(OR($A60="-",RawData!N46="-"),"-",RawData!N46)	=> 14.990986377418348
N60	=IF(OR($A60="-",$M60="-",COUNT($C60,$F60,$I60)<3),"-",IFERROR((AVERAGE($C60,$F60,$I60)-$M60)/AVERAGE($C60,$F60,$I60)*100,"-"))	=> 0.05990812278067568
O60	=IF(OR($A60="-",$A60=0,RawData!$H$39=""),"-",RawData!$H$39/$A60*100)	=> 0.06666666666666667
P60	=IF(OR(K60="-",L60="-"),"-",IF(AND(ABS(K60)<=$B$15,ABS(L60)<=$C$15,IF(N60="-",TRUE,ABS(N60)<=$D$15),IF(O60="-",TRUE,ABS(O60)<=$F$15)),0.5,IF(AND(ABS(K60)<=$B$16,ABS(L60)<=$C$16,IF(N60="-",TRUE,ABS(N60)<=$D$16),IF(O60="-",TRUE,ABS(O60)<=$F$16)),1,IF(AND(ABS(K60)<=$B$17,ABS(L60)<=$C$17,IF(N60="-",TRUE,ABS(N60)<=$D$17),IF(O60="-",TRUE,ABS(O60)<=$F$17)),2,IF(AND(ABS(K60)<=$B$18,ABS(L60)<=$C$18,IF(N60="-",TRUE,ABS(N60)<=$D$18),IF(O60="-",TRUE,ABS(O60)<=$F$18)),3,"N/A")))))	=> 0.5
A61	=IF(RawData!A47="","-",RawData!A47)	=> 20
B61	=IF($A61="-","-",RawData!C47)	=> 20.09
C61	=IF($A61="-","-",RawData!E47)	=> 19.995929483345424
D61	=IF(OR($C61=0,$C61="-"),"-",(($B61*$S$4-$C61*$S$5)/($C61*$S$5))*100)	=> 0.47044833166132727
E61	=IF($A61="-","-",RawData!F47)	=> 20.09
F61	=IF($A61="-","-",RawData!H47)	=> 19.999680183717278
G61	=IF(OR($F61=0,$F61="-"),"-",(($E61*$S$4-$F61*$S$5)/($F61*$S$5))*100)	=> 0.45160630296605914
H61	=IF($A61="-","-",RawData!I47)	=> 20.09
I61	=IF($A61="-","-",RawData!K47)	=> 20.003430884100574
J61	=IF(OR($I61=0,$I61="-"),"-",(($H61*$S$4-$I61*$S$5)/($I61*$S$5))*100)	=> 0.43277134008164064
K61	=IF(OR(D61="-",G61="-",J61="-"),"-",AVERAGE(D61,G61,J61))	=> 0.45160865823634233
L61	=IF(OR(D61="-",G61="-",J61="-"),"-",MAX(D61,G61,J61)-MIN(D61,G61,J61))	=> 0.037676991579686625
M61	=IF(OR($A61="-",RawData!N47="-"),"-",RawData!N47)	=> 19.988428082636055
N61	=IF(OR($A61="-",$M61="-",COUNT($C61,$F61,$I61)<3),"-",IFERROR((AVERAGE($C61,$F61,$I61)-$M61)/AVERAGE($C61,$F61,$I61)*100,"-"))	=> 0.05626140509085079
O61	=IF(OR($A61="-",$A61=0,RawData!$H$39=""),"-",RawData!$H$39/$A61*100)	=> 0.05
P61	=IF(OR(K61="-",L61="-"),"-",IF(AND(ABS(K61)<=$B$15,ABS(L61)<=$C$15,IF(N61="-",TRUE,ABS(N61)<=$D$15),IF(O61="-",TRUE,ABS(O61)<=$F$15)),0.5,IF(AND(ABS(K61)<=$B$16,ABS(L61)<=$C$16,IF(N61="-",TRUE,ABS(N61)<=$D$16),IF(O61="-",TRUE,ABS(O61)<=$F$16)),1,IF(AND(ABS(K61)<=$B$17,ABS(L61)<=$C$17,IF(N61="-",TRUE,ABS(N61)<=$D$17),IF(O61="-",TRUE,ABS(O61)<=$F$17)),2,IF(AND(ABS(K61)<=$B$18,ABS(L61)<=$C$18,IF(N61="-",TRUE,ABS(N61)<=$D$18),IF(O61="-",TRUE,ABS(O61)<=$F$18)),3,"N/A")))))	=> 0.5
A62	=IF(RawData!A48="","-",RawData!A48)	=> 25
B62	=IF($A62="-","-",RawData!C48)	=> 25.13
C62	=IF($A62="-","-",RawData!E48)	=> 24.995621022238517
D62	=IF(OR($C62=0,$C62="-"),"-",(($B62*$S$4-$C62*$S$5)/($C62*$S$5))*100)	=> 0.537610078349033
E62	=IF($A62="-","-",RawData!F48)	=> 25.14
F62	=IF($A62="-","-",RawData!H48)	=> 25.00062196975262
G62	=IF(OR($F62=0,$F62="-"),"-",(($E62*$S$4-$F62*$S$5)/($F62*$S$5))*100)	=> 0.5574982511075567
H62	=IF($A62="-","-",RawData!I48)	=> 25.14
I62	=IF($A62="-","-",RawData!K48)	=> 25.005622917273737
J62	=IF(OR($I62=0,$I62="-"),"-",(($H62*$S$4-$I62*$S$5)/($I62*$S$5))*100)	=> 0.5373874634950063
K62	=IF(OR(D62="-",G62="-",J62="-"),"-",AVERAGE(D62,G62,J62))	=> 0.5441652643171987
L62	=IF(OR(D62="-",G62="-",J62="-"),"-",MAX(D62,G62,J62)-MIN(D62,G62,J62))	=> 0.020110787612550363
M62	=IF(OR($A62="-",RawData!N48="-"),"-",RawData!N48)	=> 24.985619127231462
N62	=IF(OR($A62="-",$M62="-",COUNT($C62,$F62,$I62)<3),"-",IFERROR((AVERAGE($C62,$F62,$I62)-$M62)/AVERAGE($C62,$F62,$I62)*100,"-"))	=> 0.060009877120845885
O62	=IF(OR($A62="-",$A62=0,RawData!$H$39=""),"-",RawData!$H$39/$A62*100)	=> 0.04
P62	=IF(OR(K62="-",L62="-"),"-",IF(AND(ABS(K62)<=$B$15,ABS(L62)<=$C$15,IF(N62="-",TRUE,ABS(N62)<=$D$15),IF(O62="-",TRUE,ABS(O62)<=$F$15)),0.5,IF(AND(ABS(K62)<=$B$16,ABS(L62)<=$C$16,IF(N62="-",TRUE,ABS(N62)<=$D$16),IF(O62="-",TRUE,ABS(O62)<=$F$16)),1,IF(AND(ABS(K62)<=$B$17,ABS(L62)<=$C$17,IF(N62="-",TRUE,ABS(N62)<=$D$17),IF(O62="-",TRUE,ABS(O62)<=$F$17)),2,IF(AND(ABS(K62)<=$B$18,ABS(L62)<=$C$18,IF(N62="-",TRUE,ABS(N62)<=$D$18),IF(O62="-",TRUE,ABS(O62)<=$F$18)),3,"N/A")))))	=> 1
A63	=IF(RawData!A49="","-",RawData!A49)	=> 30
B63	=IF($A63="-","-",RawData!C49)	=> 30.22
C63	=IF($A63="-","-",RawData!E49)	=> 29.994069361709613
D63	=IF(OR($C63=0,$C63="-"),"-",(($B63*$S$4-$C63*$S$5)/($C63*$S$5))*100)	=> 0.7532510362825642
E63	=IF($A63="-","-",RawData!F49)	=> 30.22
F63	=IF($A63="-","-",RawData!H49)	=> 30.000320546581847
G63	=IF(OR($F63=0,$F63="-"),"-",(($E63*$S$4-$F63*$S$5)/($F63*$S$5))*100)	=> 0.7322570206443452
H63	=IF($A63="-","-",RawData!I49)	=> 30.23
I63	=IF($A63="-","-",RawData!K49)	=> 30.006571731444275
J63	=IF(OR($I63=0,$I63="-"),"-",(($H63*$S$4-$I63*$S$5)/($I63*$S$5))*100)	=> 0.7445977852964557
K63	=IF(OR(D63="-",G63="-",J63="-"),"-",AVERAGE(D63,G63,J63))	=> 0.743368614074455
L63	=IF(OR(D63="-",G63="-",J63="-"),"-",MAX(D63,G63,J63)-MIN(D63,G63,J63))	=> 0.02099401563821901
M63	=IF(OR($A63="-",RawData!N49="-"),"-",RawData!N49)	=> 29.981566991935832
N63	=IF(OR($A63="-",$M63="-",COUNT($C63,$F63,$I63)<3),"-",IFERROR((AVERAGE($C63,$F63,$I63)-$M63)/AVERAGE($C63,$F63,$I63)*100,"-"))	=> 0.06251118088431547
O63	=IF(OR($A63="-",$A63=0,RawData!$H$39=""),"-",RawData!$H$39/$A63*100)	=> 0.03333333333333333
P63	=IF(OR(K63="-",L63="-"),"-",IF(AND(ABS(K63)<=$B$15,ABS(L63)<=$C$15,IF(N63="-",TRUE,ABS(N63)<=$D$15),IF(O63="-",TRUE,ABS(O63)<=$F$15)),0.5,IF(AND(ABS(K63)<=$B$16,ABS(L63)<=$C$16,IF(N63="-",TRUE,ABS(N63)<=$D$16),IF(O63="-",TRUE,ABS(O63)<=$F$16)),1,IF(AND(ABS(K63)<=$B$17,ABS(L63)<=$C$17,IF(N63="-",TRUE,ABS(N63)<=$D$17),IF(O63="-",TRUE,ABS(O63)<=$F$17)),2,IF(AND(ABS(K63)<=$B$18,ABS(L63)<=$C$18,IF(N63="-",TRUE,ABS(N63)<=$D$18),IF(O63="-",TRUE,ABS(O63)<=$F$18)),3,"N/A")))))	=> 1
A64	=IF(RawData!A50="","-",RawData!A50)	=> 40
B64	=IF($A64="-","-",RawData!C50)	=> 40.37
C64	=IF($A64="-","-",RawData!E50)	=> 39.99218422511264
D64	=IF(OR($C64=0,$C64="-"),"-",(($B64*$S$4-$C64*$S$5)/($C64*$S$5))*100)	=> 0.9447240309773292
E64	=IF($A64="-","-",RawData!F50)	=> 40.38
F64	=IF($A64="-","-",RawData!H50)	=> 39.99968558827141
G64	=IF(OR($F64=0,$F64="-"),"-",(($E64*$S$4-$F64*$S$5)/($F64*$S$5))*100)	=> 0.9507935028371989
H64	=IF($A64="-","-",RawData!I50)	=> 40.39
I64	=IF($A64="-","-",RawData!K50)	=> 40.00843717852981
J64	=IF(OR($I64=0,$I64="-"),"-",(($H64*$S$4-$I64*$S$5)/($I64*$S$5))*100)	=> 0.9537058890042046
K64	=IF(OR(D64="-",G64="-",J64="-"),"-",AVERAGE(D64,G64,J64))	=> 0.9497411409395776
L64	=IF(OR(D64="-",G64="-",J64="-"),"-",MAX(D64,G64,J64)-MIN(D64,G64,J64))	=> 0.008981858026875456
M64	=IF(OR($A64="-",RawData!N50="-"),"-",RawData!N50)	=> 39.97593127134838
N64	=IF(OR($A64="-",$M64="-",COUNT($C64,$F64,$I64)<3),"-",IFERROR((AVERAGE($C64,$F64,$I64)-$M64)/AVERAGE($C64,$F64,$I64)*100,"-"))	=> 0.060427493634346956
O64	=IF(OR($A64="-",$A64=0,RawData!$H$39=""),"-",RawData!$H$39/$A64*100)	=> 0.025
P64	=IF(OR(K64="-",L64="-"),"-",IF(AND(ABS(K64)<=$B$15,ABS(L64)<=$C$15,IF(N64="-",TRUE,ABS(N64)<=$D$15),IF(O64="-",TRUE,ABS(O64)<=$F$15)),0.5,IF(AND(ABS(K64)<=$B$16,ABS(L64)<=$C$16,IF(N64="-",TRUE,ABS(N64)<=$D$16),IF(O64="-",TRUE,ABS(O64)<=$F$16)),1,IF(AND(ABS(K64)<=$B$17,ABS(L64)<=$C$17,IF(N64="-",TRUE,ABS(N64)<=$D$17),IF(O64="-",TRUE,ABS(O64)<=$F$17)),2,IF(AND(ABS(K64)<=$B$18,ABS(L64)<=$C$18,IF(N64="-",TRUE,ABS(N64)<=$D$18),IF(O64="-",TRUE,ABS(O64)<=$F$18)),3,"N/A")))))	=> 1
A65	=IF(RawData!A51="","-",RawData!A51)	=> 50
B65	=IF($A65="-","-",RawData!C51)	=> 50.79
C65	=IF($A65="-","-",RawData!E51)	=> 49.9901677439879
D65	=IF(OR($C65=0,$C65="-"),"-",(($B65*$S$4-$C65*$S$5)/($C65*$S$5))*100)	=> 1.5999791401145953
E65	=IF($A65="-","-",RawData!F51)	=> 50.8
F65	=IF($A65="-","-",RawData!H51)	=> 50.000169376884756
G65	=IF(OR($F65=0,$F65="-"),"-",(($E65*$S$4-$F65*$S$5)/($F65*$S$5))*100)	=> 1.5996558273360768
H65	=IF($A65="-","-",RawData!I51)	=> 50.81
I65	=IF($A65="-","-",RawData!K51)	=> 50.010171009543654
J65	=IF(OR($I65=0,$I65="-"),"-",(($H65*$S$4-$I65*$S$5)/($I65*$S$5))*100)	=> 1.5993326443608995
K65	=IF(OR(D65="-",G65="-",J65="-"),"-",AVERAGE(D65,G65,J65))	=> 1.599655870603857
L65	=IF(OR(D65="-",G65="-",J65="-"),"-",MAX(D65,G65,J65)-MIN(D65,G65,J65))	=> 0.0006464957536957971
M65	=IF(OR($A65="-",RawData!N51="-"),"-",RawData!N51)	=> 49.97016447748073
N65	=IF(OR($A65="-",$M65="-",COUNT($C65,$F65,$I65)<3),"-",IFERROR((AVERAGE($C65,$F65,$I65)-$M65)/AVERAGE($C65,$F65,$I65)*100,"-"))	=> 0.06000959536474652
O65	=IF(OR($A65="-",$A65=0,RawData!$H$39=""),"-",RawData!$H$39/$A65*100)	=> 0.02
P65	=IF(OR(K65="-",L65="-"),"-",IF(AND(ABS(K65)<=$B$15,ABS(L65)<=$C$15,IF(N65="-",TRUE,ABS(N65)<=$D$15),IF(O65="-",TRUE,ABS(O65)<=$F$15)),0.5,IF(AND(ABS(K65)<=$B$16,ABS(L65)<=$C$16,IF(N65="-",TRUE,ABS(N65)<=$D$16),IF(O65="-",TRUE,ABS(O65)<=$F$16)),1,IF(AND(ABS(K65)<=$B$17,ABS(L65)<=$C$17,IF(N65="-",TRUE,ABS(N65)<=$D$17),IF(O65="-",TRUE,ABS(O65)<=$F$17)),2,IF(AND(ABS(K65)<=$B$18,ABS(L65)<=$C$18,IF(N65="-",TRUE,ABS(N65)<=$D$18),IF(O65="-",TRUE,ABS(O65)<=$F$18)),3,"N/A")))))	=> 2
A66	=IF(RawData!A52="","-",RawData!A52)	=> '-'
B66	=IF($A66="-","-",RawData!C52)	=> '-'
C66	=IF($A66="-","-",RawData!E52)	=> '-'
D66	=IF(OR($C66=0,$C66="-"),"-",(($B66*$S$4-$C66*$S$5)/($C66*$S$5))*100)	=> '-'
E66	=IF($A66="-","-",RawData!F52)	=> '-'
F66	=IF($A66="-","-",RawData!H52)	=> '-'
G66	=IF(OR($F66=0,$F66="-"),"-",(($E66*$S$4-$F66*$S$5)/($F66*$S$5))*100)	=> '-'
H66	=IF($A66="-","-",RawData!I52)	=> '-'
I66	=IF($A66="-","-",RawData!K52)	=> '-'
J66	=IF(OR($I66=0,$I66="-"),"-",(($H66*$S$4-$I66*$S$5)/($I66*$S$5))*100)	=> '-'
K66	=IF(OR(D66="-",G66="-",J66="-"),"-",AVERAGE(D66,G66,J66))	=> '-'
L66	=IF(OR(D66="-",G66="-",J66="-"),"-",MAX(D66,G66,J66)-MIN(D66,G66,J66))	=> '-'
M66	=IF(OR($A66="-",RawData!N52="-"),"-",RawData!N52)	=> '-'
N66	=IF(OR($A66="-",$M66="-",COUNT($C66,$F66,$I66)<3),"-",IFERROR((AVERAGE($C66,$F66,$I66)-$M66)/AVERAGE($C66,$F66,$I66)*100,"-"))	=> '-'
O66	=IF(OR($A66="-",$A66=0,RawData!$H$39=""),"-",RawData!$H$39/$A66*100)	=> '-'
P66	=IF(OR(K66="-",L66="-"),"-",IF(AND(ABS(K66)<=$B$15,ABS(L66)<=$C$15,IF(N66="-",TRUE,ABS(N66)<=$D$15),IF(O66="-",TRUE,ABS(O66)<=$F$15)),0.5,IF(AND(ABS(K66)<=$B$16,ABS(L66)<=$C$16,IF(N66="-",TRUE,ABS(N66)<=$D$16),IF(O66="-",TRUE,ABS(O66)<=$F$16)),1,IF(AND(ABS(K66)<=$B$17,ABS(L66)<=$C$17,IF(N66="-",TRUE,ABS(N66)<=$D$17),IF(O66="-",TRUE,ABS(O66)<=$F$17)),2,IF(AND(ABS(K66)<=$B$18,ABS(L66)<=$C$18,IF(N66="-",TRUE,ABS(N66)<=$D$18),IF(O66="-",TRUE,ABS(O66)<=$F$18)),3,"N/A")))))	=> '-'
A67	=IF(RawData!A53="","-",RawData!A53)	=> '-'
B67	=IF($A67="-","-",RawData!C53)	=> '-'
C67	=IF($A67="-","-",RawData!E53)	=> '-'
D67	=IF(OR($C67=0,$C67="-"),"-",(($B67*$S$4-$C67*$S$5)/($C67*$S$5))*100)	=> '-'
E67	=IF($A67="-","-",RawData!F53)	=> '-'
F67	=IF($A67="-","-",RawData!H53)	=> '-'
G67	=IF(OR($F67=0,$F67="-"),"-",(($E67*$S$4-$F67*$S$5)/($F67*$S$5))*100)	=> '-'
H67	=IF($A67="-","-",RawData!I53)	=> '-'
I67	=IF($A67="-","-",RawData!K53)	=> '-'
J67	=IF(OR($I67=0,$I67="-"),"-",(($H67*$S$4-$I67*$S$5)/($I67*$S$5))*100)	=> '-'
K67	=IF(OR(D67="-",G67="-",J67="-"),"-",AVERAGE(D67,G67,J67))	=> '-'
L67	=IF(OR(D67="-",G67="-",J67="-"),"-",MAX(D67,G67,J67)-MIN(D67,G67,J67))	=> '-'
M67	=IF(OR($A67="-",RawData!N53="-"),"-",RawData!N53)	=> '-'
N67	=IF(OR($A67="-",$M67="-",COUNT($C67,$F67,$I67)<3),"-",IFERROR((AVERAGE($C67,$F67,$I67)-$M67)/AVERAGE($C67,$F67,$I67)*100,"-"))	=> '-'
O67	=IF(OR($A67="-",$A67=0,RawData!$H$39=""),"-",RawData!$H$39/$A67*100)	=> '-'
P67	=IF(OR(K67="-",L67="-"),"-",IF(AND(ABS(K67)<=$B$15,ABS(L67)<=$C$15,IF(N67="-",TRUE,ABS(N67)<=$D$15),IF(O67="-",TRUE,ABS(O67)<=$F$15)),0.5,IF(AND(ABS(K67)<=$B$16,ABS(L67)<=$C$16,IF(N67="-",TRUE,ABS(N67)<=$D$16),IF(O67="-",TRUE,ABS(O67)<=$F$16)),1,IF(AND(ABS(K67)<=$B$17,ABS(L67)<=$C$17,IF(N67="-",TRUE,ABS(N67)<=$D$17),IF(O67="-",TRUE,ABS(O67)<=$F$17)),2,IF(AND(ABS(K67)<=$B$18,ABS(L67)<=$C$18,IF(N67="-",TRUE,ABS(N67)<=$D$18),IF(O67="-",TRUE,ABS(O67)<=$F$18)),3,"N/A")))))	=> '-'
A68	=IF(RawData!A54="","-",RawData!A54)	=> '-'
B68	=IF($A68="-","-",RawData!C54)	=> '-'
C68	=IF($A68="-","-",RawData!E54)	=> '-'
D68	=IF(OR($C68=0,$C68="-"),"-",(($B68*$S$4-$C68*$S$5)/($C68*$S$5))*100)	=> '-'
E68	=IF($A68="-","-",RawData!F54)	=> '-'
F68	=IF($A68="-","-",RawData!H54)	=> '-'
G68	=IF(OR($F68=0,$F68="-"),"-",(($E68*$S$4-$F68*$S$5)/($F68*$S$5))*100)	=> '-'
H68	=IF($A68="-","-",RawData!I54)	=> '-'
I68	=IF($A68="-","-",RawData!K54)	=> '-'
J68	=IF(OR($I68=0,$I68="-"),"-",(($H68*$S$4-$I68*$S$5)/($I68*$S$5))*100)	=> '-'
K68	=IF(OR(D68="-",G68="-",J68="-"),"-",AVERAGE(D68,G68,J68))	=> '-'
L68	=IF(OR(D68="-",G68="-",J68="-"),"-",MAX(D68,G68,J68)-MIN(D68,G68,J68))	=> '-'
M68	=IF(OR($A68="-",RawData!N54="-"),"-",RawData!N54)	=> '-'
N68	=IF(OR($A68="-",$M68="-",COUNT($C68,$F68,$I68)<3),"-",IFERROR((AVERAGE($C68,$F68,$I68)-$M68)/AVERAGE($C68,$F68,$I68)*100,"-"))	=> '-'
O68	=IF(OR($A68="-",$A68=0,RawData!$H$39=""),"-",RawData!$H$39/$A68*100)	=> '-'
P68	=IF(OR(K68="-",L68="-"),"-",IF(AND(ABS(K68)<=$B$15,ABS(L68)<=$C$15,IF(N68="-",TRUE,ABS(N68)<=$D$15),IF(O68="-",TRUE,ABS(O68)<=$F$15)),0.5,IF(AND(ABS(K68)<=$B$16,ABS(L68)<=$C$16,IF(N68="-",TRUE,ABS(N68)<=$D$16),IF(O68="-",TRUE,ABS(O68)<=$F$16)),1,IF(AND(ABS(K68)<=$B$17,ABS(L68)<=$C$17,IF(N68="-",TRUE,ABS(N68)<=$D$17),IF(O68="-",TRUE,ABS(O68)<=$F$17)),2,IF(AND(ABS(K68)<=$B$18,ABS(L68)<=$C$18,IF(N68="-",TRUE,ABS(N68)<=$D$18),IF(O68="-",TRUE,ABS(O68)<=$F$18)),3,"N/A")))))	=> '-'
A69	=IF(RawData!A55="","-",RawData!A55)	=> '-'
B69	=IF($A69="-","-",RawData!C55)	=> '-'
C69	=IF($A69="-","-",RawData!E55)	=> '-'
D69	=IF(OR($C69=0,$C69="-"),"-",(($B69*$S$4-$C69*$S$5)/($C69*$S$5))*100)	=> '-'
E69	=IF($A69="-","-",RawData!F55)	=> '-'
F69	=IF($A69="-","-",RawData!H55)	=> '-'
G69	=IF(OR($F69=0,$F69="-"),"-",(($E69*$S$4-$F69*$S$5)/($F69*$S$5))*100)	=> '-'
H69	=IF($A69="-","-",RawData!I55)	=> '-'
I69	=IF($A69="-","-",RawData!K55)	=> '-'
J69	=IF(OR($I69=0,$I69="-"),"-",(($H69*$S$4-$I69*$S$5)/($I69*$S$5))*100)	=> '-'
K69	=IF(OR(D69="-",G69="-",J69="-"),"-",AVERAGE(D69,G69,J69))	=> '-'
L69	=IF(OR(D69="-",G69="-",J69="-"),"-",MAX(D69,G69,J69)-MIN(D69,G69,J69))	=> '-'
M69	=IF(OR($A69="-",RawData!N55="-"),"-",RawData!N55)	=> '-'
N69	=IF(OR($A69="-",$M69="-",COUNT($C69,$F69,$I69)<3),"-",IFERROR((AVERAGE($C69,$F69,$I69)-$M69)/AVERAGE($C69,$F69,$I69)*100,"-"))	=> '-'
O69	=IF(OR($A69="-",$A69=0,RawData!$H$39=""),"-",RawData!$H$39/$A69*100)	=> '-'
P69	=IF(OR(K69="-",L69="-"),"-",IF(AND(ABS(K69)<=$B$15,ABS(L69)<=$C$15,IF(N69="-",TRUE,ABS(N69)<=$D$15),IF(O69="-",TRUE,ABS(O69)<=$F$15)),0.5,IF(AND(ABS(K69)<=$B$16,ABS(L69)<=$C$16,IF(N69="-",TRUE,ABS(N69)<=$D$16),IF(O69="-",TRUE,ABS(O69)<=$F$16)),1,IF(AND(ABS(K69)<=$B$17,ABS(L69)<=$C$17,IF(N69="-",TRUE,ABS(N69)<=$D$17),IF(O69="-",TRUE,ABS(O69)<=$F$17)),2,IF(AND(ABS(K69)<=$B$18,ABS(L69)<=$C$18,IF(N69="-",TRUE,ABS(N69)<=$D$18),IF(O69="-",TRUE,ABS(O69)<=$F$18)),3,"N/A")))))	=> '-'
A70	=IF(RawData!A56="","-",RawData!A56)	=> '-'
B70	=IF($A70="-","-",RawData!C56)	=> '-'
C70	=IF($A70="-","-",RawData!E56)	=> '-'
D70	=IF(OR($C70=0,$C70="-"),"-",(($B70*$S$4-$C70*$S$5)/($C70*$S$5))*100)	=> '-'
E70	=IF($A70="-","-",RawData!F56)	=> '-'
F70	=IF($A70="-","-",RawData!H56)	=> '-'
G70	=IF(OR($F70=0,$F70="-"),"-",(($E70*$S$4-$F70*$S$5)/($F70*$S$5))*100)	=> '-'
H70	=IF($A70="-","-",RawData!I56)	=> '-'
I70	=IF($A70="-","-",RawData!K56)	=> '-'
J70	=IF(OR($I70=0,$I70="-"),"-",(($H70*$S$4-$I70*$S$5)/($I70*$S$5))*100)	=> '-'
K70	=IF(OR(D70="-",G70="-",J70="-"),"-",AVERAGE(D70,G70,J70))	=> '-'
L70	=IF(OR(D70="-",G70="-",J70="-"),"-",MAX(D70,G70,J70)-MIN(D70,G70,J70))	=> '-'
M70	=IF(OR($A70="-",RawData!N56="-"),"-",RawData!N56)	=> '-'
N70	=IF(OR($A70="-",$M70="-",COUNT($C70,$F70,$I70)<3),"-",IFERROR((AVERAGE($C70,$F70,$I70)-$M70)/AVERAGE($C70,$F70,$I70)*100,"-"))	=> '-'
O70	=IF(OR($A70="-",$A70=0,RawData!$H$39=""),"-",RawData!$H$39/$A70*100)	=> '-'
P70	=IF(OR(K70="-",L70="-"),"-",IF(AND(ABS(K70)<=$B$15,ABS(L70)<=$C$15,IF(N70="-",TRUE,ABS(N70)<=$D$15),IF(O70="-",TRUE,ABS(O70)<=$F$15)),0.5,IF(AND(ABS(K70)<=$B$16,ABS(L70)<=$C$16,IF(N70="-",TRUE,ABS(N70)<=$D$16),IF(O70="-",TRUE,ABS(O70)<=$F$16)),1,IF(AND(ABS(K70)<=$B$17,ABS(L70)<=$C$17,IF(N70="-",TRUE,ABS(N70)<=$D$17),IF(O70="-",TRUE,ABS(O70)<=$F$17)),2,IF(AND(ABS(K70)<=$B$18,ABS(L70)<=$C$18,IF(N70="-",TRUE,ABS(N70)<=$D$18),IF(O70="-",TRUE,ABS(O70)<=$F$18)),3,"N/A")))))	=> '-'
A71	=IF(RawData!A57="","-",RawData!A57)	=> '-'
B71	=IF($A71="-","-",RawData!C57)	=> '-'
C71	=IF($A71="-","-",RawData!E57)	=> '-'
D71	=IF(OR($C71=0,$C71="-"),"-",(($B71*$S$4-$C71*$S$5)/($C71*$S$5))*100)	=> '-'
E71	=IF($A71="-","-",RawData!F57)	=> '-'
F71	=IF($A71="-","-",RawData!H57)	=> '-'
G71	=IF(OR($F71=0,$F71="-"),"-",(($E71*$S$4-$F71*$S$5)/($F71*$S$5))*100)	=> '-'
H71	=IF($A71="-","-",RawData!I57)	=> '-'
I71	=IF($A71="-","-",RawData!K57)	=> '-'
J71	=IF(OR($I71=0,$I71="-"),"-",(($H71*$S$4-$I71*$S$5)/($I71*$S$5))*100)	=> '-'
K71	=IF(OR(D71="-",G71="-",J71="-"),"-",AVERAGE(D71,G71,J71))	=> '-'
L71	=IF(OR(D71="-",G71="-",J71="-"),"-",MAX(D71,G71,J71)-MIN(D71,G71,J71))	=> '-'
M71	=IF(OR($A71="-",RawData!N57="-"),"-",RawData!N57)	=> '-'
N71	=IF(OR($A71="-",$M71="-",COUNT($C71,$F71,$I71)<3),"-",IFERROR((AVERAGE($C71,$F71,$I71)-$M71)/AVERAGE($C71,$F71,$I71)*100,"-"))	=> '-'
O71	=IF(OR($A71="-",$A71=0,RawData!$H$39=""),"-",RawData!$H$39/$A71*100)	=> '-'
P71	=IF(OR(K71="-",L71="-"),"-",IF(AND(ABS(K71)<=$B$15,ABS(L71)<=$C$15,IF(N71="-",TRUE,ABS(N71)<=$D$15),IF(O71="-",TRUE,ABS(O71)<=$F$15)),0.5,IF(AND(ABS(K71)<=$B$16,ABS(L71)<=$C$16,IF(N71="-",TRUE,ABS(N71)<=$D$16),IF(O71="-",TRUE,ABS(O71)<=$F$16)),1,IF(AND(ABS(K71)<=$B$17,ABS(L71)<=$C$17,IF(N71="-",TRUE,ABS(N71)<=$D$17),IF(O71="-",TRUE,ABS(O71)<=$F$17)),2,IF(AND(ABS(K71)<=$B$18,ABS(L71)<=$C$18,IF(N71="-",TRUE,ABS(N71)<=$D$18),IF(O71="-",TRUE,ABS(O71)<=$F$18)),3,"N/A")))))	=> '-'
A72	=IF(RawData!A58="","-",RawData!A58)	=> '-'
B72	=IF($A72="-","-",RawData!C58)	=> '-'
C72	=IF($A72="-","-",RawData!E58)	=> '-'
D72	=IF(OR($C72=0,$C72="-"),"-",(($B72*$S$4-$C72*$S$5)/($C72*$S$5))*100)	=> '-'
E72	=IF($A72="-","-",RawData!F58)	=> '-'
F72	=IF($A72="-","-",RawData!H58)	=> '-'
G72	=IF(OR($F72=0,$F72="-"),"-",(($E72*$S$4-$F72*$S$5)/($F72*$S$5))*100)	=> '-'
H72	=IF($A72="-","-",RawData!I58)	=> '-'
I72	=IF($A72="-","-",RawData!K58)	=> '-'
J72	=IF(OR($I72=0,$I72="-"),"-",(($H72*$S$4-$I72*$S$5)/($I72*$S$5))*100)	=> '-'
K72	=IF(OR(D72="-",G72="-",J72="-"),"-",AVERAGE(D72,G72,J72))	=> '-'
L72	=IF(OR(D72="-",G72="-",J72="-"),"-",MAX(D72,G72,J72)-MIN(D72,G72,J72))	=> '-'
M72	=IF(OR($A72="-",RawData!N58="-"),"-",RawData!N58)	=> '-'
N72	=IF(OR($A72="-",$M72="-",COUNT($C72,$F72,$I72)<3),"-",IFERROR((AVERAGE($C72,$F72,$I72)-$M72)/AVERAGE($C72,$F72,$I72)*100,"-"))	=> '-'
O72	=IF(OR($A72="-",$A72=0,RawData!$H$39=""),"-",RawData!$H$39/$A72*100)	=> '-'
P72	=IF(OR(K72="-",L72="-"),"-",IF(AND(ABS(K72)<=$B$15,ABS(L72)<=$C$15,IF(N72="-",TRUE,ABS(N72)<=$D$15),IF(O72="-",TRUE,ABS(O72)<=$F$15)),0.5,IF(AND(ABS(K72)<=$B$16,ABS(L72)<=$C$16,IF(N72="-",TRUE,ABS(N72)<=$D$16),IF(O72="-",TRUE,ABS(O72)<=$F$16)),1,IF(AND(ABS(K72)<=$B$17,ABS(L72)<=$C$17,IF(N72="-",TRUE,ABS(N72)<=$D$17),IF(O72="-",TRUE,ABS(O72)<=$F$17)),2,IF(AND(ABS(K72)<=$B$18,ABS(L72)<=$C$18,IF(N72="-",TRUE,ABS(N72)<=$D$18),IF(O72="-",TRUE,ABS(O72)<=$F$18)),3,"N/A")))))	=> '-'
A73	=IF(RawData!A59="","-",RawData!A59)	=> '-'
B73	=IF($A73="-","-",RawData!C59)	=> '-'
C73	=IF($A73="-","-",RawData!E59)	=> '-'
D73	=IF(OR($C73=0,$C73="-"),"-",(($B73*$S$4-$C73*$S$5)/($C73*$S$5))*100)	=> '-'
E73	=IF($A73="-","-",RawData!F59)	=> '-'
F73	=IF($A73="-","-",RawData!H59)	=> '-'
G73	=IF(OR($F73=0,$F73="-"),"-",(($E73*$S$4-$F73*$S$5)/($F73*$S$5))*100)	=> '-'
H73	=IF($A73="-","-",RawData!I59)	=> '-'
I73	=IF($A73="-","-",RawData!K59)	=> '-'
J73	=IF(OR($I73=0,$I73="-"),"-",(($H73*$S$4-$I73*$S$5)/($I73*$S$5))*100)	=> '-'
K73	=IF(OR(D73="-",G73="-",J73="-"),"-",AVERAGE(D73,G73,J73))	=> '-'
L73	=IF(OR(D73="-",G73="-",J73="-"),"-",MAX(D73,G73,J73)-MIN(D73,G73,J73))	=> '-'
M73	=IF(OR($A73="-",RawData!N59="-"),"-",RawData!N59)	=> '-'
N73	=IF(OR($A73="-",$M73="-",COUNT($C73,$F73,$I73)<3),"-",IFERROR((AVERAGE($C73,$F73,$I73)-$M73)/AVERAGE($C73,$F73,$I73)*100,"-"))	=> '-'
O73	=IF(OR($A73="-",$A73=0,RawData!$H$39=""),"-",RawData!$H$39/$A73*100)	=> '-'
P73	=IF(OR(K73="-",L73="-"),"-",IF(AND(ABS(K73)<=$B$15,ABS(L73)<=$C$15,IF(N73="-",TRUE,ABS(N73)<=$D$15),IF(O73="-",TRUE,ABS(O73)<=$F$15)),0.5,IF(AND(ABS(K73)<=$B$16,ABS(L73)<=$C$16,IF(N73="-",TRUE,ABS(N73)<=$D$16),IF(O73="-",TRUE,ABS(O73)<=$F$16)),1,IF(AND(ABS(K73)<=$B$17,ABS(L73)<=$C$17,IF(N73="-",TRUE,ABS(N73)<=$D$17),IF(O73="-",TRUE,ABS(O73)<=$F$17)),2,IF(AND(ABS(K73)<=$B$18,ABS(L73)<=$C$18,IF(N73="-",TRUE,ABS(N73)<=$D$18),IF(O73="-",TRUE,ABS(O73)<=$F$18)),3,"N/A")))))	=> '-'
A74	=IF(RawData!A60="","-",RawData!A60)	=> '-'
B74	=IF($A74="-","-",RawData!C60)	=> '-'
C74	=IF($A74="-","-",RawData!E60)	=> '-'
D74	=IF(OR($C74=0,$C74="-"),"-",(($B74*$S$4-$C74*$S$5)/($C74*$S$5))*100)	=> '-'
E74	=IF($A74="-","-",RawData!F60)	=> '-'
F74	=IF($A74="-","-",RawData!H60)	=> '-'
G74	=IF(OR($F74=0,$F74="-"),"-",(($E74*$S$4-$F74*$S$5)/($F74*$S$5))*100)	=> '-'
H74	=IF($A74="-","-",RawData!I60)	=> '-'
I74	=IF($A74="-","-",RawData!K60)	=> '-'
J74	=IF(OR($I74=0,$I74="-"),"-",(($H74*$S$4-$I74*$S$5)/($I74*$S$5))*100)	=> '-'
K74	=IF(OR(D74="-",G74="-",J74="-"),"-",AVERAGE(D74,G74,J74))	=> '-'
L74	=IF(OR(D74="-",G74="-",J74="-"),"-",MAX(D74,G74,J74)-MIN(D74,G74,J74))	=> '-'
M74	=IF(OR($A74="-",RawData!N60="-"),"-",RawData!N60)	=> '-'
N74	=IF(OR($A74="-",$M74="-",COUNT($C74,$F74,$I74)<3),"-",IFERROR((AVERAGE($C74,$F74,$I74)-$M74)/AVERAGE($C74,$F74,$I74)*100,"-"))	=> '-'
O74	=IF(OR($A74="-",$A74=0,RawData!$H$39=""),"-",RawData!$H$39/$A74*100)	=> '-'
P74	=IF(OR(K74="-",L74="-"),"-",IF(AND(ABS(K74)<=$B$15,ABS(L74)<=$C$15,IF(N74="-",TRUE,ABS(N74)<=$D$15),IF(O74="-",TRUE,ABS(O74)<=$F$15)),0.5,IF(AND(ABS(K74)<=$B$16,ABS(L74)<=$C$16,IF(N74="-",TRUE,ABS(N74)<=$D$16),IF(O74="-",TRUE,ABS(O74)<=$F$16)),1,IF(AND(ABS(K74)<=$B$17,ABS(L74)<=$C$17,IF(N74="-",TRUE,ABS(N74)<=$D$17),IF(O74="-",TRUE,ABS(O74)<=$F$17)),2,IF(AND(ABS(K74)<=$B$18,ABS(L74)<=$C$18,IF(N74="-",TRUE,ABS(N74)<=$D$18),IF(O74="-",TRUE,ABS(O74)<=$F$18)),3,"N/A")))))	=> '-'
A75	=IF(RawData!A61="","-",RawData!A61)	=> '-'
B75	=IF($A75="-","-",RawData!C61)	=> '-'
C75	=IF($A75="-","-",RawData!E61)	=> '-'
D75	=IF(OR($C75=0,$C75="-"),"-",(($B75*$S$4-$C75*$S$5)/($C75*$S$5))*100)	=> '-'
E75	=IF($A75="-","-",RawData!F61)	=> '-'
F75	=IF($A75="-","-",RawData!H61)	=> '-'
G75	=IF(OR($F75=0,$F75="-"),"-",(($E75*$S$4-$F75*$S$5)/($F75*$S$5))*100)	=> '-'
H75	=IF($A75="-","-",RawData!I61)	=> '-'
I75	=IF($A75="-","-",RawData!K61)	=> '-'
J75	=IF(OR($I75=0,$I75="-"),"-",(($H75*$S$4-$I75*$S$5)/($I75*$S$5))*100)	=> '-'
K75	=IF(OR(D75="-",G75="-",J75="-"),"-",AVERAGE(D75,G75,J75))	=> '-'
L75	=IF(OR(D75="-",G75="-",J75="-"),"-",MAX(D75,G75,J75)-MIN(D75,G75,J75))	=> '-'
M75	=IF(OR($A75="-",RawData!N61="-"),"-",RawData!N61)	=> '-'
N75	=IF(OR($A75="-",$M75="-",COUNT($C75,$F75,$I75)<3),"-",IFERROR((AVERAGE($C75,$F75,$I75)-$M75)/AVERAGE($C75,$F75,$I75)*100,"-"))	=> '-'
O75	=IF(OR($A75="-",$A75=0,RawData!$H$39=""),"-",RawData!$H$39/$A75*100)	=> '-'
P75	=IF(OR(K75="-",L75="-"),"-",IF(AND(ABS(K75)<=$B$15,ABS(L75)<=$C$15,IF(N75="-",TRUE,ABS(N75)<=$D$15),IF(O75="-",TRUE,ABS(O75)<=$F$15)),0.5,IF(AND(ABS(K75)<=$B$16,ABS(L75)<=$C$16,IF(N75="-",TRUE,ABS(N75)<=$D$16),IF(O75="-",TRUE,ABS(O75)<=$F$16)),1,IF(AND(ABS(K75)<=$B$17,ABS(L75)<=$C$17,IF(N75="-",TRUE,ABS(N75)<=$D$17),IF(O75="-",TRUE,ABS(O75)<=$F$17)),2,IF(AND(ABS(K75)<=$B$18,ABS(L75)<=$C$18,IF(N75="-",TRUE,ABS(N75)<=$D$18),IF(O75="-",TRUE,ABS(O75)<=$F$18)),3,"N/A")))))	=> '-'
A76	'0 (residual)'
B76	=RawData!C62	=> 0.02
C76	=RawData!E62	=> 0.014974708227706779
D76	'-'
E76	=RawData!F62	=> 0.02
F76	=RawData!H62	=> 0.014775045500893121
G76	'-'
H76	=RawData!I62	=> 0.03
I76	=RawData!K62	=> 0.01517437095318227
J76	'-'
K76	=F78	=> 0.029949416454521444
L76	'-'
M76	'-'
N76	'-'
O76	'-'
P76	=H78	=> 0.5
A77	'Zero Error Check (after force removal)'
A78	'F0 (residual)'
C78	'FN (max range)'
D78	=MAX($A$56:$A$75)	=> 50
E78	'f0'
F78	=IF(D78=0,"-",(AVERAGE(RawData!E62,RawData!H62,RawData!K62)*$S$5)/(D78*$S$4)*100)	=> 0.029949416454521444
G78	'Class (f0)'
H78	=IF(NOT(ISNUMBER(F78)),"-",IF(ABS(F78)<=$E$15,0.5,IF(ABS(F78)<=$E$16,1,IF(ABS(F78)<=$E$17,2,IF(ABS(F78)<=$E$18,3,"N/A")))))	=> 0.5
A80	="Range Summary — 2nd Direction ("&$B$53&")"	=> 'Range Summary — 2nd Direction (0)'
A81	'Worst-case point class (q,b,v,a)'
D81	=IF(COUNT(P56:P75)=0,"-",IF(COUNTIF(P56:P75,"N/A")>0,"N/A",MAX(P56:P75)))	=> 2
A82	'Zero error class (f0)'
D82	=H78	=> 0.5
A83	="Overall Class — "&B53	=> 'Overall Class — 0'
D83	=IF(OR(D81="N/A",D82="N/A"),"N/A",IF(OR(D81="-",D82="-"),"-",MAX(D81,D82)))	=> 2
```

## Sheet: UncBudget (A1:AG51, visible)
```
A1	'Request No.'
C1	'UUC Name'
D1	'Manufact.'
E1	'Model'
F1	'S/N'
G1	'ID'
H1	'Accessory'
I1	'Recorded by'
K1	'Recorded Date'
L1	'Reviewed By'
N1	'Reviewed Date'
A2	=IF(JobID="","-",JobID)	=> 'SCS-CAL-26040'
C2	=IF(UUC="","-",UUC)	=> 'Universal Testing Machine'
D2	=IF(Manufacturer="","-",Manufacturer)	=> 'Zwick/Roell'
E2	=IF(Model="","-",Model)	=> 'Z050'
F2	=IF(SerialNumber="","-",SerialNumber)	=> 'DO748487'
G2	=IF(ID="","-",ID)	=> '-'
H2	=IF(Accs="","-",Accs)	=> 'Load Cell 50 kN, Model: Xforce K, Serial No.:834479'
I2	=IF(JobSetup!B5="","",JobSetup!B5)	=> 'Nattawat Rooplor'
L2	'Surasit Tangtaweekiat'
A4	="1st Direction ("&RawData!$B$13&")"	=> '1st Direction (Tension)'
C4	'F_N'
D4	=MAX($A$7:$A$26)	=> 50
E4	'N'
F4	'Resolution, r'
G4	=JobSetup!B27&" "&JobSetup!B28	=> '0.01 N'
H4	'ΔT_max'
I4	=MAX(RawData!C15,RawData!F15,RawData!I15,RawData!L15,RawData!C37,RawData!F37,RawData!I37,RawData!L37)-MIN(RawData!C15,RawData!F15,RawData!I15,RawData!L15,RawData!C37,RawData!F37,RawData!I37,RawData!L37)	=> 0.3999999999999986
A5	'Cal. Point'
B5	'Standard Used'
C5	'q1'
D5	'q2'
E5	'q3'
F5	'q avg'
G5	'Eval., s(q)'
H5	'Dist. Factor'
I5	'u_rep (Type A)'
J5	'aZ'
K5	'aF'
L5	'Eval. (aF,aZ)'
M5	'Dist. Factor'
N5	'u_res (Type B)'
O5	'Cal. Uncert. (Cert.)'
P5	'Dist. Factor'
Q5	'u_cal'
R5	'Temp.Drift×ΔT'
S5	'Dist. Factor'
T5	'u_temp'
U5	'Drift of Std.'
V5	'Dist. Factor'
W5	'u_drift'
X5	'Lin. Approx.'
Y5	'Dist. Factor'
Z5	'u_lin'
AA5	'u_std (Type B)'
AB5	'u_c'
AC5	'ν_eff'
AD5	'k'
AE5	'U'
AF5	'CMC'
AG5	'Report U'
A6	'N'
B6	'-'
C6	'%'
D6	'%'
E6	'%'
F6	'%'
G6	'%'
H6	'√n'
I6	'%'
J6	'%'
K6	'%'
L6	'%'
M6	'√3'
N6	'%'
O6	'%'
P6	'k=2'
Q6	'%'
R6	'%'
S6	'√3'
T6	'%'
U6	'%'
V6	'√3'
W6	'%'
X6	'%'
Y6	'√3'
Z6	'%'
AA6	'%'
AB6	'%'
AC6	'-'
AD6	'95.45%'
AE6	'%'
AF6	'%'
AG6	'%'
A7	=IF(RawData!A16="","-",RawData!A16)	=> 0
B7	=IF(RawData!B16="","-",RawData!B16)	=> 'CAL-FRC-003 - Tensile 2-20 kN'
C7	=IF(RelErr!D24="-","-",RelErr!D24)	=> '-'
D7	=IF(RelErr!G24="-","-",RelErr!G24)	=> '-'
E7	=IF(RelErr!J24="-","-",RelErr!J24)	=> '-'
F7	=IF(C7="-","-",AVERAGE(C7,D7,E7))	=> '-'
G7	=IF(C7="-","-",_xlfn.STDEV.S(C7,D7,E7))	=> '-'
H7	=IF(G7="-","-",SQRT(3))	=> '-'
I7	=IF(G7="-","-",G7/H7)	=> '-'
J7	=IF(OR($A7="-",$A7=0),"-",JobSetup!$B$27/$D$4*100)	=> '-'
K7	=IF($A7=0,"-",IF($A7="-","-",JobSetup!$B$27/$A7*100))	=> '-'
L7	=IF($A7="-","-",IF($A7=0,J7,SQRT(J7^2+K7^2)))	=> '-'
M7	=IF(L7="-","-",SQRT(3))	=> '-'
N7	=IF(L7="-","-",L7/M7)	=> '-'
O7	=IF($B7="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B7,RefStd!$A:$A,0)),"-"))	=> '0.13'
P7	=IF(O7="-","-",2)	=> 2
Q7	=IF(O7="-","-",O7/P7)	=> 0.065
R7	=IF($B7="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B7,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S7	=IF(R7="-","-",SQRT(3))	=> 1.7320508075688772
T7	=IF(R7="-","-",R7/S7)	=> 0.0023094010767584954
U7	=IF($B7="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B7,RefStd!$A:$A,0)),"-"))	=> '0.13'
V7	=IF(U7="-","-",SQRT(3))	=> 1.7320508075688772
W7	=IF(U7="-","-",U7/V7)	=> 0.07505553499465135
X7	=IF($B7="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B7,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y7	=IF(X7="-","-",SQRT(3))	=> 1.7320508075688772
Z7	=IF(X7="-","-",X7/Y7)	=> 0.011547005383792516
AA7	=IF(Q7="-","-",SQRT(Q7^2+T7^2+W7^2+Z7^2))	=> 0.09998499887483121
AB7	=IF(I7="-","-",SQRT(I7^2+N7^2+AA7^2))	=> '-'
AC7	=IF(AB7="-","-",IF(I7=0,1000000,MIN(1000000,AB7^4/(I7^4/2))))	=> '-'
AD7	=IF(AC7="-","-",_xlfn.T.INV.2T(0.0455,AC7))	=> '-'
AE7	=IF(AB7="-","-",AB7*AD7)	=> '-'
AF7	{array} =IF($A7="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A7>=CMC!$B:$B)*($A7<=CMC!$C:$C),0)),"-"))	=> '-'
AG7	=IF(AE7="-","-",IF(AF7="-",ROUND(AE7,1-INT(LOG10(ABS(AE7)))),ROUND(MAX(AE7,AF7),1-INT(LOG10(ABS(MAX(AE7,AF7)))))))	=> '-'
A8	=IF(RawData!A17="","-",RawData!A17)	=> 2
B8	=IF(RawData!B17="","-",RawData!B17)	=> 'CAL-FRC-003 - Tensile 2-20 kN'
C8	=IF(RelErr!D25="-","-",RelErr!D25)	=> 0.019112435785385
D8	=IF(RelErr!G25="-","-",RelErr!G25)	=> -0.0008589728714290326
E8	=IF(RelErr!J25="-","-",RelErr!J25)	=> -0.020822407360395624
F8	=IF(C8="-","-",AVERAGE(C8,D8,E8))	=> -0.0008563148154798854
G8	=IF(C8="-","-",_xlfn.STDEV.S(C8,D8,E8))	=> 0.019967421705580104
H8	=IF(G8="-","-",SQRT(3))	=> 1.7320508075688772
I8	=IF(G8="-","-",G8/H8)	=> 0.01152819629673945
J8	=IF($A8="-","-",JobSetup!$B$27/$D$4*100)	=> 0.02
K8	=IF($A8=0,"-",IF($A8="-","-",JobSetup!$B$27/$A8*100))	=> 0.5
L8	=IF($A8="-","-",IF($A8=0,J8,SQRT(J8^2+K8^2)))	=> 0.5003998401278722
M8	=IF(L8="-","-",SQRT(3))	=> 1.7320508075688772
N8	=IF(L8="-","-",L8/M8)	=> 0.2889059824002727
O8	=IF($B8="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B8,RefStd!$A:$A,0)),"-"))	=> '0.13'
P8	=IF(O8="-","-",2)	=> 2
Q8	=IF(O8="-","-",O8/P8)	=> 0.065
R8	=IF($B8="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B8,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S8	=IF(R8="-","-",SQRT(3))	=> 1.7320508075688772
T8	=IF(R8="-","-",R8/S8)	=> 0.0023094010767584954
U8	=IF($B8="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B8,RefStd!$A:$A,0)),"-"))	=> '0.13'
V8	=IF(U8="-","-",SQRT(3))	=> 1.7320508075688772
W8	=IF(U8="-","-",U8/V8)	=> 0.07505553499465135
X8	=IF($B8="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B8,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y8	=IF(X8="-","-",SQRT(3))	=> 1.7320508075688772
Z8	=IF(X8="-","-",X8/Y8)	=> 0.011547005383792516
AA8	=IF(Q8="-","-",SQRT(Q8^2+T8^2+W8^2+Z8^2))	=> 0.09998499887483121
AB8	=IF(I8="-","-",SQRT(I8^2+N8^2+AA8^2))	=> 0.30593555853565446
AC8	=IF(AB8="-","-",IF(I8=0,1000000,MIN(1000000,AB8^4/(I8^4/2))))	=> 991983.3303822293
AD8	=IF(AC8="-","-",_xlfn.T.INV.2T(0.0455,AC8))	=> 2.0000049640792246
AE8	=IF(AB8="-","-",AB8*AD8)	=> 0.6118726357596591
AF8	{array} =IF($A8="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A8>=CMC!$B:$B)*($A8<=CMC!$C:$C),0)),"-"))	=> 0.26
AG8	=IF(AE8="-","-",IF(AF8="-",ROUND(AE8,1-INT(LOG10(ABS(AE8)))),ROUND(MAX(AE8,AF8),1-INT(LOG10(ABS(MAX(AE8,AF8)))))))	=> 0.61
A9	=IF(RawData!A18="","-",RawData!A18)	=> 5
B9	=IF(RawData!B18="","-",RawData!B18)	=> 'CAL-FRC-003 - Tensile 2-20 kN'
C9	=IF(RelErr!D26="-","-",RelErr!D26)	=> 0.2194165110691942
D9	=IF(RelErr!G26="-","-",RelErr!G26)	=> 0.19940540589015232
E9	=IF(RelErr!J26="-","-",RelErr!J26)	=> 0.17940229034875732
F9	=IF(C9="-","-",AVERAGE(C9,D9,E9))	=> 0.19940806910270129
G9	=IF(C9="-","-",_xlfn.STDEV.S(C9,D9,E9))	=> 0.020007110493159314
H9	=IF(G9="-","-",SQRT(3))	=> 1.7320508075688772
I9	=IF(G9="-","-",G9/H9)	=> 0.011551110628932116
J9	=IF($A9="-","-",JobSetup!$B$27/$D$4*100)	=> 0.02
K9	=IF($A9=0,"-",IF($A9="-","-",JobSetup!$B$27/$A9*100))	=> 0.2
L9	=IF($A9="-","-",IF($A9=0,J9,SQRT(J9^2+K9^2)))	=> 0.2009975124224178
M9	=IF(L9="-","-",SQRT(3))	=> 1.7320508075688772
N9	=IF(L9="-","-",L9/M9)	=> 0.11604596790352809
O9	=IF($B9="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B9,RefStd!$A:$A,0)),"-"))	=> '0.13'
P9	=IF(O9="-","-",2)	=> 2
Q9	=IF(O9="-","-",O9/P9)	=> 0.065
R9	=IF($B9="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B9,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S9	=IF(R9="-","-",SQRT(3))	=> 1.7320508075688772
T9	=IF(R9="-","-",R9/S9)	=> 0.0023094010767584954
U9	=IF($B9="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B9,RefStd!$A:$A,0)),"-"))	=> '0.13'
V9	=IF(U9="-","-",SQRT(3))	=> 1.7320508075688772
W9	=IF(U9="-","-",U9/V9)	=> 0.07505553499465135
X9	=IF($B9="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B9,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y9	=IF(X9="-","-",SQRT(3))	=> 1.7320508075688772
Z9	=IF(X9="-","-",X9/Y9)	=> 0.011547005383792516
AA9	=IF(Q9="-","-",SQRT(Q9^2+T9^2+W9^2+Z9^2))	=> 0.09998499887483121
AB9	=IF(I9="-","-",SQRT(I9^2+N9^2+AA9^2))	=> 0.15361345912200694
AC9	=IF(AB9="-","-",IF(I9=0,1000000,MIN(1000000,AB9^4/(I9^4/2))))	=> 62553.56966503233
AD9	=IF(AC9="-","-",_xlfn.T.INV.2T(0.0455,AC9))	=> 2.0000424109186308
AE9	=IF(AB9="-","-",AB9*AD9)	=> 0.3072334331319293
AF9	{array} =IF($A9="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A9>=CMC!$B:$B)*($A9<=CMC!$C:$C),0)),"-"))	=> 0.26
AG9	=IF(AE9="-","-",IF(AF9="-",ROUND(AE9,1-INT(LOG10(ABS(AE9)))),ROUND(MAX(AE9,AF9),1-INT(LOG10(ABS(MAX(AE9,AF9)))))))	=> 0.31
A10	=IF(RawData!A19="","-",RawData!A19)	=> 10
B10	=IF(RawData!B19="","-",RawData!B19)	=> 'CAL-FRC-003 - Tensile 2-20 kN'
C10	=IF(RelErr!D27="-","-",RelErr!D27)	=> 0.219923483372908
D10	=IF(RelErr!G27="-","-",RelErr!G27)	=> 0.19990960415185938
E10	=IF(RelErr!J27="-","-",RelErr!J27)	=> 0.2798836588745745
F10	=IF(C10="-","-",AVERAGE(C10,D10,E10))	=> 0.2332389154664473
G10	=IF(C10="-","-",_xlfn.STDEV.S(C10,D10,E10))	=> 0.04161655807579722
H10	=IF(G10="-","-",SQRT(3))	=> 1.7320508075688772
I10	=IF(G10="-","-",G10/H10)	=> 0.02402733100780722
J10	=IF($A10="-","-",JobSetup!$B$27/$D$4*100)	=> 0.02
K10	=IF($A10=0,"-",IF($A10="-","-",JobSetup!$B$27/$A10*100))	=> 0.1
L10	=IF($A10="-","-",IF($A10=0,J10,SQRT(J10^2+K10^2)))	=> 0.10198039027185571
M10	=IF(L10="-","-",SQRT(3))	=> 1.7320508075688772
N10	=IF(L10="-","-",L10/M10)	=> 0.05887840577551899
O10	=IF($B10="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B10,RefStd!$A:$A,0)),"-"))	=> '0.13'
P10	=IF(O10="-","-",2)	=> 2
Q10	=IF(O10="-","-",O10/P10)	=> 0.065
R10	=IF($B10="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B10,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S10	=IF(R10="-","-",SQRT(3))	=> 1.7320508075688772
T10	=IF(R10="-","-",R10/S10)	=> 0.0023094010767584954
U10	=IF($B10="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B10,RefStd!$A:$A,0)),"-"))	=> '0.13'
V10	=IF(U10="-","-",SQRT(3))	=> 1.7320508075688772
W10	=IF(U10="-","-",U10/V10)	=> 0.07505553499465135
X10	=IF($B10="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B10,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y10	=IF(X10="-","-",SQRT(3))	=> 1.7320508075688772
Z10	=IF(X10="-","-",X10/Y10)	=> 0.011547005383792516
AA10	=IF(Q10="-","-",SQRT(Q10^2+T10^2+W10^2+Z10^2))	=> 0.09998499887483121
AB10	=IF(I10="-","-",SQRT(I10^2+N10^2+AA10^2))	=> 0.1184946382838709
AC10	=IF(AB10="-","-",IF(I10=0,1000000,MIN(1000000,AB10^4/(I10^4/2))))	=> 1183.048824549096
AD10	=IF(AC10="-","-",_xlfn.T.INV.2T(0.0455,AC10))	=> 2.0021179119952692
AE10	=IF(AB10="-","-",AB10*AD10)	=> 0.23724023778353828
AF10	{array} =IF($A10="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A10>=CMC!$B:$B)*($A10<=CMC!$C:$C),0)),"-"))	=> 0.26
AG10	=IF(AE10="-","-",IF(AF10="-",ROUND(AE10,1-INT(LOG10(ABS(AE10)))),ROUND(MAX(AE10,AF10),1-INT(LOG10(ABS(MAX(AE10,AF10)))))))	=> 0.26
A11	=IF(RawData!A20="","-",RawData!A20)	=> 15
B11	=IF(RawData!B20="","-",RawData!B20)	=> 'CAL-FRC-003 - Tensile 2-20 kN'
C11	=IF(RelErr!D28="-","-",RelErr!D28)	=> 0.3532065177385184
D11	=IF(RelErr!G28="-","-",RelErr!G28)	=> 0.33315951021122175
E11	=IF(RelErr!J28="-","-",RelErr!J28)	=> 0.37977374156689553
F11	=IF(C11="-","-",AVERAGE(C11,D11,E11))	=> 0.3553799231722119
G11	=IF(C11="-","-",_xlfn.STDEV.S(C11,D11,E11))	=> 0.02338299402566909
H11	=IF(G11="-","-",SQRT(3))	=> 1.7320508075688772
I11	=IF(G11="-","-",G11/H11)	=> 0.01350017789517946
J11	=IF($A11="-","-",JobSetup!$B$27/$D$4*100)	=> 0.02
K11	=IF($A11=0,"-",IF($A11="-","-",JobSetup!$B$27/$A11*100))	=> 0.06666666666666667
L11	=IF($A11="-","-",IF($A11=0,J11,SQRT(J11^2+K11^2)))	=> 0.069602043392737
M11	=IF(L11="-","-",SQRT(3))	=> 1.7320508075688772
N11	=IF(L11="-","-",L11/M11)	=> 0.04018475848894472
O11	=IF($B11="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B11,RefStd!$A:$A,0)),"-"))	=> '0.13'
P11	=IF(O11="-","-",2)	=> 2
Q11	=IF(O11="-","-",O11/P11)	=> 0.065
R11	=IF($B11="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B11,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S11	=IF(R11="-","-",SQRT(3))	=> 1.7320508075688772
T11	=IF(R11="-","-",R11/S11)	=> 0.0023094010767584954
U11	=IF($B11="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B11,RefStd!$A:$A,0)),"-"))	=> '0.13'
V11	=IF(U11="-","-",SQRT(3))	=> 1.7320508075688772
W11	=IF(U11="-","-",U11/V11)	=> 0.07505553499465135
X11	=IF($B11="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B11,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y11	=IF(X11="-","-",SQRT(3))	=> 1.7320508075688772
Z11	=IF(X11="-","-",X11/Y11)	=> 0.011547005383792516
AA11	=IF(Q11="-","-",SQRT(Q11^2+T11^2+W11^2+Z11^2))	=> 0.09998499887483121
AB11	=IF(I11="-","-",SQRT(I11^2+N11^2+AA11^2))	=> 0.10860050468582688
AC11	=IF(AB11="-","-",IF(I11=0,1000000,MIN(1000000,AB11^4/(I11^4/2))))	=> 8375.281333590809
AD11	=IF(AC11="-","-",_xlfn.T.INV.2T(0.0455,AC11))	=> 2.0003009959777764
AE11	=IF(AB11="-","-",AB11*AD11)	=> 0.2172336976867487
AF11	{array} =IF($A11="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A11>=CMC!$B:$B)*($A11<=CMC!$C:$C),0)),"-"))	=> 0.26
AG11	=IF(AE11="-","-",IF(AF11="-",ROUND(AE11,1-INT(LOG10(ABS(AE11)))),ROUND(MAX(AE11,AF11),1-INT(LOG10(ABS(MAX(AE11,AF11)))))))	=> 0.26
A12	=IF(RawData!A21="","-",RawData!A21)	=> 20
B12	=IF(RawData!B21="","-",RawData!B21)	=> 'CAL-FRC-004 - Tensile 10-100 kN'
C12	=IF(RelErr!D29="-","-",RelErr!D29)	=> 0.46974420350055845
D12	=IF(RelErr!G29="-","-",RelErr!G29)	=> 0.4509039108004141
E12	=IF(RelErr!J29="-","-",RelErr!J29)	=> 0.43207068278847083
F12	=IF(C12="-","-",AVERAGE(C12,D12,E12))	=> 0.4509062656964811
G12	=IF(C12="-","-",_xlfn.STDEV.S(C12,D12,E12))	=> 0.01883676046644368
H12	=IF(G12="-","-",SQRT(3))	=> 1.7320508075688772
I12	=IF(G12="-","-",G12/H12)	=> 0.010875408725961759
J12	=IF($A12="-","-",JobSetup!$B$27/$D$4*100)	=> 0.02
K12	=IF($A12=0,"-",IF($A12="-","-",JobSetup!$B$27/$A12*100))	=> 0.05
L12	=IF($A12="-","-",IF($A12=0,J12,SQRT(J12^2+K12^2)))	=> 0.05385164807134505
M12	=IF(L12="-","-",SQRT(3))	=> 1.7320508075688772
N12	=IF(L12="-","-",L12/M12)	=> 0.031091263510296056
O12	=IF($B12="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B12,RefStd!$A:$A,0)),"-"))	=> '0.11'
P12	=IF(O12="-","-",2)	=> 2
Q12	=IF(O12="-","-",O12/P12)	=> 0.055
R12	=IF($B12="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B12,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S12	=IF(R12="-","-",SQRT(3))	=> 1.7320508075688772
T12	=IF(R12="-","-",R12/S12)	=> 0.0023094010767584954
U12	=IF($B12="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B12,RefStd!$A:$A,0)),"-"))	=> '0.11'
V12	=IF(U12="-","-",SQRT(3))	=> 1.7320508075688772
W12	=IF(U12="-","-",U12/V12)	=> 0.06350852961085884
X12	=IF($B12="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B12,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y12	=IF(X12="-","-",SQRT(3))	=> 1.7320508075688772
Z12	=IF(X12="-","-",X12/Y12)	=> 0.011547005383792516
AA12	=IF(Q12="-","-",SQRT(Q12^2+T12^2+W12^2+Z12^2))	=> 0.08483513423104841
AB12	=IF(I12="-","-",SQRT(I12^2+N12^2+AA12^2))	=> 0.09100517118067189
AC12	=IF(AB12="-","-",IF(I12=0,1000000,MIN(1000000,AB12^4/(I12^4/2))))	=> 9806.452474409723
AD12	=IF(AC12="-","-",_xlfn.T.INV.2T(0.0455,AC12))	=> 2.000257422512697
AE12	=IF(AB12="-","-",AB12*AD12)	=> 0.1820337691411775
AF12	{array} =IF($A12="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A12>=CMC!$B:$B)*($A12<=CMC!$C:$C),0)),"-"))	=> 0.26
AG12	=IF(AE12="-","-",IF(AF12="-",ROUND(AE12,1-INT(LOG10(ABS(AE12)))),ROUND(MAX(AE12,AF12),1-INT(LOG10(ABS(MAX(AE12,AF12)))))))	=> 0.26
A13	=IF(RawData!A22="","-",RawData!A22)	=> 25
B13	=IF(RawData!B22="","-",RawData!B22)	=> 'CAL-FRC-004 - Tensile 10-100 kN'
C13	=IF(RelErr!D30="-","-",RelErr!D30)	=> 0.5387045559469873
D13	=IF(RelErr!G30="-","-",RelErr!G30)	=> 0.558594466483749
E13	=IF(RelErr!J30="-","-",RelErr!J30)	=> 0.5384849801462741
F13	=IF(C13="-","-",AVERAGE(C13,D13,E13))	=> 0.5452613341923368
G13	=IF(C13="-","-",_xlfn.STDEV.S(C13,D13,E13))	=> 0.011547353199252576
H13	=IF(G13="-","-",SQRT(3))	=> 1.7320508075688772
I13	=IF(G13="-","-",G13/H13)	=> 0.006666867478016161
J13	=IF($A13="-","-",JobSetup!$B$27/$D$4*100)	=> 0.02
K13	=IF($A13=0,"-",IF($A13="-","-",JobSetup!$B$27/$A13*100))	=> 0.04
L13	=IF($A13="-","-",IF($A13=0,J13,SQRT(J13^2+K13^2)))	=> 0.044721359549995794
M13	=IF(L13="-","-",SQRT(3))	=> 1.7320508075688772
N13	=IF(L13="-","-",L13/M13)	=> 0.025819888974716113
O13	=IF($B13="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B13,RefStd!$A:$A,0)),"-"))	=> '0.11'
P13	=IF(O13="-","-",2)	=> 2
Q13	=IF(O13="-","-",O13/P13)	=> 0.055
R13	=IF($B13="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B13,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S13	=IF(R13="-","-",SQRT(3))	=> 1.7320508075688772
T13	=IF(R13="-","-",R13/S13)	=> 0.0023094010767584954
U13	=IF($B13="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B13,RefStd!$A:$A,0)),"-"))	=> '0.11'
V13	=IF(U13="-","-",SQRT(3))	=> 1.7320508075688772
W13	=IF(U13="-","-",U13/V13)	=> 0.06350852961085884
X13	=IF($B13="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B13,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y13	=IF(X13="-","-",SQRT(3))	=> 1.7320508075688772
Z13	=IF(X13="-","-",X13/Y13)	=> 0.011547005383792516
AA13	=IF(Q13="-","-",SQRT(Q13^2+T13^2+W13^2+Z13^2))	=> 0.08483513423104841
AB13	=IF(I13="-","-",SQRT(I13^2+N13^2+AA13^2))	=> 0.08892757608658912
AC13	=IF(AB13="-","-",IF(I13=0,1000000,MIN(1000000,AB13^4/(I13^4/2))))	=> 63312.36334084507
AD13	=IF(AC13="-","-",_xlfn.T.INV.2T(0.0455,AC13))	=> 2.0000419317736338
AE13	=IF(AB13="-","-",AB13*AD13)	=> 0.1778588810641685
AF13	{array} =IF($A13="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A13>=CMC!$B:$B)*($A13<=CMC!$C:$C),0)),"-"))	=> 0.26
AG13	=IF(AE13="-","-",IF(AF13="-",ROUND(AE13,1-INT(LOG10(ABS(AE13)))),ROUND(MAX(AE13,AF13),1-INT(LOG10(ABS(MAX(AE13,AF13)))))))	=> 0.26
A14	=IF(RawData!A23="","-",RawData!A23)	=> 30
B14	=IF(RawData!B23="","-",RawData!B23)	=> 'CAL-FRC-004 - Tensile 10-100 kN'
C14	=IF(RelErr!D31="-","-",RelErr!D31)	=> 0.7514774823521038
D14	=IF(RelErr!G31="-","-",RelErr!G31)	=> 0.734683727765271
E14	=IF(RelErr!J31="-","-",RelErr!J31)	=> 0.7470262423338142
F14	=IF(C14="-","-",AVERAGE(C14,D14,E14))	=> 0.7443958174837296
G14	=IF(C14="-","-",_xlfn.STDEV.S(C14,D14,E14))	=> 0.008700396511059031
H14	=IF(G14="-","-",SQRT(3))	=> 1.7320508075688772
I14	=IF(G14="-","-",G14/H14)	=> 0.005023176267716412
J14	=IF($A14="-","-",JobSetup!$B$27/$D$4*100)	=> 0.02
K14	=IF($A14=0,"-",IF($A14="-","-",JobSetup!$B$27/$A14*100))	=> 0.03333333333333333
L14	=IF($A14="-","-",IF($A14=0,J14,SQRT(J14^2+K14^2)))	=> 0.038873012632302
M14	=IF(L14="-","-",SQRT(3))	=> 1.7320508075688772
N14	=IF(L14="-","-",L14/M14)	=> 0.022443344307471285
O14	=IF($B14="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B14,RefStd!$A:$A,0)),"-"))	=> '0.11'
P14	=IF(O14="-","-",2)	=> 2
Q14	=IF(O14="-","-",O14/P14)	=> 0.055
R14	=IF($B14="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B14,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S14	=IF(R14="-","-",SQRT(3))	=> 1.7320508075688772
T14	=IF(R14="-","-",R14/S14)	=> 0.0023094010767584954
U14	=IF($B14="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B14,RefStd!$A:$A,0)),"-"))	=> '0.11'
V14	=IF(U14="-","-",SQRT(3))	=> 1.7320508075688772
W14	=IF(U14="-","-",U14/V14)	=> 0.06350852961085884
X14	=IF($B14="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B14,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y14	=IF(X14="-","-",SQRT(3))	=> 1.7320508075688772
Z14	=IF(X14="-","-",X14/Y14)	=> 0.011547005383792516
AA14	=IF(Q14="-","-",SQRT(Q14^2+T14^2+W14^2+Z14^2))	=> 0.08483513423104841
AB14	=IF(I14="-","-",SQRT(I14^2+N14^2+AA14^2))	=> 0.08789730373293742
AC14	=IF(AB14="-","-",IF(I14=0,1000000,MIN(1000000,AB14^4/(I14^4/2))))	=> 187507.45344956164
AD14	=IF(AC14="-","-",_xlfn.T.INV.2T(0.0455,AC14))	=> 2.000015776869779
AE14	=IF(AB14="-","-",AB14*AD14)	=> 0.17579599421018977
AF14	{array} =IF($A14="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A14>=CMC!$B:$B)*($A14<=CMC!$C:$C),0)),"-"))	=> 0.26
AG14	=IF(AE14="-","-",IF(AF14="-",ROUND(AE14,1-INT(LOG10(ABS(AE14)))),ROUND(MAX(AE14,AF14),1-INT(LOG10(ABS(MAX(AE14,AF14)))))))	=> 0.26
A15	=IF(RawData!A24="","-",RawData!A24)	=> 40
B15	=IF(RawData!B24="","-",RawData!B24)	=> 'CAL-FRC-004 - Tensile 10-100 kN'
C15	=IF(RelErr!D32="-","-",RelErr!D32)	=> 0.945869625579452
D15	=IF(RelErr!G32="-","-",RelErr!G32)	=> 0.9487859220020874
E15	=IF(RelErr!J32="-","-",RelErr!J32)	=> 0.9548553056284002
F15	=IF(C15="-","-",AVERAGE(C15,D15,E15))	=> 0.9498369510699799
G15	=IF(C15="-","-",_xlfn.STDEV.S(C15,D15,E15))	=> 0.004584114752237602
H15	=IF(G15="-","-",SQRT(3))	=> 1.7320508075688772
I15	=IF(G15="-","-",G15/H15)	=> 0.0026466398862005146
J15	=IF($A15="-","-",JobSetup!$B$27/$D$4*100)	=> 0.02
K15	=IF($A15=0,"-",IF($A15="-","-",JobSetup!$B$27/$A15*100))	=> 0.025
L15	=IF($A15="-","-",IF($A15=0,J15,SQRT(J15^2+K15^2)))	=> 0.032015621187164243
M15	=IF(L15="-","-",SQRT(3))	=> 1.7320508075688772
N15	=IF(L15="-","-",L15/M15)	=> 0.018484227510682363
O15	=IF($B15="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B15,RefStd!$A:$A,0)),"-"))	=> '0.11'
P15	=IF(O15="-","-",2)	=> 2
Q15	=IF(O15="-","-",O15/P15)	=> 0.055
R15	=IF($B15="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B15,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S15	=IF(R15="-","-",SQRT(3))	=> 1.7320508075688772
T15	=IF(R15="-","-",R15/S15)	=> 0.0023094010767584954
U15	=IF($B15="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B15,RefStd!$A:$A,0)),"-"))	=> '0.11'
V15	=IF(U15="-","-",SQRT(3))	=> 1.7320508075688772
W15	=IF(U15="-","-",U15/V15)	=> 0.06350852961085884
X15	=IF($B15="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B15,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y15	=IF(X15="-","-",SQRT(3))	=> 1.7320508075688772
Z15	=IF(X15="-","-",X15/Y15)	=> 0.011547005383792516
AA15	=IF(Q15="-","-",SQRT(Q15^2+T15^2+W15^2+Z15^2))	=> 0.08483513423104841
AB15	=IF(I15="-","-",SQRT(I15^2+N15^2+AA15^2))	=> 0.08686582394333167
AC15	=IF(AB15="-","-",IF(I15=0,1000000,MIN(1000000,AB15^4/(I15^4/2))))	=> 1000000
AD15	=IF(AC15="-","-",_xlfn.T.INV.2T(0.0455,AC15))	=> 2.000004943901285
AE15	=IF(AB15="-","-",AB15*AD15)	=> 0.17373207734272195
AF15	{array} =IF($A15="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A15>=CMC!$B:$B)*($A15<=CMC!$C:$C),0)),"-"))	=> 0.26
AG15	=IF(AE15="-","-",IF(AF15="-",ROUND(AE15,1-INT(LOG10(ABS(AE15)))),ROUND(MAX(AE15,AF15),1-INT(LOG10(ABS(MAX(AE15,AF15)))))))	=> 0.26
A16	=IF(RawData!A25="","-",RawData!A25)	=> 50
B16	=IF(RawData!B25="","-",RawData!B25)	=> 'CAL-FRC-004 - Tensile 10-100 kN'
C16	=IF(RelErr!D33="-","-",RelErr!D33)	=> 1.6004694379196822
D16	=IF(RelErr!G33="-","-",RelErr!G33)	=> 1.600148147649576
E16	=IF(RelErr!J33="-","-",RelErr!J33)	=> 1.599826986343978
F16	=IF(C16="-","-",AVERAGE(C16,D16,E16))	=> 1.6001481906377455
G16	=IF(C16="-","-",_xlfn.STDEV.S(C16,D16,E16))	=> 0.00032122579000943825
H16	=IF(G16="-","-",SQRT(3))	=> 1.7320508075688772
I16	=IF(G16="-","-",G16/H16)	=> 0.00018545979633259938
J16	=IF($A16="-","-",JobSetup!$B$27/$D$4*100)	=> 0.02
K16	=IF($A16=0,"-",IF($A16="-","-",JobSetup!$B$27/$A16*100))	=> 0.02
L16	=IF($A16="-","-",IF($A16=0,J16,SQRT(J16^2+K16^2)))	=> 0.0282842712474619
M16	=IF(L16="-","-",SQRT(3))	=> 1.7320508075688772
N16	=IF(L16="-","-",L16/M16)	=> 0.016329931618554522
O16	=IF($B16="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B16,RefStd!$A:$A,0)),"-"))	=> '0.11'
P16	=IF(O16="-","-",2)	=> 2
Q16	=IF(O16="-","-",O16/P16)	=> 0.055
R16	=IF($B16="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B16,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S16	=IF(R16="-","-",SQRT(3))	=> 1.7320508075688772
T16	=IF(R16="-","-",R16/S16)	=> 0.0023094010767584954
U16	=IF($B16="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B16,RefStd!$A:$A,0)),"-"))	=> '0.11'
V16	=IF(U16="-","-",SQRT(3))	=> 1.7320508075688772
W16	=IF(U16="-","-",U16/V16)	=> 0.06350852961085884
X16	=IF($B16="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B16,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y16	=IF(X16="-","-",SQRT(3))	=> 1.7320508075688772
Z16	=IF(X16="-","-",X16/Y16)	=> 0.011547005383792516
AA16	=IF(Q16="-","-",SQRT(Q16^2+T16^2+W16^2+Z16^2))	=> 0.08483513423104841
AB16	=IF(I16="-","-",SQRT(I16^2+N16^2+AA16^2))	=> 0.08639271417198746
AC16	=IF(AB16="-","-",IF(I16=0,1000000,MIN(1000000,AB16^4/(I16^4/2))))	=> 1000000
AD16	=IF(AC16="-","-",_xlfn.T.INV.2T(0.0455,AC16))	=> 2.000004943901285
AE16	=IF(AB16="-","-",AB16*AD16)	=> 0.1727858554610255
AF16	{array} =IF($A16="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A16>=CMC!$B:$B)*($A16<=CMC!$C:$C),0)),"-"))	=> 0.26
AG16	=IF(AE16="-","-",IF(AF16="-",ROUND(AE16,1-INT(LOG10(ABS(AE16)))),ROUND(MAX(AE16,AF16),1-INT(LOG10(ABS(MAX(AE16,AF16)))))))	=> 0.26
A17	=IF(RawData!A26="","-",RawData!A26)	=> '-'
B17	=IF(RawData!B26="","-",RawData!B26)	=> '-'
C17	=IF(RelErr!D34="-","-",RelErr!D34)	=> '-'
D17	=IF(RelErr!G34="-","-",RelErr!G34)	=> '-'
E17	=IF(RelErr!J34="-","-",RelErr!J34)	=> '-'
F17	=IF(C17="-","-",AVERAGE(C17,D17,E17))	=> '-'
G17	=IF(C17="-","-",_xlfn.STDEV.S(C17,D17,E17))	=> '-'
H17	=IF(G17="-","-",SQRT(3))	=> '-'
I17	=IF(G17="-","-",G17/H17)	=> '-'
J17	=IF($A17="-","-",JobSetup!$B$27/$D$4*100)	=> '-'
K17	=IF($A17=0,"-",IF($A17="-","-",JobSetup!$B$27/$A17*100))	=> '-'
L17	=IF($A17="-","-",IF($A17=0,J17,SQRT(J17^2+K17^2)))	=> '-'
M17	=IF(L17="-","-",SQRT(3))	=> '-'
N17	=IF(L17="-","-",L17/M17)	=> '-'
O17	=IF($B17="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B17,RefStd!$A:$A,0)),"-"))	=> '-'
P17	=IF(O17="-","-",2)	=> '-'
Q17	=IF(O17="-","-",O17/P17)	=> '-'
R17	=IF($B17="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B17,RefStd!$A:$A,0)),"-"))	=> '-'
S17	=IF(R17="-","-",SQRT(3))	=> '-'
T17	=IF(R17="-","-",R17/S17)	=> '-'
U17	=IF($B17="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B17,RefStd!$A:$A,0)),"-"))	=> '-'
V17	=IF(U17="-","-",SQRT(3))	=> '-'
W17	=IF(U17="-","-",U17/V17)	=> '-'
X17	=IF($B17="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B17,RefStd!$A:$A,0)),"-"))	=> '-'
Y17	=IF(X17="-","-",SQRT(3))	=> '-'
Z17	=IF(X17="-","-",X17/Y17)	=> '-'
AA17	=IF(Q17="-","-",SQRT(Q17^2+T17^2+W17^2+Z17^2))	=> '-'
AB17	=IF(I17="-","-",SQRT(I17^2+N17^2+AA17^2))	=> '-'
AC17	=IF(AB17="-","-",IF(I17=0,1000000,MIN(1000000,AB17^4/(I17^4/2))))	=> '-'
AD17	=IF(AC17="-","-",_xlfn.T.INV.2T(0.0455,AC17))	=> '-'
AE17	=IF(AB17="-","-",AB17*AD17)	=> '-'
AF17	{array} =IF($A17="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A17>=CMC!$B:$B)*($A17<=CMC!$C:$C),0)),"-"))	=> '-'
AG17	=IF(AE17="-","-",IF(AF17="-",ROUND(AE17,1-INT(LOG10(ABS(AE17)))),ROUND(MAX(AE17,AF17),1-INT(LOG10(ABS(MAX(AE17,AF17)))))))	=> '-'
A18	=IF(RawData!A27="","-",RawData!A27)	=> '-'
B18	=IF(RawData!B27="","-",RawData!B27)	=> '-'
C18	=IF(RelErr!D35="-","-",RelErr!D35)	=> '-'
D18	=IF(RelErr!G35="-","-",RelErr!G35)	=> '-'
E18	=IF(RelErr!J35="-","-",RelErr!J35)	=> '-'
F18	=IF(C18="-","-",AVERAGE(C18,D18,E18))	=> '-'
G18	=IF(C18="-","-",_xlfn.STDEV.S(C18,D18,E18))	=> '-'
H18	=IF(G18="-","-",SQRT(3))	=> '-'
I18	=IF(G18="-","-",G18/H18)	=> '-'
J18	=IF($A18="-","-",JobSetup!$B$27/$D$4*100)	=> '-'
K18	=IF($A18=0,"-",IF($A18="-","-",JobSetup!$B$27/$A18*100))	=> '-'
L18	=IF($A18="-","-",IF($A18=0,J18,SQRT(J18^2+K18^2)))	=> '-'
M18	=IF(L18="-","-",SQRT(3))	=> '-'
N18	=IF(L18="-","-",L18/M18)	=> '-'
O18	=IF($B18="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B18,RefStd!$A:$A,0)),"-"))	=> '-'
P18	=IF(O18="-","-",2)	=> '-'
Q18	=IF(O18="-","-",O18/P18)	=> '-'
R18	=IF($B18="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B18,RefStd!$A:$A,0)),"-"))	=> '-'
S18	=IF(R18="-","-",SQRT(3))	=> '-'
T18	=IF(R18="-","-",R18/S18)	=> '-'
U18	=IF($B18="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B18,RefStd!$A:$A,0)),"-"))	=> '-'
V18	=IF(U18="-","-",SQRT(3))	=> '-'
W18	=IF(U18="-","-",U18/V18)	=> '-'
X18	=IF($B18="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B18,RefStd!$A:$A,0)),"-"))	=> '-'
Y18	=IF(X18="-","-",SQRT(3))	=> '-'
Z18	=IF(X18="-","-",X18/Y18)	=> '-'
AA18	=IF(Q18="-","-",SQRT(Q18^2+T18^2+W18^2+Z18^2))	=> '-'
AB18	=IF(I18="-","-",SQRT(I18^2+N18^2+AA18^2))	=> '-'
AC18	=IF(AB18="-","-",IF(I18=0,1000000,MIN(1000000,AB18^4/(I18^4/2))))	=> '-'
AD18	=IF(AC18="-","-",_xlfn.T.INV.2T(0.0455,AC18))	=> '-'
AE18	=IF(AB18="-","-",AB18*AD18)	=> '-'
AF18	{array} =IF($A18="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A18>=CMC!$B:$B)*($A18<=CMC!$C:$C),0)),"-"))	=> '-'
AG18	=IF(AE18="-","-",IF(AF18="-",ROUND(AE18,1-INT(LOG10(ABS(AE18)))),ROUND(MAX(AE18,AF18),1-INT(LOG10(ABS(MAX(AE18,AF18)))))))	=> '-'
A19	=IF(RawData!A28="","-",RawData!A28)	=> '-'
B19	=IF(RawData!B28="","-",RawData!B28)	=> '-'
C19	=IF(RelErr!D36="-","-",RelErr!D36)	=> '-'
D19	=IF(RelErr!G36="-","-",RelErr!G36)	=> '-'
E19	=IF(RelErr!J36="-","-",RelErr!J36)	=> '-'
F19	=IF(C19="-","-",AVERAGE(C19,D19,E19))	=> '-'
G19	=IF(C19="-","-",_xlfn.STDEV.S(C19,D19,E19))	=> '-'
H19	=IF(G19="-","-",SQRT(3))	=> '-'
I19	=IF(G19="-","-",G19/H19)	=> '-'
J19	=IF($A19="-","-",JobSetup!$B$27/$D$4*100)	=> '-'
K19	=IF($A19=0,"-",IF($A19="-","-",JobSetup!$B$27/$A19*100))	=> '-'
L19	=IF($A19="-","-",IF($A19=0,J19,SQRT(J19^2+K19^2)))	=> '-'
M19	=IF(L19="-","-",SQRT(3))	=> '-'
N19	=IF(L19="-","-",L19/M19)	=> '-'
O19	=IF($B19="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B19,RefStd!$A:$A,0)),"-"))	=> '-'
P19	=IF(O19="-","-",2)	=> '-'
Q19	=IF(O19="-","-",O19/P19)	=> '-'
R19	=IF($B19="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B19,RefStd!$A:$A,0)),"-"))	=> '-'
S19	=IF(R19="-","-",SQRT(3))	=> '-'
T19	=IF(R19="-","-",R19/S19)	=> '-'
U19	=IF($B19="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B19,RefStd!$A:$A,0)),"-"))	=> '-'
V19	=IF(U19="-","-",SQRT(3))	=> '-'
W19	=IF(U19="-","-",U19/V19)	=> '-'
X19	=IF($B19="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B19,RefStd!$A:$A,0)),"-"))	=> '-'
Y19	=IF(X19="-","-",SQRT(3))	=> '-'
Z19	=IF(X19="-","-",X19/Y19)	=> '-'
AA19	=IF(Q19="-","-",SQRT(Q19^2+T19^2+W19^2+Z19^2))	=> '-'
AB19	=IF(I19="-","-",SQRT(I19^2+N19^2+AA19^2))	=> '-'
AC19	=IF(AB19="-","-",IF(I19=0,1000000,MIN(1000000,AB19^4/(I19^4/2))))	=> '-'
AD19	=IF(AC19="-","-",_xlfn.T.INV.2T(0.0455,AC19))	=> '-'
AE19	=IF(AB19="-","-",AB19*AD19)	=> '-'
AF19	{array} =IF($A19="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A19>=CMC!$B:$B)*($A19<=CMC!$C:$C),0)),"-"))	=> '-'
AG19	=IF(AE19="-","-",IF(AF19="-",ROUND(AE19,1-INT(LOG10(ABS(AE19)))),ROUND(MAX(AE19,AF19),1-INT(LOG10(ABS(MAX(AE19,AF19)))))))	=> '-'
A20	=IF(RawData!A29="","-",RawData!A29)	=> '-'
B20	=IF(RawData!B29="","-",RawData!B29)	=> '-'
C20	=IF(RelErr!D37="-","-",RelErr!D37)	=> '-'
D20	=IF(RelErr!G37="-","-",RelErr!G37)	=> '-'
E20	=IF(RelErr!J37="-","-",RelErr!J37)	=> '-'
F20	=IF(C20="-","-",AVERAGE(C20,D20,E20))	=> '-'
G20	=IF(C20="-","-",_xlfn.STDEV.S(C20,D20,E20))	=> '-'
H20	=IF(G20="-","-",SQRT(3))	=> '-'
I20	=IF(G20="-","-",G20/H20)	=> '-'
J20	=IF($A20="-","-",JobSetup!$B$27/$D$4*100)	=> '-'
K20	=IF($A20=0,"-",IF($A20="-","-",JobSetup!$B$27/$A20*100))	=> '-'
L20	=IF($A20="-","-",IF($A20=0,J20,SQRT(J20^2+K20^2)))	=> '-'
M20	=IF(L20="-","-",SQRT(3))	=> '-'
N20	=IF(L20="-","-",L20/M20)	=> '-'
O20	=IF($B20="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B20,RefStd!$A:$A,0)),"-"))	=> '-'
P20	=IF(O20="-","-",2)	=> '-'
Q20	=IF(O20="-","-",O20/P20)	=> '-'
R20	=IF($B20="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B20,RefStd!$A:$A,0)),"-"))	=> '-'
S20	=IF(R20="-","-",SQRT(3))	=> '-'
T20	=IF(R20="-","-",R20/S20)	=> '-'
U20	=IF($B20="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B20,RefStd!$A:$A,0)),"-"))	=> '-'
V20	=IF(U20="-","-",SQRT(3))	=> '-'
W20	=IF(U20="-","-",U20/V20)	=> '-'
X20	=IF($B20="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B20,RefStd!$A:$A,0)),"-"))	=> '-'
Y20	=IF(X20="-","-",SQRT(3))	=> '-'
Z20	=IF(X20="-","-",X20/Y20)	=> '-'
AA20	=IF(Q20="-","-",SQRT(Q20^2+T20^2+W20^2+Z20^2))	=> '-'
AB20	=IF(I20="-","-",SQRT(I20^2+N20^2+AA20^2))	=> '-'
AC20	=IF(AB20="-","-",IF(I20=0,1000000,MIN(1000000,AB20^4/(I20^4/2))))	=> '-'
AD20	=IF(AC20="-","-",_xlfn.T.INV.2T(0.0455,AC20))	=> '-'
AE20	=IF(AB20="-","-",AB20*AD20)	=> '-'
AF20	{array} =IF($A20="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A20>=CMC!$B:$B)*($A20<=CMC!$C:$C),0)),"-"))	=> '-'
AG20	=IF(AE20="-","-",IF(AF20="-",ROUND(AE20,1-INT(LOG10(ABS(AE20)))),ROUND(MAX(AE20,AF20),1-INT(LOG10(ABS(MAX(AE20,AF20)))))))	=> '-'
A21	=IF(RawData!A30="","-",RawData!A30)	=> '-'
B21	=IF(RawData!B30="","-",RawData!B30)	=> '-'
C21	=IF(RelErr!D38="-","-",RelErr!D38)	=> '-'
D21	=IF(RelErr!G38="-","-",RelErr!G38)	=> '-'
E21	=IF(RelErr!J38="-","-",RelErr!J38)	=> '-'
F21	=IF(C21="-","-",AVERAGE(C21,D21,E21))	=> '-'
G21	=IF(C21="-","-",_xlfn.STDEV.S(C21,D21,E21))	=> '-'
H21	=IF(G21="-","-",SQRT(3))	=> '-'
I21	=IF(G21="-","-",G21/H21)	=> '-'
J21	=IF($A21="-","-",JobSetup!$B$27/$D$4*100)	=> '-'
K21	=IF($A21=0,"-",IF($A21="-","-",JobSetup!$B$27/$A21*100))	=> '-'
L21	=IF($A21="-","-",IF($A21=0,J21,SQRT(J21^2+K21^2)))	=> '-'
M21	=IF(L21="-","-",SQRT(3))	=> '-'
N21	=IF(L21="-","-",L21/M21)	=> '-'
O21	=IF($B21="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B21,RefStd!$A:$A,0)),"-"))	=> '-'
P21	=IF(O21="-","-",2)	=> '-'
Q21	=IF(O21="-","-",O21/P21)	=> '-'
R21	=IF($B21="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B21,RefStd!$A:$A,0)),"-"))	=> '-'
S21	=IF(R21="-","-",SQRT(3))	=> '-'
T21	=IF(R21="-","-",R21/S21)	=> '-'
U21	=IF($B21="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B21,RefStd!$A:$A,0)),"-"))	=> '-'
V21	=IF(U21="-","-",SQRT(3))	=> '-'
W21	=IF(U21="-","-",U21/V21)	=> '-'
X21	=IF($B21="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B21,RefStd!$A:$A,0)),"-"))	=> '-'
Y21	=IF(X21="-","-",SQRT(3))	=> '-'
Z21	=IF(X21="-","-",X21/Y21)	=> '-'
AA21	=IF(Q21="-","-",SQRT(Q21^2+T21^2+W21^2+Z21^2))	=> '-'
AB21	=IF(I21="-","-",SQRT(I21^2+N21^2+AA21^2))	=> '-'
AC21	=IF(AB21="-","-",IF(I21=0,1000000,MIN(1000000,AB21^4/(I21^4/2))))	=> '-'
AD21	=IF(AC21="-","-",_xlfn.T.INV.2T(0.0455,AC21))	=> '-'
AE21	=IF(AB21="-","-",AB21*AD21)	=> '-'
AF21	{array} =IF($A21="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A21>=CMC!$B:$B)*($A21<=CMC!$C:$C),0)),"-"))	=> '-'
AG21	=IF(AE21="-","-",IF(AF21="-",ROUND(AE21,1-INT(LOG10(ABS(AE21)))),ROUND(MAX(AE21,AF21),1-INT(LOG10(ABS(MAX(AE21,AF21)))))))	=> '-'
A22	=IF(RawData!A31="","-",RawData!A31)	=> '-'
B22	=IF(RawData!B31="","-",RawData!B31)	=> '-'
C22	=IF(RelErr!D39="-","-",RelErr!D39)	=> '-'
D22	=IF(RelErr!G39="-","-",RelErr!G39)	=> '-'
E22	=IF(RelErr!J39="-","-",RelErr!J39)	=> '-'
F22	=IF(C22="-","-",AVERAGE(C22,D22,E22))	=> '-'
G22	=IF(C22="-","-",_xlfn.STDEV.S(C22,D22,E22))	=> '-'
H22	=IF(G22="-","-",SQRT(3))	=> '-'
I22	=IF(G22="-","-",G22/H22)	=> '-'
J22	=IF($A22="-","-",JobSetup!$B$27/$D$4*100)	=> '-'
K22	=IF($A22=0,"-",IF($A22="-","-",JobSetup!$B$27/$A22*100))	=> '-'
L22	=IF($A22="-","-",IF($A22=0,J22,SQRT(J22^2+K22^2)))	=> '-'
M22	=IF(L22="-","-",SQRT(3))	=> '-'
N22	=IF(L22="-","-",L22/M22)	=> '-'
O22	=IF($B22="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B22,RefStd!$A:$A,0)),"-"))	=> '-'
P22	=IF(O22="-","-",2)	=> '-'
Q22	=IF(O22="-","-",O22/P22)	=> '-'
R22	=IF($B22="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B22,RefStd!$A:$A,0)),"-"))	=> '-'
S22	=IF(R22="-","-",SQRT(3))	=> '-'
T22	=IF(R22="-","-",R22/S22)	=> '-'
U22	=IF($B22="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B22,RefStd!$A:$A,0)),"-"))	=> '-'
V22	=IF(U22="-","-",SQRT(3))	=> '-'
W22	=IF(U22="-","-",U22/V22)	=> '-'
X22	=IF($B22="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B22,RefStd!$A:$A,0)),"-"))	=> '-'
Y22	=IF(X22="-","-",SQRT(3))	=> '-'
Z22	=IF(X22="-","-",X22/Y22)	=> '-'
AA22	=IF(Q22="-","-",SQRT(Q22^2+T22^2+W22^2+Z22^2))	=> '-'
AB22	=IF(I22="-","-",SQRT(I22^2+N22^2+AA22^2))	=> '-'
AC22	=IF(AB22="-","-",IF(I22=0,1000000,MIN(1000000,AB22^4/(I22^4/2))))	=> '-'
AD22	=IF(AC22="-","-",_xlfn.T.INV.2T(0.0455,AC22))	=> '-'
AE22	=IF(AB22="-","-",AB22*AD22)	=> '-'
AF22	{array} =IF($A22="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A22>=CMC!$B:$B)*($A22<=CMC!$C:$C),0)),"-"))	=> '-'
AG22	=IF(AE22="-","-",IF(AF22="-",ROUND(AE22,1-INT(LOG10(ABS(AE22)))),ROUND(MAX(AE22,AF22),1-INT(LOG10(ABS(MAX(AE22,AF22)))))))	=> '-'
A23	=IF(RawData!A32="","-",RawData!A32)	=> '-'
B23	=IF(RawData!B32="","-",RawData!B32)	=> '-'
C23	=IF(RelErr!D40="-","-",RelErr!D40)	=> '-'
D23	=IF(RelErr!G40="-","-",RelErr!G40)	=> '-'
E23	=IF(RelErr!J40="-","-",RelErr!J40)	=> '-'
F23	=IF(C23="-","-",AVERAGE(C23,D23,E23))	=> '-'
G23	=IF(C23="-","-",_xlfn.STDEV.S(C23,D23,E23))	=> '-'
H23	=IF(G23="-","-",SQRT(3))	=> '-'
I23	=IF(G23="-","-",G23/H23)	=> '-'
J23	=IF($A23="-","-",JobSetup!$B$27/$D$4*100)	=> '-'
K23	=IF($A23=0,"-",IF($A23="-","-",JobSetup!$B$27/$A23*100))	=> '-'
L23	=IF($A23="-","-",IF($A23=0,J23,SQRT(J23^2+K23^2)))	=> '-'
M23	=IF(L23="-","-",SQRT(3))	=> '-'
N23	=IF(L23="-","-",L23/M23)	=> '-'
O23	=IF($B23="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B23,RefStd!$A:$A,0)),"-"))	=> '-'
P23	=IF(O23="-","-",2)	=> '-'
Q23	=IF(O23="-","-",O23/P23)	=> '-'
R23	=IF($B23="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B23,RefStd!$A:$A,0)),"-"))	=> '-'
S23	=IF(R23="-","-",SQRT(3))	=> '-'
T23	=IF(R23="-","-",R23/S23)	=> '-'
U23	=IF($B23="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B23,RefStd!$A:$A,0)),"-"))	=> '-'
V23	=IF(U23="-","-",SQRT(3))	=> '-'
W23	=IF(U23="-","-",U23/V23)	=> '-'
X23	=IF($B23="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B23,RefStd!$A:$A,0)),"-"))	=> '-'
Y23	=IF(X23="-","-",SQRT(3))	=> '-'
Z23	=IF(X23="-","-",X23/Y23)	=> '-'
AA23	=IF(Q23="-","-",SQRT(Q23^2+T23^2+W23^2+Z23^2))	=> '-'
AB23	=IF(I23="-","-",SQRT(I23^2+N23^2+AA23^2))	=> '-'
AC23	=IF(AB23="-","-",IF(I23=0,1000000,MIN(1000000,AB23^4/(I23^4/2))))	=> '-'
AD23	=IF(AC23="-","-",_xlfn.T.INV.2T(0.0455,AC23))	=> '-'
AE23	=IF(AB23="-","-",AB23*AD23)	=> '-'
AF23	{array} =IF($A23="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A23>=CMC!$B:$B)*($A23<=CMC!$C:$C),0)),"-"))	=> '-'
AG23	=IF(AE23="-","-",IF(AF23="-",ROUND(AE23,1-INT(LOG10(ABS(AE23)))),ROUND(MAX(AE23,AF23),1-INT(LOG10(ABS(MAX(AE23,AF23)))))))	=> '-'
A24	=IF(RawData!A33="","-",RawData!A33)	=> '-'
B24	=IF(RawData!B33="","-",RawData!B33)	=> '-'
C24	=IF(RelErr!D41="-","-",RelErr!D41)	=> '-'
D24	=IF(RelErr!G41="-","-",RelErr!G41)	=> '-'
E24	=IF(RelErr!J41="-","-",RelErr!J41)	=> '-'
F24	=IF(C24="-","-",AVERAGE(C24,D24,E24))	=> '-'
G24	=IF(C24="-","-",_xlfn.STDEV.S(C24,D24,E24))	=> '-'
H24	=IF(G24="-","-",SQRT(3))	=> '-'
I24	=IF(G24="-","-",G24/H24)	=> '-'
J24	=IF($A24="-","-",JobSetup!$B$27/$D$4*100)	=> '-'
K24	=IF($A24=0,"-",IF($A24="-","-",JobSetup!$B$27/$A24*100))	=> '-'
L24	=IF($A24="-","-",IF($A24=0,J24,SQRT(J24^2+K24^2)))	=> '-'
M24	=IF(L24="-","-",SQRT(3))	=> '-'
N24	=IF(L24="-","-",L24/M24)	=> '-'
O24	=IF($B24="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B24,RefStd!$A:$A,0)),"-"))	=> '-'
P24	=IF(O24="-","-",2)	=> '-'
Q24	=IF(O24="-","-",O24/P24)	=> '-'
R24	=IF($B24="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B24,RefStd!$A:$A,0)),"-"))	=> '-'
S24	=IF(R24="-","-",SQRT(3))	=> '-'
T24	=IF(R24="-","-",R24/S24)	=> '-'
U24	=IF($B24="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B24,RefStd!$A:$A,0)),"-"))	=> '-'
V24	=IF(U24="-","-",SQRT(3))	=> '-'
W24	=IF(U24="-","-",U24/V24)	=> '-'
X24	=IF($B24="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B24,RefStd!$A:$A,0)),"-"))	=> '-'
Y24	=IF(X24="-","-",SQRT(3))	=> '-'
Z24	=IF(X24="-","-",X24/Y24)	=> '-'
AA24	=IF(Q24="-","-",SQRT(Q24^2+T24^2+W24^2+Z24^2))	=> '-'
AB24	=IF(I24="-","-",SQRT(I24^2+N24^2+AA24^2))	=> '-'
AC24	=IF(AB24="-","-",IF(I24=0,1000000,MIN(1000000,AB24^4/(I24^4/2))))	=> '-'
AD24	=IF(AC24="-","-",_xlfn.T.INV.2T(0.0455,AC24))	=> '-'
AE24	=IF(AB24="-","-",AB24*AD24)	=> '-'
AF24	{array} =IF($A24="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A24>=CMC!$B:$B)*($A24<=CMC!$C:$C),0)),"-"))	=> '-'
AG24	=IF(AE24="-","-",IF(AF24="-",ROUND(AE24,1-INT(LOG10(ABS(AE24)))),ROUND(MAX(AE24,AF24),1-INT(LOG10(ABS(MAX(AE24,AF24)))))))	=> '-'
A25	=IF(RawData!A34="","-",RawData!A34)	=> '-'
B25	=IF(RawData!B34="","-",RawData!B34)	=> '-'
C25	=IF(RelErr!D42="-","-",RelErr!D42)	=> '-'
D25	=IF(RelErr!G42="-","-",RelErr!G42)	=> '-'
E25	=IF(RelErr!J42="-","-",RelErr!J42)	=> '-'
F25	=IF(C25="-","-",AVERAGE(C25,D25,E25))	=> '-'
G25	=IF(C25="-","-",_xlfn.STDEV.S(C25,D25,E25))	=> '-'
H25	=IF(G25="-","-",SQRT(3))	=> '-'
I25	=IF(G25="-","-",G25/H25)	=> '-'
J25	=IF($A25="-","-",JobSetup!$B$27/$D$4*100)	=> '-'
K25	=IF($A25=0,"-",IF($A25="-","-",JobSetup!$B$27/$A25*100))	=> '-'
L25	=IF($A25="-","-",IF($A25=0,J25,SQRT(J25^2+K25^2)))	=> '-'
M25	=IF(L25="-","-",SQRT(3))	=> '-'
N25	=IF(L25="-","-",L25/M25)	=> '-'
O25	=IF($B25="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B25,RefStd!$A:$A,0)),"-"))	=> '-'
P25	=IF(O25="-","-",2)	=> '-'
Q25	=IF(O25="-","-",O25/P25)	=> '-'
R25	=IF($B25="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B25,RefStd!$A:$A,0)),"-"))	=> '-'
S25	=IF(R25="-","-",SQRT(3))	=> '-'
T25	=IF(R25="-","-",R25/S25)	=> '-'
U25	=IF($B25="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B25,RefStd!$A:$A,0)),"-"))	=> '-'
V25	=IF(U25="-","-",SQRT(3))	=> '-'
W25	=IF(U25="-","-",U25/V25)	=> '-'
X25	=IF($B25="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B25,RefStd!$A:$A,0)),"-"))	=> '-'
Y25	=IF(X25="-","-",SQRT(3))	=> '-'
Z25	=IF(X25="-","-",X25/Y25)	=> '-'
AA25	=IF(Q25="-","-",SQRT(Q25^2+T25^2+W25^2+Z25^2))	=> '-'
AB25	=IF(I25="-","-",SQRT(I25^2+N25^2+AA25^2))	=> '-'
AC25	=IF(AB25="-","-",IF(I25=0,1000000,MIN(1000000,AB25^4/(I25^4/2))))	=> '-'
AD25	=IF(AC25="-","-",_xlfn.T.INV.2T(0.0455,AC25))	=> '-'
AE25	=IF(AB25="-","-",AB25*AD25)	=> '-'
AF25	{array} =IF($A25="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A25>=CMC!$B:$B)*($A25<=CMC!$C:$C),0)),"-"))	=> '-'
AG25	=IF(AE25="-","-",IF(AF25="-",ROUND(AE25,1-INT(LOG10(ABS(AE25)))),ROUND(MAX(AE25,AF25),1-INT(LOG10(ABS(MAX(AE25,AF25)))))))	=> '-'
A26	=IF(RawData!A35="","-",RawData!A35)	=> '-'
B26	=IF(RawData!B35="","-",RawData!B35)	=> '-'
C26	=IF(RelErr!D43="-","-",RelErr!D43)	=> '-'
D26	=IF(RelErr!G43="-","-",RelErr!G43)	=> '-'
E26	=IF(RelErr!J43="-","-",RelErr!J43)	=> '-'
F26	=IF(C26="-","-",AVERAGE(C26,D26,E26))	=> '-'
G26	=IF(C26="-","-",_xlfn.STDEV.S(C26,D26,E26))	=> '-'
H26	=IF(G26="-","-",SQRT(3))	=> '-'
I26	=IF(G26="-","-",G26/H26)	=> '-'
J26	=IF($A26="-","-",JobSetup!$B$27/$D$4*100)	=> '-'
K26	=IF($A26=0,"-",IF($A26="-","-",JobSetup!$B$27/$A26*100))	=> '-'
L26	=IF($A26="-","-",IF($A26=0,J26,SQRT(J26^2+K26^2)))	=> '-'
M26	=IF(L26="-","-",SQRT(3))	=> '-'
N26	=IF(L26="-","-",L26/M26)	=> '-'
O26	=IF($B26="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B26,RefStd!$A:$A,0)),"-"))	=> '-'
P26	=IF(O26="-","-",2)	=> '-'
Q26	=IF(O26="-","-",O26/P26)	=> '-'
R26	=IF($B26="-","-",IFERROR($I$4*INDEX(RefStd!$T:$T,MATCH($B26,RefStd!$A:$A,0)),"-"))	=> '-'
S26	=IF(R26="-","-",SQRT(3))	=> '-'
T26	=IF(R26="-","-",R26/S26)	=> '-'
U26	=IF($B26="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B26,RefStd!$A:$A,0)),"-"))	=> '-'
V26	=IF(U26="-","-",SQRT(3))	=> '-'
W26	=IF(U26="-","-",U26/V26)	=> '-'
X26	=IF($B26="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B26,RefStd!$A:$A,0)),"-"))	=> '-'
Y26	=IF(X26="-","-",SQRT(3))	=> '-'
Z26	=IF(X26="-","-",X26/Y26)	=> '-'
AA26	=IF(Q26="-","-",SQRT(Q26^2+T26^2+W26^2+Z26^2))	=> '-'
AB26	=IF(I26="-","-",SQRT(I26^2+N26^2+AA26^2))	=> '-'
AC26	=IF(AB26="-","-",IF(I26=0,1000000,MIN(1000000,AB26^4/(I26^4/2))))	=> '-'
AD26	=IF(AC26="-","-",_xlfn.T.INV.2T(0.0455,AC26))	=> '-'
AE26	=IF(AB26="-","-",AB26*AD26)	=> '-'
AF26	{array} =IF($A26="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Tension")*($A26>=CMC!$B:$B)*($A26<=CMC!$C:$C),0)),"-"))	=> '-'
AG26	=IF(AE26="-","-",IF(AF26="-",ROUND(AE26,1-INT(LOG10(ABS(AE26)))),ROUND(MAX(AE26,AF26),1-INT(LOG10(ABS(MAX(AE26,AF26)))))))	=> '-'
A29	="2nd Direction ("&RawData!$B$39&")"	=> '2nd Direction ()'
C29	'F_N'
D29	=MAX($A$32:$A$51)	=> 50
E29	'N'
F29	'Resolution, r'
G29	=G4	=> '0.01 N'
H29	'ΔT_max'
I29	=MAX(RawData!C41,RawData!F41,RawData!I41,RawData!L41,RawData!C63,RawData!F63,RawData!I63,RawData!L63)-MIN(RawData!C41,RawData!F41,RawData!I41,RawData!L41,RawData!C63,RawData!F63,RawData!I63,RawData!L63)	=> 0.3999999999999986
A30	'Cal. Point'
B30	'Standard Used'
C30	'q1'
D30	'q2'
E30	'q3'
F30	'q avg'
G30	'Eval., s(q)'
H30	'Dist. Factor'
I30	'u_rep (Type A)'
J30	'aZ'
K30	'aF'
L30	'Eval. (aF,aZ)'
M30	'Dist. Factor'
N30	'u_res (Type B)'
O30	'Cal. Uncert. (Cert.)'
P30	'Dist. Factor'
Q30	'u_cal'
R30	'Temp.Drift×ΔT'
S30	'Dist. Factor'
T30	'u_temp'
U30	'Drift of Std.'
V30	'Dist. Factor'
W30	'u_drift'
X30	'Lin. Approx.'
Y30	'Dist. Factor'
Z30	'u_lin'
AA30	'u_std (Type B)'
AB30	'u_c'
AC30	'ν_eff'
AD30	'k'
AE30	'U'
AF30	'CMC'
AG30	'Report U'
A31	'N'
B31	'-'
C31	'%'
D31	'%'
E31	'%'
F31	'%'
G31	'%'
H31	'√n'
I31	'%'
J31	'%'
K31	'%'
L31	'%'
M31	'√3'
N31	'%'
O31	'%'
P31	'k=2'
Q31	'%'
R31	'%'
S31	'√3'
T31	'%'
U31	'%'
V31	'√3'
W31	'%'
X31	'%'
Y31	'√3'
Z31	'%'
AA31	'%'
AB31	'%'
AC31	'-'
AD31	'95.45%'
AE31	'%'
AF31	'%'
AG31	'%'
A32	=IF(RawData!A42="","-",RawData!A42)	=> 0
B32	=IF(RawData!B42="","-",RawData!B42)	=> 'CAL-FRC-003 - Compressive 2-20 kN'
C32	=IF(RelErr!D56="-","-",RelErr!D56)	=> '-'
D32	=IF(RelErr!G56="-","-",RelErr!G56)	=> '-'
E32	=IF(RelErr!J56="-","-",RelErr!J56)	=> '-'
F32	=IF(C32="-","-",AVERAGE(C32,D32,E32))	=> '-'
G32	=IF(C32="-","-",_xlfn.STDEV.S(C32,D32,E32))	=> '-'
H32	=IF(G32="-","-",SQRT(3))	=> '-'
I32	=IF(G32="-","-",G32/H32)	=> '-'
J32	=IF(OR($A32="-",$A32=0),"-",JobSetup!$B$27/$D$29*100)	=> '-'
K32	=IF($A32=0,"-",IF($A32="-","-",JobSetup!$B$27/$A32*100))	=> '-'
L32	=IF($A32="-","-",IF($A32=0,J32,SQRT(J32^2+K32^2)))	=> '-'
M32	=IF(L32="-","-",SQRT(3))	=> '-'
N32	=IF(L32="-","-",L32/M32)	=> '-'
O32	=IF($B32="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B32,RefStd!$A:$A,0)),"-"))	=> '0.13'
P32	=IF(O32="-","-",2)	=> 2
Q32	=IF(O32="-","-",O32/P32)	=> 0.065
R32	=IF($B32="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B32,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S32	=IF(R32="-","-",SQRT(3))	=> 1.7320508075688772
T32	=IF(R32="-","-",R32/S32)	=> 0.0023094010767584954
U32	=IF($B32="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B32,RefStd!$A:$A,0)),"-"))	=> '0.13'
V32	=IF(U32="-","-",SQRT(3))	=> 1.7320508075688772
W32	=IF(U32="-","-",U32/V32)	=> 0.07505553499465135
X32	=IF($B32="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B32,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y32	=IF(X32="-","-",SQRT(3))	=> 1.7320508075688772
Z32	=IF(X32="-","-",X32/Y32)	=> 0.011547005383792516
AA32	=IF(Q32="-","-",SQRT(Q32^2+T32^2+W32^2+Z32^2))	=> 0.09998499887483121
AB32	=IF(I32="-","-",SQRT(I32^2+N32^2+AA32^2))	=> '-'
AC32	=IF(AB32="-","-",IF(I32=0,1000000,MIN(1000000,AB32^4/(I32^4/2))))	=> '-'
AD32	=IF(AC32="-","-",_xlfn.T.INV.2T(0.0455,AC32))	=> '-'
AE32	=IF(AB32="-","-",AB32*AD32)	=> '-'
AF32	{array} =IF($A32="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A32>=CMC!$B:$B)*($A32<=CMC!$C:$C),0)),"-"))	=> '-'
AG32	=IF(AE32="-","-",IF(AF32="-",ROUND(AE32,1-INT(LOG10(ABS(AE32)))),ROUND(MAX(AE32,AF32),1-INT(LOG10(ABS(MAX(AE32,AF32)))))))	=> '-'
A33	=IF(RawData!A43="","-",RawData!A43)	=> 2
B33	=IF(RawData!B43="","-",RawData!B43)	=> 'CAL-FRC-003 - Compressive 2-20 kN'
C33	=IF(RelErr!D57="-","-",RelErr!D57)	=> 0.02181880814304903
D33	=IF(RelErr!G57="-","-",RelErr!G57)	=> 0.0018489103700065576
E33	=IF(RelErr!J57="-","-",RelErr!J57)	=> -0.018113014623351346
F33	=IF(C33="-","-",AVERAGE(C33,D33,E33))	=> 0.0018515679632347473
G33	=IF(C33="-","-",_xlfn.STDEV.S(C33,D33,E33))	=> 0.01996591151585382
H33	=IF(G33="-","-",SQRT(3))	=> 1.7320508075688772
I33	=IF(G33="-","-",G33/H33)	=> 0.011527324388294452
J33	=IF($A33="-","-",JobSetup!$B$27/$D$29*100)	=> 0.02
K33	=IF($A33=0,"-",IF($A33="-","-",JobSetup!$B$27/$A33*100))	=> 0.5
L33	=IF($A33="-","-",IF($A33=0,J33,SQRT(J33^2+K33^2)))	=> 0.5003998401278722
M33	=IF(L33="-","-",SQRT(3))	=> 1.7320508075688772
N33	=IF(L33="-","-",L33/M33)	=> 0.2889059824002727
O33	=IF($B33="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B33,RefStd!$A:$A,0)),"-"))	=> '0.13'
P33	=IF(O33="-","-",2)	=> 2
Q33	=IF(O33="-","-",O33/P33)	=> 0.065
R33	=IF($B33="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B33,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S33	=IF(R33="-","-",SQRT(3))	=> 1.7320508075688772
T33	=IF(R33="-","-",R33/S33)	=> 0.0023094010767584954
U33	=IF($B33="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B33,RefStd!$A:$A,0)),"-"))	=> '0.13'
V33	=IF(U33="-","-",SQRT(3))	=> 1.7320508075688772
W33	=IF(U33="-","-",U33/V33)	=> 0.07505553499465135
X33	=IF($B33="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B33,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y33	=IF(X33="-","-",SQRT(3))	=> 1.7320508075688772
Z33	=IF(X33="-","-",X33/Y33)	=> 0.011547005383792516
AA33	=IF(Q33="-","-",SQRT(Q33^2+T33^2+W33^2+Z33^2))	=> 0.09998499887483121
AB33	=IF(I33="-","-",SQRT(I33^2+N33^2+AA33^2))	=> 0.30593552568183324
AC33	=IF(AB33="-","-",IF(I33=0,1000000,MIN(1000000,AB33^4/(I33^4/2))))	=> 992283.0663508301
AD33	=IF(AC33="-","-",_xlfn.T.INV.2T(0.0455,AC33))	=> 2.0000049633378914
AE33	=IF(AB33="-","-",AB33*AD33)	=> 0.6118725698250534
AF33	{array} =IF($A33="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A33>=CMC!$B:$B)*($A33<=CMC!$C:$C),0)),"-"))	=> 0.26
AG33	=IF(AE33="-","-",IF(AF33="-",ROUND(AE33,1-INT(LOG10(ABS(AE33)))),ROUND(MAX(AE33,AF33),1-INT(LOG10(ABS(MAX(AE33,AF33)))))))	=> 0.61
A34	=IF(RawData!A44="","-",RawData!A44)	=> 5
B34	=IF(RawData!B44="","-",RawData!B44)	=> 'CAL-FRC-003 - Compressive 2-20 kN'
C34	=IF(RelErr!D58="-","-",RelErr!D58)	=> 0.22086741891483375
D34	=IF(RelErr!G58="-","-",RelErr!G58)	=> 0.20085876990341783
E34	=IF(RelErr!J58="-","-",RelErr!J58)	=> 0.1808581086603144
F34	=IF(C34="-","-",AVERAGE(C34,D34,E34))	=> 0.20086143249285535
G34	=IF(C34="-","-",_xlfn.STDEV.S(C34,D34,E34))	=> 0.02000465526015466
H34	=IF(G34="-","-",SQRT(3))	=> 1.7320508075688772
I34	=IF(G34="-","-",G34/H34)	=> 0.011549693099495958
J34	=IF($A34="-","-",JobSetup!$B$27/$D$29*100)	=> 0.02
K34	=IF($A34=0,"-",IF($A34="-","-",JobSetup!$B$27/$A34*100))	=> 0.2
L34	=IF($A34="-","-",IF($A34=0,J34,SQRT(J34^2+K34^2)))	=> 0.2009975124224178
M34	=IF(L34="-","-",SQRT(3))	=> 1.7320508075688772
N34	=IF(L34="-","-",L34/M34)	=> 0.11604596790352809
O34	=IF($B34="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B34,RefStd!$A:$A,0)),"-"))	=> '0.13'
P34	=IF(O34="-","-",2)	=> 2
Q34	=IF(O34="-","-",O34/P34)	=> 0.065
R34	=IF($B34="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B34,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S34	=IF(R34="-","-",SQRT(3))	=> 1.7320508075688772
T34	=IF(R34="-","-",R34/S34)	=> 0.0023094010767584954
U34	=IF($B34="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B34,RefStd!$A:$A,0)),"-"))	=> '0.13'
V34	=IF(U34="-","-",SQRT(3))	=> 1.7320508075688772
W34	=IF(U34="-","-",U34/V34)	=> 0.07505553499465135
X34	=IF($B34="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B34,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y34	=IF(X34="-","-",SQRT(3))	=> 1.7320508075688772
Z34	=IF(X34="-","-",X34/Y34)	=> 0.011547005383792516
AA34	=IF(Q34="-","-",SQRT(Q34^2+T34^2+W34^2+Z34^2))	=> 0.09998499887483121
AB34	=IF(I34="-","-",SQRT(I34^2+N34^2+AA34^2))	=> 0.15361335253603187
AC34	=IF(AB34="-","-",IF(I34=0,1000000,MIN(1000000,AB34^4/(I34^4/2))))	=> 62584.11119049972
AD34	=IF(AC34="-","-",_xlfn.T.INV.2T(0.0455,AC34))	=> 2.0000423911181113
AE34	=IF(AB34="-","-",AB34*AD34)	=> 0.30723321691383454
AF34	{array} =IF($A34="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A34>=CMC!$B:$B)*($A34<=CMC!$C:$C),0)),"-"))	=> 0.26
AG34	=IF(AE34="-","-",IF(AF34="-",ROUND(AE34,1-INT(LOG10(ABS(AE34)))),ROUND(MAX(AE34,AF34),1-INT(LOG10(ABS(MAX(AE34,AF34)))))))	=> 0.31
A35	=IF(RawData!A45="","-",RawData!A45)	=> 10
B35	=IF(RawData!B45="","-",RawData!B45)	=> 'CAL-FRC-003 - Compressive 2-20 kN'
C35	=IF(RelErr!D59="-","-",RelErr!D59)	=> 0.21997169570930178
D35	=IF(RelErr!G59="-","-",RelErr!G59)	=> 0.19996238274810563
E35	=IF(RelErr!J59="-","-",RelErr!J59)	=> 0.2799410581317064
F35	=IF(C35="-","-",AVERAGE(C35,D35,E35))	=> 0.23329171219637126
G35	=IF(C35="-","-",_xlfn.STDEV.S(C35,D35,E35))	=> 0.04161987816465446
H35	=IF(G35="-","-",SQRT(3))	=> 1.7320508075688772
I35	=IF(G35="-","-",G35/H35)	=> 0.024029247862002685
J35	=IF($A35="-","-",JobSetup!$B$27/$D$29*100)	=> 0.02
K35	=IF($A35=0,"-",IF($A35="-","-",JobSetup!$B$27/$A35*100))	=> 0.1
L35	=IF($A35="-","-",IF($A35=0,J35,SQRT(J35^2+K35^2)))	=> 0.10198039027185571
M35	=IF(L35="-","-",SQRT(3))	=> 1.7320508075688772
N35	=IF(L35="-","-",L35/M35)	=> 0.05887840577551899
O35	=IF($B35="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B35,RefStd!$A:$A,0)),"-"))	=> '0.13'
P35	=IF(O35="-","-",2)	=> 2
Q35	=IF(O35="-","-",O35/P35)	=> 0.065
R35	=IF($B35="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B35,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S35	=IF(R35="-","-",SQRT(3))	=> 1.7320508075688772
T35	=IF(R35="-","-",R35/S35)	=> 0.0023094010767584954
U35	=IF($B35="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B35,RefStd!$A:$A,0)),"-"))	=> '0.13'
V35	=IF(U35="-","-",SQRT(3))	=> 1.7320508075688772
W35	=IF(U35="-","-",U35/V35)	=> 0.07505553499465135
X35	=IF($B35="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B35,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y35	=IF(X35="-","-",SQRT(3))	=> 1.7320508075688772
Z35	=IF(X35="-","-",X35/Y35)	=> 0.011547005383792516
AA35	=IF(Q35="-","-",SQRT(Q35^2+T35^2+W35^2+Z35^2))	=> 0.09998499887483121
AB35	=IF(I35="-","-",SQRT(I35^2+N35^2+AA35^2))	=> 0.11849502698206464
AC35	=IF(AB35="-","-",IF(I35=0,1000000,MIN(1000000,AB35^4/(I35^4/2))))	=> 1182.6868925584304
AD35	=IF(AC35="-","-",_xlfn.T.INV.2T(0.0455,AC35))	=> 2.002119703587264
AE35	=IF(AB35="-","-",AB35*AD35)	=> 0.2372412282978961
AF35	{array} =IF($A35="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A35>=CMC!$B:$B)*($A35<=CMC!$C:$C),0)),"-"))	=> 0.26
AG35	=IF(AE35="-","-",IF(AF35="-",ROUND(AE35,1-INT(LOG10(ABS(AE35)))),ROUND(MAX(AE35,AF35),1-INT(LOG10(ABS(MAX(AE35,AF35)))))))	=> 0.26
A36	=IF(RawData!A46="","-",RawData!A46)	=> 15
B36	=IF(RawData!B46="","-",RawData!B46)	=> 'CAL-FRC-003 - Compressive 2-20 kN'
C36	=IF(RelErr!D60="-","-",RelErr!D60)	=> 0.35355672825186013
D36	=IF(RelErr!G60="-","-",RelErr!G60)	=> 0.333516748041527
E36	=IF(RelErr!J60="-","-",RelErr!J60)	=> 0.38013824495825527
F36	=IF(C36="-","-",AVERAGE(C36,D36,E36))	=> 0.3557372404172141
G36	=IF(C36="-","-",_xlfn.STDEV.S(C36,D36,E36))	=> 0.02338711116548106
H36	=IF(G36="-","-",SQRT(3))	=> 1.7320508075688772
I36	=IF(G36="-","-",G36/H36)	=> 0.013502554926958194
J36	=IF($A36="-","-",JobSetup!$B$27/$D$29*100)	=> 0.02
K36	=IF($A36=0,"-",IF($A36="-","-",JobSetup!$B$27/$A36*100))	=> 0.06666666666666667
L36	=IF($A36="-","-",IF($A36=0,J36,SQRT(J36^2+K36^2)))	=> 0.069602043392737
M36	=IF(L36="-","-",SQRT(3))	=> 1.7320508075688772
N36	=IF(L36="-","-",L36/M36)	=> 0.04018475848894472
O36	=IF($B36="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B36,RefStd!$A:$A,0)),"-"))	=> '0.13'
P36	=IF(O36="-","-",2)	=> 2
Q36	=IF(O36="-","-",O36/P36)	=> 0.065
R36	=IF($B36="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B36,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S36	=IF(R36="-","-",SQRT(3))	=> 1.7320508075688772
T36	=IF(R36="-","-",R36/S36)	=> 0.0023094010767584954
U36	=IF($B36="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B36,RefStd!$A:$A,0)),"-"))	=> '0.13'
V36	=IF(U36="-","-",SQRT(3))	=> 1.7320508075688772
W36	=IF(U36="-","-",U36/V36)	=> 0.07505553499465135
X36	=IF($B36="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B36,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y36	=IF(X36="-","-",SQRT(3))	=> 1.7320508075688772
Z36	=IF(X36="-","-",X36/Y36)	=> 0.011547005383792516
AA36	=IF(Q36="-","-",SQRT(Q36^2+T36^2+W36^2+Z36^2))	=> 0.09998499887483121
AB36	=IF(I36="-","-",SQRT(I36^2+N36^2+AA36^2))	=> 0.10860080020133524
AC36	=IF(AB36="-","-",IF(I36=0,1000000,MIN(1000000,AB36^4/(I36^4/2))))	=> 8369.476345367082
AD36	=IF(AC36="-","-",_xlfn.T.INV.2T(0.0455,AC36))	=> 2.0003012100504134
AE36	=IF(AB36="-","-",AB36*AD36)	=> 0.21723431205517404
AF36	{array} =IF($A36="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A36>=CMC!$B:$B)*($A36<=CMC!$C:$C),0)),"-"))	=> 0.26
AG36	=IF(AE36="-","-",IF(AF36="-",ROUND(AE36,1-INT(LOG10(ABS(AE36)))),ROUND(MAX(AE36,AF36),1-INT(LOG10(ABS(MAX(AE36,AF36)))))))	=> 0.26
A37	=IF(RawData!A47="","-",RawData!A47)	=> 20
B37	=IF(RawData!B47="","-",RawData!B47)	=> 'CAL-FRC-004 - Compressive 10-100 kN'
C37	=IF(RelErr!D61="-","-",RelErr!D61)	=> 0.47044833166132727
D37	=IF(RelErr!G61="-","-",RelErr!G61)	=> 0.45160630296605914
E37	=IF(RelErr!J61="-","-",RelErr!J61)	=> 0.43277134008164064
F37	=IF(C37="-","-",AVERAGE(C37,D37,E37))	=> 0.45160865823634233
G37	=IF(C37="-","-",_xlfn.STDEV.S(C37,D37,E37))	=> 0.018838495900268093
H37	=IF(G37="-","-",SQRT(3))	=> 1.7320508075688772
I37	=IF(G37="-","-",G37/H37)	=> 0.010876410679147446
J37	=IF($A37="-","-",JobSetup!$B$27/$D$29*100)	=> 0.02
K37	=IF($A37=0,"-",IF($A37="-","-",JobSetup!$B$27/$A37*100))	=> 0.05
L37	=IF($A37="-","-",IF($A37=0,J37,SQRT(J37^2+K37^2)))	=> 0.05385164807134505
M37	=IF(L37="-","-",SQRT(3))	=> 1.7320508075688772
N37	=IF(L37="-","-",L37/M37)	=> 0.031091263510296056
O37	=IF($B37="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B37,RefStd!$A:$A,0)),"-"))	=> '0.11'
P37	=IF(O37="-","-",2)	=> 2
Q37	=IF(O37="-","-",O37/P37)	=> 0.055
R37	=IF($B37="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B37,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S37	=IF(R37="-","-",SQRT(3))	=> 1.7320508075688772
T37	=IF(R37="-","-",R37/S37)	=> 0.0023094010767584954
U37	=IF($B37="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B37,RefStd!$A:$A,0)),"-"))	=> '0.11'
V37	=IF(U37="-","-",SQRT(3))	=> 1.7320508075688772
W37	=IF(U37="-","-",U37/V37)	=> 0.06350852961085884
X37	=IF($B37="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B37,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y37	=IF(X37="-","-",SQRT(3))	=> 1.7320508075688772
Z37	=IF(X37="-","-",X37/Y37)	=> 0.011547005383792516
AA37	=IF(Q37="-","-",SQRT(Q37^2+T37^2+W37^2+Z37^2))	=> 0.08483513423104841
AB37	=IF(I37="-","-",SQRT(I37^2+N37^2+AA37^2))	=> 0.09100529092271581
AC37	=IF(AB37="-","-",IF(I37=0,1000000,MIN(1000000,AB37^4/(I37^4/2))))	=> 9802.89101964278
AD37	=IF(AC37="-","-",_xlfn.T.INV.2T(0.0455,AC37))	=> 2.0002575265778577
AE37	=IF(AB37="-","-",AB37*AD37)	=> 0.18203401812656989
AF37	{array} =IF($A37="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A37>=CMC!$B:$B)*($A37<=CMC!$C:$C),0)),"-"))	=> 0.26
AG37	=IF(AE37="-","-",IF(AF37="-",ROUND(AE37,1-INT(LOG10(ABS(AE37)))),ROUND(MAX(AE37,AF37),1-INT(LOG10(ABS(MAX(AE37,AF37)))))))	=> 0.26
A38	=IF(RawData!A48="","-",RawData!A48)	=> 25
B38	=IF(RawData!B48="","-",RawData!B48)	=> 'CAL-FRC-004 - Compressive 10-100 kN'
C38	=IF(RelErr!D62="-","-",RelErr!D62)	=> 0.537610078349033
D38	=IF(RelErr!G62="-","-",RelErr!G62)	=> 0.5574982511075567
E38	=IF(RelErr!J62="-","-",RelErr!J62)	=> 0.5373874634950063
F38	=IF(C38="-","-",AVERAGE(C38,D38,E38))	=> 0.5441652643171987
G38	=IF(C38="-","-",_xlfn.STDEV.S(C38,D38,E38))	=> 0.011547241744555478
H38	=IF(G38="-","-",SQRT(3))	=> 1.7320508075688772
I38	=IF(G38="-","-",G38/H38)	=> 0.006666803129616789
J38	=IF($A38="-","-",JobSetup!$B$27/$D$29*100)	=> 0.02
K38	=IF($A38=0,"-",IF($A38="-","-",JobSetup!$B$27/$A38*100))	=> 0.04
L38	=IF($A38="-","-",IF($A38=0,J38,SQRT(J38^2+K38^2)))	=> 0.044721359549995794
M38	=IF(L38="-","-",SQRT(3))	=> 1.7320508075688772
N38	=IF(L38="-","-",L38/M38)	=> 0.025819888974716113
O38	=IF($B38="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B38,RefStd!$A:$A,0)),"-"))	=> '0.11'
P38	=IF(O38="-","-",2)	=> 2
Q38	=IF(O38="-","-",O38/P38)	=> 0.055
R38	=IF($B38="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B38,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S38	=IF(R38="-","-",SQRT(3))	=> 1.7320508075688772
T38	=IF(R38="-","-",R38/S38)	=> 0.0023094010767584954
U38	=IF($B38="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B38,RefStd!$A:$A,0)),"-"))	=> '0.11'
V38	=IF(U38="-","-",SQRT(3))	=> 1.7320508075688772
W38	=IF(U38="-","-",U38/V38)	=> 0.06350852961085884
X38	=IF($B38="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B38,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y38	=IF(X38="-","-",SQRT(3))	=> 1.7320508075688772
Z38	=IF(X38="-","-",X38/Y38)	=> 0.011547005383792516
AA38	=IF(Q38="-","-",SQRT(Q38^2+T38^2+W38^2+Z38^2))	=> 0.08483513423104841
AB38	=IF(I38="-","-",SQRT(I38^2+N38^2+AA38^2))	=> 0.08892757126243657
AC38	=IF(AB38="-","-",IF(I38=0,1000000,MIN(1000000,AB38^4/(I38^4/2))))	=> 63314.794016912594
AD38	=IF(AC38="-","-",_xlfn.T.INV.2T(0.0455,AC38))	=> 2.0000419305251986
AE38	=IF(AB38="-","-",AB38*AD38)	=> 0.17785887130464081
AF38	{array} =IF($A38="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A38>=CMC!$B:$B)*($A38<=CMC!$C:$C),0)),"-"))	=> 0.26
AG38	=IF(AE38="-","-",IF(AF38="-",ROUND(AE38,1-INT(LOG10(ABS(AE38)))),ROUND(MAX(AE38,AF38),1-INT(LOG10(ABS(MAX(AE38,AF38)))))))	=> 0.26
A39	=IF(RawData!A49="","-",RawData!A49)	=> 30
B39	=IF(RawData!B49="","-",RawData!B49)	=> 'CAL-FRC-004 - Compressive 10-100 kN'
C39	=IF(RelErr!D63="-","-",RelErr!D63)	=> 0.7532510362825642
D39	=IF(RelErr!G63="-","-",RelErr!G63)	=> 0.7322570206443452
E39	=IF(RelErr!J63="-","-",RelErr!J63)	=> 0.7445977852964557
F39	=IF(C39="-","-",AVERAGE(C39,D39,E39))	=> 0.743368614074455
G39	=IF(C39="-","-",_xlfn.STDEV.S(C39,D39,E39))	=> 0.010550844495782889
H39	=IF(G39="-","-",SQRT(3))	=> 1.7320508075688772
I39	=IF(G39="-","-",G39/H39)	=> 0.0060915329098181325
J39	=IF($A39="-","-",JobSetup!$B$27/$D$29*100)	=> 0.02
K39	=IF($A39=0,"-",IF($A39="-","-",JobSetup!$B$27/$A39*100))	=> 0.03333333333333333
L39	=IF($A39="-","-",IF($A39=0,J39,SQRT(J39^2+K39^2)))	=> 0.038873012632302
M39	=IF(L39="-","-",SQRT(3))	=> 1.7320508075688772
N39	=IF(L39="-","-",L39/M39)	=> 0.022443344307471285
O39	=IF($B39="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B39,RefStd!$A:$A,0)),"-"))	=> '0.11'
P39	=IF(O39="-","-",2)	=> 2
Q39	=IF(O39="-","-",O39/P39)	=> 0.055
R39	=IF($B39="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B39,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S39	=IF(R39="-","-",SQRT(3))	=> 1.7320508075688772
T39	=IF(R39="-","-",R39/S39)	=> 0.0023094010767584954
U39	=IF($B39="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B39,RefStd!$A:$A,0)),"-"))	=> '0.11'
V39	=IF(U39="-","-",SQRT(3))	=> 1.7320508075688772
W39	=IF(U39="-","-",U39/V39)	=> 0.06350852961085884
X39	=IF($B39="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B39,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y39	=IF(X39="-","-",SQRT(3))	=> 1.7320508075688772
Z39	=IF(X39="-","-",X39/Y39)	=> 0.011547005383792516
AA39	=IF(Q39="-","-",SQRT(Q39^2+T39^2+W39^2+Z39^2))	=> 0.08483513423104841
AB39	=IF(I39="-","-",SQRT(I39^2+N39^2+AA39^2))	=> 0.08796482522517227
AC39	=IF(AB39="-","-",IF(I39=0,1000000,MIN(1000000,AB39^4/(I39^4/2))))	=> 86968.06209940906
AD39	=IF(AC39="-","-",_xlfn.T.INV.2T(0.0455,AC39))	=> 2.0000311906016
AE39	=IF(AB39="-","-",AB39*AD39)	=> 0.17593239412616296
AF39	{array} =IF($A39="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A39>=CMC!$B:$B)*($A39<=CMC!$C:$C),0)),"-"))	=> 0.26
AG39	=IF(AE39="-","-",IF(AF39="-",ROUND(AE39,1-INT(LOG10(ABS(AE39)))),ROUND(MAX(AE39,AF39),1-INT(LOG10(ABS(MAX(AE39,AF39)))))))	=> 0.26
A40	=IF(RawData!A50="","-",RawData!A50)	=> 40
B40	=IF(RawData!B50="","-",RawData!B50)	=> 'CAL-FRC-004 - Compressive 10-100 kN'
C40	=IF(RelErr!D64="-","-",RelErr!D64)	=> 0.9447240309773292
D40	=IF(RelErr!G64="-","-",RelErr!G64)	=> 0.9507935028371989
E40	=IF(RelErr!J64="-","-",RelErr!J64)	=> 0.9537058890042046
F40	=IF(C40="-","-",AVERAGE(C40,D40,E40))	=> 0.9497411409395776
G40	=IF(C40="-","-",_xlfn.STDEV.S(C40,D40,E40))	=> 0.004582471230287283
H40	=IF(G40="-","-",SQRT(3))	=> 1.7320508075688772
I40	=IF(G40="-","-",G40/H40)	=> 0.0026456909983600782
J40	=IF($A40="-","-",JobSetup!$B$27/$D$29*100)	=> 0.02
K40	=IF($A40=0,"-",IF($A40="-","-",JobSetup!$B$27/$A40*100))	=> 0.025
L40	=IF($A40="-","-",IF($A40=0,J40,SQRT(J40^2+K40^2)))	=> 0.032015621187164243
M40	=IF(L40="-","-",SQRT(3))	=> 1.7320508075688772
N40	=IF(L40="-","-",L40/M40)	=> 0.018484227510682363
O40	=IF($B40="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B40,RefStd!$A:$A,0)),"-"))	=> '0.11'
P40	=IF(O40="-","-",2)	=> 2
Q40	=IF(O40="-","-",O40/P40)	=> 0.055
R40	=IF($B40="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B40,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S40	=IF(R40="-","-",SQRT(3))	=> 1.7320508075688772
T40	=IF(R40="-","-",R40/S40)	=> 0.0023094010767584954
U40	=IF($B40="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B40,RefStd!$A:$A,0)),"-"))	=> '0.11'
V40	=IF(U40="-","-",SQRT(3))	=> 1.7320508075688772
W40	=IF(U40="-","-",U40/V40)	=> 0.06350852961085884
X40	=IF($B40="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B40,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y40	=IF(X40="-","-",SQRT(3))	=> 1.7320508075688772
Z40	=IF(X40="-","-",X40/Y40)	=> 0.011547005383792516
AA40	=IF(Q40="-","-",SQRT(Q40^2+T40^2+W40^2+Z40^2))	=> 0.08483513423104841
AB40	=IF(I40="-","-",SQRT(I40^2+N40^2+AA40^2))	=> 0.08686579503766412
AC40	=IF(AB40="-","-",IF(I40=0,1000000,MIN(1000000,AB40^4/(I40^4/2))))	=> 1000000
AD40	=IF(AC40="-","-",_xlfn.T.INV.2T(0.0455,AC40))	=> 2.000004943901285
AE40	=IF(AB40="-","-",AB40*AD40)	=> 0.17373201953124393
AF40	{array} =IF($A40="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A40>=CMC!$B:$B)*($A40<=CMC!$C:$C),0)),"-"))	=> 0.26
AG40	=IF(AE40="-","-",IF(AF40="-",ROUND(AE40,1-INT(LOG10(ABS(AE40)))),ROUND(MAX(AE40,AF40),1-INT(LOG10(ABS(MAX(AE40,AF40)))))))	=> 0.26
A41	=IF(RawData!A51="","-",RawData!A51)	=> 50
B41	=IF(RawData!B51="","-",RawData!B51)	=> 'CAL-FRC-004 - Compressive 10-100 kN'
C41	=IF(RelErr!D65="-","-",RelErr!D65)	=> 1.5999791401145953
D41	=IF(RelErr!G65="-","-",RelErr!G65)	=> 1.5996558273360768
E41	=IF(RelErr!J65="-","-",RelErr!J65)	=> 1.5993326443608995
F41	=IF(C41="-","-",AVERAGE(C41,D41,E41))	=> 1.599655870603857
G41	=IF(C41="-","-",_xlfn.STDEV.S(C41,D41,E41))	=> 0.0003232478790197235
H41	=IF(G41="-","-",SQRT(3))	=> 1.7320508075688772
I41	=IF(G41="-","-",G41/H41)	=> 0.00018662724996701296
J41	=IF($A41="-","-",JobSetup!$B$27/$D$29*100)	=> 0.02
K41	=IF($A41=0,"-",IF($A41="-","-",JobSetup!$B$27/$A41*100))	=> 0.02
L41	=IF($A41="-","-",IF($A41=0,J41,SQRT(J41^2+K41^2)))	=> 0.0282842712474619
M41	=IF(L41="-","-",SQRT(3))	=> 1.7320508075688772
N41	=IF(L41="-","-",L41/M41)	=> 0.016329931618554522
O41	=IF($B41="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B41,RefStd!$A:$A,0)),"-"))	=> '0.11'
P41	=IF(O41="-","-",2)	=> 2
Q41	=IF(O41="-","-",O41/P41)	=> 0.055
R41	=IF($B41="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B41,RefStd!$A:$A,0)),"-"))	=> 0.003999999999999986
S41	=IF(R41="-","-",SQRT(3))	=> 1.7320508075688772
T41	=IF(R41="-","-",R41/S41)	=> 0.0023094010767584954
U41	=IF($B41="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B41,RefStd!$A:$A,0)),"-"))	=> '0.11'
V41	=IF(U41="-","-",SQRT(3))	=> 1.7320508075688772
W41	=IF(U41="-","-",U41/V41)	=> 0.06350852961085884
X41	=IF($B41="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B41,RefStd!$A:$A,0)),"-"))	=> '0.02'
Y41	=IF(X41="-","-",SQRT(3))	=> 1.7320508075688772
Z41	=IF(X41="-","-",X41/Y41)	=> 0.011547005383792516
AA41	=IF(Q41="-","-",SQRT(Q41^2+T41^2+W41^2+Z41^2))	=> 0.08483513423104841
AB41	=IF(I41="-","-",SQRT(I41^2+N41^2+AA41^2))	=> 0.08639271668605576
AC41	=IF(AB41="-","-",IF(I41=0,1000000,MIN(1000000,AB41^4/(I41^4/2))))	=> 1000000
AD41	=IF(AC41="-","-",_xlfn.T.INV.2T(0.0455,AC41))	=> 2.000004943901285
AE41	=IF(AB41="-","-",AB41*AD41)	=> 0.17278586048917455
AF41	{array} =IF($A41="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A41>=CMC!$B:$B)*($A41<=CMC!$C:$C),0)),"-"))	=> 0.26
AG41	=IF(AE41="-","-",IF(AF41="-",ROUND(AE41,1-INT(LOG10(ABS(AE41)))),ROUND(MAX(AE41,AF41),1-INT(LOG10(ABS(MAX(AE41,AF41)))))))	=> 0.26
A42	=IF(RawData!A52="","-",RawData!A52)	=> '-'
B42	=IF(RawData!B52="","-",RawData!B52)	=> '-'
C42	=IF(RelErr!D66="-","-",RelErr!D66)	=> '-'
D42	=IF(RelErr!G66="-","-",RelErr!G66)	=> '-'
E42	=IF(RelErr!J66="-","-",RelErr!J66)	=> '-'
F42	=IF(C42="-","-",AVERAGE(C42,D42,E42))	=> '-'
G42	=IF(C42="-","-",_xlfn.STDEV.S(C42,D42,E42))	=> '-'
H42	=IF(G42="-","-",SQRT(3))	=> '-'
I42	=IF(G42="-","-",G42/H42)	=> '-'
J42	=IF($A42="-","-",JobSetup!$B$27/$D$29*100)	=> '-'
K42	=IF($A42=0,"-",IF($A42="-","-",JobSetup!$B$27/$A42*100))	=> '-'
L42	=IF($A42="-","-",IF($A42=0,J42,SQRT(J42^2+K42^2)))	=> '-'
M42	=IF(L42="-","-",SQRT(3))	=> '-'
N42	=IF(L42="-","-",L42/M42)	=> '-'
O42	=IF($B42="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B42,RefStd!$A:$A,0)),"-"))	=> '-'
P42	=IF(O42="-","-",2)	=> '-'
Q42	=IF(O42="-","-",O42/P42)	=> '-'
R42	=IF($B42="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B42,RefStd!$A:$A,0)),"-"))	=> '-'
S42	=IF(R42="-","-",SQRT(3))	=> '-'
T42	=IF(R42="-","-",R42/S42)	=> '-'
U42	=IF($B42="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B42,RefStd!$A:$A,0)),"-"))	=> '-'
V42	=IF(U42="-","-",SQRT(3))	=> '-'
W42	=IF(U42="-","-",U42/V42)	=> '-'
X42	=IF($B42="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B42,RefStd!$A:$A,0)),"-"))	=> '-'
Y42	=IF(X42="-","-",SQRT(3))	=> '-'
Z42	=IF(X42="-","-",X42/Y42)	=> '-'
AA42	=IF(Q42="-","-",SQRT(Q42^2+T42^2+W42^2+Z42^2))	=> '-'
AB42	=IF(I42="-","-",SQRT(I42^2+N42^2+AA42^2))	=> '-'
AC42	=IF(AB42="-","-",IF(I42=0,1000000,MIN(1000000,AB42^4/(I42^4/2))))	=> '-'
AD42	=IF(AC42="-","-",_xlfn.T.INV.2T(0.0455,AC42))	=> '-'
AE42	=IF(AB42="-","-",AB42*AD42)	=> '-'
AF42	{array} =IF($A42="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A42>=CMC!$B:$B)*($A42<=CMC!$C:$C),0)),"-"))	=> '-'
AG42	=IF(AE42="-","-",IF(AF42="-",ROUND(AE42,1-INT(LOG10(ABS(AE42)))),ROUND(MAX(AE42,AF42),1-INT(LOG10(ABS(MAX(AE42,AF42)))))))	=> '-'
A43	=IF(RawData!A53="","-",RawData!A53)	=> '-'
B43	=IF(RawData!B53="","-",RawData!B53)	=> '-'
C43	=IF(RelErr!D67="-","-",RelErr!D67)	=> '-'
D43	=IF(RelErr!G67="-","-",RelErr!G67)	=> '-'
E43	=IF(RelErr!J67="-","-",RelErr!J67)	=> '-'
F43	=IF(C43="-","-",AVERAGE(C43,D43,E43))	=> '-'
G43	=IF(C43="-","-",_xlfn.STDEV.S(C43,D43,E43))	=> '-'
H43	=IF(G43="-","-",SQRT(3))	=> '-'
I43	=IF(G43="-","-",G43/H43)	=> '-'
J43	=IF($A43="-","-",JobSetup!$B$27/$D$29*100)	=> '-'
K43	=IF($A43=0,"-",IF($A43="-","-",JobSetup!$B$27/$A43*100))	=> '-'
L43	=IF($A43="-","-",IF($A43=0,J43,SQRT(J43^2+K43^2)))	=> '-'
M43	=IF(L43="-","-",SQRT(3))	=> '-'
N43	=IF(L43="-","-",L43/M43)	=> '-'
O43	=IF($B43="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B43,RefStd!$A:$A,0)),"-"))	=> '-'
P43	=IF(O43="-","-",2)	=> '-'
Q43	=IF(O43="-","-",O43/P43)	=> '-'
R43	=IF($B43="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B43,RefStd!$A:$A,0)),"-"))	=> '-'
S43	=IF(R43="-","-",SQRT(3))	=> '-'
T43	=IF(R43="-","-",R43/S43)	=> '-'
U43	=IF($B43="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B43,RefStd!$A:$A,0)),"-"))	=> '-'
V43	=IF(U43="-","-",SQRT(3))	=> '-'
W43	=IF(U43="-","-",U43/V43)	=> '-'
X43	=IF($B43="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B43,RefStd!$A:$A,0)),"-"))	=> '-'
Y43	=IF(X43="-","-",SQRT(3))	=> '-'
Z43	=IF(X43="-","-",X43/Y43)	=> '-'
AA43	=IF(Q43="-","-",SQRT(Q43^2+T43^2+W43^2+Z43^2))	=> '-'
AB43	=IF(I43="-","-",SQRT(I43^2+N43^2+AA43^2))	=> '-'
AC43	=IF(AB43="-","-",IF(I43=0,1000000,MIN(1000000,AB43^4/(I43^4/2))))	=> '-'
AD43	=IF(AC43="-","-",_xlfn.T.INV.2T(0.0455,AC43))	=> '-'
AE43	=IF(AB43="-","-",AB43*AD43)	=> '-'
AF43	{array} =IF($A43="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A43>=CMC!$B:$B)*($A43<=CMC!$C:$C),0)),"-"))	=> '-'
AG43	=IF(AE43="-","-",IF(AF43="-",ROUND(AE43,1-INT(LOG10(ABS(AE43)))),ROUND(MAX(AE43,AF43),1-INT(LOG10(ABS(MAX(AE43,AF43)))))))	=> '-'
A44	=IF(RawData!A54="","-",RawData!A54)	=> '-'
B44	=IF(RawData!B54="","-",RawData!B54)	=> '-'
C44	=IF(RelErr!D68="-","-",RelErr!D68)	=> '-'
D44	=IF(RelErr!G68="-","-",RelErr!G68)	=> '-'
E44	=IF(RelErr!J68="-","-",RelErr!J68)	=> '-'
F44	=IF(C44="-","-",AVERAGE(C44,D44,E44))	=> '-'
G44	=IF(C44="-","-",_xlfn.STDEV.S(C44,D44,E44))	=> '-'
H44	=IF(G44="-","-",SQRT(3))	=> '-'
I44	=IF(G44="-","-",G44/H44)	=> '-'
J44	=IF($A44="-","-",JobSetup!$B$27/$D$29*100)	=> '-'
K44	=IF($A44=0,"-",IF($A44="-","-",JobSetup!$B$27/$A44*100))	=> '-'
L44	=IF($A44="-","-",IF($A44=0,J44,SQRT(J44^2+K44^2)))	=> '-'
M44	=IF(L44="-","-",SQRT(3))	=> '-'
N44	=IF(L44="-","-",L44/M44)	=> '-'
O44	=IF($B44="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B44,RefStd!$A:$A,0)),"-"))	=> '-'
P44	=IF(O44="-","-",2)	=> '-'
Q44	=IF(O44="-","-",O44/P44)	=> '-'
R44	=IF($B44="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B44,RefStd!$A:$A,0)),"-"))	=> '-'
S44	=IF(R44="-","-",SQRT(3))	=> '-'
T44	=IF(R44="-","-",R44/S44)	=> '-'
U44	=IF($B44="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B44,RefStd!$A:$A,0)),"-"))	=> '-'
V44	=IF(U44="-","-",SQRT(3))	=> '-'
W44	=IF(U44="-","-",U44/V44)	=> '-'
X44	=IF($B44="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B44,RefStd!$A:$A,0)),"-"))	=> '-'
Y44	=IF(X44="-","-",SQRT(3))	=> '-'
Z44	=IF(X44="-","-",X44/Y44)	=> '-'
AA44	=IF(Q44="-","-",SQRT(Q44^2+T44^2+W44^2+Z44^2))	=> '-'
AB44	=IF(I44="-","-",SQRT(I44^2+N44^2+AA44^2))	=> '-'
AC44	=IF(AB44="-","-",IF(I44=0,1000000,MIN(1000000,AB44^4/(I44^4/2))))	=> '-'
AD44	=IF(AC44="-","-",_xlfn.T.INV.2T(0.0455,AC44))	=> '-'
AE44	=IF(AB44="-","-",AB44*AD44)	=> '-'
AF44	{array} =IF($A44="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A44>=CMC!$B:$B)*($A44<=CMC!$C:$C),0)),"-"))	=> '-'
AG44	=IF(AE44="-","-",IF(AF44="-",ROUND(AE44,1-INT(LOG10(ABS(AE44)))),ROUND(MAX(AE44,AF44),1-INT(LOG10(ABS(MAX(AE44,AF44)))))))	=> '-'
A45	=IF(RawData!A55="","-",RawData!A55)	=> '-'
B45	=IF(RawData!B55="","-",RawData!B55)	=> '-'
C45	=IF(RelErr!D69="-","-",RelErr!D69)	=> '-'
D45	=IF(RelErr!G69="-","-",RelErr!G69)	=> '-'
E45	=IF(RelErr!J69="-","-",RelErr!J69)	=> '-'
F45	=IF(C45="-","-",AVERAGE(C45,D45,E45))	=> '-'
G45	=IF(C45="-","-",_xlfn.STDEV.S(C45,D45,E45))	=> '-'
H45	=IF(G45="-","-",SQRT(3))	=> '-'
I45	=IF(G45="-","-",G45/H45)	=> '-'
J45	=IF($A45="-","-",JobSetup!$B$27/$D$29*100)	=> '-'
K45	=IF($A45=0,"-",IF($A45="-","-",JobSetup!$B$27/$A45*100))	=> '-'
L45	=IF($A45="-","-",IF($A45=0,J45,SQRT(J45^2+K45^2)))	=> '-'
M45	=IF(L45="-","-",SQRT(3))	=> '-'
N45	=IF(L45="-","-",L45/M45)	=> '-'
O45	=IF($B45="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B45,RefStd!$A:$A,0)),"-"))	=> '-'
P45	=IF(O45="-","-",2)	=> '-'
Q45	=IF(O45="-","-",O45/P45)	=> '-'
R45	=IF($B45="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B45,RefStd!$A:$A,0)),"-"))	=> '-'
S45	=IF(R45="-","-",SQRT(3))	=> '-'
T45	=IF(R45="-","-",R45/S45)	=> '-'
U45	=IF($B45="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B45,RefStd!$A:$A,0)),"-"))	=> '-'
V45	=IF(U45="-","-",SQRT(3))	=> '-'
W45	=IF(U45="-","-",U45/V45)	=> '-'
X45	=IF($B45="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B45,RefStd!$A:$A,0)),"-"))	=> '-'
Y45	=IF(X45="-","-",SQRT(3))	=> '-'
Z45	=IF(X45="-","-",X45/Y45)	=> '-'
AA45	=IF(Q45="-","-",SQRT(Q45^2+T45^2+W45^2+Z45^2))	=> '-'
AB45	=IF(I45="-","-",SQRT(I45^2+N45^2+AA45^2))	=> '-'
AC45	=IF(AB45="-","-",IF(I45=0,1000000,MIN(1000000,AB45^4/(I45^4/2))))	=> '-'
AD45	=IF(AC45="-","-",_xlfn.T.INV.2T(0.0455,AC45))	=> '-'
AE45	=IF(AB45="-","-",AB45*AD45)	=> '-'
AF45	{array} =IF($A45="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A45>=CMC!$B:$B)*($A45<=CMC!$C:$C),0)),"-"))	=> '-'
AG45	=IF(AE45="-","-",IF(AF45="-",ROUND(AE45,1-INT(LOG10(ABS(AE45)))),ROUND(MAX(AE45,AF45),1-INT(LOG10(ABS(MAX(AE45,AF45)))))))	=> '-'
A46	=IF(RawData!A56="","-",RawData!A56)	=> '-'
B46	=IF(RawData!B56="","-",RawData!B56)	=> '-'
C46	=IF(RelErr!D70="-","-",RelErr!D70)	=> '-'
D46	=IF(RelErr!G70="-","-",RelErr!G70)	=> '-'
E46	=IF(RelErr!J70="-","-",RelErr!J70)	=> '-'
F46	=IF(C46="-","-",AVERAGE(C46,D46,E46))	=> '-'
G46	=IF(C46="-","-",_xlfn.STDEV.S(C46,D46,E46))	=> '-'
H46	=IF(G46="-","-",SQRT(3))	=> '-'
I46	=IF(G46="-","-",G46/H46)	=> '-'
J46	=IF($A46="-","-",JobSetup!$B$27/$D$29*100)	=> '-'
K46	=IF($A46=0,"-",IF($A46="-","-",JobSetup!$B$27/$A46*100))	=> '-'
L46	=IF($A46="-","-",IF($A46=0,J46,SQRT(J46^2+K46^2)))	=> '-'
M46	=IF(L46="-","-",SQRT(3))	=> '-'
N46	=IF(L46="-","-",L46/M46)	=> '-'
O46	=IF($B46="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B46,RefStd!$A:$A,0)),"-"))	=> '-'
P46	=IF(O46="-","-",2)	=> '-'
Q46	=IF(O46="-","-",O46/P46)	=> '-'
R46	=IF($B46="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B46,RefStd!$A:$A,0)),"-"))	=> '-'
S46	=IF(R46="-","-",SQRT(3))	=> '-'
T46	=IF(R46="-","-",R46/S46)	=> '-'
U46	=IF($B46="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B46,RefStd!$A:$A,0)),"-"))	=> '-'
V46	=IF(U46="-","-",SQRT(3))	=> '-'
W46	=IF(U46="-","-",U46/V46)	=> '-'
X46	=IF($B46="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B46,RefStd!$A:$A,0)),"-"))	=> '-'
Y46	=IF(X46="-","-",SQRT(3))	=> '-'
Z46	=IF(X46="-","-",X46/Y46)	=> '-'
AA46	=IF(Q46="-","-",SQRT(Q46^2+T46^2+W46^2+Z46^2))	=> '-'
AB46	=IF(I46="-","-",SQRT(I46^2+N46^2+AA46^2))	=> '-'
AC46	=IF(AB46="-","-",IF(I46=0,1000000,MIN(1000000,AB46^4/(I46^4/2))))	=> '-'
AD46	=IF(AC46="-","-",_xlfn.T.INV.2T(0.0455,AC46))	=> '-'
AE46	=IF(AB46="-","-",AB46*AD46)	=> '-'
AF46	{array} =IF($A46="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A46>=CMC!$B:$B)*($A46<=CMC!$C:$C),0)),"-"))	=> '-'
AG46	=IF(AE46="-","-",IF(AF46="-",ROUND(AE46,1-INT(LOG10(ABS(AE46)))),ROUND(MAX(AE46,AF46),1-INT(LOG10(ABS(MAX(AE46,AF46)))))))	=> '-'
A47	=IF(RawData!A57="","-",RawData!A57)	=> '-'
B47	=IF(RawData!B57="","-",RawData!B57)	=> '-'
C47	=IF(RelErr!D71="-","-",RelErr!D71)	=> '-'
D47	=IF(RelErr!G71="-","-",RelErr!G71)	=> '-'
E47	=IF(RelErr!J71="-","-",RelErr!J71)	=> '-'
F47	=IF(C47="-","-",AVERAGE(C47,D47,E47))	=> '-'
G47	=IF(C47="-","-",_xlfn.STDEV.S(C47,D47,E47))	=> '-'
H47	=IF(G47="-","-",SQRT(3))	=> '-'
I47	=IF(G47="-","-",G47/H47)	=> '-'
J47	=IF($A47="-","-",JobSetup!$B$27/$D$29*100)	=> '-'
K47	=IF($A47=0,"-",IF($A47="-","-",JobSetup!$B$27/$A47*100))	=> '-'
L47	=IF($A47="-","-",IF($A47=0,J47,SQRT(J47^2+K47^2)))	=> '-'
M47	=IF(L47="-","-",SQRT(3))	=> '-'
N47	=IF(L47="-","-",L47/M47)	=> '-'
O47	=IF($B47="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B47,RefStd!$A:$A,0)),"-"))	=> '-'
P47	=IF(O47="-","-",2)	=> '-'
Q47	=IF(O47="-","-",O47/P47)	=> '-'
R47	=IF($B47="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B47,RefStd!$A:$A,0)),"-"))	=> '-'
S47	=IF(R47="-","-",SQRT(3))	=> '-'
T47	=IF(R47="-","-",R47/S47)	=> '-'
U47	=IF($B47="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B47,RefStd!$A:$A,0)),"-"))	=> '-'
V47	=IF(U47="-","-",SQRT(3))	=> '-'
W47	=IF(U47="-","-",U47/V47)	=> '-'
X47	=IF($B47="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B47,RefStd!$A:$A,0)),"-"))	=> '-'
Y47	=IF(X47="-","-",SQRT(3))	=> '-'
Z47	=IF(X47="-","-",X47/Y47)	=> '-'
AA47	=IF(Q47="-","-",SQRT(Q47^2+T47^2+W47^2+Z47^2))	=> '-'
AB47	=IF(I47="-","-",SQRT(I47^2+N47^2+AA47^2))	=> '-'
AC47	=IF(AB47="-","-",IF(I47=0,1000000,MIN(1000000,AB47^4/(I47^4/2))))	=> '-'
AD47	=IF(AC47="-","-",_xlfn.T.INV.2T(0.0455,AC47))	=> '-'
AE47	=IF(AB47="-","-",AB47*AD47)	=> '-'
AF47	{array} =IF($A47="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A47>=CMC!$B:$B)*($A47<=CMC!$C:$C),0)),"-"))	=> '-'
AG47	=IF(AE47="-","-",IF(AF47="-",ROUND(AE47,1-INT(LOG10(ABS(AE47)))),ROUND(MAX(AE47,AF47),1-INT(LOG10(ABS(MAX(AE47,AF47)))))))	=> '-'
A48	=IF(RawData!A58="","-",RawData!A58)	=> '-'
B48	=IF(RawData!B58="","-",RawData!B58)	=> '-'
C48	=IF(RelErr!D72="-","-",RelErr!D72)	=> '-'
D48	=IF(RelErr!G72="-","-",RelErr!G72)	=> '-'
E48	=IF(RelErr!J72="-","-",RelErr!J72)	=> '-'
F48	=IF(C48="-","-",AVERAGE(C48,D48,E48))	=> '-'
G48	=IF(C48="-","-",_xlfn.STDEV.S(C48,D48,E48))	=> '-'
H48	=IF(G48="-","-",SQRT(3))	=> '-'
I48	=IF(G48="-","-",G48/H48)	=> '-'
J48	=IF($A48="-","-",JobSetup!$B$27/$D$29*100)	=> '-'
K48	=IF($A48=0,"-",IF($A48="-","-",JobSetup!$B$27/$A48*100))	=> '-'
L48	=IF($A48="-","-",IF($A48=0,J48,SQRT(J48^2+K48^2)))	=> '-'
M48	=IF(L48="-","-",SQRT(3))	=> '-'
N48	=IF(L48="-","-",L48/M48)	=> '-'
O48	=IF($B48="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B48,RefStd!$A:$A,0)),"-"))	=> '-'
P48	=IF(O48="-","-",2)	=> '-'
Q48	=IF(O48="-","-",O48/P48)	=> '-'
R48	=IF($B48="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B48,RefStd!$A:$A,0)),"-"))	=> '-'
S48	=IF(R48="-","-",SQRT(3))	=> '-'
T48	=IF(R48="-","-",R48/S48)	=> '-'
U48	=IF($B48="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B48,RefStd!$A:$A,0)),"-"))	=> '-'
V48	=IF(U48="-","-",SQRT(3))	=> '-'
W48	=IF(U48="-","-",U48/V48)	=> '-'
X48	=IF($B48="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B48,RefStd!$A:$A,0)),"-"))	=> '-'
Y48	=IF(X48="-","-",SQRT(3))	=> '-'
Z48	=IF(X48="-","-",X48/Y48)	=> '-'
AA48	=IF(Q48="-","-",SQRT(Q48^2+T48^2+W48^2+Z48^2))	=> '-'
AB48	=IF(I48="-","-",SQRT(I48^2+N48^2+AA48^2))	=> '-'
AC48	=IF(AB48="-","-",IF(I48=0,1000000,MIN(1000000,AB48^4/(I48^4/2))))	=> '-'
AD48	=IF(AC48="-","-",_xlfn.T.INV.2T(0.0455,AC48))	=> '-'
AE48	=IF(AB48="-","-",AB48*AD48)	=> '-'
AF48	{array} =IF($A48="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A48>=CMC!$B:$B)*($A48<=CMC!$C:$C),0)),"-"))	=> '-'
AG48	=IF(AE48="-","-",IF(AF48="-",ROUND(AE48,1-INT(LOG10(ABS(AE48)))),ROUND(MAX(AE48,AF48),1-INT(LOG10(ABS(MAX(AE48,AF48)))))))	=> '-'
A49	=IF(RawData!A59="","-",RawData!A59)	=> '-'
B49	=IF(RawData!B59="","-",RawData!B59)	=> '-'
C49	=IF(RelErr!D73="-","-",RelErr!D73)	=> '-'
D49	=IF(RelErr!G73="-","-",RelErr!G73)	=> '-'
E49	=IF(RelErr!J73="-","-",RelErr!J73)	=> '-'
F49	=IF(C49="-","-",AVERAGE(C49,D49,E49))	=> '-'
G49	=IF(C49="-","-",_xlfn.STDEV.S(C49,D49,E49))	=> '-'
H49	=IF(G49="-","-",SQRT(3))	=> '-'
I49	=IF(G49="-","-",G49/H49)	=> '-'
J49	=IF($A49="-","-",JobSetup!$B$27/$D$29*100)	=> '-'
K49	=IF($A49=0,"-",IF($A49="-","-",JobSetup!$B$27/$A49*100))	=> '-'
L49	=IF($A49="-","-",IF($A49=0,J49,SQRT(J49^2+K49^2)))	=> '-'
M49	=IF(L49="-","-",SQRT(3))	=> '-'
N49	=IF(L49="-","-",L49/M49)	=> '-'
O49	=IF($B49="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B49,RefStd!$A:$A,0)),"-"))	=> '-'
P49	=IF(O49="-","-",2)	=> '-'
Q49	=IF(O49="-","-",O49/P49)	=> '-'
R49	=IF($B49="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B49,RefStd!$A:$A,0)),"-"))	=> '-'
S49	=IF(R49="-","-",SQRT(3))	=> '-'
T49	=IF(R49="-","-",R49/S49)	=> '-'
U49	=IF($B49="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B49,RefStd!$A:$A,0)),"-"))	=> '-'
V49	=IF(U49="-","-",SQRT(3))	=> '-'
W49	=IF(U49="-","-",U49/V49)	=> '-'
X49	=IF($B49="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B49,RefStd!$A:$A,0)),"-"))	=> '-'
Y49	=IF(X49="-","-",SQRT(3))	=> '-'
Z49	=IF(X49="-","-",X49/Y49)	=> '-'
AA49	=IF(Q49="-","-",SQRT(Q49^2+T49^2+W49^2+Z49^2))	=> '-'
AB49	=IF(I49="-","-",SQRT(I49^2+N49^2+AA49^2))	=> '-'
AC49	=IF(AB49="-","-",IF(I49=0,1000000,MIN(1000000,AB49^4/(I49^4/2))))	=> '-'
AD49	=IF(AC49="-","-",_xlfn.T.INV.2T(0.0455,AC49))	=> '-'
AE49	=IF(AB49="-","-",AB49*AD49)	=> '-'
AF49	{array} =IF($A49="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A49>=CMC!$B:$B)*($A49<=CMC!$C:$C),0)),"-"))	=> '-'
AG49	=IF(AE49="-","-",IF(AF49="-",ROUND(AE49,1-INT(LOG10(ABS(AE49)))),ROUND(MAX(AE49,AF49),1-INT(LOG10(ABS(MAX(AE49,AF49)))))))	=> '-'
A50	=IF(RawData!A60="","-",RawData!A60)	=> '-'
B50	=IF(RawData!B60="","-",RawData!B60)	=> '-'
C50	=IF(RelErr!D74="-","-",RelErr!D74)	=> '-'
D50	=IF(RelErr!G74="-","-",RelErr!G74)	=> '-'
E50	=IF(RelErr!J74="-","-",RelErr!J74)	=> '-'
F50	=IF(C50="-","-",AVERAGE(C50,D50,E50))	=> '-'
G50	=IF(C50="-","-",_xlfn.STDEV.S(C50,D50,E50))	=> '-'
H50	=IF(G50="-","-",SQRT(3))	=> '-'
I50	=IF(G50="-","-",G50/H50)	=> '-'
J50	=IF($A50="-","-",JobSetup!$B$27/$D$29*100)	=> '-'
K50	=IF($A50=0,"-",IF($A50="-","-",JobSetup!$B$27/$A50*100))	=> '-'
L50	=IF($A50="-","-",IF($A50=0,J50,SQRT(J50^2+K50^2)))	=> '-'
M50	=IF(L50="-","-",SQRT(3))	=> '-'
N50	=IF(L50="-","-",L50/M50)	=> '-'
O50	=IF($B50="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B50,RefStd!$A:$A,0)),"-"))	=> '-'
P50	=IF(O50="-","-",2)	=> '-'
Q50	=IF(O50="-","-",O50/P50)	=> '-'
R50	=IF($B50="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B50,RefStd!$A:$A,0)),"-"))	=> '-'
S50	=IF(R50="-","-",SQRT(3))	=> '-'
T50	=IF(R50="-","-",R50/S50)	=> '-'
U50	=IF($B50="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B50,RefStd!$A:$A,0)),"-"))	=> '-'
V50	=IF(U50="-","-",SQRT(3))	=> '-'
W50	=IF(U50="-","-",U50/V50)	=> '-'
X50	=IF($B50="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B50,RefStd!$A:$A,0)),"-"))	=> '-'
Y50	=IF(X50="-","-",SQRT(3))	=> '-'
Z50	=IF(X50="-","-",X50/Y50)	=> '-'
AA50	=IF(Q50="-","-",SQRT(Q50^2+T50^2+W50^2+Z50^2))	=> '-'
AB50	=IF(I50="-","-",SQRT(I50^2+N50^2+AA50^2))	=> '-'
AC50	=IF(AB50="-","-",IF(I50=0,1000000,MIN(1000000,AB50^4/(I50^4/2))))	=> '-'
AD50	=IF(AC50="-","-",_xlfn.T.INV.2T(0.0455,AC50))	=> '-'
AE50	=IF(AB50="-","-",AB50*AD50)	=> '-'
AF50	{array} =IF($A50="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A50>=CMC!$B:$B)*($A50<=CMC!$C:$C),0)),"-"))	=> '-'
AG50	=IF(AE50="-","-",IF(AF50="-",ROUND(AE50,1-INT(LOG10(ABS(AE50)))),ROUND(MAX(AE50,AF50),1-INT(LOG10(ABS(MAX(AE50,AF50)))))))	=> '-'
A51	=IF(RawData!A61="","-",RawData!A61)	=> '-'
B51	=IF(RawData!B61="","-",RawData!B61)	=> '-'
C51	=IF(RelErr!D75="-","-",RelErr!D75)	=> '-'
D51	=IF(RelErr!G75="-","-",RelErr!G75)	=> '-'
E51	=IF(RelErr!J75="-","-",RelErr!J75)	=> '-'
F51	=IF(C51="-","-",AVERAGE(C51,D51,E51))	=> '-'
G51	=IF(C51="-","-",_xlfn.STDEV.S(C51,D51,E51))	=> '-'
H51	=IF(G51="-","-",SQRT(3))	=> '-'
I51	=IF(G51="-","-",G51/H51)	=> '-'
J51	=IF($A51="-","-",JobSetup!$B$27/$D$29*100)	=> '-'
K51	=IF($A51=0,"-",IF($A51="-","-",JobSetup!$B$27/$A51*100))	=> '-'
L51	=IF($A51="-","-",IF($A51=0,J51,SQRT(J51^2+K51^2)))	=> '-'
M51	=IF(L51="-","-",SQRT(3))	=> '-'
N51	=IF(L51="-","-",L51/M51)	=> '-'
O51	=IF($B51="-","-",IFERROR(INDEX(RefStd!$W:$W,MATCH($B51,RefStd!$A:$A,0)),"-"))	=> '-'
P51	=IF(O51="-","-",2)	=> '-'
Q51	=IF(O51="-","-",O51/P51)	=> '-'
R51	=IF($B51="-","-",IFERROR($I$29*INDEX(RefStd!$T:$T,MATCH($B51,RefStd!$A:$A,0)),"-"))	=> '-'
S51	=IF(R51="-","-",SQRT(3))	=> '-'
T51	=IF(R51="-","-",R51/S51)	=> '-'
U51	=IF($B51="-","-",IFERROR(INDEX(RefStd!$U:$U,MATCH($B51,RefStd!$A:$A,0)),"-"))	=> '-'
V51	=IF(U51="-","-",SQRT(3))	=> '-'
W51	=IF(U51="-","-",U51/V51)	=> '-'
X51	=IF($B51="-","-",IFERROR(INDEX(RefStd!$V:$V,MATCH($B51,RefStd!$A:$A,0)),"-"))	=> '-'
Y51	=IF(X51="-","-",SQRT(3))	=> '-'
Z51	=IF(X51="-","-",X51/Y51)	=> '-'
AA51	=IF(Q51="-","-",SQRT(Q51^2+T51^2+W51^2+Z51^2))	=> '-'
AB51	=IF(I51="-","-",SQRT(I51^2+N51^2+AA51^2))	=> '-'
AC51	=IF(AB51="-","-",IF(I51=0,1000000,MIN(1000000,AB51^4/(I51^4/2))))	=> '-'
AD51	=IF(AC51="-","-",_xlfn.T.INV.2T(0.0455,AC51))	=> '-'
AE51	=IF(AB51="-","-",AB51*AD51)	=> '-'
AF51	{array} =IF($A51="-","-",IFERROR(INDEX(CMC!$D:$D,MATCH(1,(CMC!$A:$A="Compression")*($A51>=CMC!$B:$B)*($A51<=CMC!$C:$C),0)),"-"))	=> '-'
AG51	=IF(AE51="-","-",IF(AF51="-",ROUND(AE51,1-INT(LOG10(ABS(AE51)))),ROUND(MAX(AE51,AF51),1-INT(LOG10(ABS(MAX(AE51,AF51)))))))	=> '-'
```

## Sheet: รายงาน V&V (A1:AH397, hidden)
```
A1	'รายงานการทวนสอบและการตรวจสอบความใช้ได้ของวิธี (VERIFICATION & VALIDATION REPORT)'
A2	'การสอบเทียบระบบวัดแรงของเครื่องทดสอบแรงแบบแกนเดียว — ISO 7500-1:2018'
A4	'เลขที่ใบรับงาน'
F4	=IF(JobID="","-",JobID)	=> 'SCS-CAL-26040'
A5	'เครื่องที่รับสอบเทียบ / รุ่น / หมายเลขเครื่อง'
F5	=IF(UUC="","-",UUC)&"  /  "&IF(Model="","-",Model)&"  /  "&IF(SerialNumber="","-",SerialNumber)	=> 'Universal Testing Machine  /  Z050  /  DO748487'
A6	'วันที่สอบเทียบ'
F6	=IF(CalDate="","-",TEXT(CalDate,"d mmmm yyyy"))	=> '11 September 2026'
A7	'จุดสอบเทียบที่ทวนสอบ'
F7	=""&COUNT(RawData!$A$16:$A$35)&" จุดต่อทิศทาง ("&TEXT(MIN(RawData!$A$17:$A$35),"#,##0")&" N ถึง "&TEXT(MAX(RawData!$A$16:$A$35),"#,##0")&" N), 2 ทิศทาง, ทิศทางละ 3 ชุดการวัด"	=> '10 จุดต่อทิศทาง (2 N ถึง 50 N), 2 ทิศทาง, ทิศทางละ 3 ชุดการวัด'
A8	'วันที่ออกรายงาน'
F8	'23 กันยายน 2569'
A10	'1.  วัตถุประสงค์และขอบเขต'
A11	'วัตถุประสงค์'
F11	'รายงานนี้จัดทำขึ้นเพื่อทวนสอบ (Verification) ว่าการคำนวณทุกรายการที่สร้างขึ้นในไฟล์งานนี้ ให้ผลตรงกันกับสมการที่ ISO 7500-1:2018 และ  กำหนดไว้ และตรวจสอบความใช้ได้ (Validation) ว่าสมการที่สร้างขึ้นนั้นให้ค่าตัวเลขที่ถูกต้อง การทวนสอบใช้วิธีตรวจสูตรในเซลล์ ส่วนการตรวจสอบความใช้ได้จะใช้วิธีคำนวณซ้ำอย่างเป็นอิสระจากเซลล์ต้นทาง แล้วเทียบกับค่าที่ไฟล์งานคำนวณได้เอง'
A12	'ขอบเขต'
F12	"ครอบคลุมชีท 'RawData' (ข้อมูลดิบและการแปลงหน่วย) ชีท 'RelErr' (relative indication error และการประเมิน class ของเครื่องมือ) และชีท 'UncBudget' (ตารางการประมาณ uncertainty จนถึงค่า expanded uncertainty ที่รายงาน)"
A13	'วิธีการ'
F13	'แต่ละข้อด้านล่างระบุข้อกำหนด วิธีการที่นำมาใช้ และตัวอย่างการคำนวณที่ผูกด้วยสูตรเข้ากับเซลล์จริง เพื่อให้มั่นใจในความสอดคล้องกับค่าจริงในชีท ตัวอย่างการคำนวณเลือกจุดสอบเทียบจุดแรก จุดกลาง และจุดสุดท้ายของแต่ละทิศทาง เพื่อแสดงว่าการคำนวณถูกต้องทั้งที่ขอบเขตพิสัยและช่วงกลาง แต่ละข้อมีการสรุปผล ผ่าน/ไม่ผ่าน ซึ่งคำนวณค่าด้วยวิธีที่ต่างจากเซลล์ต้นทางแล้วเปรียบเทียบกัน หากค่าต่างกันเกิน 1E-9 จะถือว่าไม่ผ่าน \n\nหมายเหตุ: เลือกเกณฑ์ 1E-9 เพราะแคบกว่าความละเอียดที่รายงานจริง(รายงานค่าทศนิยม 3-5 ตำแหน่ง หรือประมาณ 1E-5) จึงทำให้ผลการตรวจสอบมั่นใจได้ว่าไม่เกิดข้อผิดพลาดของสูตรที่มีผลต่อค่าที่รายงาน ทั้งนี่ช่วงค่าก็กว้างพอที่จะไม่ตีค่าความเพี้ยนเล็กน้อยจากการปัดเศษทศนิยมของคอมพิวเตอร์ (floating-point) ซึ่งมักสะสมอยู่ในช่วง 1E-12 ถึง 1E-10 เมื่อมีการคำนวณต่อเนื่องหลายขั้น ว่าเป็นข้อผิดพลาดจริง'
A15	'2.  ข้อมูลดิบและการแปลงหน่วย'
A16	'ข้อ / รายการ'
F16	'ข้อกำหนดและการนำมาใช้'
R16	'ตัวอย่างการคำนวณ — ทิศทางที่ 1 และที่ 2'
AC16	'ผลตรวจ'
A17	'2.1  ค่าแรงอ้างอิงจากสัญญาณของ Standard Load Cell\n(ISO 7500-1 ข้อ 6.4.4; ISO 376)'
F17	'ข้อกำหนด: ค่าแรงอ้างอิง F ที่แสดงจากเครื่องมือวัดแรงมาตรฐาน ต้องคำนวณจากสมการความสัมพันธ์ที่สอบเทียบไว้ตามใบรับรองการสอบเทียบ Stnadard Load Cell ด้วยวิธี ISO 376\n\nการนำมาใช้: คอลัมน์ E, H, K และ N ของชีท RawData คำนวณพหุนามกำลังสามที่เก็บไว้ในชีท RefStd (Constant, Coeff x^1..x^3) กับสัญญาณที่บันทึกไว้หน่วย mV/V แล้วแปลงหน่วยผลลัพธ์เป็นหน่วยที่ใช้บันทึกด้วยตารางตัวคูญใน RawData!P:Q การเลือกชุดสัมประสิทธิ์ทำโดยจับคู่ชื่อมาตรฐานในคอลัมน์ B กับคอลัมน์ A ของ RefStd ดังนั้นหากเปลี่ยนมาตรฐานที่ใช้ในแถวใด ระบบจะเลือกสัมประสิทธิ์ชุดที่ถูกต้องให้เอง'
R17	=IFERROR("ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"จุดที่ 1 — "&TEXT(RawData!$A$17,"#,##0")&" N ("&RawData!$B$17&")"&CHAR(10)&"F = ["&TEXT(INDEX(RefStd!$O:$O,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1,"0.00000")&"·x + "&TEXT(INDEX(RefStd!$P:$P,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1,"0.00000")&"·x² + "&TEXT(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1,"0.00000")&"·x³] × 1000"&CHAR(10)&"  ชุด 1: x = "&TEXT(RawData!$D$17,"0.00000")&" mV/V → F = "&TEXT(RawData!$E$17,"0.00000")&" N"&CHAR(10)&"  ชุด 2: x = "&TEXT(RawData!$G$17,"0.00000")&" mV/V → F = "&TEXT(RawData!$H$17,"0.00000")&" N"&CHAR(10)&"  ชุด 3: x = "&TEXT(RawData!$J$17,"0.00000")&" mV/V → F = "&TEXT(RawData!$K$17,"0.00000")&" N"&CHAR(10)&"จุดที่ 10 (กลาง) — "&TEXT(RawData!$A$26,"#,##0")&" N ("&RawData!$B$26&")"&CHAR(10)&"F = ["&TEXT(INDEX(RefStd!$O:$O,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1,"0.00000")&"·x + "&TEXT(INDEX(RefStd!$P:$P,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1,"0.00000")&"·x² + "&TEXT(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1,"0.00000")&"·x³] × 1000"&CHAR(10)&"  ชุด 1: x = "&TEXT(RawData!$D$26,"0.00000")&" mV/V → F = "&TEXT(RawData!$E$26,"0.00000")&" N"&CHAR(10)&"  ชุด 2: x = "&TEXT(RawData!$G$26,"0.00000")&" mV/V → F = "&TEXT(RawData!$H$26,"0.00000")&" N"&CHAR(10)&"  ชุด 3: x = "&TEXT(RawData!$J$26,"0.00000")&" mV/V → F = "&TEXT(RawData!$K$26,"0.00000")&" N"&CHAR(10)&"จุดที่ 19 (สุดท้าย) — "&TEXT(RawData!$A$35,"#,##0")&" N ("&RawData!$B$35&")"&CHAR(10)&"F = ["&TEXT(INDEX(RefStd!$O:$O,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1,"0.00000")&"·x + "&TEXT(INDEX(RefStd!$P:$P,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1,"0.00000")&"·x² + "&TEXT(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1,"0.00000")&"·x³] × 1000"&CHAR(10)&"  ชุด 1: x = "&TEXT(RawData!$D$35,"0.00000")&" mV/V → F = "&TEXT(RawData!$E$35,"0.00000")&" N"&CHAR(10)&"  ชุด 2: x = "&TEXT(RawData!$G$35,"0.00000")&" mV/V → F = "&TEXT(RawData!$H$35,"0.00000")&" N"&CHAR(10)&"  ชุด 3: x = "&TEXT(RawData!$J$35,"0.00000")&" mV/V → F = "&TEXT(RawData!$K$35,"0.00000")&" N"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"จุดที่ 1 — "&TEXT(RawData!$A$43,"#,##0")&" N ("&RawData!$B$43&")"&CHAR(10)&"F = ["&TEXT(INDEX(RefStd!$O:$O,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1,"0.00000")&"·x + "&TEXT(INDEX(RefStd!$P:$P,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1,"0.00000")&"·x² + "&TEXT(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1,"0.00000")&"·x³] × 1000"&CHAR(10)&"  ชุด 1: x = "&TEXT(RawData!$D$43,"0.00000")&" mV/V → F = "&TEXT(RawData!$E$43,"0.00000")&" N"&CHAR(10)&"  ชุด 2: x = "&TEXT(RawData!$G$43,"0.00000")&" mV/V → F = "&TEXT(RawData!$H$43,"0.00000")&" N"&CHAR(10)&"  ชุด 3: x = "&TEXT(RawData!$J$43,"0.00000")&" mV/V → F = "&TEXT(RawData!$K$43,"0.00000")&" N"&CHAR(10)&"จุดที่ 10 (กลาง) — "&TEXT(RawData!$A$52,"#,##0")&" N ("&RawData!$B$52&")"&CHAR(10)&"F = ["&TEXT(INDEX(RefStd!$O:$O,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1,"0.00000")&"·x + "&TEXT(INDEX(RefStd!$P:$P,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1,"0.00000")&"·x² + "&TEXT(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1,"0.00000")&"·x³] × 1000"&CHAR(10)&"  ชุด 1: x = "&TEXT(RawData!$D$52,"0.00000")&" mV/V → F = "&TEXT(RawData!$E$52,"0.00000")&" N"&CHAR(10)&"  ชุด 2: x = "&TEXT(RawData!$G$52,"0.00000")&" mV/V → F = "&TEXT(RawData!$H$52,"0.00000")&" N"&CHAR(10)&"  ชุด 3: x = "&TEXT(RawData!$J$52,"0.00000")&" mV/V → F = "&TEXT(RawData!$K$52,"0.00000")&" N"&CHAR(10)&"จุดที่ 19 (สุดท้าย) — "&TEXT(RawData!$A$61,"#,##0")&" N ("&RawData!$B$61&")"&CHAR(10)&"F = ["&TEXT(INDEX(RefStd!$O:$O,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1,"0.00000")&"·x + "&TEXT(INDEX(RefStd!$P:$P,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1,"0.00000")&"·x² + "&TEXT(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1,"0.00000")&"·x³] × 1000"&CHAR(10)&"  ชุด 1: x = "&TEXT(RawData!$D$61,"0.00000")&" mV/V → F = "&TEXT(RawData!$E$61,"0.00000")&" N"&CHAR(10)&"  ชุด 2: x = "&TEXT(RawData!$G$61,"0.00000")&" mV/V → F = "&TEXT(RawData!$H$61,"0.00000")&" N"&CHAR(10)&"  ชุด 3: x = "&TEXT(RawData!$J$61,"0.00000")&" mV/V → F = "&TEXT(RawData!$K$61,"0.00000")&" N","ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
AC17	=IFERROR(IF(AND(ABS(RawData!$E$17-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)*RawData!$D$17+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)*RawData!$D$17^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)*RawData!$D$17^3)*1000)<0.000001,ABS(RawData!$H$17-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)*RawData!$G$17+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)*RawData!$G$17^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)*RawData!$G$17^3)*1000)<0.000001,ABS(RawData!$K$17-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)*RawData!$J$17+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)*RawData!$J$17^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$17,RefStd!$A:$A,0))*1)*RawData!$J$17^3)*1000)<0.000001,ABS(RawData!$E$26-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)*RawData!$D$26+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)*RawData!$D$26^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)*RawData!$D$26^3)*1000)<0.000001,ABS(RawData!$H$26-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)*RawData!$G$26+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)*RawData!$G$26^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)*RawData!$G$26^3)*1000)<0.000001,ABS(RawData!$K$26-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)*RawData!$J$26+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)*RawData!$J$26^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$26,RefStd!$A:$A,0))*1)*RawData!$J$26^3)*1000)<0.000001,ABS(RawData!$E$35-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)*RawData!$D$35+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)*RawData!$D$35^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)*RawData!$D$35^3)*1000)<0.000001,ABS(RawData!$H$35-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)*RawData!$G$35+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)*RawData!$G$35^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)*RawData!$G$35^3)*1000)<0.000001,ABS(RawData!$K$35-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)*RawData!$J$35+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)*RawData!$J$35^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$35,RefStd!$A:$A,0))*1)*RawData!$J$35^3)*1000)<0.000001,ABS(RawData!$E$43-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)*RawData!$D$43+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)*RawData!$D$43^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)*RawData!$D$43^3)*1000)<0.000001,ABS(RawData!$H$43-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)*RawData!$G$43+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)*RawData!$G$43^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)*RawData!$G$43^3)*1000)<0.000001,ABS(RawData!$K$43-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)*RawData!$J$43+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)*RawData!$J$43^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$43,RefStd!$A:$A,0))*1)*RawData!$J$43^3)*1000)<0.000001,ABS(RawData!$E$52-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)*RawData!$D$52+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)*RawData!$D$52^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)*RawData!$D$52^3)*1000)<0.000001,ABS(RawData!$H$52-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)*RawData!$G$52+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)*RawData!$G$52^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)*RawData!$G$52^3)*1000)<0.000001,ABS(RawData!$K$52-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)*RawData!$J$52+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)*RawData!$J$52^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$52,RefStd!$A:$A,0))*1)*RawData!$J$52^3)*1000)<0.000001,ABS(RawData!$E$61-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)*RawData!$D$61+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)*RawData!$D$61^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)*RawData!$D$61^3)*1000)<0.000001,ABS(RawData!$H$61-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)*RawData!$G$61+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)*RawData!$G$61^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)*RawData!$G$61^3)*1000)<0.000001,ABS(RawData!$K$61-((INDEX(RefStd!$N:$N,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)+(INDEX(RefStd!$O:$O,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)*RawData!$J$61+(INDEX(RefStd!$P:$P,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)*RawData!$J$61^2+(INDEX(RefStd!$Q:$Q,MATCH(RawData!$B$61,RefStd!$A:$A,0))*1)*RawData!$J$61^3)*1000)<0.000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A19	"3.  Relative Indication Error และการกำหนด Class  (ชีท 'RelErr')"
A20	'ข้อ / รายการ'
F20	'ข้อกำหนดและการนำมาใช้'
R20	'ตัวอย่างการคำนวณ — ทิศทางที่ 1 และที่ 2'
AC20	'ผลตรวจ'
A21	'3.1  Relative Indication Error, q\n(ISO 7500-1 ข้อ 6.5.1)'
F21	'ข้อกำหนด: ทุกจุดแรงต้องคำนวณ relative indication error ตามสมการ q = (Fi − F) / F × 100 โดย Fi คือค่าแรงที่เครื่องทดสอบแสดง และ F คือค่าแรงอ้างอิงจากเครื่องมือวัดแรงมาตรฐาน\n\nการนำมาใช้: คอลัมน์ D, G และ J ของชีท RelErr คำนวณตามชุดการวัดที่ 1, 2 และ 3 ตามลำดับ โดยรับค่า Fi จากคอลัมน์ B / E / H (เชื่อมกับ RawData C / F / I) และค่า F จากคอลัมน์ C / F / I (เชื่อมกับ RawData E / H / K) จุดศูนย์คืนค่า "-" เนื่องจาก F = 0 ทำให้ผลหารไม่นิยาม'
R21	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"ที่ "&TEXT(RelErr!$A$25,"#,##0")&" N: q1 = ("&TEXT(RelErr!$B$25,"0.00000")&" − "&TEXT(RelErr!$C$25,"0.00000")&")/"&TEXT(RelErr!$C$25,"0.00000")&"×100="&TEXT(RelErr!$D$25,"0.000")&"%, q2="&TEXT(RelErr!$G$25,"0.000")&"%, q3="&TEXT(RelErr!$J$25,"0.000")&"%"&CHAR(10)&"ที่ "&TEXT(RelErr!$A$34,"#,##0")&" N: q1="&TEXT(RelErr!$D$34,"0.000")&"%, q2="&TEXT(RelErr!$G$34,"0.000")&"%, q3="&TEXT(RelErr!$J$34,"0.000")&"%"&CHAR(10)&"ที่ "&TEXT(RelErr!$A$43,"#,##0")&" N: q1="&TEXT(RelErr!$D$43,"0.000")&"%, q2="&TEXT(RelErr!$G$43,"0.000")&"%, q3="&TEXT(RelErr!$J$43,"0.000")&"%"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"ที่ "&TEXT(RelErr!$A$57,"#,##0")&" N: q1 = ("&TEXT(RelErr!$B$57,"0.00000")&" − "&TEXT(RelErr!$C$57,"0.00000")&")/"&TEXT(RelErr!$C$57,"0.00000")&"×100="&TEXT(RelErr!$D$57,"0.000")&"%, q2="&TEXT(RelErr!$G$57,"0.000")&"%, q3="&TEXT(RelErr!$J$57,"0.000")&"%"&CHAR(10)&"ที่ "&TEXT(RelErr!$A$66,"#,##0")&" N: q1="&TEXT(RelErr!$D$66,"0.000")&"%, q2="&TEXT(RelErr!$G$66,"0.000")&"%, q3="&TEXT(RelErr!$J$66,"0.000")&"%"&CHAR(10)&"ที่ "&TEXT(RelErr!$A$75,"#,##0")&" N: q1="&TEXT(RelErr!$D$75,"0.000")&"%, q2="&TEXT(RelErr!$G$75,"0.000")&"%, q3="&TEXT(RelErr!$J$75,"0.000")&"%"	=> 'ทิศทางที่ 1 (แรงดึง):\nที่ 2 N: q1 = (2.00000 − 1.99962)/1.99962×100=0.019%, q2=-0.001%, q3=-0.021%\nที่ - N: q1=-%, q2=-%, q3=-%\nที่ - N: q1=-%, q2=-%, q3=-%\n\nทิศทางที่ 2 (แรงกด):\nที่ 2 N: q1 = (2.00000 − 1.99956)/1.99956×100=0.022%, q2=0.002%, q3=-0.018%\nที่ - N: q1=-%, q2=-%, q3=-%\nที่ - N: q1=-%, q2=-%, q3=-%'
AC21	=IFERROR(IF(AND(ABS(RelErr!$D$25-(RelErr!$B$25-RelErr!$C$25)/RelErr!$C$25*100)<0.000000001,ABS(RelErr!$G$25-(RelErr!$E$25-RelErr!$F$25)/RelErr!$F$25*100)<0.000000001,ABS(RelErr!$J$25-(RelErr!$H$25-RelErr!$I$25)/RelErr!$I$25*100)<0.000000001,ABS(RelErr!$D$34-(RelErr!$B$34-RelErr!$C$34)/RelErr!$C$34*100)<0.000000001,ABS(RelErr!$G$34-(RelErr!$E$34-RelErr!$F$34)/RelErr!$F$34*100)<0.000000001,ABS(RelErr!$J$34-(RelErr!$H$34-RelErr!$I$34)/RelErr!$I$34*100)<0.000000001,ABS(RelErr!$D$43-(RelErr!$B$43-RelErr!$C$43)/RelErr!$C$43*100)<0.000000001,ABS(RelErr!$G$43-(RelErr!$E$43-RelErr!$F$43)/RelErr!$F$43*100)<0.000000001,ABS(RelErr!$J$43-(RelErr!$H$43-RelErr!$I$43)/RelErr!$I$43*100)<0.000000001,ABS(RelErr!$D$57-(RelErr!$B$57-RelErr!$C$57)/RelErr!$C$57*100)<0.000000001,ABS(RelErr!$G$57-(RelErr!$E$57-RelErr!$F$57)/RelErr!$F$57*100)<0.000000001,ABS(RelErr!$J$57-(RelErr!$H$57-RelErr!$I$57)/RelErr!$I$57*100)<0.000000001,ABS(RelErr!$D$66-(RelErr!$B$66-RelErr!$C$66)/RelErr!$C$66*100)<0.000000001,ABS(RelErr!$G$66-(RelErr!$E$66-RelErr!$F$66)/RelErr!$F$66*100)<0.000000001,ABS(RelErr!$J$66-(RelErr!$H$66-RelErr!$I$66)/RelErr!$I$66*100)<0.000000001,ABS(RelErr!$D$75-(RelErr!$B$75-RelErr!$C$75)/RelErr!$C$75*100)<0.000000001,ABS(RelErr!$G$75-(RelErr!$E$75-RelErr!$F$75)/RelErr!$F$75*100)<0.000000001,ABS(RelErr!$J$75-(RelErr!$H$75-RelErr!$I$75)/RelErr!$I$75*100)<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A22	'3.2  Mean Relative Indication Error, q̄\n(ISO 7500-1 ข้อ 6.5.1)'
F22	'ข้อกำหนด: mean relative indication error (q̄) ณ แต่ละค่าแรง คือค่าเฉลี่ยเลขคณิตศาสตร์จากค่าที่ได้จากชุดการวัดทั้งสามชุด\n\nการนำมาใช้: คอลัมน์ K ของชีท RelErr = AVERAGE(q1, q2, q3) โดยมีการป้องกันไว้ หากชุดใดไม่เป็นตัวเลขจะคืนค่า "-"'
R22	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"q̄ ที่ "&TEXT(RelErr!$A$25,"#,##0")&" N = ("&TEXT(RelErr!$D$25,"0.000")&" + "&TEXT(RelErr!$G$25,"0.000")&" + "&TEXT(RelErr!$J$25,"0.000")&") / 3 = "&TEXT(RelErr!$K$25,"0.000")&" %"&CHAR(10)&"q̄ ที่ "&TEXT(RelErr!$A$34,"#,##0")&" N = ("&TEXT(RelErr!$D$34,"0.000")&" + "&TEXT(RelErr!$G$34,"0.000")&" + "&TEXT(RelErr!$J$34,"0.000")&") / 3 = "&TEXT(RelErr!$K$34,"0.000")&" %"&CHAR(10)&"q̄ ที่ "&TEXT(RelErr!$A$43,"#,##0")&" N = ("&TEXT(RelErr!$D$43,"0.000")&" + "&TEXT(RelErr!$G$43,"0.000")&" + "&TEXT(RelErr!$J$43,"0.000")&") / 3 = "&TEXT(RelErr!$K$43,"0.000")&" %"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"q̄ ที่ "&TEXT(RelErr!$A$57,"#,##0")&" N = ("&TEXT(RelErr!$D$57,"0.000")&" + "&TEXT(RelErr!$G$57,"0.000")&" + "&TEXT(RelErr!$J$57,"0.000")&") / 3 = "&TEXT(RelErr!$K$57,"0.000")&" %"&CHAR(10)&"q̄ ที่ "&TEXT(RelErr!$A$66,"#,##0")&" N = ("&TEXT(RelErr!$D$66,"0.000")&" + "&TEXT(RelErr!$G$66,"0.000")&" + "&TEXT(RelErr!$J$66,"0.000")&") / 3 = "&TEXT(RelErr!$K$66,"0.000")&" %"&CHAR(10)&"q̄ ที่ "&TEXT(RelErr!$A$75,"#,##0")&" N = ("&TEXT(RelErr!$D$75,"0.000")&" + "&TEXT(RelErr!$G$75,"0.000")&" + "&TEXT(RelErr!$J$75,"0.000")&") / 3 = "&TEXT(RelErr!$K$75,"0.000")&" %"	=> 'ทิศทางที่ 1 (แรงดึง):\nq̄ ที่ 2 N = (0.019 + -0.001 + -0.021) / 3 = -0.001 %\nq̄ ที่ - N = (- + - + -) / 3 = - %\nq̄ ที่ - N = (- + - + -) / 3 = - %\n\nทิศทางที่ 2 (แรงกด):\nq̄ ที่ 2 N = (0.022 + 0.002 + -0.018) / 3 = 0.002 %\nq̄ ที่ - N = (- + - + -) / 3 = - %\nq̄ ที่ - N = (- + - + -) / 3 = - %'
AC22	=IFERROR(IF(AND(ABS(RelErr!$K$25-(RelErr!$D$25+RelErr!$G$25+RelErr!$J$25)/3)<0.000000001,ABS(RelErr!$K$34-(RelErr!$D$34+RelErr!$G$34+RelErr!$J$34)/3)<0.000000001,ABS(RelErr!$K$43-(RelErr!$D$43+RelErr!$G$43+RelErr!$J$43)/3)<0.000000001,ABS(RelErr!$K$57-(RelErr!$D$57+RelErr!$G$57+RelErr!$J$57)/3)<0.000000001,ABS(RelErr!$K$66-(RelErr!$D$66+RelErr!$G$66+RelErr!$J$66)/3)<0.000000001,ABS(RelErr!$K$75-(RelErr!$D$75+RelErr!$G$75+RelErr!$J$75)/3)<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A23	'3.3  Repeatability Error, b\n(ISO 7500-1 ข้อ 6.5.2)'
F23	'ข้อกำหนด: repeatability error (b) ณ แต่ละค่าแรง คือผลต่างระหว่างค่า relative indication error ที่มากที่สุดกับน้อยที่สุดที่ได้จากค่าแรงนั้น\n\nการนำมาใช้: คอลัมน์ L ของชีท RelErr = MAX(q1,q2,q3) − MIN(q1,q2,q3)'
R23	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"b ที่ "&TEXT(RelErr!$A$25,"#,##0")&" N = "&TEXT(MAX(RelErr!$D$25,RelErr!$G$25,RelErr!$J$25),"0.000")&" − ("&TEXT(MIN(RelErr!$D$25,RelErr!$G$25,RelErr!$J$25),"0.000")&") = "&TEXT(RelErr!$L$25,"0.000")&" %"&CHAR(10)&"b ที่ "&TEXT(RelErr!$A$34,"#,##0")&" N = "&TEXT(MAX(RelErr!$D$34,RelErr!$G$34,RelErr!$J$34),"0.000")&" − ("&TEXT(MIN(RelErr!$D$34,RelErr!$G$34,RelErr!$J$34),"0.000")&") = "&TEXT(RelErr!$L$34,"0.000")&" %"&CHAR(10)&"b ที่ "&TEXT(RelErr!$A$43,"#,##0")&" N = "&TEXT(MAX(RelErr!$D$43,RelErr!$G$43,RelErr!$J$43),"0.000")&" − ("&TEXT(MIN(RelErr!$D$43,RelErr!$G$43,RelErr!$J$43),"0.000")&") = "&TEXT(RelErr!$L$43,"0.000")&" %"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"b ที่ "&TEXT(RelErr!$A$57,"#,##0")&" N = "&TEXT(MAX(RelErr!$D$57,RelErr!$G$57,RelErr!$J$57),"0.000")&" − ("&TEXT(MIN(RelErr!$D$57,RelErr!$G$57,RelErr!$J$57),"0.000")&") = "&TEXT(RelErr!$L$57,"0.000")&" %"&CHAR(10)&"b ที่ "&TEXT(RelErr!$A$66,"#,##0")&" N = "&TEXT(MAX(RelErr!$D$66,RelErr!$G$66,RelErr!$J$66),"0.000")&" − ("&TEXT(MIN(RelErr!$D$66,RelErr!$G$66,RelErr!$J$66),"0.000")&") = "&TEXT(RelErr!$L$66,"0.000")&" %"&CHAR(10)&"b ที่ "&TEXT(RelErr!$A$75,"#,##0")&" N = "&TEXT(MAX(RelErr!$D$75,RelErr!$G$75,RelErr!$J$75),"0.000")&" − ("&TEXT(MIN(RelErr!$D$75,RelErr!$G$75,RelErr!$J$75),"0.000")&") = "&TEXT(RelErr!$L$75,"0.000")&" %"	=> 'ทิศทางที่ 1 (แรงดึง):\nb ที่ 2 N = 0.019 − (-0.021) = 0.040 %\nb ที่ - N = 0.000 − (0.000) = - %\nb ที่ - N = 0.000 − (0.000) = - %\n\nทิศทางที่ 2 (แรงกด):\nb ที่ 2 N = 0.022 − (-0.018) = 0.040 %\nb ที่ - N = 0.000 − (0.000) = - %\nb ที่ - N = 0.000 − (0.000) = - %'
AC23	=IFERROR(IF(AND(ABS(RelErr!$L$25-(MAX(RelErr!$D$25,RelErr!$G$25,RelErr!$J$25)-MIN(RelErr!$D$25,RelErr!$G$25,RelErr!$J$25)))<0.000000001,ABS(RelErr!$L$34-(MAX(RelErr!$D$34,RelErr!$G$34,RelErr!$J$34)-MIN(RelErr!$D$34,RelErr!$G$34,RelErr!$J$34)))<0.000000001,ABS(RelErr!$L$43-(MAX(RelErr!$D$43,RelErr!$G$43,RelErr!$J$43)-MIN(RelErr!$D$43,RelErr!$G$43,RelErr!$J$43)))<0.000000001,ABS(RelErr!$L$57-(MAX(RelErr!$D$57,RelErr!$G$57,RelErr!$J$57)-MIN(RelErr!$D$57,RelErr!$G$57,RelErr!$J$57)))<0.000000001,ABS(RelErr!$L$66-(MAX(RelErr!$D$66,RelErr!$G$66,RelErr!$J$66)-MIN(RelErr!$D$66,RelErr!$G$66,RelErr!$J$66)))<0.000000001,ABS(RelErr!$L$75-(MAX(RelErr!$D$75,RelErr!$G$75,RelErr!$J$75)-MIN(RelErr!$D$75,RelErr!$G$75,RelErr!$J$75)))<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A24	'3.4  Reversibility Error, v\n(ISO 7500-1 ข้อ 6.4.8)'
F24	"ข้อกำหนด: หากมีการทำ decreasing force ต้องหา reversibility error (v) จากชุดการวัดรอบที่ 3 ในรอบ increasing กับ decreasing\n\nการนำมาใช้: คอลัมน์ N ของชีท RelErr = (ค่าเฉลี่ยแรงอ้างอิงของสาม increasing − ค่าแรงอ้างอิง decreasing, F') / ค่าเฉลี่ย × 100 โดยรับค่า F' จากคอลัมน์ M (เชื่อมกับ RawData คอลัมน์ N) ตาม ISO 7500-1 ข้อ 6.4.8 และหมายเหตุ (a) ของตารางที่ 2 v จะ 'ถูกกำหนดเมื่อจำเป็นเท่านั้น' (ไม่ได้ยกเว้นจากการตัดสิน class) เมื่อมีการวัดขาลง (คอลัมน์ M ใน RawData ไม่ว่าง) v จะถูกนำมารวมทดสอบเทียบกับเกณฑ์ในตารางที่ 2 เช่นเดียวกับ q, b, a ดูข้อ 3.7"
R24	=IFERROR("ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"v ที่ "&TEXT(RelErr!$A$25,"#,##0")&" N = (AVERAGE("&TEXT(RelErr!$C$25,"0.00000")&", "&TEXT(RelErr!$F$25,"0.00000")&", "&TEXT(RelErr!$I$25,"0.00000")&") − "&TEXT(RelErr!$M$25,"0.00000")&") / AVERAGE(...) × 100 = ("&TEXT(AVERAGE(RelErr!$C$25,RelErr!$F$25,RelErr!$I$25),"0.00000")&" − "&TEXT(RelErr!$M$25,"0.00000")&") / "&TEXT(AVERAGE(RelErr!$C$25,RelErr!$F$25,RelErr!$I$25),"0.00000")&" × 100 = "&TEXT(RelErr!$N$25,"0.000")&" %"&CHAR(10)&"v ที่ "&TEXT(RelErr!$A$34,"#,##0")&" N = (AVERAGE("&TEXT(RelErr!$C$34,"0.00000")&", "&TEXT(RelErr!$F$34,"0.00000")&", "&TEXT(RelErr!$I$34,"0.00000")&") − "&TEXT(RelErr!$M$34,"0.00000")&") / AVERAGE(...) × 100 = ("&TEXT(AVERAGE(RelErr!$C$34,RelErr!$F$34,RelErr!$I$34),"0.00000")&" − "&TEXT(RelErr!$M$34,"0.00000")&") / "&TEXT(AVERAGE(RelErr!$C$34,RelErr!$F$34,RelErr!$I$34),"0.00000")&" × 100 = "&TEXT(RelErr!$N$34,"0.000")&" %"&CHAR(10)&"v ที่ "&TEXT(RelErr!$A$43,"#,##0")&" N = (AVERAGE("&TEXT(RelErr!$C$43,"0.00000")&", "&TEXT(RelErr!$F$43,"0.00000")&", "&TEXT(RelErr!$I$43,"0.00000")&") − "&TEXT(RelErr!$M$43,"0.00000")&") / AVERAGE(...) × 100 = ("&TEXT(AVERAGE(RelErr!$C$43,RelErr!$F$43,RelErr!$I$43),"0.00000")&" − "&TEXT(RelErr!$M$43,"0.00000")&") / "&TEXT(AVERAGE(RelErr!$C$43,RelErr!$F$43,RelErr!$I$43),"0.00000")&" × 100 = "&TEXT(RelErr!$N$43,"0.000")&" %"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"v ที่ "&TEXT(RelErr!$A$57,"#,##0")&" N = (AVERAGE("&TEXT(RelErr!$C$57,"0.00000")&", "&TEXT(RelErr!$F$57,"0.00000")&", "&TEXT(RelErr!$I$57,"0.00000")&") − "&TEXT(RelErr!$M$57,"0.00000")&") / AVERAGE(...) × 100 = ("&TEXT(AVERAGE(RelErr!$C$57,RelErr!$F$57,RelErr!$I$57),"0.00000")&" − "&TEXT(RelErr!$M$57,"0.00000")&") / "&TEXT(AVERAGE(RelErr!$C$57,RelErr!$F$57,RelErr!$I$57),"0.00000")&" × 100 = "&TEXT(RelErr!$N$57,"0.000")&" %"&CHAR(10)&"v ที่ "&TEXT(RelErr!$A$66,"#,##0")&" N = (AVERAGE("&TEXT(RelErr!$C$66,"0.00000")&", "&TEXT(RelErr!$F$66,"0.00000")&", "&TEXT(RelErr!$I$66,"0.00000")&") − "&TEXT(RelErr!$M$66,"0.00000")&") / AVERAGE(...) × 100 = ("&TEXT(AVERAGE(RelErr!$C$66,RelErr!$F$66,RelErr!$I$66),"0.00000")&" − "&TEXT(RelErr!$M$66,"0.00000")&") / "&TEXT(AVERAGE(RelErr!$C$66,RelErr!$F$66,RelErr!$I$66),"0.00000")&" × 100 = "&TEXT(RelErr!$N$66,"0.000")&" %"&CHAR(10)&"v ที่ "&TEXT(RelErr!$A$75,"#,##0")&" N = (AVERAGE("&TEXT(RelErr!$C$75,"0.00000")&", "&TEXT(RelErr!$F$75,"0.00000")&", "&TEXT(RelErr!$I$75,"0.00000")&") − "&TEXT(RelErr!$M$75,"0.00000")&") / AVERAGE(...) × 100 = ("&TEXT(AVERAGE(RelErr!$C$75,RelErr!$F$75,RelErr!$I$75),"0.00000")&" − "&TEXT(RelErr!$M$75,"0.00000")&") / "&TEXT(AVERAGE(RelErr!$C$75,RelErr!$F$75,RelErr!$I$75),"0.00000")&" × 100 = "&TEXT(RelErr!$N$75,"0.000")&" %","ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
AC24	=IFERROR(IF(AND(ABS(RelErr!$N$25-(AVERAGE(RelErr!$C$25,RelErr!$F$25,RelErr!$I$25)-RelErr!$M$25)/AVERAGE(RelErr!$C$25,RelErr!$F$25,RelErr!$I$25)*100)<0.000000001,ABS(RelErr!$N$34-(AVERAGE(RelErr!$C$34,RelErr!$F$34,RelErr!$I$34)-RelErr!$M$34)/AVERAGE(RelErr!$C$34,RelErr!$F$34,RelErr!$I$34)*100)<0.000000001,ABS(RelErr!$N$43-(AVERAGE(RelErr!$C$43,RelErr!$F$43,RelErr!$I$43)-RelErr!$M$43)/AVERAGE(RelErr!$C$43,RelErr!$F$43,RelErr!$I$43)*100)<0.000000001,ABS(RelErr!$N$57-(AVERAGE(RelErr!$C$57,RelErr!$F$57,RelErr!$I$57)-RelErr!$M$57)/AVERAGE(RelErr!$C$57,RelErr!$F$57,RelErr!$I$57)*100)<0.000000001,ABS(RelErr!$N$66-(AVERAGE(RelErr!$C$66,RelErr!$F$66,RelErr!$I$66)-RelErr!$M$66)/AVERAGE(RelErr!$C$66,RelErr!$F$66,RelErr!$I$66)*100)<0.000000001,ABS(RelErr!$N$75-(AVERAGE(RelErr!$C$75,RelErr!$F$75,RelErr!$I$75)-RelErr!$M$75)/AVERAGE(RelErr!$C$75,RelErr!$F$75,RelErr!$I$75)*100)<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A25	'3.5  Relative Resolution, a\n(ISO 7500-1 ข้อ 6.3, สูตรที่ 4)'
F25	'ข้อกำหนด: relative resolution (a) = r / Fi × 100 โดย r คือค่าความละเอียดของตัวแสดงค่าแรง และ Fi คือค่าแรงที่เครื่องทดสอบแสดง ต้องหาค่า relative resolution ทุกจุดสอบเทียบ\n\nการนำมาใช้: คอลัมน์ O ของชีท RelErr = r / Fi × 100 โดยรับค่า r จาก RawData!H13 (ทิศทางแรงดึง) และ RawData!H39 (ทิศทางแรงกด) ซึ่งทั้งสองเซลล์เชื่อมสูตรไปที่ค่าในชีทงาน JobSetup!B27 เพียงค่าเดียว เพื่อให้การป้อนค่าเพียงจุดเดียวควบคุมทั้งไฟล์งาน ส่วน Fi คือค่าแรงที่แสดงในคอลัมน์ A ของชีท RelErr'
R25	="ทิศทางที่ 1 (แรงดึง): r = "&TEXT(RawData!$H$13,"0.00000")&" N"&CHAR(10)&"a ที่ "&TEXT(RelErr!$A$25,"#,##0")&" N = "&TEXT(RawData!$H$13,"0.0000")&" / "&TEXT(RelErr!$A$25,"#,##0")&" × 100 = "&TEXT(RelErr!$O$25,"0.00000")&" %"&CHAR(10)&"a ที่ "&TEXT(RelErr!$A$34,"#,##0")&" N = "&TEXT(RawData!$H$13,"0.0000")&" / "&TEXT(RelErr!$A$34,"#,##0")&" × 100 = "&TEXT(RelErr!$O$34,"0.00000")&" %"&CHAR(10)&"a ที่ "&TEXT(RelErr!$A$43,"#,##0")&" N = "&TEXT(RawData!$H$13,"0.0000")&" / "&TEXT(RelErr!$A$43,"#,##0")&" × 100 = "&TEXT(RelErr!$O$43,"0.00000")&" %"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด): r = "&TEXT(RawData!$H$39,"0.00000")&" N"&CHAR(10)&"a ที่ "&TEXT(RelErr!$A$57,"#,##0")&" N = "&TEXT(RawData!$H$39,"0.0000")&" / "&TEXT(RelErr!$A$57,"#,##0")&" × 100 = "&TEXT(RelErr!$O$57,"0.00000")&" %"&CHAR(10)&"a ที่ "&TEXT(RelErr!$A$66,"#,##0")&" N = "&TEXT(RawData!$H$39,"0.0000")&" / "&TEXT(RelErr!$A$66,"#,##0")&" × 100 = "&TEXT(RelErr!$O$66,"0.00000")&" %"&CHAR(10)&"a ที่ "&TEXT(RelErr!$A$75,"#,##0")&" N = "&TEXT(RawData!$H$39,"0.0000")&" / "&TEXT(RelErr!$A$75,"#,##0")&" × 100 = "&TEXT(RelErr!$O$75,"0.00000")&" %"	=> 'ทิศทางที่ 1 (แรงดึง): r = 0.01000 N\na ที่ 2 N = 0.0100 / 2 × 100 = 0.50000 %\na ที่ - N = 0.0100 / - × 100 = - %\na ที่ - N = 0.0100 / - × 100 = - %\n\nทิศทางที่ 2 (แรงกด): r = 0.01000 N\na ที่ 2 N = 0.0100 / 2 × 100 = 0.50000 %\na ที่ - N = 0.0100 / - × 100 = - %\na ที่ - N = 0.0100 / - × 100 = - %'
AC25	=IFERROR(IF(AND(ABS(RelErr!$O$25-RawData!$H$13/RelErr!$A$25*100)<0.000000001,ABS(RelErr!$O$34-RawData!$H$13/RelErr!$A$34*100)<0.000000001,ABS(RelErr!$O$43-RawData!$H$13/RelErr!$A$43*100)<0.000000001,ABS(RelErr!$O$57-RawData!$H$39/RelErr!$A$57*100)<0.000000001,ABS(RelErr!$O$66-RawData!$H$39/RelErr!$A$66*100)<0.000000001,ABS(RelErr!$O$75-RawData!$H$39/RelErr!$A$75*100)<0.000000001,RawData!$H$13=JobSetup!$B$27*1,RawData!$H$39=JobSetup!$B$27*1),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A26	'3.6  Zero Error, f0\n(ISO 7500-1 ข้อ 6.4.5, สูตรที่ 5)'
F26	'ข้อกำหนด: zero error (f0) = Fi0 / FN × 100 โดย Fi0 คือค่าที่แสดงค้างหลังจากปลดแรงออกหมด และ FN คือค่าสูงสุดของพิสัยที่สอบเทียบ ทั้งนี้การอ่านค่าศูนย์จะทำหลังปลดแรงประมาณ 30 วินาที\n\nการนำมาใช้: เซลล์ RelErr!F46 (ทิศทางแรงดึง) และ RelErr!F78 (ทิศทางแรงกด) คำนวณค่าเฉลี่ยของค่าแรงอ้างอิงค้างหลังทั้งสองค่าที่บันทึกในแตวค่าค้างหลังของชีท RawData หารด้วย FN ซึ่งเท่ากับค่า MAX ของจุดสอบเทียบทิศทางนั้น แล้วกำหนด class ที่เซลล์ RelErr!H46 / H78 เทียบกับเกณฑ์ f0 ในตารางที่ 2'
R26	="แรงดึง: FN = "&TEXT(RelErr!$D$46,"#,##0")&" N"&CHAR(10)&"f0 = เฉลี่ย("&TEXT(RawData!$E$36,"0.0000")&", "&TEXT(RawData!$H$36,"0.0000")&", "&TEXT(RawData!$K$36,"0.0000")&") / "&TEXT(RelErr!$D$46,"#,##0")&" × 100 = "&TEXT(RelErr!$F$46,"0.00000")&" % → class "&TEXT(RelErr!$H$46,"0.0")&CHAR(10)&"แรงกด: FN = "&TEXT(RelErr!$D$78,"#,##0")&" N"&CHAR(10)&"f0 = เฉลี่ย("&TEXT(RawData!$E$62,"0.0000")&", "&TEXT(RawData!$H$62,"0.0000")&", "&TEXT(RawData!$K$62,"0.0000")&") / "&TEXT(RelErr!$D$78,"#,##0")&" × 100 = "&TEXT(RelErr!$F$78,"0.00000")&" % → class "&TEXT(RelErr!$H$78,"0.0")	=> 'แรงดึง: FN = 50 N\nf0 = เฉลี่ย(0.0150, 0.0148, 0.0152) / 50 × 100 = 0.02995 % → class 0.5\nแรงกด: FN = 50 N\nf0 = เฉลี่ย(0.0150, 0.0148, 0.0152) / 50 × 100 = 0.02995 % → class 0.5'
AC26	=IFERROR(IF(AND(ABS(RelErr!$F$46-AVERAGE(RawData!$E$36,RawData!$H$36,RawData!$K$36)/RelErr!$D$46*100)<0.000000001,ABS(RelErr!$F$78-AVERAGE(RawData!$E$62,RawData!$H$62,RawData!$K$62)/RelErr!$D$78*100)<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ผ่าน'
A27	'3.7  การกำหนด Class\n(ISO 7500-1 ข้อ 7, ตารางที่ 2)'
F27	'ข้อกำหนด: พิสัยของเครื่องจะได้ class เท่าที่ค่าลักษณะทุกค่าผ่านเกณฑ์สูงสุดที่ยอมให้ของตารางที่ 2 พร้อมกัน class ของพิสัยจึงถูกจำกัดด้วยจุดสอบเทียบที่ให้ผลแย่ที่สุดและด้วย zero error\n\nการนำมาใช้: คอลัมน์ P ของชีท RelErr กำหนด class ระดับจุดโดยทดสอบค่า |q̄|, |b|, |v|, |f0| และ |a| เทียบกับเกณฑ์ในตารางที่ 2 ที่เก็บไว้ในแถว 15–18 ของชีท RelErr โดยไล่ระดับจาก 0.5 → 1 → 2 → 3 และคืนค่า "N/A" หากไม่ผ่าน class ใดเลย หลังจากนั้น class ของพิสัยคำนวณจาก MAX(class ระดับจุดทั้งหมด) ร่วมกับ class ของ zero error ดังนั้นค่าที่แย่ที่สุดจึงเป็นตัวกำหนด'
R27	=IFERROR("ทิศทางที่ 1 (แรงดึง) — จุดที่แย่ที่สุด: "&TEXT(INDEX(RelErr!$A$24:$A$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)),"#,##0")&" N"&CHAR(10)&"  |q̄| = "&TEXT(ABS(INDEX(RelErr!$K$24:$K$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0))),"0.000")&"% → class "&TEXT(IF(ABS(INDEX(RelErr!$K$24:$K$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$B$15,0.5,IF(ABS(INDEX(RelErr!$K$24:$K$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$B$16,1,IF(ABS(INDEX(RelErr!$K$24:$K$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$B$17,2,IF(ABS(INDEX(RelErr!$K$24:$K$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$B$18,3,"N/A")))),"0.0")&CHAR(10)&"  |b| = "&TEXT(ABS(INDEX(RelErr!$L$24:$L$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0))),"0.000")&"% → class "&TEXT(IF(ABS(INDEX(RelErr!$L$24:$L$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$C$15,0.5,IF(ABS(INDEX(RelErr!$L$24:$L$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$C$16,1,IF(ABS(INDEX(RelErr!$L$24:$L$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$C$17,2,IF(ABS(INDEX(RelErr!$L$24:$L$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$C$18,3,"N/A")))),"0.0")&CHAR(10)&"  |v| = "&TEXT(ABS(INDEX(RelErr!$N$24:$N$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0))),"0.000")&"% → class "&TEXT(IF(ABS(INDEX(RelErr!$N$24:$N$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$D$15,0.5,IF(ABS(INDEX(RelErr!$N$24:$N$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$D$16,1,IF(ABS(INDEX(RelErr!$N$24:$N$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$D$17,2,IF(ABS(INDEX(RelErr!$N$24:$N$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$D$18,3,"N/A")))),"0.0")&CHAR(10)&"  |a| = "&TEXT(ABS(INDEX(RelErr!$O$24:$O$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0))),"0.00000")&"% → class "&TEXT(IF(ABS(INDEX(RelErr!$O$24:$O$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$F$15,0.5,IF(ABS(INDEX(RelErr!$O$24:$O$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$F$16,1,IF(ABS(INDEX(RelErr!$O$24:$O$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$F$17,2,IF(ABS(INDEX(RelErr!$O$24:$O$43,MATCH(RelErr!$D$49,RelErr!$P$24:$P$43,0)))<=RelErr!$F$18,3,"N/A")))),"0.0")&CHAR(10)&"  → point class = MAX(q̄,b,v,a) = "&TEXT(RelErr!$D$49,"0.0")&CHAR(10)&"  |f0| = "&TEXT(ABS(RelErr!$F$46),"0.00000")&"% → class "&TEXT(RelErr!$H$46,"0.0")&CHAR(10)&"  คลาสรวม = MAX(point class, f0 class) = "&TEXT(RelErr!$D$51,"0.0")&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด) — จุดที่แย่ที่สุด: "&TEXT(INDEX(RelErr!$A$56:$A$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)),"#,##0")&" N"&CHAR(10)&"  |q̄| = "&TEXT(ABS(INDEX(RelErr!$K$56:$K$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0))),"0.000")&"% → class "&TEXT(IF(ABS(INDEX(RelErr!$K$56:$K$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$B$15,0.5,IF(ABS(INDEX(RelErr!$K$56:$K$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$B$16,1,IF(ABS(INDEX(RelErr!$K$56:$K$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$B$17,2,IF(ABS(INDEX(RelErr!$K$56:$K$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$B$18,3,"N/A")))),"0.0")&CHAR(10)&"  |b| = "&TEXT(ABS(INDEX(RelErr!$L$56:$L$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0))),"0.000")&"% → class "&TEXT(IF(ABS(INDEX(RelErr!$L$56:$L$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$C$15,0.5,IF(ABS(INDEX(RelErr!$L$56:$L$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$C$16,1,IF(ABS(INDEX(RelErr!$L$56:$L$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$C$17,2,IF(ABS(INDEX(RelErr!$L$56:$L$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$C$18,3,"N/A")))),"0.0")&CHAR(10)&"  |v| = "&TEXT(ABS(INDEX(RelErr!$N$56:$N$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0))),"0.000")&"% → class "&TEXT(IF(ABS(INDEX(RelErr!$N$56:$N$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$D$15,0.5,IF(ABS(INDEX(RelErr!$N$56:$N$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$D$16,1,IF(ABS(INDEX(RelErr!$N$56:$N$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$D$17,2,IF(ABS(INDEX(RelErr!$N$56:$N$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$D$18,3,"N/A")))),"0.0")&CHAR(10)&"  |a| = "&TEXT(ABS(INDEX(RelErr!$O$56:$O$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0))),"0.00000")&"% → class "&TEXT(IF(ABS(INDEX(RelErr!$O$56:$O$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$F$15,0.5,IF(ABS(INDEX(RelErr!$O$56:$O$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$F$16,1,IF(ABS(INDEX(RelErr!$O$56:$O$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$F$17,2,IF(ABS(INDEX(RelErr!$O$56:$O$75,MATCH(RelErr!$D$81,RelErr!$P$56:$P$75,0)))<=RelErr!$F$18,3,"N/A")))),"0.0")&CHAR(10)&"  → point class = MAX(q̄,b,v,a) = "&TEXT(RelErr!$D$81,"0.0")&CHAR(10)&"  |f0| = "&TEXT(ABS(RelErr!$F$78),"0.00000")&"% → class "&TEXT(RelErr!$H$78,"0.0")&CHAR(10)&"  คลาสรวม = MAX(point class, f0 class) = "&TEXT(RelErr!$D$83,"0.0"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ทิศทางที่ 1 (แรงดึง) — จุดที่แย่ที่สุด: 50 N\n  |q̄| = 1.600% → class 2.0\n  |b| = 0.001% → class 0.5\n  |v| = 0.060% → class 0.5\n  |a| = 0.02000% → class 0.5\n  → point class = MAX(q̄,b,v,a) = 2.0\n  |f0| = 0.02995% → class 0.5\n  คลาสรวม = MAX(point class, f0 class) = 2.0\n\nทิศทางที่ 2 (แรงกด) — จุดที่แย่ที่สุด: 50 N\n  |q̄| = 1.600% → class 2.0\n  |b| = 0.001% → class 0.5\n  |v| = 0.060% → class 0.5\n  |a| = 0.02000% → class 0.5\n  → point class = MAX(q̄,b,v,a) = 2.0\n  |f0| = 0.02995% → class 0.5\n  คลาสรวม = MAX(point class, f0 class) = 2.0'
AC27	=IF(AND(RelErr!$D$51=MAX(RelErr!$D$49,RelErr!$D$50),RelErr!$D$83=MAX(RelErr!$D$81,RelErr!$D$82)),"ผ่าน","ไม่ผ่าน")	=> 'ผ่าน'
A29	"4.  ตารางการประมาณความไม่แน่นอน  (ชีท 'UncBudget')"
A30	'ข้อ / รายการ'
F30	'ข้อกำหนดและการนำมาใช้'
R30	'ตัวอย่างการคำนวณ — ทิศทางที่ 1 และที่ 2'
AC30	'ผลตรวจ'
A31	'4.1  Repeatability, u_rep  (Type A)\n(ISO 7500-1 ธนวก C)'
F31	'ข้อกำหนด: standard uncertainty ที่เกิดจาก repeatability (u_rep) หาได้จากการวิเคราะห์ส่วนเบี่ยงเบนมาตรฐานของ relative indication error ตามสูตร s(q̄) = s(q) / √n\n\nการนำมาใช้: คอลัมน์ G คำนวณ s(q) = STDEV.S(q1,q2,q3) ซึ่งเป็นส่วนเบี่ยงเบนมาตรฐานแบบกลุ่มตัวอย่าง (n−1) คอลัมน์ H แสดงตัวหาร √n = √3 ไว้เป็นเซลล์เพื่อให้ตรวจสอบได้ คอลัมน์ I คืนค่า u_rep = s(q) / √3 '
R31	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$8,"#,##0")&" N: s(q) = STDEV.S("&TEXT(UncBudget!$C$8,"0.000")&", "&TEXT(UncBudget!$D$8,"0.000")&", "&TEXT(UncBudget!$E$8,"0.000")&") = "&TEXT(UncBudget!$G$8,"0.00000")&" %, u_rep = "&TEXT(UncBudget!$G$8,"0.00000")&"/"&TEXT(UncBudget!$H$8,"0.00000")&" = "&TEXT(UncBudget!$I$8,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$17,"#,##0")&" N: s(q) = STDEV.S("&TEXT(UncBudget!$C$17,"0.000")&", "&TEXT(UncBudget!$D$17,"0.000")&", "&TEXT(UncBudget!$E$17,"0.000")&") = "&TEXT(UncBudget!$G$17,"0.00000")&" %, u_rep = "&TEXT(UncBudget!$G$17,"0.00000")&"/"&TEXT(UncBudget!$H$17,"0.00000")&" = "&TEXT(UncBudget!$I$17,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$26,"#,##0")&" N: s(q) = STDEV.S("&TEXT(UncBudget!$C$26,"0.000")&", "&TEXT(UncBudget!$D$26,"0.000")&", "&TEXT(UncBudget!$E$26,"0.000")&") = "&TEXT(UncBudget!$G$26,"0.00000")&" %, u_rep = "&TEXT(UncBudget!$G$26,"0.00000")&"/"&TEXT(UncBudget!$H$26,"0.00000")&" = "&TEXT(UncBudget!$I$26,"0.00000")&" %"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$33,"#,##0")&" N: s(q) = STDEV.S("&TEXT(UncBudget!$C$33,"0.000")&", "&TEXT(UncBudget!$D$33,"0.000")&", "&TEXT(UncBudget!$E$33,"0.000")&") = "&TEXT(UncBudget!$G$33,"0.00000")&" %, u_rep = "&TEXT(UncBudget!$G$33,"0.00000")&"/"&TEXT(UncBudget!$H$33,"0.00000")&" = "&TEXT(UncBudget!$I$33,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$42,"#,##0")&" N: s(q) = STDEV.S("&TEXT(UncBudget!$C$42,"0.000")&", "&TEXT(UncBudget!$D$42,"0.000")&", "&TEXT(UncBudget!$E$42,"0.000")&") = "&TEXT(UncBudget!$G$42,"0.00000")&" %, u_rep = "&TEXT(UncBudget!$G$42,"0.00000")&"/"&TEXT(UncBudget!$H$42,"0.00000")&" = "&TEXT(UncBudget!$I$42,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$51,"#,##0")&" N: s(q) = STDEV.S("&TEXT(UncBudget!$C$51,"0.000")&", "&TEXT(UncBudget!$D$51,"0.000")&", "&TEXT(UncBudget!$E$51,"0.000")&") = "&TEXT(UncBudget!$G$51,"0.00000")&" %, u_rep = "&TEXT(UncBudget!$G$51,"0.00000")&"/"&TEXT(UncBudget!$H$51,"0.00000")&" = "&TEXT(UncBudget!$I$51,"0.00000")&" %"	=> 'ทิศทางที่ 1 (แรงดึง):\nที่ 2 N: s(q) = STDEV.S(0.019, -0.001, -0.021) = 0.01997 %, u_rep = 0.01997/1.73205 = 0.01153 %\nที่ - N: s(q) = STDEV.S(-, -, -) = - %, u_rep = -/- = - %\nที่ - N: s(q) = STDEV.S(-, -, -) = - %, u_rep = -/- = - %\n\nทิศทางที่ 2 (แรงกด):\nที่ 2 N: s(q) = STDEV.S(0.022, 0.002, -0.018) = 0.01997 %, u_rep = 0.01997/1.73205 = 0.01153 %\nที่ - N: s(q) = STDEV.S(-, -, -) = - %, u_rep = -/- = - %\nที่ - N: s(q) = STDEV.S(-, -, -) = - %, u_rep = -/- = - %'
AC31	=IFERROR(IF(AND(ABS(UncBudget!$G$8-_xlfn.STDEV.S(UncBudget!$C$8,UncBudget!$D$8,UncBudget!$E$8))<0.000000001,ABS(UncBudget!$I$8-UncBudget!$G$8/SQRT(3))<0.000000001,ABS(UncBudget!$I$17-UncBudget!$G$17/SQRT(3))<0.000000001,ABS(UncBudget!$I$26-UncBudget!$G$26/SQRT(3))<0.000000001,ABS(UncBudget!$G$33-_xlfn.STDEV.S(UncBudget!$C$33,UncBudget!$D$33,UncBudget!$E$33))<0.000000001,ABS(UncBudget!$I$33-UncBudget!$G$33/SQRT(3))<0.000000001,ABS(UncBudget!$I$42-UncBudget!$G$42/SQRT(3))<0.000000001,ABS(UncBudget!$I$51-UncBudget!$G$51/SQRT(3))<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A32	'4.2  Resolution, u_res  (Type B)\n(ISO 7500-1 ข้อ 6.3, ธนวก C)'
F32	'ข้อกำหนด: ต้องรวมองค์ประกอบ uncertainty ที่เกิดจาก resolution ของตัวแสดงค่าแรง โดยแยกค่า a_F ซึ่งเป็น relative resolution ณ ค่าแรงที่กระทำ ออกจาก a_Z ซึ่งเป็น relative resolution ณ ค่าแรงเป็นศูนย์\n\nการนำมาใช้: คอลัมน์ K คำนวณ a_F = r / Fi × 100 และคอลัมน์ J คำนวณ a_Z = r / FN × 100 และนำมารวมกันในคอลัมน์ L เป็น √(a_F² + a_Z²) และที่จุดศูนย์ a_F ไม่นิยามจึงใช้ a_Z เพียงค่าเดียว คอลัมน์ M แสดงตัวหารของการแจกแจงแบบสี่เหลี่ยมผืนผ้า √3 และคอลัมน์ N คืนค่า u_res'
R32	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$8,"#,##0")&" N: a_F="&TEXT(UncBudget!$K$8,"0.00000")&"%, a_Z="&TEXT(UncBudget!$J$8,"0.00000")&"%, u_res=√("&TEXT(UncBudget!$K$8,"0.00000")&"²+"&TEXT(UncBudget!$J$8,"0.00000")&"²)/"&TEXT(UncBudget!$M$8,"0.00000")&"="&TEXT(UncBudget!$N$8,"0.00000")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$17,"#,##0")&" N: a_F="&TEXT(UncBudget!$K$17,"0.00000")&"%, a_Z="&TEXT(UncBudget!$J$17,"0.00000")&"%, u_res=√("&TEXT(UncBudget!$K$17,"0.00000")&"²+"&TEXT(UncBudget!$J$17,"0.00000")&"²)/"&TEXT(UncBudget!$M$17,"0.00000")&"="&TEXT(UncBudget!$N$17,"0.00000")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$26,"#,##0")&" N: a_F="&TEXT(UncBudget!$K$26,"0.00000")&"%, a_Z="&TEXT(UncBudget!$J$26,"0.00000")&"%, u_res=√("&TEXT(UncBudget!$K$26,"0.00000")&"²+"&TEXT(UncBudget!$J$26,"0.00000")&"²)/"&TEXT(UncBudget!$M$26,"0.00000")&"="&TEXT(UncBudget!$N$26,"0.00000")&"%"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$33,"#,##0")&" N: a_F="&TEXT(UncBudget!$K$33,"0.00000")&"%, a_Z="&TEXT(UncBudget!$J$33,"0.00000")&"%, u_res=√("&TEXT(UncBudget!$K$33,"0.00000")&"²+"&TEXT(UncBudget!$J$33,"0.00000")&"²)/"&TEXT(UncBudget!$M$33,"0.00000")&"="&TEXT(UncBudget!$N$33,"0.00000")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$42,"#,##0")&" N: a_F="&TEXT(UncBudget!$K$42,"0.00000")&"%, a_Z="&TEXT(UncBudget!$J$42,"0.00000")&"%, u_res=√("&TEXT(UncBudget!$K$42,"0.00000")&"²+"&TEXT(UncBudget!$J$42,"0.00000")&"²)/"&TEXT(UncBudget!$M$42,"0.00000")&"="&TEXT(UncBudget!$N$42,"0.00000")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$51,"#,##0")&" N: a_F="&TEXT(UncBudget!$K$51,"0.00000")&"%, a_Z="&TEXT(UncBudget!$J$51,"0.00000")&"%, u_res=√("&TEXT(UncBudget!$K$51,"0.00000")&"²+"&TEXT(UncBudget!$J$51,"0.00000")&"²)/"&TEXT(UncBudget!$M$51,"0.00000")&"="&TEXT(UncBudget!$N$51,"0.00000")&"%"	=> 'ทิศทางที่ 1 (แรงดึง):\nที่ 2 N: a_F=0.50000%, a_Z=0.02000%, u_res=√(0.50000²+0.02000²)/1.73205=0.28891%\nที่ - N: a_F=-%, a_Z=-%, u_res=√(-²+-²)/-=-%\nที่ - N: a_F=-%, a_Z=-%, u_res=√(-²+-²)/-=-%\n\nทิศทางที่ 2 (แรงกด):\nที่ 2 N: a_F=0.50000%, a_Z=0.02000%, u_res=√(0.50000²+0.02000²)/1.73205=0.28891%\nที่ - N: a_F=-%, a_Z=-%, u_res=√(-²+-²)/-=-%\nที่ - N: a_F=-%, a_Z=-%, u_res=√(-²+-²)/-=-%'
AC32	=IFERROR(IF(AND(ABS(UncBudget!$L$8-SQRT(UncBudget!$K$8^2+UncBudget!$J$8^2))<0.000000001,ABS(UncBudget!$N$8-UncBudget!$L$8/SQRT(3))<0.000000001,ABS(UncBudget!$N$17-UncBudget!$L$17/SQRT(3))<0.000000001,ABS(UncBudget!$N$26-UncBudget!$L$26/SQRT(3))<0.000000001,ABS(UncBudget!$L$33-SQRT(UncBudget!$K$33^2+UncBudget!$J$33^2))<0.000000001,ABS(UncBudget!$N$33-UncBudget!$L$33/SQRT(3))<0.000000001,ABS(UncBudget!$N$42-UncBudget!$L$42/SQRT(3))<0.000000001,ABS(UncBudget!$N$51-UncBudget!$L$51/SQRT(3))<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A33	'4.3  Transfer Standard Components\n(ISO 7500-1 ธนวก C; GUM ข้อ 4.3)'
F33	'ข้อกำหนด: ประเมินโดยแต่ละองค์ประกอบจะถูกแปลงเป็น standard uncertainty ด้วยการหารด้วยตัวหารที่สอดคล้องกับการแจกแจงของค่าความไม่แน่นอนประเภทต่าง ๆ\n\nการนำมาใช้: การประเมินค่าความไม่แน่นอนชนิดนี้มี 4 องค์ประกอบ แต่ละองค์แยกคอลัมน์การประเมิน ตัวหาร และค่า standard uncertainty ที่ได้ออกจากกันอย่างชัดเจน ดังนี้\n1) u_cal (คอลัมน์ O–Q): ค่า expanded uncertainty จากใบรับรองการสอบเทียบของมาตรฐาน หารด้วย coverage factor k = 2 ที่ระบุไว้ (ถือเป็นการแจกแจงปกติ)\n2) u_temp (คอลัมน์ R–T): สัมประสิทธิ์ความไวต่ออุณหภูมิคูณกับค่าความแปรผันของอุณหพูมิที่วัดได้ (ΔT) หารด้วย √3 (การแจกแจงแบบสี่เหลี่ยมผืนผ้า)\n3) u_drift (คอลัมน์ U–W): ประเมินจากค่าเลื่อนของเครื่องมือมาตรฐาน ในกรณีที่ไม่มีประวัติสอบเทียบ ใช้ค่า expanded uncertainty สูงสุดจากใบรับรอง หารด้วย √3 (การแจกแจงแบบสี่เหลี่ยมผืนผ้า)\n4) u_lin (คอลัมน์ X–Z): ค่าการประมาณการเชิงเส้นตามสเปคของผู้ผลิต หารด้วย √3 (การแจกแจงแบบสี่เหลี่ยมผืนผ้า)\n'
R33	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$8,"#,##0")&" N ("&UncBudget!$B$8&"): u_cal="&TEXT(UncBudget!$Q$8,"0.00000")&"%, u_temp="&TEXT(UncBudget!$T$8,"0.00000")&"%, u_drift="&TEXT(UncBudget!$W$8,"0.00000")&"%, u_lin="&TEXT(UncBudget!$Z$8,"0.00000")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$17,"#,##0")&" N ("&UncBudget!$B$17&"): u_cal="&TEXT(UncBudget!$Q$17,"0.00000")&"%, u_temp="&TEXT(UncBudget!$T$17,"0.00000")&"%, u_drift="&TEXT(UncBudget!$W$17,"0.00000")&"%, u_lin="&TEXT(UncBudget!$Z$17,"0.00000")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$26,"#,##0")&" N ("&UncBudget!$B$26&"): u_cal="&TEXT(UncBudget!$Q$26,"0.00000")&"%, u_temp="&TEXT(UncBudget!$T$26,"0.00000")&"%, u_drift="&TEXT(UncBudget!$W$26,"0.00000")&"%, u_lin="&TEXT(UncBudget!$Z$26,"0.00000")&"%"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$33,"#,##0")&" N ("&UncBudget!$B$33&"): u_cal="&TEXT(UncBudget!$Q$33,"0.00000")&"%, u_temp="&TEXT(UncBudget!$T$33,"0.00000")&"%, u_drift="&TEXT(UncBudget!$W$33,"0.00000")&"%, u_lin="&TEXT(UncBudget!$Z$33,"0.00000")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$42,"#,##0")&" N ("&UncBudget!$B$42&"): u_cal="&TEXT(UncBudget!$Q$42,"0.00000")&"%, u_temp="&TEXT(UncBudget!$T$42,"0.00000")&"%, u_drift="&TEXT(UncBudget!$W$42,"0.00000")&"%, u_lin="&TEXT(UncBudget!$Z$42,"0.00000")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$51,"#,##0")&" N ("&UncBudget!$B$51&"): u_cal="&TEXT(UncBudget!$Q$51,"0.00000")&"%, u_temp="&TEXT(UncBudget!$T$51,"0.00000")&"%, u_drift="&TEXT(UncBudget!$W$51,"0.00000")&"%, u_lin="&TEXT(UncBudget!$Z$51,"0.00000")&"%"	=> 'ทิศทางที่ 1 (แรงดึง):\nที่ 2 N (CAL-FRC-003 - Tensile 2-20 kN): u_cal=0.06500%, u_temp=0.00231%, u_drift=0.07506%, u_lin=0.01155%\nที่ - N (-): u_cal=-%, u_temp=-%, u_drift=-%, u_lin=-%\nที่ - N (-): u_cal=-%, u_temp=-%, u_drift=-%, u_lin=-%\n\nทิศทางที่ 2 (แรงกด):\nที่ 2 N (CAL-FRC-003 - Compressive 2-20 kN): u_cal=0.06500%, u_temp=0.00231%, u_drift=0.07506%, u_lin=0.01155%\nที่ - N (-): u_cal=-%, u_temp=-%, u_drift=-%, u_lin=-%\nที่ - N (-): u_cal=-%, u_temp=-%, u_drift=-%, u_lin=-%'
AC33	=IFERROR(IF(AND(ABS(UncBudget!$Q$8-UncBudget!$O$8*1/2)<0.000000001,ABS(UncBudget!$T$8-UncBudget!$R$8/SQRT(3))<0.000000001,ABS(UncBudget!$W$8-UncBudget!$U$8*1/SQRT(3))<0.000000001,ABS(UncBudget!$Z$8-UncBudget!$X$8*1/SQRT(3))<0.000000001,ABS(UncBudget!$R$8-UncBudget!$I$4*(INDEX(RefStd!$T:$T,MATCH(UncBudget!$B$8,RefStd!$A:$A,0))*1))<0.000000001,ABS(UncBudget!$Q$33-UncBudget!$O$33*1/2)<0.000000001,ABS(UncBudget!$T$33-UncBudget!$R$33/SQRT(3))<0.000000001,ABS(UncBudget!$W$33-UncBudget!$U$33*1/SQRT(3))<0.000000001,ABS(UncBudget!$Z$33-UncBudget!$X$33*1/SQRT(3))<0.000000001,ABS(UncBudget!$R$33-UncBudget!$I$29*(INDEX(RefStd!$T:$T,MATCH(UncBudget!$B$33,RefStd!$A:$A,0))*1))<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ผ่าน'
A34	'4.4  Transfer Standard (Combined), u_std\n'
F34	'ข้อกำหนด: นำ standard uncertainty รวมกันโดยการถอดรากที่สองของผลรวมกำลังสอง (root sum square)\n\nการนำมาใช้: รวมค่าความไม่แน่นอนในคอลัมน์ AA ของชีท UncBudget = √(u_cal² + u_temp² + u_drift² + u_lin²)\n\n'
R34	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$8,"#,##0")&" N: u_std = √("&TEXT(UncBudget!$Q$8,"0.00000")&"²+"&TEXT(UncBudget!$T$8,"0.00000")&"²+"&TEXT(UncBudget!$W$8,"0.00000")&"²+"&TEXT(UncBudget!$Z$8,"0.00000")&"²) = "&TEXT(UncBudget!$AA$8,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$17,"#,##0")&" N: u_std = √("&TEXT(UncBudget!$Q$17,"0.00000")&"²+"&TEXT(UncBudget!$T$17,"0.00000")&"²+"&TEXT(UncBudget!$W$17,"0.00000")&"²+"&TEXT(UncBudget!$Z$17,"0.00000")&"²) = "&TEXT(UncBudget!$AA$17,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$26,"#,##0")&" N: u_std = √("&TEXT(UncBudget!$Q$26,"0.00000")&"²+"&TEXT(UncBudget!$T$26,"0.00000")&"²+"&TEXT(UncBudget!$W$26,"0.00000")&"²+"&TEXT(UncBudget!$Z$26,"0.00000")&"²) = "&TEXT(UncBudget!$AA$26,"0.00000")&" %"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$33,"#,##0")&" N: u_std = √("&TEXT(UncBudget!$Q$33,"0.00000")&"²+"&TEXT(UncBudget!$T$33,"0.00000")&"²+"&TEXT(UncBudget!$W$33,"0.00000")&"²+"&TEXT(UncBudget!$Z$33,"0.00000")&"²) = "&TEXT(UncBudget!$AA$33,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$42,"#,##0")&" N: u_std = √("&TEXT(UncBudget!$Q$42,"0.00000")&"²+"&TEXT(UncBudget!$T$42,"0.00000")&"²+"&TEXT(UncBudget!$W$42,"0.00000")&"²+"&TEXT(UncBudget!$Z$42,"0.00000")&"²) = "&TEXT(UncBudget!$AA$42,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$51,"#,##0")&" N: u_std = √("&TEXT(UncBudget!$Q$51,"0.00000")&"²+"&TEXT(UncBudget!$T$51,"0.00000")&"²+"&TEXT(UncBudget!$W$51,"0.00000")&"²+"&TEXT(UncBudget!$Z$51,"0.00000")&"²) = "&TEXT(UncBudget!$AA$51,"0.00000")&" %"	=> 'ทิศทางที่ 1 (แรงดึง):\nที่ 2 N: u_std = √(0.06500²+0.00231²+0.07506²+0.01155²) = 0.09998 %\nที่ - N: u_std = √(-²+-²+-²+-²) = - %\nที่ - N: u_std = √(-²+-²+-²+-²) = - %\n\nทิศทางที่ 2 (แรงกด):\nที่ 2 N: u_std = √(0.06500²+0.00231²+0.07506²+0.01155²) = 0.09998 %\nที่ - N: u_std = √(-²+-²+-²+-²) = - %\nที่ - N: u_std = √(-²+-²+-²+-²) = - %'
AC34	=IFERROR(IF(AND(ABS(UncBudget!$AA$8-SQRT(UncBudget!$Q$8^2+UncBudget!$T$8^2+UncBudget!$W$8^2+UncBudget!$Z$8^2))<0.000000001,ABS(UncBudget!$AA$17-SQRT(UncBudget!$Q$17^2+UncBudget!$T$17^2+UncBudget!$W$17^2+UncBudget!$Z$17^2))<0.000000001,ABS(UncBudget!$AA$26-SQRT(UncBudget!$Q$26^2+UncBudget!$T$26^2+UncBudget!$W$26^2+UncBudget!$Z$26^2))<0.000000001,ABS(UncBudget!$AA$33-SQRT(UncBudget!$Q$33^2+UncBudget!$T$33^2+UncBudget!$W$33^2+UncBudget!$Z$33^2))<0.000000001,ABS(UncBudget!$AA$42-SQRT(UncBudget!$Q$42^2+UncBudget!$T$42^2+UncBudget!$W$42^2+UncBudget!$Z$42^2))<0.000000001,ABS(UncBudget!$AA$51-SQRT(UncBudget!$Q$51^2+UncBudget!$T$51^2+UncBudget!$W$51^2+UncBudget!$Z$51^2))<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A35	'4.5  Combined Standard Uncertainty, u_c\n(ISO 7500-1 ธนวก C; GUM ข้อ 5.1.2)'
F35	'ข้อกำหนด: combined standard uncertainty (u_c) คือรากที่สองของผลรวมกำลังสองของ standard uncertainty ที่เกี่ยวข้อง ซึ่งสำหรับการสอบเทียบนี้ประกอบด้วย repeatability, resolution และ transfer standard\n\nการนำมาใช้: คอลัมน์ AB ของชีท UncBudget = √(u_rep² + u_res² + u_std²) ค่าที่นำเข้าทั้งสามค่าเป็น standard uncertainty ที่ k = 1 อยู่แล้ว เนื่องจากแต่ละค่าถูกหารด้วยตัวหารการแจกแจงของตนเองมาก่อนแล้ว\n\nหมายเหตุ: ให้ cᵢ = 1 ทุกตัว และ covariance = 0 ทุกคู่ สูตรจึงลดรูปเหลือ: u_c² = Σ(uᵢ²) '
R35	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$8,"#,##0")&" N: u_c = √("&TEXT(UncBudget!$I$8,"0.00000")&"² + "&TEXT(UncBudget!$N$8,"0.00000")&"² + "&TEXT(UncBudget!$AA$8,"0.00000")&"²) = "&TEXT(UncBudget!$AB$8,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$17,"#,##0")&" N: u_c = √("&TEXT(UncBudget!$I$17,"0.00000")&"² + "&TEXT(UncBudget!$N$17,"0.00000")&"² + "&TEXT(UncBudget!$AA$17,"0.00000")&"²) = "&TEXT(UncBudget!$AB$17,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$26,"#,##0")&" N: u_c = √("&TEXT(UncBudget!$I$26,"0.00000")&"² + "&TEXT(UncBudget!$N$26,"0.00000")&"² + "&TEXT(UncBudget!$AA$26,"0.00000")&"²) = "&TEXT(UncBudget!$AB$26,"0.00000")&" %"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$33,"#,##0")&" N: u_c = √("&TEXT(UncBudget!$I$33,"0.00000")&"² + "&TEXT(UncBudget!$N$33,"0.00000")&"² + "&TEXT(UncBudget!$AA$33,"0.00000")&"²) = "&TEXT(UncBudget!$AB$33,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$42,"#,##0")&" N: u_c = √("&TEXT(UncBudget!$I$42,"0.00000")&"² + "&TEXT(UncBudget!$N$42,"0.00000")&"² + "&TEXT(UncBudget!$AA$42,"0.00000")&"²) = "&TEXT(UncBudget!$AB$42,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$51,"#,##0")&" N: u_c = √("&TEXT(UncBudget!$I$51,"0.00000")&"² + "&TEXT(UncBudget!$N$51,"0.00000")&"² + "&TEXT(UncBudget!$AA$51,"0.00000")&"²) = "&TEXT(UncBudget!$AB$51,"0.00000")&" %"	=> 'ทิศทางที่ 1 (แรงดึง):\nที่ 2 N: u_c = √(0.01153² + 0.28891² + 0.09998²) = 0.30594 %\nที่ - N: u_c = √(-² + -² + -²) = - %\nที่ - N: u_c = √(-² + -² + -²) = - %\n\nทิศทางที่ 2 (แรงกด):\nที่ 2 N: u_c = √(0.01153² + 0.28891² + 0.09998²) = 0.30594 %\nที่ - N: u_c = √(-² + -² + -²) = - %\nที่ - N: u_c = √(-² + -² + -²) = - %'
AC35	=IFERROR(IF(AND(ABS(UncBudget!$AB$8-SQRT(UncBudget!$I$8^2+UncBudget!$N$8^2+UncBudget!$AA$8^2))<0.000000001,ABS(UncBudget!$AB$17-SQRT(UncBudget!$I$17^2+UncBudget!$N$17^2+UncBudget!$AA$17^2))<0.000000001,ABS(UncBudget!$AB$26-SQRT(UncBudget!$I$26^2+UncBudget!$N$26^2+UncBudget!$AA$26^2))<0.000000001,ABS(UncBudget!$AB$33-SQRT(UncBudget!$I$33^2+UncBudget!$N$33^2+UncBudget!$AA$33^2))<0.000000001,ABS(UncBudget!$AB$42-SQRT(UncBudget!$I$42^2+UncBudget!$N$42^2+UncBudget!$AA$42^2))<0.000000001,ABS(UncBudget!$AB$51-SQRT(UncBudget!$I$51^2+UncBudget!$N$51^2+UncBudget!$AA$51^2))<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A36	'4.6  Effective Degrees of Freedom, ν_eff\n(GUM ข้อ G.4.1, Welch–Satterthwaite)'
F36	'ข้อกำหนด: effective degrees of freedom (ν_eff) ของ combined standard uncertainty หาได้จากสูตร Welch–Satterthwaite: ν_eff = u_c⁴ / Σ(u_i⁴ / ν_i)\n\nการนำมาใช้: คอลัมน์ AC คำนวณ ν_eff = u_c⁴ / (u_rep⁴ / ν_rep) โดย ν_rep = n − 1 = 2 จากชุดการวัดสามชุด ส่วนองค์ประกอบแบบ Type B (resolution และ transfer standard) กำหนดให้มี degree of freedomเป็นอนันต์ตามแนวปฏิบัติของ GUM เมื่อไม่มีค่าประมาณที่ดีกว่านี้ ทำให้เทิร์ม u_i⁴ / ∞ เข้าสู่ศูนย์ จึงตัดออกจากตัวหารแทนการเก็บเป็นคอลัมน์ที่ไม่มีนัยสำคัญ ดังนั้น ν_eff จึงถูกกำหนดด้วยองค์ประกอบแบบ Type A เพียงตัวเดียว และมีค่าสูงขึ้นเมื่อองค์ประกอบแบบ Type B มีอิทธิพลเหนือใน u_c'
R36	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$8,"#,##0")&" N: ν_eff = "&TEXT(UncBudget!$AB$8,"0.00000")&"^4 / ("&TEXT(UncBudget!$I$8,"0.00000")&"^4/2) = "&TEXT(UncBudget!$AC$8,"0.00E+00")&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$17,"#,##0")&" N: ν_eff = "&TEXT(UncBudget!$AB$17,"0.00000")&"^4 / ("&TEXT(UncBudget!$I$17,"0.00000")&"^4/2) = "&TEXT(UncBudget!$AC$17,"0.00E+00")&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$26,"#,##0")&" N: ν_eff = "&TEXT(UncBudget!$AB$26,"0.00000")&"^4 / ("&TEXT(UncBudget!$I$26,"0.00000")&"^4/2) = "&TEXT(UncBudget!$AC$26,"0.00E+00")&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$33,"#,##0")&" N: ν_eff = "&TEXT(UncBudget!$AB$33,"0.00000")&"^4 / ("&TEXT(UncBudget!$I$33,"0.00000")&"^4/2) = "&TEXT(UncBudget!$AC$33,"0.00E+00")&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$42,"#,##0")&" N: ν_eff = "&TEXT(UncBudget!$AB$42,"0.00000")&"^4 / ("&TEXT(UncBudget!$I$42,"0.00000")&"^4/2) = "&TEXT(UncBudget!$AC$42,"0.00E+00")&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$51,"#,##0")&" N: ν_eff = "&TEXT(UncBudget!$AB$51,"0.00000")&"^4 / ("&TEXT(UncBudget!$I$51,"0.00000")&"^4/2) = "&TEXT(UncBudget!$AC$51,"0.00E+00")	=> 'ทิศทางที่ 1 (แรงดึง):\nที่ 2 N: ν_eff = 0.30594^4 / (0.01153^4/2) = 9.92E+05\nที่ - N: ν_eff = -^4 / (-^4/2) = -\nที่ - N: ν_eff = -^4 / (-^4/2) = -\n\nทิศทางที่ 2 (แรงกด):\nที่ 2 N: ν_eff = 0.30594^4 / (0.01153^4/2) = 9.92E+05\nที่ - N: ν_eff = -^4 / (-^4/2) = -\nที่ - N: ν_eff = -^4 / (-^4/2) = -'
AC36	=IFERROR(IF(AND(ABS(UncBudget!$AC$8-UncBudget!$AB$8^4/(UncBudget!$I$8^4/2))/UncBudget!$AC$8<0.000000001,ABS(UncBudget!$AC$17-UncBudget!$AB$17^4/(UncBudget!$I$17^4/2))/UncBudget!$AC$17<0.000000001,ABS(UncBudget!$AC$26-UncBudget!$AB$26^4/(UncBudget!$I$26^4/2))/UncBudget!$AC$26<0.000000001,ABS(UncBudget!$AC$33-UncBudget!$AB$33^4/(UncBudget!$I$33^4/2))/UncBudget!$AC$33<0.000000001,ABS(UncBudget!$AC$42-UncBudget!$AB$42^4/(UncBudget!$I$42^4/2))/UncBudget!$AC$42<0.000000001,ABS(UncBudget!$AC$51-UncBudget!$AB$51^4/(UncBudget!$I$51^4/2))/UncBudget!$AC$51<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A37	'4.7  Coverage Factor, k\n(GUM ข้อ 6.2, ข้อ G.4)'
F37	'ข้อกำหนด: coverage factor (k) คือค่าที่ได้จากตาราง T-distribution ที่ effective degrees of freedom ณ ระดับความเชื่อมั่นที่เลือกไว้\n\nการนำมาใช้: คอลัมน์ AD ของชีท UncBudget = T.INV.2T(0.0455, ν_eff) ซึ่งเป็นค่า t สองหาง ณ ระดับความเชื่อมั่น 95.45 % อันเป็นระดับที่สอดคล้องกับ k = 2 ของการแจกแจงแบบปกติ เนื่องจาก ν_eff มีค่าสูงทุกจุด ค่า k จึงลู่เข้าสู่ประมาณ 2.00 สอดคล้องกับ coverage factor ที่นิยมใช้ในงานสอบเทียบ'
R37	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$8,"#,##0")&" N: k = T.INV.2T(0.0455, "&TEXT(UncBudget!$AC$8,"0.00E+00")&") = "&TEXT(UncBudget!$AD$8,"0.000")&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$17,"#,##0")&" N: k = T.INV.2T(0.0455, "&TEXT(UncBudget!$AC$17,"0.00E+00")&") = "&TEXT(UncBudget!$AD$17,"0.000")&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$26,"#,##0")&" N: k = T.INV.2T(0.0455, "&TEXT(UncBudget!$AC$26,"0.00E+00")&") = "&TEXT(UncBudget!$AD$26,"0.000")&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$33,"#,##0")&" N: k = T.INV.2T(0.0455, "&TEXT(UncBudget!$AC$33,"0.00E+00")&") = "&TEXT(UncBudget!$AD$33,"0.000")&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$42,"#,##0")&" N: k = T.INV.2T(0.0455, "&TEXT(UncBudget!$AC$42,"0.00E+00")&") = "&TEXT(UncBudget!$AD$42,"0.000")&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$51,"#,##0")&" N: k = T.INV.2T(0.0455, "&TEXT(UncBudget!$AC$51,"0.00E+00")&") = "&TEXT(UncBudget!$AD$51,"0.000")	=> 'ทิศทางที่ 1 (แรงดึง):\nที่ 2 N: k = T.INV.2T(0.0455, 9.92E+05) = 2.000\nที่ - N: k = T.INV.2T(0.0455, -) = -\nที่ - N: k = T.INV.2T(0.0455, -) = -\n\nทิศทางที่ 2 (แรงกด):\nที่ 2 N: k = T.INV.2T(0.0455, 9.92E+05) = 2.000\nที่ - N: k = T.INV.2T(0.0455, -) = -\nที่ - N: k = T.INV.2T(0.0455, -) = -'
AC37	=IFERROR(IF(AND(ABS(UncBudget!$AD$8-_xlfn.T.INV.2T(0.0455,UncBudget!$AC$8))<0.000000001,ABS(UncBudget!$AD$17-_xlfn.T.INV.2T(0.0455,UncBudget!$AC$17))<0.000000001,ABS(UncBudget!$AD$26-_xlfn.T.INV.2T(0.0455,UncBudget!$AC$26))<0.000000001,ABS(UncBudget!$AD$33-_xlfn.T.INV.2T(0.0455,UncBudget!$AC$33))<0.000000001,ABS(UncBudget!$AD$42-_xlfn.T.INV.2T(0.0455,UncBudget!$AC$42))<0.000000001,ABS(UncBudget!$AD$51-_xlfn.T.INV.2T(0.0455,UncBudget!$AC$51))<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A38	'4.8  Expanded Uncertainty, U\n(ISO 7500-1 ผนวก C, สูตร C.1)'
F38	'ข้อกำหนด: expanded uncertainty (U) คือ U = k · u_c\n\nการนำมาใช้: คอลัมน์ AE ของชีท UncBudget = u_c × k โดยใช้ coverage factor เฉพาะของแต่ละจุดจากคอลัมน์ AD'
R38	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$8,"#,##0")&" N: U = "&TEXT(UncBudget!$AB$8,"0.00000")&" × "&TEXT(UncBudget!$AD$8,"0.000")&" = "&TEXT(UncBudget!$AE$8,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$17,"#,##0")&" N: U = "&TEXT(UncBudget!$AB$17,"0.00000")&" × "&TEXT(UncBudget!$AD$17,"0.000")&" = "&TEXT(UncBudget!$AE$17,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$26,"#,##0")&" N: U = "&TEXT(UncBudget!$AB$26,"0.00000")&" × "&TEXT(UncBudget!$AD$26,"0.000")&" = "&TEXT(UncBudget!$AE$26,"0.00000")&" %"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$33,"#,##0")&" N: U = "&TEXT(UncBudget!$AB$33,"0.00000")&" × "&TEXT(UncBudget!$AD$33,"0.000")&" = "&TEXT(UncBudget!$AE$33,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$42,"#,##0")&" N: U = "&TEXT(UncBudget!$AB$42,"0.00000")&" × "&TEXT(UncBudget!$AD$42,"0.000")&" = "&TEXT(UncBudget!$AE$42,"0.00000")&" %"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$51,"#,##0")&" N: U = "&TEXT(UncBudget!$AB$51,"0.00000")&" × "&TEXT(UncBudget!$AD$51,"0.000")&" = "&TEXT(UncBudget!$AE$51,"0.00000")&" %"	=> 'ทิศทางที่ 1 (แรงดึง):\nที่ 2 N: U = 0.30594 × 2.000 = 0.61187 %\nที่ - N: U = - × - = - %\nที่ - N: U = - × - = - %\n\nทิศทางที่ 2 (แรงกด):\nที่ 2 N: U = 0.30594 × 2.000 = 0.61187 %\nที่ - N: U = - × - = - %\nที่ - N: U = - × - = - %'
AC38	=IFERROR(IF(AND(ABS(UncBudget!$AE$8-UncBudget!$AB$8*UncBudget!$AD$8)<0.000000001,ABS(UncBudget!$AE$17-UncBudget!$AB$17*UncBudget!$AD$17)<0.000000001,ABS(UncBudget!$AE$26-UncBudget!$AB$26*UncBudget!$AD$26)<0.000000001,ABS(UncBudget!$AE$33-UncBudget!$AB$33*UncBudget!$AD$33)<0.000000001,ABS(UncBudget!$AE$42-UncBudget!$AB$42*UncBudget!$AD$42)<0.000000001,ABS(UncBudget!$AE$51-UncBudget!$AB$51*UncBudget!$AD$51)<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A39	'4.9  Reported Uncertainty เทียบกับ CMC\n(ISO/IEC 17025 ข้อ 7.8.4.1; สมอ. TLA-03)'
F39	"ข้อกำหนด: ห้องปฏิบัติการต้องไม่รายงาน uncertainty ที่เล็กกว่าขีดความสามารถของการสอบเทียบและการวัด (CMC) ที่ระบุไว้ในขอบข่ายการรับรอง หากค่าที่ทำได้เล็กกว่า CMC ที่รับรอง ต้องรายงานค่า CMC แทน\n\nการนำมาใช้: คอลัมน์ AF สืบค่า CMC ที่ได้รับการรับรองจากชีท 'CMC' โดยจับคู่ทิศทางแรงและค้นหาช่วงแรงที่ครอบคลุมจุดสอบเทียบนั้น ส่วนคอลัมน์ AG คืนค่า MAX(U, CMC) แล้วปัดเหลือเป็น 2 เลขนัยสำคัญด้วย ROUND(x, 1 − INT(LOG10(ABS(x)))) ทำให้ตำแหน่งการปัดเหลือเปลี่ยนตามขนาดของค่า"
R39	="ทิศทางที่ 1 (แรงดึง):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$8,"#,##0")&" N: U="&TEXT(UncBudget!$AE$8,"0.00000")&"%, CMC="&TEXT(UncBudget!$AF$8,"0.00")&"% → รายงาน "&TEXT(UncBudget!$AG$8,"0.00")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$17,"#,##0")&" N: U="&TEXT(UncBudget!$AE$17,"0.00000")&"%, CMC="&TEXT(UncBudget!$AF$17,"0.00")&"% → รายงาน "&TEXT(UncBudget!$AG$17,"0.00")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$26,"#,##0")&" N: U="&TEXT(UncBudget!$AE$26,"0.00000")&"%, CMC="&TEXT(UncBudget!$AF$26,"0.00")&"% → รายงาน "&TEXT(UncBudget!$AG$26,"0.00")&"%"&CHAR(10)&CHAR(10)&"ทิศทางที่ 2 (แรงกด):"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$33,"#,##0")&" N: U="&TEXT(UncBudget!$AE$33,"0.00000")&"%, CMC="&TEXT(UncBudget!$AF$33,"0.00")&"% → รายงาน "&TEXT(UncBudget!$AG$33,"0.00")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$42,"#,##0")&" N: U="&TEXT(UncBudget!$AE$42,"0.00000")&"%, CMC="&TEXT(UncBudget!$AF$42,"0.00")&"% → รายงาน "&TEXT(UncBudget!$AG$42,"0.00")&"%"&CHAR(10)&"ที่ "&TEXT(UncBudget!$A$51,"#,##0")&" N: U="&TEXT(UncBudget!$AE$51,"0.00000")&"%, CMC="&TEXT(UncBudget!$AF$51,"0.00")&"% → รายงาน "&TEXT(UncBudget!$AG$51,"0.00")&"%"	=> 'ทิศทางที่ 1 (แรงดึง):\nที่ 2 N: U=0.61187%, CMC=0.26% → รายงาน 0.61%\nที่ - N: U=-%, CMC=-% → รายงาน -%\nที่ - N: U=-%, CMC=-% → รายงาน -%\n\nทิศทางที่ 2 (แรงกด):\nที่ 2 N: U=0.61187%, CMC=0.26% → รายงาน 0.61%\nที่ - N: U=-%, CMC=-% → รายงาน -%\nที่ - N: U=-%, CMC=-% → รายงาน -%'
AC39	=IFERROR(IF(AND(ABS(UncBudget!$AG$8-ROUND(MAX(UncBudget!$AE$8,UncBudget!$AF$8),1-INT(LOG10(ABS(MAX(UncBudget!$AE$8,UncBudget!$AF$8))))))<0.000000001,ABS(UncBudget!$AG$17-ROUND(MAX(UncBudget!$AE$17,UncBudget!$AF$17),1-INT(LOG10(ABS(MAX(UncBudget!$AE$17,UncBudget!$AF$17))))))<0.000000001,ABS(UncBudget!$AG$26-ROUND(MAX(UncBudget!$AE$26,UncBudget!$AF$26),1-INT(LOG10(ABS(MAX(UncBudget!$AE$26,UncBudget!$AF$26))))))<0.000000001,ABS(UncBudget!$AG$33-ROUND(MAX(UncBudget!$AE$33,UncBudget!$AF$33),1-INT(LOG10(ABS(MAX(UncBudget!$AE$33,UncBudget!$AF$33))))))<0.000000001,ABS(UncBudget!$AG$42-ROUND(MAX(UncBudget!$AE$42,UncBudget!$AF$42),1-INT(LOG10(ABS(MAX(UncBudget!$AE$42,UncBudget!$AF$42))))))<0.000000001,ABS(UncBudget!$AG$51-ROUND(MAX(UncBudget!$AE$51,UncBudget!$AF$51),1-INT(LOG10(ABS(MAX(UncBudget!$AE$51,UncBudget!$AF$51))))))<0.000000001),"ผ่าน","ไม่ผ่าน"),"ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> 'ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้'
A41	'5.  ตารางตรวจสอบครบทุกจุดสอบเทียบ'
A42	'ตัวอย่างการคำนวณข้างต้นแสดงไว้สามจุดต่อทิศทาง ตารางนี้นำวิธีคำนวณซ้ำอย่างเป็นอิสระเดียวกันไปใช้กับจุดสอบเทียบ ทุกจุด ในทั้งสองทิศทาง เพื่อไม่ให้มีแถวใดหลุดการตรวจสอบ แต่ละเซลล์จะคืนค่า ผ่าน เฉพาะเมื่อค่าทั้งหมดต่อไปนี้ตรงกับไฟล์งานภายใน 1E-9 ได้แก่ q1 ที่คำนวณจากค่าแรงอ้างอิงของตัวเอง, q̄ ในฐานะค่าเฉลี่ยของสามชุดการวัด, b ในฐานะผลต่างค่ามากสุดกับค่าน้อยสุดของสามชุด, a ที่คำนวณจาก r และค่าแรงที่แสดง, u_rep = s(q)/√3, u_res = ค่าประเมิน/√3, u_std ในฐานะรากที่สองของผลรวมกำลังสองของสี่องค์ประกอบ, u_c ในฐานะรากที่สองของผลรวมกำลังสองของ u_rep u_res และ u_std และ U = u_c × k แถวที่แสดง – คือจุดแรงศูนย์ซึ่ง q ไม่นิยาม'
A43	'จุดสอบเทียบ (N)'
C43	'รายละเอียดเช็คย่อย ทิศทางที่ 1 (แรงดึง)'
D43	'Δ%err'
E43	'q̄'
F43	'b'
G43	'a'
H43	'u_rep'
I43	'u_res'
J43	'u_std'
K43	'u_c'
L43	'U'
M43	'รายละเอียดเช็คย่อย ทิศทางที่ 2 (แรงกด)'
N43	'Δ%err'
O43	'q̄'
P43	'b'
Q43	'a'
R43	'u_rep'
S43	'u_res'
T43	'u_std'
U43	'u_c'
V43	'U'
W43	'ตัวอย่างการคิด (1 พารามิเตอร์)'
A44	=IF(RawData!$A$16="","-",RawData!$A$16)	=> 0
D44	=IF(NOT(ISNUMBER(RelErr!$D24)),IF(RelErr!$D24="-","–",1),ABS(RelErr!$D24-((RelErr!$B24-RelErr!$C24)/RelErr!$C24*100)))	=> '–'
E44	=IF(NOT(ISNUMBER(RelErr!$K24)),IF(RelErr!$K24="-","–",1),ABS(RelErr!$K24-((RelErr!$D24+RelErr!$G24+RelErr!$J24)/3)))	=> '–'
F44	=IF(NOT(ISNUMBER(RelErr!$L24)),IF(RelErr!$L24="-","–",1),ABS(RelErr!$L24-(MAX(RelErr!$D24,RelErr!$G24,RelErr!$J24)-MIN(RelErr!$D24,RelErr!$G24,RelErr!$J24))))	=> '–'
G44	=IF(NOT(ISNUMBER(RelErr!$O24)),IF(RelErr!$O24="-","–",1),ABS(RelErr!$O24-(RawData!$H$13/RelErr!$A24*100)))	=> '–'
H44	=IF(NOT(ISNUMBER(UncBudget!$I7)),IF(UncBudget!$I7="-","–",1),ABS(UncBudget!$I7-(UncBudget!$G7/SQRT(3))))	=> '–'
I44	=IF(NOT(ISNUMBER(UncBudget!$N7)),IF(UncBudget!$N7="-","–",1),ABS(UncBudget!$N7-(UncBudget!$L7/SQRT(3))))	=> '–'
J44	=IF(NOT(ISNUMBER(UncBudget!$AA7)),IF(UncBudget!$AA7="-","–",1),ABS(UncBudget!$AA7-(SQRT(UncBudget!$Q7^2+UncBudget!$T7^2+UncBudget!$W7^2+UncBudget!$Z7^2))))	=> 0
K44	=IF(NOT(ISNUMBER(UncBudget!$AB7)),IF(UncBudget!$AB7="-","–",1),ABS(UncBudget!$AB7-(SQRT(UncBudget!$I7^2+UncBudget!$N7^2+UncBudget!$AA7^2))))	=> '–'
L44	=IF(NOT(ISNUMBER(UncBudget!$AE7)),IF(UncBudget!$AE7="-","–",1),ABS(UncBudget!$AE7-(UncBudget!$AB7*UncBudget!$AD7)))	=> '–'
N44	=IF(NOT(ISNUMBER(RelErr!$D56)),IF(RelErr!$D56="-","–",1),ABS(RelErr!$D56-((RelErr!$B56-RelErr!$C56)/RelErr!$C56*100)))	=> '–'
O44	=IF(NOT(ISNUMBER(RelErr!$K56)),IF(RelErr!$K56="-","–",1),ABS(RelErr!$K56-((RelErr!$D56+RelErr!$G56+RelErr!$J56)/3)))	=> '–'
P44	=IF(NOT(ISNUMBER(RelErr!$L56)),IF(RelErr!$L56="-","–",1),ABS(RelErr!$L56-(MAX(RelErr!$D56,RelErr!$G56,RelErr!$J56)-MIN(RelErr!$D56,RelErr!$G56,RelErr!$J56))))	=> '–'
Q44	=IF(NOT(ISNUMBER(RelErr!$O56)),IF(RelErr!$O56="-","–",1),ABS(RelErr!$O56-(RawData!$H$39/RelErr!$A56*100)))	=> '–'
R44	=IF(NOT(ISNUMBER(UncBudget!$I32)),IF(UncBudget!$I32="-","–",1),ABS(UncBudget!$I32-(UncBudget!$G32/SQRT(3))))	=> '–'
S44	=IF(NOT(ISNUMBER(UncBudget!$N32)),IF(UncBudget!$N32="-","–",1),ABS(UncBudget!$N32-(UncBudget!$L32/SQRT(3))))	=> '–'
T44	=IF(NOT(ISNUMBER(UncBudget!$AA32)),IF(UncBudget!$AA32="-","–",1),ABS(UncBudget!$AA32-(SQRT(UncBudget!$Q32^2+UncBudget!$T32^2+UncBudget!$W32^2+UncBudget!$Z32^2))))	=> 0
U44	=IF(NOT(ISNUMBER(UncBudget!$AB32)),IF(UncBudget!$AB32="-","–",1),ABS(UncBudget!$AB32-(SQRT(UncBudget!$I32^2+UncBudget!$N32^2+UncBudget!$AA32^2))))	=> '–'
V44	=IF(NOT(ISNUMBER(UncBudget!$AE32)),IF(UncBudget!$AE32="-","–",1),ABS(UncBudget!$AE32-(UncBudget!$AB32*UncBudget!$AD32)))	=> '–'
W44	="ตัวอย่าง เช็ค u_rep ที่ N="&TEXT(UncBudget!$A$8,"#,##0")&" N ทิศทางที่ 1 (แถว45, คอลัมน์ H)"&CHAR(10)&"ข้อกำหนด: u_rep = s(q)/√3"&CHAR(10)&"ค่าในชีท UncBudget: s(q) = G8 = "&TEXT(UncBudget!$G$8,"0.000000")&" %, √3 = H8 = "&TEXT(UncBudget!$H$8,"0.000000")&CHAR(10)&"คำนวณซ้ำ = "&TEXT(UncBudget!$G$8,"0.000000")&" / "&TEXT(UncBudget!$H$8,"0.000000")&" = "&TEXT(UncBudget!$G$8/UncBudget!$H$8,"0.000000")&" %"&CHAR(10)&"ค่าที่รายงานจริง UncBudget!I8 = "&TEXT(UncBudget!$I$8,"0.000000")&" %"&CHAR(10)&"ผลต่าง |คำนวณซ้ำ − รายงาน| = H45 = "&TEXT(H45,"0.00E+00")&CHAR(10)&"เกณฑ์ผ่าน: < 1.00E-09 → ผลลัพธ์: "&IF(H45<0.000000001,"ผ่าน (เขียว)","ไม่ผ่าน (แดง)")	=> 'ตัวอย่าง เช็ค u_rep ที่ N=2 N ทิศทางที่ 1 (แถว45, คอลัมน์ H)\nข้อกำหนด: u_rep = s(q)/√3\nค่าในชีท UncBudget: s(q) = G8 = 0.019967 %, √3 = H8 = 1.732051\nคำนวณซ้ำ = 0.019967 / 1.732051 = 0.011528 %\nค่าที่รายงานจริง UncBudget!I8 = 0.011528 %\nผลต่าง |คำนวณซ้ำ − รายงาน| = H45 = 0.00E+00\nเกณฑ์ผ่าน: < 1.00E-09 → ผลลัพธ์: ผ่าน (เขียว)'
A45	=IF(RawData!$A$17="","-",RawData!$A$17)	=> 2
D45	=IF(NOT(ISNUMBER(RelErr!$D25)),IF(RelErr!$D25="-","–",1),ABS(RelErr!$D25-((RelErr!$B25-RelErr!$C25)/RelErr!$C25*100)))	=> 1.0651202142497596e-15
E45	=IF(NOT(ISNUMBER(RelErr!$K25)),IF(RelErr!$K25="-","–",1),ABS(RelErr!$K25-((RelErr!$D25+RelErr!$G25+RelErr!$J25)/3)))	=> 0
F45	=IF(NOT(ISNUMBER(RelErr!$L25)),IF(RelErr!$L25="-","–",1),ABS(RelErr!$L25-(MAX(RelErr!$D25,RelErr!$G25,RelErr!$J25)-MIN(RelErr!$D25,RelErr!$G25,RelErr!$J25))))	=> 0
G45	=IF(NOT(ISNUMBER(RelErr!$O25)),IF(RelErr!$O25="-","–",1),ABS(RelErr!$O25-(RawData!$H$13/RelErr!$A25*100)))	=> 0
H45	=IF(NOT(ISNUMBER(UncBudget!$I8)),IF(UncBudget!$I8="-","–",1),ABS(UncBudget!$I8-(UncBudget!$G8/SQRT(3))))	=> 0
I45	=IF(NOT(ISNUMBER(UncBudget!$N8)),IF(UncBudget!$N8="-","–",1),ABS(UncBudget!$N8-(UncBudget!$L8/SQRT(3))))	=> 0
J45	=IF(NOT(ISNUMBER(UncBudget!$AA8)),IF(UncBudget!$AA8="-","–",1),ABS(UncBudget!$AA8-(SQRT(UncBudget!$Q8^2+UncBudget!$T8^2+UncBudget!$W8^2+UncBudget!$Z8^2))))	=> 0
K45	=IF(NOT(ISNUMBER(UncBudget!$AB8)),IF(UncBudget!$AB8="-","–",1),ABS(UncBudget!$AB8-(SQRT(UncBudget!$I8^2+UncBudget!$N8^2+UncBudget!$AA8^2))))	=> 0
L45	=IF(NOT(ISNUMBER(UncBudget!$AE8)),IF(UncBudget!$AE8="-","–",1),ABS(UncBudget!$AE8-(UncBudget!$AB8*UncBudget!$AD8)))	=> 0
N45	=IF(NOT(ISNUMBER(RelErr!$D57)),IF(RelErr!$D57="-","–",1),ABS(RelErr!$D57-((RelErr!$B57-RelErr!$C57)/RelErr!$C57*100)))	=> 1.9532986339498848e-15
O45	=IF(NOT(ISNUMBER(RelErr!$K57)),IF(RelErr!$K57="-","–",1),ABS(RelErr!$K57-((RelErr!$D57+RelErr!$G57+RelErr!$J57)/3)))	=> 0
P45	=IF(NOT(ISNUMBER(RelErr!$L57)),IF(RelErr!$L57="-","–",1),ABS(RelErr!$L57-(MAX(RelErr!$D57,RelErr!$G57,RelErr!$J57)-MIN(RelErr!$D57,RelErr!$G57,RelErr!$J57))))	=> 0
Q45	=IF(NOT(ISNUMBER(RelErr!$O57)),IF(RelErr!$O57="-","–",1),ABS(RelErr!$O57-(RawData!$H$39/RelErr!$A57*100)))	=> 0
R45	=IF(NOT(ISNUMBER(UncBudget!$I33)),IF(UncBudget!$I33="-","–",1),ABS(UncBudget!$I33-(UncBudget!$G33/SQRT(3))))	=> 0
S45	=IF(NOT(ISNUMBER(UncBudget!$N33)),IF(UncBudget!$N33="-","–",1),ABS(UncBudget!$N33-(UncBudget!$L33/SQRT(3))))	=> 0
T45	=IF(NOT(ISNUMBER(UncBudget!$AA33)),IF(UncBudget!$AA33="-","–",1),ABS(UncBudget!$AA33-(SQRT(UncBudget!$Q33^2+UncBudget!$T33^2+UncBudget!$W33^2+UncBudget!$Z33^2))))	=> 0
U45	=IF(NOT(ISNUMBER(UncBudget!$AB33)),IF(UncBudget!$AB33="-","–",1),ABS(UncBudget!$AB33-(SQRT(UncBudget!$I33^2+UncBudget!$N33^2+UncBudget!$AA33^2))))	=> 0
V45	=IF(NOT(ISNUMBER(UncBudget!$AE33)),IF(UncBudget!$AE33="-","–",1),ABS(UncBudget!$AE33-(UncBudget!$AB33*UncBudget!$AD33)))	=> 0
A46	=IF(RawData!$A$18="","-",RawData!$A$18)	=> 5
D46	=IF(NOT(ISNUMBER(RelErr!$D26)),IF(RelErr!$D26="-","–",1),ABS(RelErr!$D26-((RelErr!$B26-RelErr!$C26)/RelErr!$C26*100)))	=> 7.854827899222983e-15
E46	=IF(NOT(ISNUMBER(RelErr!$K26)),IF(RelErr!$K26="-","–",1),ABS(RelErr!$K26-((RelErr!$D26+RelErr!$G26+RelErr!$J26)/3)))	=> 0
F46	=IF(NOT(ISNUMBER(RelErr!$L26)),IF(RelErr!$L26="-","–",1),ABS(RelErr!$L26-(MAX(RelErr!$D26,RelErr!$G26,RelErr!$J26)-MIN(RelErr!$D26,RelErr!$G26,RelErr!$J26))))	=> 0
G46	=IF(NOT(ISNUMBER(RelErr!$O26)),IF(RelErr!$O26="-","–",1),ABS(RelErr!$O26-(RawData!$H$13/RelErr!$A26*100)))	=> 0
H46	=IF(NOT(ISNUMBER(UncBudget!$I9)),IF(UncBudget!$I9="-","–",1),ABS(UncBudget!$I9-(UncBudget!$G9/SQRT(3))))	=> 0
I46	=IF(NOT(ISNUMBER(UncBudget!$N9)),IF(UncBudget!$N9="-","–",1),ABS(UncBudget!$N9-(UncBudget!$L9/SQRT(3))))	=> 0
J46	=IF(NOT(ISNUMBER(UncBudget!$AA9)),IF(UncBudget!$AA9="-","–",1),ABS(UncBudget!$AA9-(SQRT(UncBudget!$Q9^2+UncBudget!$T9^2+UncBudget!$W9^2+UncBudget!$Z9^2))))	=> 0
K46	=IF(NOT(ISNUMBER(UncBudget!$AB9)),IF(UncBudget!$AB9="-","–",1),ABS(UncBudget!$AB9-(SQRT(UncBudget!$I9^2+UncBudget!$N9^2+UncBudget!$AA9^2))))	=> 0
L46	=IF(NOT(ISNUMBER(UncBudget!$AE9)),IF(UncBudget!$AE9="-","–",1),ABS(UncBudget!$AE9-(UncBudget!$AB9*UncBudget!$AD9)))	=> 0
N46	=IF(NOT(ISNUMBER(RelErr!$D58)),IF(RelErr!$D58="-","–",1),ABS(RelErr!$D58-((RelErr!$B58-RelErr!$C58)/RelErr!$C58*100)))	=> 7.965850201685498e-15
O46	=IF(NOT(ISNUMBER(RelErr!$K58)),IF(RelErr!$K58="-","–",1),ABS(RelErr!$K58-((RelErr!$D58+RelErr!$G58+RelErr!$J58)/3)))	=> 0
P46	=IF(NOT(ISNUMBER(RelErr!$L58)),IF(RelErr!$L58="-","–",1),ABS(RelErr!$L58-(MAX(RelErr!$D58,RelErr!$G58,RelErr!$J58)-MIN(RelErr!$D58,RelErr!$G58,RelErr!$J58))))	=> 0
Q46	=IF(NOT(ISNUMBER(RelErr!$O58)),IF(RelErr!$O58="-","–",1),ABS(RelErr!$O58-(RawData!$H$39/RelErr!$A58*100)))	=> 0
R46	=IF(NOT(ISNUMBER(UncBudget!$I34)),IF(UncBudget!$I34="-","–",1),ABS(UncBudget!$I34-(UncBudget!$G34/SQRT(3))))	=> 0
S46	=IF(NOT(ISNUMBER(UncBudget!$N34)),IF(UncBudget!$N34="-","–",1),ABS(UncBudget!$N34-(UncBudget!$L34/SQRT(3))))	=> 0
T46	=IF(NOT(ISNUMBER(UncBudget!$AA34)),IF(UncBudget!$AA34="-","–",1),ABS(UncBudget!$AA34-(SQRT(UncBudget!$Q34^2+UncBudget!$T34^2+UncBudget!$W34^2+UncBudget!$Z34^2))))	=> 0
U46	=IF(NOT(ISNUMBER(UncBudget!$AB34)),IF(UncBudget!$AB34="-","–",1),ABS(UncBudget!$AB34-(SQRT(UncBudget!$I34^2+UncBudget!$N34^2+UncBudget!$AA34^2))))	=> 0
V46	=IF(NOT(ISNUMBER(UncBudget!$AE34)),IF(UncBudget!$AE34="-","–",1),ABS(UncBudget!$AE34-(UncBudget!$AB34*UncBudget!$AD34)))	=> 0
A47	=IF(RawData!$A$19="","-",RawData!$A$19)	=> 10
D47	=IF(NOT(ISNUMBER(RelErr!$D27)),IF(RelErr!$D27="-","–",1),ABS(RelErr!$D27-((RelErr!$B27-RelErr!$C27)/RelErr!$C27*100)))	=> 7.549516567451064e-15
E47	=IF(NOT(ISNUMBER(RelErr!$K27)),IF(RelErr!$K27="-","–",1),ABS(RelErr!$K27-((RelErr!$D27+RelErr!$G27+RelErr!$J27)/3)))	=> 0
F47	=IF(NOT(ISNUMBER(RelErr!$L27)),IF(RelErr!$L27="-","–",1),ABS(RelErr!$L27-(MAX(RelErr!$D27,RelErr!$G27,RelErr!$J27)-MIN(RelErr!$D27,RelErr!$G27,RelErr!$J27))))	=> 0
G47	=IF(NOT(ISNUMBER(RelErr!$O27)),IF(RelErr!$O27="-","–",1),ABS(RelErr!$O27-(RawData!$H$13/RelErr!$A27*100)))	=> 0
H47	=IF(NOT(ISNUMBER(UncBudget!$I10)),IF(UncBudget!$I10="-","–",1),ABS(UncBudget!$I10-(UncBudget!$G10/SQRT(3))))	=> 0
I47	=IF(NOT(ISNUMBER(UncBudget!$N10)),IF(UncBudget!$N10="-","–",1),ABS(UncBudget!$N10-(UncBudget!$L10/SQRT(3))))	=> 0
J47	=IF(NOT(ISNUMBER(UncBudget!$AA10)),IF(UncBudget!$AA10="-","–",1),ABS(UncBudget!$AA10-(SQRT(UncBudget!$Q10^2+UncBudget!$T10^2+UncBudget!$W10^2+UncBudget!$Z10^2))))	=> 0
K47	=IF(NOT(ISNUMBER(UncBudget!$AB10)),IF(UncBudget!$AB10="-","–",1),ABS(UncBudget!$AB10-(SQRT(UncBudget!$I10^2+UncBudget!$N10^2+UncBudget!$AA10^2))))	=> 0
L47	=IF(NOT(ISNUMBER(UncBudget!$AE10)),IF(UncBudget!$AE10="-","–",1),ABS(UncBudget!$AE10-(UncBudget!$AB10*UncBudget!$AD10)))	=> 0
N47	=IF(NOT(ISNUMBER(RelErr!$D59)),IF(RelErr!$D59="-","–",1),ABS(RelErr!$D59-((RelErr!$B59-RelErr!$C59)/RelErr!$C59*100)))	=> 5.134781488891349e-15
O47	=IF(NOT(ISNUMBER(RelErr!$K59)),IF(RelErr!$K59="-","–",1),ABS(RelErr!$K59-((RelErr!$D59+RelErr!$G59+RelErr!$J59)/3)))	=> 0
P47	=IF(NOT(ISNUMBER(RelErr!$L59)),IF(RelErr!$L59="-","–",1),ABS(RelErr!$L59-(MAX(RelErr!$D59,RelErr!$G59,RelErr!$J59)-MIN(RelErr!$D59,RelErr!$G59,RelErr!$J59))))	=> 0
Q47	=IF(NOT(ISNUMBER(RelErr!$O59)),IF(RelErr!$O59="-","–",1),ABS(RelErr!$O59-(RawData!$H$39/RelErr!$A59*100)))	=> 0
R47	=IF(NOT(ISNUMBER(UncBudget!$I35)),IF(UncBudget!$I35="-","–",1),ABS(UncBudget!$I35-(UncBudget!$G35/SQRT(3))))	=> 0
S47	=IF(NOT(ISNUMBER(UncBudget!$N35)),IF(UncBudget!$N35="-","–",1),ABS(UncBudget!$N35-(UncBudget!$L35/SQRT(3))))	=> 0
T47	=IF(NOT(ISNUMBER(UncBudget!$AA35)),IF(UncBudget!$AA35="-","–",1),ABS(UncBudget!$AA35-(SQRT(UncBudget!$Q35^2+UncBudget!$T35^2+UncBudget!$W35^2+UncBudget!$Z35^2))))	=> 0
U47	=IF(NOT(ISNUMBER(UncBudget!$AB35)),IF(UncBudget!$AB35="-","–",1),ABS(UncBudget!$AB35-(SQRT(UncBudget!$I35^2+UncBudget!$N35^2+UncBudget!$AA35^2))))	=> 0
V47	=IF(NOT(ISNUMBER(UncBudget!$AE35)),IF(UncBudget!$AE35="-","–",1),ABS(UncBudget!$AE35-(UncBudget!$AB35*UncBudget!$AD35)))	=> 0
A48	=IF(RawData!$A$20="","-",RawData!$A$20)	=> 15
D48	=IF(NOT(ISNUMBER(RelErr!$D28)),IF(RelErr!$D28="-","–",1),ABS(RelErr!$D28-((RelErr!$B28-RelErr!$C28)/RelErr!$C28*100)))	=> 4.3298697960381105e-15
E48	=IF(NOT(ISNUMBER(RelErr!$K28)),IF(RelErr!$K28="-","–",1),ABS(RelErr!$K28-((RelErr!$D28+RelErr!$G28+RelErr!$J28)/3)))	=> 0
F48	=IF(NOT(ISNUMBER(RelErr!$L28)),IF(RelErr!$L28="-","–",1),ABS(RelErr!$L28-(MAX(RelErr!$D28,RelErr!$G28,RelErr!$J28)-MIN(RelErr!$D28,RelErr!$G28,RelErr!$J28))))	=> 0
G48	=IF(NOT(ISNUMBER(RelErr!$O28)),IF(RelErr!$O28="-","–",1),ABS(RelErr!$O28-(RawData!$H$13/RelErr!$A28*100)))	=> 0
H48	=IF(NOT(ISNUMBER(UncBudget!$I11)),IF(UncBudget!$I11="-","–",1),ABS(UncBudget!$I11-(UncBudget!$G11/SQRT(3))))	=> 0
I48	=IF(NOT(ISNUMBER(UncBudget!$N11)),IF(UncBudget!$N11="-","–",1),ABS(UncBudget!$N11-(UncBudget!$L11/SQRT(3))))	=> 0
J48	=IF(NOT(ISNUMBER(UncBudget!$AA11)),IF(UncBudget!$AA11="-","–",1),ABS(UncBudget!$AA11-(SQRT(UncBudget!$Q11^2+UncBudget!$T11^2+UncBudget!$W11^2+UncBudget!$Z11^2))))	=> 0
K48	=IF(NOT(ISNUMBER(UncBudget!$AB11)),IF(UncBudget!$AB11="-","–",1),ABS(UncBudget!$AB11-(SQRT(UncBudget!$I11^2+UncBudget!$N11^2+UncBudget!$AA11^2))))	=> 0
L48	=IF(NOT(ISNUMBER(UncBudget!$AE11)),IF(UncBudget!$AE11="-","–",1),ABS(UncBudget!$AE11-(UncBudget!$AB11*UncBudget!$AD11)))	=> 0
N48	=IF(NOT(ISNUMBER(RelErr!$D60)),IF(RelErr!$D60="-","–",1),ABS(RelErr!$D60-((RelErr!$B60-RelErr!$C60)/RelErr!$C60*100)))	=> 9.492406860545088e-15
O48	=IF(NOT(ISNUMBER(RelErr!$K60)),IF(RelErr!$K60="-","–",1),ABS(RelErr!$K60-((RelErr!$D60+RelErr!$G60+RelErr!$J60)/3)))	=> 0
P48	=IF(NOT(ISNUMBER(RelErr!$L60)),IF(RelErr!$L60="-","–",1),ABS(RelErr!$L60-(MAX(RelErr!$D60,RelErr!$G60,RelErr!$J60)-MIN(RelErr!$D60,RelErr!$G60,RelErr!$J60))))	=> 0
Q48	=IF(NOT(ISNUMBER(RelErr!$O60)),IF(RelErr!$O60="-","–",1),ABS(RelErr!$O60-(RawData!$H$39/RelErr!$A60*100)))	=> 0
R48	=IF(NOT(ISNUMBER(UncBudget!$I36)),IF(UncBudget!$I36="-","–",1),ABS(UncBudget!$I36-(UncBudget!$G36/SQRT(3))))	=> 0
S48	=IF(NOT(ISNUMBER(UncBudget!$N36)),IF(UncBudget!$N36="-","–",1),ABS(UncBudget!$N36-(UncBudget!$L36/SQRT(3))))	=> 0
T48	=IF(NOT(ISNUMBER(UncBudget!$AA36)),IF(UncBudget!$AA36="-","–",1),ABS(UncBudget!$AA36-(SQRT(UncBudget!$Q36^2+UncBudget!$T36^2+UncBudget!$W36^2+UncBudget!$Z36^2))))	=> 0
U48	=IF(NOT(ISNUMBER(UncBudget!$AB36)),IF(UncBudget!$AB36="-","–",1),ABS(UncBudget!$AB36-(SQRT(UncBudget!$I36^2+UncBudget!$N36^2+UncBudget!$AA36^2))))	=> 0
V48	=IF(NOT(ISNUMBER(UncBudget!$AE36)),IF(UncBudget!$AE36="-","–",1),ABS(UncBudget!$AE36-(UncBudget!$AB36*UncBudget!$AD36)))	=> 0
A49	=IF(RawData!$A$21="","-",RawData!$A$21)	=> 20
D49	=IF(NOT(ISNUMBER(RelErr!$D29)),IF(RelErr!$D29="-","–",1),ABS(RelErr!$D29-((RelErr!$B29-RelErr!$C29)/RelErr!$C29*100)))	=> 3.4416913763379853e-15
E49	=IF(NOT(ISNUMBER(RelErr!$K29)),IF(RelErr!$K29="-","–",1),ABS(RelErr!$K29-((RelErr!$D29+RelErr!$G29+RelErr!$J29)/3)))	=> 0
F49	=IF(NOT(ISNUMBER(RelErr!$L29)),IF(RelErr!$L29="-","–",1),ABS(RelErr!$L29-(MAX(RelErr!$D29,RelErr!$G29,RelErr!$J29)-MIN(RelErr!$D29,RelErr!$G29,RelErr!$J29))))	=> 0
G49	=IF(NOT(ISNUMBER(RelErr!$O29)),IF(RelErr!$O29="-","–",1),ABS(RelErr!$O29-(RawData!$H$13/RelErr!$A29*100)))	=> 0
H49	=IF(NOT(ISNUMBER(UncBudget!$I12)),IF(UncBudget!$I12="-","–",1),ABS(UncBudget!$I12-(UncBudget!$G12/SQRT(3))))	=> 0
I49	=IF(NOT(ISNUMBER(UncBudget!$N12)),IF(UncBudget!$N12="-","–",1),ABS(UncBudget!$N12-(UncBudget!$L12/SQRT(3))))	=> 0
J49	=IF(NOT(ISNUMBER(UncBudget!$AA12)),IF(UncBudget!$AA12="-","–",1),ABS(UncBudget!$AA12-(SQRT(UncBudget!$Q12^2+UncBudget!$T12^2+UncBudget!$W12^2+UncBudget!$Z12^2))))	=> 0
K49	=IF(NOT(ISNUMBER(UncBudget!$AB12)),IF(UncBudget!$AB12="-","–",1),ABS(UncBudget!$AB12-(SQRT(UncBudget!$I12^2+UncBudget!$N12^2+UncBudget!$AA12^2))))	=> 0
L49	=IF(NOT(ISNUMBER(UncBudget!$AE12)),IF(UncBudget!$AE12="-","–",1),ABS(UncBudget!$AE12-(UncBudget!$AB12*UncBudget!$AD12)))	=> 0
N49	=IF(NOT(ISNUMBER(RelErr!$D61)),IF(RelErr!$D61="-","–",1),ABS(RelErr!$D61-((RelErr!$B61-RelErr!$C61)/RelErr!$C61*100)))	=> 7.216449660063518e-15
O49	=IF(NOT(ISNUMBER(RelErr!$K61)),IF(RelErr!$K61="-","–",1),ABS(RelErr!$K61-((RelErr!$D61+RelErr!$G61+RelErr!$J61)/3)))	=> 0
P49	=IF(NOT(ISNUMBER(RelErr!$L61)),IF(RelErr!$L61="-","–",1),ABS(RelErr!$L61-(MAX(RelErr!$D61,RelErr!$G61,RelErr!$J61)-MIN(RelErr!$D61,RelErr!$G61,RelErr!$J61))))	=> 0
Q49	=IF(NOT(ISNUMBER(RelErr!$O61)),IF(RelErr!$O61="-","–",1),ABS(RelErr!$O61-(RawData!$H$39/RelErr!$A61*100)))	=> 0
R49	=IF(NOT(ISNUMBER(UncBudget!$I37)),IF(UncBudget!$I37="-","–",1),ABS(UncBudget!$I37-(UncBudget!$G37/SQRT(3))))	=> 0
S49	=IF(NOT(ISNUMBER(UncBudget!$N37)),IF(UncBudget!$N37="-","–",1),ABS(UncBudget!$N37-(UncBudget!$L37/SQRT(3))))	=> 0
T49	=IF(NOT(ISNUMBER(UncBudget!$AA37)),IF(UncBudget!$AA37="-","–",1),ABS(UncBudget!$AA37-(SQRT(UncBudget!$Q37^2+UncBudget!$T37^2+UncBudget!$W37^2+UncBudget!$Z37^2))))	=> 0
U49	=IF(NOT(ISNUMBER(UncBudget!$AB37)),IF(UncBudget!$AB37="-","–",1),ABS(UncBudget!$AB37-(SQRT(UncBudget!$I37^2+UncBudget!$N37^2+UncBudget!$AA37^2))))	=> 0
V49	=IF(NOT(ISNUMBER(UncBudget!$AE37)),IF(UncBudget!$AE37="-","–",1),ABS(UncBudget!$AE37-(UncBudget!$AB37*UncBudget!$AD37)))	=> 0
A50	=IF(RawData!$A$22="","-",RawData!$A$22)	=> 25
D50	=IF(NOT(ISNUMBER(RelErr!$D30)),IF(RelErr!$D30="-","–",1),ABS(RelErr!$D30-((RelErr!$B30-RelErr!$C30)/RelErr!$C30*100)))	=> 8.770761894538737e-15
E50	=IF(NOT(ISNUMBER(RelErr!$K30)),IF(RelErr!$K30="-","–",1),ABS(RelErr!$K30-((RelErr!$D30+RelErr!$G30+RelErr!$J30)/3)))	=> 0
F50	=IF(NOT(ISNUMBER(RelErr!$L30)),IF(RelErr!$L30="-","–",1),ABS(RelErr!$L30-(MAX(RelErr!$D30,RelErr!$G30,RelErr!$J30)-MIN(RelErr!$D30,RelErr!$G30,RelErr!$J30))))	=> 0
G50	=IF(NOT(ISNUMBER(RelErr!$O30)),IF(RelErr!$O30="-","–",1),ABS(RelErr!$O30-(RawData!$H$13/RelErr!$A30*100)))	=> 0
H50	=IF(NOT(ISNUMBER(UncBudget!$I13)),IF(UncBudget!$I13="-","–",1),ABS(UncBudget!$I13-(UncBudget!$G13/SQRT(3))))	=> 0
I50	=IF(NOT(ISNUMBER(UncBudget!$N13)),IF(UncBudget!$N13="-","–",1),ABS(UncBudget!$N13-(UncBudget!$L13/SQRT(3))))	=> 0
J50	=IF(NOT(ISNUMBER(UncBudget!$AA13)),IF(UncBudget!$AA13="-","–",1),ABS(UncBudget!$AA13-(SQRT(UncBudget!$Q13^2+UncBudget!$T13^2+UncBudget!$W13^2+UncBudget!$Z13^2))))	=> 0
K50	=IF(NOT(ISNUMBER(UncBudget!$AB13)),IF(UncBudget!$AB13="-","–",1),ABS(UncBudget!$AB13-(SQRT(UncBudget!$I13^2+UncBudget!$N13^2+UncBudget!$AA13^2))))	=> 0
L50	=IF(NOT(ISNUMBER(UncBudget!$AE13)),IF(UncBudget!$AE13="-","–",1),ABS(UncBudget!$AE13-(UncBudget!$AB13*UncBudget!$AD13)))	=> 0
N50	=IF(NOT(ISNUMBER(RelErr!$D62)),IF(RelErr!$D62="-","–",1),ABS(RelErr!$D62-((RelErr!$B62-RelErr!$C62)/RelErr!$C62*100)))	=> 5.995204332975845e-15
O50	=IF(NOT(ISNUMBER(RelErr!$K62)),IF(RelErr!$K62="-","–",1),ABS(RelErr!$K62-((RelErr!$D62+RelErr!$G62+RelErr!$J62)/3)))	=> 0
P50	=IF(NOT(ISNUMBER(RelErr!$L62)),IF(RelErr!$L62="-","–",1),ABS(RelErr!$L62-(MAX(RelErr!$D62,RelErr!$G62,RelErr!$J62)-MIN(RelErr!$D62,RelErr!$G62,RelErr!$J62))))	=> 0
Q50	=IF(NOT(ISNUMBER(RelErr!$O62)),IF(RelErr!$O62="-","–",1),ABS(RelErr!$O62-(RawData!$H$39/RelErr!$A62*100)))	=> 0
R50	=IF(NOT(ISNUMBER(UncBudget!$I38)),IF(UncBudget!$I38="-","–",1),ABS(UncBudget!$I38-(UncBudget!$G38/SQRT(3))))	=> 0
S50	=IF(NOT(ISNUMBER(UncBudget!$N38)),IF(UncBudget!$N38="-","–",1),ABS(UncBudget!$N38-(UncBudget!$L38/SQRT(3))))	=> 0
T50	=IF(NOT(ISNUMBER(UncBudget!$AA38)),IF(UncBudget!$AA38="-","–",1),ABS(UncBudget!$AA38-(SQRT(UncBudget!$Q38^2+UncBudget!$T38^2+UncBudget!$W38^2+UncBudget!$Z38^2))))	=> 0
U50	=IF(NOT(ISNUMBER(UncBudget!$AB38)),IF(UncBudget!$AB38="-","–",1),ABS(UncBudget!$AB38-(SQRT(UncBudget!$I38^2+UncBudget!$N38^2+UncBudget!$AA38^2))))	=> 0
V50	=IF(NOT(ISNUMBER(UncBudget!$AE38)),IF(UncBudget!$AE38="-","–",1),ABS(UncBudget!$AE38-(UncBudget!$AB38*UncBudget!$AD38)))	=> 0
A51	=IF(RawData!$A$23="","-",RawData!$A$23)	=> 30
D51	=IF(NOT(ISNUMBER(RelErr!$D31)),IF(RelErr!$D31="-","–",1),ABS(RelErr!$D31-((RelErr!$B31-RelErr!$C31)/RelErr!$C31*100)))	=> 5.662137425588298e-15
E51	=IF(NOT(ISNUMBER(RelErr!$K31)),IF(RelErr!$K31="-","–",1),ABS(RelErr!$K31-((RelErr!$D31+RelErr!$G31+RelErr!$J31)/3)))	=> 0
F51	=IF(NOT(ISNUMBER(RelErr!$L31)),IF(RelErr!$L31="-","–",1),ABS(RelErr!$L31-(MAX(RelErr!$D31,RelErr!$G31,RelErr!$J31)-MIN(RelErr!$D31,RelErr!$G31,RelErr!$J31))))	=> 0
G51	=IF(NOT(ISNUMBER(RelErr!$O31)),IF(RelErr!$O31="-","–",1),ABS(RelErr!$O31-(RawData!$H$13/RelErr!$A31*100)))	=> 0
H51	=IF(NOT(ISNUMBER(UncBudget!$I14)),IF(UncBudget!$I14="-","–",1),ABS(UncBudget!$I14-(UncBudget!$G14/SQRT(3))))	=> 0
I51	=IF(NOT(ISNUMBER(UncBudget!$N14)),IF(UncBudget!$N14="-","–",1),ABS(UncBudget!$N14-(UncBudget!$L14/SQRT(3))))	=> 0
J51	=IF(NOT(ISNUMBER(UncBudget!$AA14)),IF(UncBudget!$AA14="-","–",1),ABS(UncBudget!$AA14-(SQRT(UncBudget!$Q14^2+UncBudget!$T14^2+UncBudget!$W14^2+UncBudget!$Z14^2))))	=> 0
K51	=IF(NOT(ISNUMBER(UncBudget!$AB14)),IF(UncBudget!$AB14="-","–",1),ABS(UncBudget!$AB14-(SQRT(UncBudget!$I14^2+UncBudget!$N14^2+UncBudget!$AA14^2))))	=> 0
L51	=IF(NOT(ISNUMBER(UncBudget!$AE14)),IF(UncBudget!$AE14="-","–",1),ABS(UncBudget!$AE14-(UncBudget!$AB14*UncBudget!$AD14)))	=> 0
N51	=IF(NOT(ISNUMBER(RelErr!$D63)),IF(RelErr!$D63="-","–",1),ABS(RelErr!$D63-((RelErr!$B63-RelErr!$C63)/RelErr!$C63*100)))	=> 9.658940314238862e-15
O51	=IF(NOT(ISNUMBER(RelErr!$K63)),IF(RelErr!$K63="-","–",1),ABS(RelErr!$K63-((RelErr!$D63+RelErr!$G63+RelErr!$J63)/3)))	=> 0
P51	=IF(NOT(ISNUMBER(RelErr!$L63)),IF(RelErr!$L63="-","–",1),ABS(RelErr!$L63-(MAX(RelErr!$D63,RelErr!$G63,RelErr!$J63)-MIN(RelErr!$D63,RelErr!$G63,RelErr!$J63))))	=> 0
Q51	=IF(NOT(ISNUMBER(RelErr!$O63)),IF(RelErr!$O63="-","–",1),ABS(RelErr!$O63-(RawData!$H$39/RelErr!$A63*100)))	=> 0
R51	=IF(NOT(ISNUMBER(UncBudget!$I39)),IF(UncBudget!$I39="-","–",1),ABS(UncBudget!$I39-(UncBudget!$G39/SQRT(3))))	=> 0
S51	=IF(NOT(ISNUMBER(UncBudget!$N39)),IF(UncBudget!$N39="-","–",1),ABS(UncBudget!$N39-(UncBudget!$L39/SQRT(3))))	=> 0
T51	=IF(NOT(ISNUMBER(UncBudget!$AA39)),IF(UncBudget!$AA39="-","–",1),ABS(UncBudget!$AA39-(SQRT(UncBudget!$Q39^2+UncBudget!$T39^2+UncBudget!$W39^2+UncBudget!$Z39^2))))	=> 0
U51	=IF(NOT(ISNUMBER(UncBudget!$AB39)),IF(UncBudget!$AB39="-","–",1),ABS(UncBudget!$AB39-(SQRT(UncBudget!$I39^2+UncBudget!$N39^2+UncBudget!$AA39^2))))	=> 0
V51	=IF(NOT(ISNUMBER(UncBudget!$AE39)),IF(UncBudget!$AE39="-","–",1),ABS(UncBudget!$AE39-(UncBudget!$AB39*UncBudget!$AD39)))	=> 0
A52	=IF(RawData!$A$24="","-",RawData!$A$24)	=> 40
D52	=IF(NOT(ISNUMBER(RelErr!$D32)),IF(RelErr!$D32="-","–",1),ABS(RelErr!$D32-((RelErr!$B32-RelErr!$C32)/RelErr!$C32*100)))	=> 1.5210055437364645e-14
E52	=IF(NOT(ISNUMBER(RelErr!$K32)),IF(RelErr!$K32="-","–",1),ABS(RelErr!$K32-((RelErr!$D32+RelErr!$G32+RelErr!$J32)/3)))	=> 0
F52	=IF(NOT(ISNUMBER(RelErr!$L32)),IF(RelErr!$L32="-","–",1),ABS(RelErr!$L32-(MAX(RelErr!$D32,RelErr!$G32,RelErr!$J32)-MIN(RelErr!$D32,RelErr!$G32,RelErr!$J32))))	=> 0
G52	=IF(NOT(ISNUMBER(RelErr!$O32)),IF(RelErr!$O32="-","–",1),ABS(RelErr!$O32-(RawData!$H$13/RelErr!$A32*100)))	=> 0
H52	=IF(NOT(ISNUMBER(UncBudget!$I15)),IF(UncBudget!$I15="-","–",1),ABS(UncBudget!$I15-(UncBudget!$G15/SQRT(3))))	=> 0
I52	=IF(NOT(ISNUMBER(UncBudget!$N15)),IF(UncBudget!$N15="-","–",1),ABS(UncBudget!$N15-(UncBudget!$L15/SQRT(3))))	=> 0
J52	=IF(NOT(ISNUMBER(UncBudget!$AA15)),IF(UncBudget!$AA15="-","–",1),ABS(UncBudget!$AA15-(SQRT(UncBudget!$Q15^2+UncBudget!$T15^2+UncBudget!$W15^2+UncBudget!$Z15^2))))	=> 0
K52	=IF(NOT(ISNUMBER(UncBudget!$AB15)),IF(UncBudget!$AB15="-","–",1),ABS(UncBudget!$AB15-(SQRT(UncBudget!$I15^2+UncBudget!$N15^2+UncBudget!$AA15^2))))	=> 0
L52	=IF(NOT(ISNUMBER(UncBudget!$AE15)),IF(UncBudget!$AE15="-","–",1),ABS(UncBudget!$AE15-(UncBudget!$AB15*UncBudget!$AD15)))	=> 0
N52	=IF(NOT(ISNUMBER(RelErr!$D64)),IF(RelErr!$D64="-","–",1),ABS(RelErr!$D64-((RelErr!$B64-RelErr!$C64)/RelErr!$C64*100)))	=> 1.0103029524088925e-14
O52	=IF(NOT(ISNUMBER(RelErr!$K64)),IF(RelErr!$K64="-","–",1),ABS(RelErr!$K64-((RelErr!$D64+RelErr!$G64+RelErr!$J64)/3)))	=> 0
P52	=IF(NOT(ISNUMBER(RelErr!$L64)),IF(RelErr!$L64="-","–",1),ABS(RelErr!$L64-(MAX(RelErr!$D64,RelErr!$G64,RelErr!$J64)-MIN(RelErr!$D64,RelErr!$G64,RelErr!$J64))))	=> 0
Q52	=IF(NOT(ISNUMBER(RelErr!$O64)),IF(RelErr!$O64="-","–",1),ABS(RelErr!$O64-(RawData!$H$39/RelErr!$A64*100)))	=> 0
R52	=IF(NOT(ISNUMBER(UncBudget!$I40)),IF(UncBudget!$I40="-","–",1),ABS(UncBudget!$I40-(UncBudget!$G40/SQRT(3))))	=> 0
S52	=IF(NOT(ISNUMBER(UncBudget!$N40)),IF(UncBudget!$N40="-","–",1),ABS(UncBudget!$N40-(UncBudget!$L40/SQRT(3))))	=> 0
T52	=IF(NOT(ISNUMBER(UncBudget!$AA40)),IF(UncBudget!$AA40="-","–",1),ABS(UncBudget!$AA40-(SQRT(UncBudget!$Q40^2+UncBudget!$T40^2+UncBudget!$W40^2+UncBudget!$Z40^2))))	=> 0
U52	=IF(NOT(ISNUMBER(UncBudget!$AB40)),IF(UncBudget!$AB40="-","–",1),ABS(UncBudget!$AB40-(SQRT(UncBudget!$I40^2+UncBudget!$N40^2+UncBudget!$AA40^2))))	=> 0
V52	=IF(NOT(ISNUMBER(UncBudget!$AE40)),IF(UncBudget!$AE40="-","–",1),ABS(UncBudget!$AE40-(UncBudget!$AB40*UncBudget!$AD40)))	=> 0
A53	=IF(RawData!$A$25="","-",RawData!$A$25)	=> 50
D53	=IF(NOT(ISNUMBER(RelErr!$D33)),IF(RelErr!$D33="-","–",1),ABS(RelErr!$D33-((RelErr!$B33-RelErr!$C33)/RelErr!$C33*100)))	=> 1.1102230246251565e-15
E53	=IF(NOT(ISNUMBER(RelErr!$K33)),IF(RelErr!$K33="-","–",1),ABS(RelErr!$K33-((RelErr!$D33+RelErr!$G33+RelErr!$J33)/3)))	=> 0
F53	=IF(NOT(ISNUMBER(RelErr!$L33)),IF(RelErr!$L33="-","–",1),ABS(RelErr!$L33-(MAX(RelErr!$D33,RelErr!$G33,RelErr!$J33)-MIN(RelErr!$D33,RelErr!$G33,RelErr!$J33))))	=> 0
G53	=IF(NOT(ISNUMBER(RelErr!$O33)),IF(RelErr!$O33="-","–",1),ABS(RelErr!$O33-(RawData!$H$13/RelErr!$A33*100)))	=> 0
H53	=IF(NOT(ISNUMBER(UncBudget!$I16)),IF(UncBudget!$I16="-","–",1),ABS(UncBudget!$I16-(UncBudget!$G16/SQRT(3))))	=> 0
I53	=IF(NOT(ISNUMBER(UncBudget!$N16)),IF(UncBudget!$N16="-","–",1),ABS(UncBudget!$N16-(UncBudget!$L16/SQRT(3))))	=> 0
J53	=IF(NOT(ISNUMBER(UncBudget!$AA16)),IF(UncBudget!$AA16="-","–",1),ABS(UncBudget!$AA16-(SQRT(UncBudget!$Q16^2+UncBudget!$T16^2+UncBudget!$W16^2+UncBudget!$Z16^2))))	=> 0
K53	=IF(NOT(ISNUMBER(UncBudget!$AB16)),IF(UncBudget!$AB16="-","–",1),ABS(UncBudget!$AB16-(SQRT(UncBudget!$I16^2+UncBudget!$N16^2+UncBudget!$AA16^2))))	=> 0
L53	=IF(NOT(ISNUMBER(UncBudget!$AE16)),IF(UncBudget!$AE16="-","–",1),ABS(UncBudget!$AE16-(UncBudget!$AB16*UncBudget!$AD16)))	=> 0
N53	=IF(NOT(ISNUMBER(RelErr!$D65)),IF(RelErr!$D65="-","–",1),ABS(RelErr!$D65-((RelErr!$B65-RelErr!$C65)/RelErr!$C65*100)))	=> 2.4424906541753444e-15
O53	=IF(NOT(ISNUMBER(RelErr!$K65)),IF(RelErr!$K65="-","–",1),ABS(RelErr!$K65-((RelErr!$D65+RelErr!$G65+RelErr!$J65)/3)))	=> 0
P53	=IF(NOT(ISNUMBER(RelErr!$L65)),IF(RelErr!$L65="-","–",1),ABS(RelErr!$L65-(MAX(RelErr!$D65,RelErr!$G65,RelErr!$J65)-MIN(RelErr!$D65,RelErr!$G65,RelErr!$J65))))	=> 0
Q53	=IF(NOT(ISNUMBER(RelErr!$O65)),IF(RelErr!$O65="-","–",1),ABS(RelErr!$O65-(RawData!$H$39/RelErr!$A65*100)))	=> 0
R53	=IF(NOT(ISNUMBER(UncBudget!$I41)),IF(UncBudget!$I41="-","–",1),ABS(UncBudget!$I41-(UncBudget!$G41/SQRT(3))))	=> 0
S53	=IF(NOT(ISNUMBER(UncBudget!$N41)),IF(UncBudget!$N41="-","–",1),ABS(UncBudget!$N41-(UncBudget!$L41/SQRT(3))))	=> 0
T53	=IF(NOT(ISNUMBER(UncBudget!$AA41)),IF(UncBudget!$AA41="-","–",1),ABS(UncBudget!$AA41-(SQRT(UncBudget!$Q41^2+UncBudget!$T41^2+UncBudget!$W41^2+UncBudget!$Z41^2))))	=> 0
U53	=IF(NOT(ISNUMBER(UncBudget!$AB41)),IF(UncBudget!$AB41="-","–",1),ABS(UncBudget!$AB41-(SQRT(UncBudget!$I41^2+UncBudget!$N41^2+UncBudget!$AA41^2))))	=> 0
V53	=IF(NOT(ISNUMBER(UncBudget!$AE41)),IF(UncBudget!$AE41="-","–",1),ABS(UncBudget!$AE41-(UncBudget!$AB41*UncBudget!$AD41)))	=> 0
A54	=IF(RawData!$A$26="","-",RawData!$A$26)	=> '-'
D54	=IF(NOT(ISNUMBER(RelErr!$D34)),IF(RelErr!$D34="-","–",1),ABS(RelErr!$D34-((RelErr!$B34-RelErr!$C34)/RelErr!$C34*100)))	=> '–'
E54	=IF(NOT(ISNUMBER(RelErr!$K34)),IF(RelErr!$K34="-","–",1),ABS(RelErr!$K34-((RelErr!$D34+RelErr!$G34+RelErr!$J34)/3)))	=> '–'
F54	=IF(NOT(ISNUMBER(RelErr!$L34)),IF(RelErr!$L34="-","–",1),ABS(RelErr!$L34-(MAX(RelErr!$D34,RelErr!$G34,RelErr!$J34)-MIN(RelErr!$D34,RelErr!$G34,RelErr!$J34))))	=> '–'
G54	=IF(NOT(ISNUMBER(RelErr!$O34)),IF(RelErr!$O34="-","–",1),ABS(RelErr!$O34-(RawData!$H$13/RelErr!$A34*100)))	=> '–'
H54	=IF(NOT(ISNUMBER(UncBudget!$I17)),IF(UncBudget!$I17="-","–",1),ABS(UncBudget!$I17-(UncBudget!$G17/SQRT(3))))	=> '–'
I54	=IF(NOT(ISNUMBER(UncBudget!$N17)),IF(UncBudget!$N17="-","–",1),ABS(UncBudget!$N17-(UncBudget!$L17/SQRT(3))))	=> '–'
J54	=IF(NOT(ISNUMBER(UncBudget!$AA17)),IF(UncBudget!$AA17="-","–",1),ABS(UncBudget!$AA17-(SQRT(UncBudget!$Q17^2+UncBudget!$T17^2+UncBudget!$W17^2+UncBudget!$Z17^2))))	=> '–'
K54	=IF(NOT(ISNUMBER(UncBudget!$AB17)),IF(UncBudget!$AB17="-","–",1),ABS(UncBudget!$AB17-(SQRT(UncBudget!$I17^2+UncBudget!$N17^2+UncBudget!$AA17^2))))	=> '–'
L54	=IF(NOT(ISNUMBER(UncBudget!$AE17)),IF(UncBudget!$AE17="-","–",1),ABS(UncBudget!$AE17-(UncBudget!$AB17*UncBudget!$AD17)))	=> '–'
N54	=IF(NOT(ISNUMBER(RelErr!$D66)),IF(RelErr!$D66="-","–",1),ABS(RelErr!$D66-((RelErr!$B66-RelErr!$C66)/RelErr!$C66*100)))	=> '–'
O54	=IF(NOT(ISNUMBER(RelErr!$K66)),IF(RelErr!$K66="-","–",1),ABS(RelErr!$K66-((RelErr!$D66+RelErr!$G66+RelErr!$J66)/3)))	=> '–'
P54	=IF(NOT(ISNUMBER(RelErr!$L66)),IF(RelErr!$L66="-","–",1),ABS(RelErr!$L66-(MAX(RelErr!$D66,RelErr!$G66,RelErr!$J66)-MIN(RelErr!$D66,RelErr!$G66,RelErr!$J66))))	=> '–'
Q54	=IF(NOT(ISNUMBER(RelErr!$O66)),IF(RelErr!$O66="-","–",1),ABS(RelErr!$O66-(RawData!$H$39/RelErr!$A66*100)))	=> '–'
R54	=IF(NOT(ISNUMBER(UncBudget!$I42)),IF(UncBudget!$I42="-","–",1),ABS(UncBudget!$I42-(UncBudget!$G42/SQRT(3))))	=> '–'
S54	=IF(NOT(ISNUMBER(UncBudget!$N42)),IF(UncBudget!$N42="-","–",1),ABS(UncBudget!$N42-(UncBudget!$L42/SQRT(3))))	=> '–'
T54	=IF(NOT(ISNUMBER(UncBudget!$AA42)),IF(UncBudget!$AA42="-","–",1),ABS(UncBudget!$AA42-(SQRT(UncBudget!$Q42^2+UncBudget!$T42^2+UncBudget!$W42^2+UncBudget!$Z42^2))))	=> '–'
U54	=IF(NOT(ISNUMBER(UncBudget!$AB42)),IF(UncBudget!$AB42="-","–",1),ABS(UncBudget!$AB42-(SQRT(UncBudget!$I42^2+UncBudget!$N42^2+UncBudget!$AA42^2))))	=> '–'
V54	=IF(NOT(ISNUMBER(UncBudget!$AE42)),IF(UncBudget!$AE42="-","–",1),ABS(UncBudget!$AE42-(UncBudget!$AB42*UncBudget!$AD42)))	=> '–'
A55	=IF(RawData!$A$27="","-",RawData!$A$27)	=> '-'
D55	=IF(NOT(ISNUMBER(RelErr!$D35)),IF(RelErr!$D35="-","–",1),ABS(RelErr!$D35-((RelErr!$B35-RelErr!$C35)/RelErr!$C35*100)))	=> '–'
E55	=IF(NOT(ISNUMBER(RelErr!$K35)),IF(RelErr!$K35="-","–",1),ABS(RelErr!$K35-((RelErr!$D35+RelErr!$G35+RelErr!$J35)/3)))	=> '–'
F55	=IF(NOT(ISNUMBER(RelErr!$L35)),IF(RelErr!$L35="-","–",1),ABS(RelErr!$L35-(MAX(RelErr!$D35,RelErr!$G35,RelErr!$J35)-MIN(RelErr!$D35,RelErr!$G35,RelErr!$J35))))	=> '–'
G55	=IF(NOT(ISNUMBER(RelErr!$O35)),IF(RelErr!$O35="-","–",1),ABS(RelErr!$O35-(RawData!$H$13/RelErr!$A35*100)))	=> '–'
H55	=IF(NOT(ISNUMBER(UncBudget!$I18)),IF(UncBudget!$I18="-","–",1),ABS(UncBudget!$I18-(UncBudget!$G18/SQRT(3))))	=> '–'
I55	=IF(NOT(ISNUMBER(UncBudget!$N18)),IF(UncBudget!$N18="-","–",1),ABS(UncBudget!$N18-(UncBudget!$L18/SQRT(3))))	=> '–'
J55	=IF(NOT(ISNUMBER(UncBudget!$AA18)),IF(UncBudget!$AA18="-","–",1),ABS(UncBudget!$AA18-(SQRT(UncBudget!$Q18^2+UncBudget!$T18^2+UncBudget!$W18^2+UncBudget!$Z18^2))))	=> '–'
K55	=IF(NOT(ISNUMBER(UncBudget!$AB18)),IF(UncBudget!$AB18="-","–",1),ABS(UncBudget!$AB18-(SQRT(UncBudget!$I18^2+UncBudget!$N18^2+UncBudget!$AA18^2))))	=> '–'
L55	=IF(NOT(ISNUMBER(UncBudget!$AE18)),IF(UncBudget!$AE18="-","–",1),ABS(UncBudget!$AE18-(UncBudget!$AB18*UncBudget!$AD18)))	=> '–'
N55	=IF(NOT(ISNUMBER(RelErr!$D67)),IF(RelErr!$D67="-","–",1),ABS(RelErr!$D67-((RelErr!$B67-RelErr!$C67)/RelErr!$C67*100)))	=> '–'
O55	=IF(NOT(ISNUMBER(RelErr!$K67)),IF(RelErr!$K67="-","–",1),ABS(RelErr!$K67-((RelErr!$D67+RelErr!$G67+RelErr!$J67)/3)))	=> '–'
P55	=IF(NOT(ISNUMBER(RelErr!$L67)),IF(RelErr!$L67="-","–",1),ABS(RelErr!$L67-(MAX(RelErr!$D67,RelErr!$G67,RelErr!$J67)-MIN(RelErr!$D67,RelErr!$G67,RelErr!$J67))))	=> '–'
Q55	=IF(NOT(ISNUMBER(RelErr!$O67)),IF(RelErr!$O67="-","–",1),ABS(RelErr!$O67-(RawData!$H$39/RelErr!$A67*100)))	=> '–'
R55	=IF(NOT(ISNUMBER(UncBudget!$I43)),IF(UncBudget!$I43="-","–",1),ABS(UncBudget!$I43-(UncBudget!$G43/SQRT(3))))	=> '–'
S55	=IF(NOT(ISNUMBER(UncBudget!$N43)),IF(UncBudget!$N43="-","–",1),ABS(UncBudget!$N43-(UncBudget!$L43/SQRT(3))))	=> '–'
T55	=IF(NOT(ISNUMBER(UncBudget!$AA43)),IF(UncBudget!$AA43="-","–",1),ABS(UncBudget!$AA43-(SQRT(UncBudget!$Q43^2+UncBudget!$T43^2+UncBudget!$W43^2+UncBudget!$Z43^2))))	=> '–'
U55	=IF(NOT(ISNUMBER(UncBudget!$AB43)),IF(UncBudget!$AB43="-","–",1),ABS(UncBudget!$AB43-(SQRT(UncBudget!$I43^2+UncBudget!$N43^2+UncBudget!$AA43^2))))	=> '–'
V55	=IF(NOT(ISNUMBER(UncBudget!$AE43)),IF(UncBudget!$AE43="-","–",1),ABS(UncBudget!$AE43-(UncBudget!$AB43*UncBudget!$AD43)))	=> '–'
A56	=IF(RawData!$A$28="","-",RawData!$A$28)	=> '-'
D56	=IF(NOT(ISNUMBER(RelErr!$D36)),IF(RelErr!$D36="-","–",1),ABS(RelErr!$D36-((RelErr!$B36-RelErr!$C36)/RelErr!$C36*100)))	=> '–'
E56	=IF(NOT(ISNUMBER(RelErr!$K36)),IF(RelErr!$K36="-","–",1),ABS(RelErr!$K36-((RelErr!$D36+RelErr!$G36+RelErr!$J36)/3)))	=> '–'
F56	=IF(NOT(ISNUMBER(RelErr!$L36)),IF(RelErr!$L36="-","–",1),ABS(RelErr!$L36-(MAX(RelErr!$D36,RelErr!$G36,RelErr!$J36)-MIN(RelErr!$D36,RelErr!$G36,RelErr!$J36))))	=> '–'
G56	=IF(NOT(ISNUMBER(RelErr!$O36)),IF(RelErr!$O36="-","–",1),ABS(RelErr!$O36-(RawData!$H$13/RelErr!$A36*100)))	=> '–'
H56	=IF(NOT(ISNUMBER(UncBudget!$I19)),IF(UncBudget!$I19="-","–",1),ABS(UncBudget!$I19-(UncBudget!$G19/SQRT(3))))	=> '–'
I56	=IF(NOT(ISNUMBER(UncBudget!$N19)),IF(UncBudget!$N19="-","–",1),ABS(UncBudget!$N19-(UncBudget!$L19/SQRT(3))))	=> '–'
J56	=IF(NOT(ISNUMBER(UncBudget!$AA19)),IF(UncBudget!$AA19="-","–",1),ABS(UncBudget!$AA19-(SQRT(UncBudget!$Q19^2+UncBudget!$T19^2+UncBudget!$W19^2+UncBudget!$Z19^2))))	=> '–'
K56	=IF(NOT(ISNUMBER(UncBudget!$AB19)),IF(UncBudget!$AB19="-","–",1),ABS(UncBudget!$AB19-(SQRT(UncBudget!$I19^2+UncBudget!$N19^2+UncBudget!$AA19^2))))	=> '–'
L56	=IF(NOT(ISNUMBER(UncBudget!$AE19)),IF(UncBudget!$AE19="-","–",1),ABS(UncBudget!$AE19-(UncBudget!$AB19*UncBudget!$AD19)))	=> '–'
N56	=IF(NOT(ISNUMBER(RelErr!$D68)),IF(RelErr!$D68="-","–",1),ABS(RelErr!$D68-((RelErr!$B68-RelErr!$C68)/RelErr!$C68*100)))	=> '–'
O56	=IF(NOT(ISNUMBER(RelErr!$K68)),IF(RelErr!$K68="-","–",1),ABS(RelErr!$K68-((RelErr!$D68+RelErr!$G68+RelErr!$J68)/3)))	=> '–'
P56	=IF(NOT(ISNUMBER(RelErr!$L68)),IF(RelErr!$L68="-","–",1),ABS(RelErr!$L68-(MAX(RelErr!$D68,RelErr!$G68,RelErr!$J68)-MIN(RelErr!$D68,RelErr!$G68,RelErr!$J68))))	=> '–'
Q56	=IF(NOT(ISNUMBER(RelErr!$O68)),IF(RelErr!$O68="-","–",1),ABS(RelErr!$O68-(RawData!$H$39/RelErr!$A68*100)))	=> '–'
R56	=IF(NOT(ISNUMBER(UncBudget!$I44)),IF(UncBudget!$I44="-","–",1),ABS(UncBudget!$I44-(UncBudget!$G44/SQRT(3))))	=> '–'
S56	=IF(NOT(ISNUMBER(UncBudget!$N44)),IF(UncBudget!$N44="-","–",1),ABS(UncBudget!$N44-(UncBudget!$L44/SQRT(3))))	=> '–'
T56	=IF(NOT(ISNUMBER(UncBudget!$AA44)),IF(UncBudget!$AA44="-","–",1),ABS(UncBudget!$AA44-(SQRT(UncBudget!$Q44^2+UncBudget!$T44^2+UncBudget!$W44^2+UncBudget!$Z44^2))))	=> '–'
U56	=IF(NOT(ISNUMBER(UncBudget!$AB44)),IF(UncBudget!$AB44="-","–",1),ABS(UncBudget!$AB44-(SQRT(UncBudget!$I44^2+UncBudget!$N44^2+UncBudget!$AA44^2))))	=> '–'
V56	=IF(NOT(ISNUMBER(UncBudget!$AE44)),IF(UncBudget!$AE44="-","–",1),ABS(UncBudget!$AE44-(UncBudget!$AB44*UncBudget!$AD44)))	=> '–'
A57	=IF(RawData!$A$29="","-",RawData!$A$29)	=> '-'
D57	=IF(NOT(ISNUMBER(RelErr!$D37)),IF(RelErr!$D37="-","–",1),ABS(RelErr!$D37-((RelErr!$B37-RelErr!$C37)/RelErr!$C37*100)))	=> '–'
E57	=IF(NOT(ISNUMBER(RelErr!$K37)),IF(RelErr!$K37="-","–",1),ABS(RelErr!$K37-((RelErr!$D37+RelErr!$G37+RelErr!$J37)/3)))	=> '–'
F57	=IF(NOT(ISNUMBER(RelErr!$L37)),IF(RelErr!$L37="-","–",1),ABS(RelErr!$L37-(MAX(RelErr!$D37,RelErr!$G37,RelErr!$J37)-MIN(RelErr!$D37,RelErr!$G37,RelErr!$J37))))	=> '–'
G57	=IF(NOT(ISNUMBER(RelErr!$O37)),IF(RelErr!$O37="-","–",1),ABS(RelErr!$O37-(RawData!$H$13/RelErr!$A37*100)))	=> '–'
H57	=IF(NOT(ISNUMBER(UncBudget!$I20)),IF(UncBudget!$I20="-","–",1),ABS(UncBudget!$I20-(UncBudget!$G20/SQRT(3))))	=> '–'
I57	=IF(NOT(ISNUMBER(UncBudget!$N20)),IF(UncBudget!$N20="-","–",1),ABS(UncBudget!$N20-(UncBudget!$L20/SQRT(3))))	=> '–'
J57	=IF(NOT(ISNUMBER(UncBudget!$AA20)),IF(UncBudget!$AA20="-","–",1),ABS(UncBudget!$AA20-(SQRT(UncBudget!$Q20^2+UncBudget!$T20^2+UncBudget!$W20^2+UncBudget!$Z20^2))))	=> '–'
K57	=IF(NOT(ISNUMBER(UncBudget!$AB20)),IF(UncBudget!$AB20="-","–",1),ABS(UncBudget!$AB20-(SQRT(UncBudget!$I20^2+UncBudget!$N20^2+UncBudget!$AA20^2))))	=> '–'
L57	=IF(NOT(ISNUMBER(UncBudget!$AE20)),IF(UncBudget!$AE20="-","–",1),ABS(UncBudget!$AE20-(UncBudget!$AB20*UncBudget!$AD20)))	=> '–'
N57	=IF(NOT(ISNUMBER(RelErr!$D69)),IF(RelErr!$D69="-","–",1),ABS(RelErr!$D69-((RelErr!$B69-RelErr!$C69)/RelErr!$C69*100)))	=> '–'
O57	=IF(NOT(ISNUMBER(RelErr!$K69)),IF(RelErr!$K69="-","–",1),ABS(RelErr!$K69-((RelErr!$D69+RelErr!$G69+RelErr!$J69)/3)))	=> '–'
P57	=IF(NOT(ISNUMBER(RelErr!$L69)),IF(RelErr!$L69="-","–",1),ABS(RelErr!$L69-(MAX(RelErr!$D69,RelErr!$G69,RelErr!$J69)-MIN(RelErr!$D69,RelErr!$G69,RelErr!$J69))))	=> '–'
Q57	=IF(NOT(ISNUMBER(RelErr!$O69)),IF(RelErr!$O69="-","–",1),ABS(RelErr!$O69-(RawData!$H$39/RelErr!$A69*100)))	=> '–'
R57	=IF(NOT(ISNUMBER(UncBudget!$I45)),IF(UncBudget!$I45="-","–",1),ABS(UncBudget!$I45-(UncBudget!$G45/SQRT(3))))	=> '–'
S57	=IF(NOT(ISNUMBER(UncBudget!$N45)),IF(UncBudget!$N45="-","–",1),ABS(UncBudget!$N45-(UncBudget!$L45/SQRT(3))))	=> '–'
T57	=IF(NOT(ISNUMBER(UncBudget!$AA45)),IF(UncBudget!$AA45="-","–",1),ABS(UncBudget!$AA45-(SQRT(UncBudget!$Q45^2+UncBudget!$T45^2+UncBudget!$W45^2+UncBudget!$Z45^2))))	=> '–'
U57	=IF(NOT(ISNUMBER(UncBudget!$AB45)),IF(UncBudget!$AB45="-","–",1),ABS(UncBudget!$AB45-(SQRT(UncBudget!$I45^2+UncBudget!$N45^2+UncBudget!$AA45^2))))	=> '–'
V57	=IF(NOT(ISNUMBER(UncBudget!$AE45)),IF(UncBudget!$AE45="-","–",1),ABS(UncBudget!$AE45-(UncBudget!$AB45*UncBudget!$AD45)))	=> '–'
A58	=IF(RawData!$A$30="","-",RawData!$A$30)	=> '-'
D58	=IF(NOT(ISNUMBER(RelErr!$D38)),IF(RelErr!$D38="-","–",1),ABS(RelErr!$D38-((RelErr!$B38-RelErr!$C38)/RelErr!$C38*100)))	=> '–'
E58	=IF(NOT(ISNUMBER(RelErr!$K38)),IF(RelErr!$K38="-","–",1),ABS(RelErr!$K38-((RelErr!$D38+RelErr!$G38+RelErr!$J38)/3)))	=> '–'
F58	=IF(NOT(ISNUMBER(RelErr!$L38)),IF(RelErr!$L38="-","–",1),ABS(RelErr!$L38-(MAX(RelErr!$D38,RelErr!$G38,RelErr!$J38)-MIN(RelErr!$D38,RelErr!$G38,RelErr!$J38))))	=> '–'
G58	=IF(NOT(ISNUMBER(RelErr!$O38)),IF(RelErr!$O38="-","–",1),ABS(RelErr!$O38-(RawData!$H$13/RelErr!$A38*100)))	=> '–'
H58	=IF(NOT(ISNUMBER(UncBudget!$I21)),IF(UncBudget!$I21="-","–",1),ABS(UncBudget!$I21-(UncBudget!$G21/SQRT(3))))	=> '–'
I58	=IF(NOT(ISNUMBER(UncBudget!$N21)),IF(UncBudget!$N21="-","–",1),ABS(UncBudget!$N21-(UncBudget!$L21/SQRT(3))))	=> '–'
J58	=IF(NOT(ISNUMBER(UncBudget!$AA21)),IF(UncBudget!$AA21="-","–",1),ABS(UncBudget!$AA21-(SQRT(UncBudget!$Q21^2+UncBudget!$T21^2+UncBudget!$W21^2+UncBudget!$Z21^2))))	=> '–'
K58	=IF(NOT(ISNUMBER(UncBudget!$AB21)),IF(UncBudget!$AB21="-","–",1),ABS(UncBudget!$AB21-(SQRT(UncBudget!$I21^2+UncBudget!$N21^2+UncBudget!$AA21^2))))	=> '–'
L58	=IF(NOT(ISNUMBER(UncBudget!$AE21)),IF(UncBudget!$AE21="-","–",1),ABS(UncBudget!$AE21-(UncBudget!$AB21*UncBudget!$AD21)))	=> '–'
N58	=IF(NOT(ISNUMBER(RelErr!$D70)),IF(RelErr!$D70="-","–",1),ABS(RelErr!$D70-((RelErr!$B70-RelErr!$C70)/RelErr!$C70*100)))	=> '–'
O58	=IF(NOT(ISNUMBER(RelErr!$K70)),IF(RelErr!$K70="-","–",1),ABS(RelErr!$K70-((RelErr!$D70+RelErr!$G70+RelErr!$J70)/3)))	=> '–'
P58	=IF(NOT(ISNUMBER(RelErr!$L70)),IF(RelErr!$L70="-","–",1),ABS(RelErr!$L70-(MAX(RelErr!$D70,RelErr!$G70,RelErr!$J70)-MIN(RelErr!$D70,RelErr!$G70,RelErr!$J70))))	=> '–'
Q58	=IF(NOT(ISNUMBER(RelErr!$O70)),IF(RelErr!$O70="-","–",1),ABS(RelErr!$O70-(RawData!$H$39/RelErr!$A70*100)))	=> '–'
R58	=IF(NOT(ISNUMBER(UncBudget!$I46)),IF(UncBudget!$I46="-","–",1),ABS(UncBudget!$I46-(UncBudget!$G46/SQRT(3))))	=> '–'
S58	=IF(NOT(ISNUMBER(UncBudget!$N46)),IF(UncBudget!$N46="-","–",1),ABS(UncBudget!$N46-(UncBudget!$L46/SQRT(3))))	=> '–'
T58	=IF(NOT(ISNUMBER(UncBudget!$AA46)),IF(UncBudget!$AA46="-","–",1),ABS(UncBudget!$AA46-(SQRT(UncBudget!$Q46^2+UncBudget!$T46^2+UncBudget!$W46^2+UncBudget!$Z46^2))))	=> '–'
U58	=IF(NOT(ISNUMBER(UncBudget!$AB46)),IF(UncBudget!$AB46="-","–",1),ABS(UncBudget!$AB46-(SQRT(UncBudget!$I46^2+UncBudget!$N46^2+UncBudget!$AA46^2))))	=> '–'
V58	=IF(NOT(ISNUMBER(UncBudget!$AE46)),IF(UncBudget!$AE46="-","–",1),ABS(UncBudget!$AE46-(UncBudget!$AB46*UncBudget!$AD46)))	=> '–'
A59	=IF(RawData!$A$31="","-",RawData!$A$31)	=> '-'
D59	=IF(NOT(ISNUMBER(RelErr!$D39)),IF(RelErr!$D39="-","–",1),ABS(RelErr!$D39-((RelErr!$B39-RelErr!$C39)/RelErr!$C39*100)))	=> '–'
E59	=IF(NOT(ISNUMBER(RelErr!$K39)),IF(RelErr!$K39="-","–",1),ABS(RelErr!$K39-((RelErr!$D39+RelErr!$G39+RelErr!$J39)/3)))	=> '–'
F59	=IF(NOT(ISNUMBER(RelErr!$L39)),IF(RelErr!$L39="-","–",1),ABS(RelErr!$L39-(MAX(RelErr!$D39,RelErr!$G39,RelErr!$J39)-MIN(RelErr!$D39,RelErr!$G39,RelErr!$J39))))	=> '–'
G59	=IF(NOT(ISNUMBER(RelErr!$O39)),IF(RelErr!$O39="-","–",1),ABS(RelErr!$O39-(RawData!$H$13/RelErr!$A39*100)))	=> '–'
H59	=IF(NOT(ISNUMBER(UncBudget!$I22)),IF(UncBudget!$I22="-","–",1),ABS(UncBudget!$I22-(UncBudget!$G22/SQRT(3))))	=> '–'
I59	=IF(NOT(ISNUMBER(UncBudget!$N22)),IF(UncBudget!$N22="-","–",1),ABS(UncBudget!$N22-(UncBudget!$L22/SQRT(3))))	=> '–'
J59	=IF(NOT(ISNUMBER(UncBudget!$AA22)),IF(UncBudget!$AA22="-","–",1),ABS(UncBudget!$AA22-(SQRT(UncBudget!$Q22^2+UncBudget!$T22^2+UncBudget!$W22^2+UncBudget!$Z22^2))))	=> '–'
K59	=IF(NOT(ISNUMBER(UncBudget!$AB22)),IF(UncBudget!$AB22="-","–",1),ABS(UncBudget!$AB22-(SQRT(UncBudget!$I22^2+UncBudget!$N22^2+UncBudget!$AA22^2))))	=> '–'
L59	=IF(NOT(ISNUMBER(UncBudget!$AE22)),IF(UncBudget!$AE22="-","–",1),ABS(UncBudget!$AE22-(UncBudget!$AB22*UncBudget!$AD22)))	=> '–'
N59	=IF(NOT(ISNUMBER(RelErr!$D71)),IF(RelErr!$D71="-","–",1),ABS(RelErr!$D71-((RelErr!$B71-RelErr!$C71)/RelErr!$C71*100)))	=> '–'
O59	=IF(NOT(ISNUMBER(RelErr!$K71)),IF(RelErr!$K71="-","–",1),ABS(RelErr!$K71-((RelErr!$D71+RelErr!$G71+RelErr!$J71)/3)))	=> '–'
P59	=IF(NOT(ISNUMBER(RelErr!$L71)),IF(RelErr!$L71="-","–",1),ABS(RelErr!$L71-(MAX(RelErr!$D71,RelErr!$G71,RelErr!$J71)-MIN(RelErr!$D71,RelErr!$G71,RelErr!$J71))))	=> '–'
Q59	=IF(NOT(ISNUMBER(RelErr!$O71)),IF(RelErr!$O71="-","–",1),ABS(RelErr!$O71-(RawData!$H$39/RelErr!$A71*100)))	=> '–'
R59	=IF(NOT(ISNUMBER(UncBudget!$I47)),IF(UncBudget!$I47="-","–",1),ABS(UncBudget!$I47-(UncBudget!$G47/SQRT(3))))	=> '–'
S59	=IF(NOT(ISNUMBER(UncBudget!$N47)),IF(UncBudget!$N47="-","–",1),ABS(UncBudget!$N47-(UncBudget!$L47/SQRT(3))))	=> '–'
T59	=IF(NOT(ISNUMBER(UncBudget!$AA47)),IF(UncBudget!$AA47="-","–",1),ABS(UncBudget!$AA47-(SQRT(UncBudget!$Q47^2+UncBudget!$T47^2+UncBudget!$W47^2+UncBudget!$Z47^2))))	=> '–'
U59	=IF(NOT(ISNUMBER(UncBudget!$AB47)),IF(UncBudget!$AB47="-","–",1),ABS(UncBudget!$AB47-(SQRT(UncBudget!$I47^2+UncBudget!$N47^2+UncBudget!$AA47^2))))	=> '–'
V59	=IF(NOT(ISNUMBER(UncBudget!$AE47)),IF(UncBudget!$AE47="-","–",1),ABS(UncBudget!$AE47-(UncBudget!$AB47*UncBudget!$AD47)))	=> '–'
A60	=IF(RawData!$A$32="","-",RawData!$A$32)	=> '-'
D60	=IF(NOT(ISNUMBER(RelErr!$D40)),IF(RelErr!$D40="-","–",1),ABS(RelErr!$D40-((RelErr!$B40-RelErr!$C40)/RelErr!$C40*100)))	=> '–'
E60	=IF(NOT(ISNUMBER(RelErr!$K40)),IF(RelErr!$K40="-","–",1),ABS(RelErr!$K40-((RelErr!$D40+RelErr!$G40+RelErr!$J40)/3)))	=> '–'
F60	=IF(NOT(ISNUMBER(RelErr!$L40)),IF(RelErr!$L40="-","–",1),ABS(RelErr!$L40-(MAX(RelErr!$D40,RelErr!$G40,RelErr!$J40)-MIN(RelErr!$D40,RelErr!$G40,RelErr!$J40))))	=> '–'
G60	=IF(NOT(ISNUMBER(RelErr!$O40)),IF(RelErr!$O40="-","–",1),ABS(RelErr!$O40-(RawData!$H$13/RelErr!$A40*100)))	=> '–'
H60	=IF(NOT(ISNUMBER(UncBudget!$I23)),IF(UncBudget!$I23="-","–",1),ABS(UncBudget!$I23-(UncBudget!$G23/SQRT(3))))	=> '–'
I60	=IF(NOT(ISNUMBER(UncBudget!$N23)),IF(UncBudget!$N23="-","–",1),ABS(UncBudget!$N23-(UncBudget!$L23/SQRT(3))))	=> '–'
J60	=IF(NOT(ISNUMBER(UncBudget!$AA23)),IF(UncBudget!$AA23="-","–",1),ABS(UncBudget!$AA23-(SQRT(UncBudget!$Q23^2+UncBudget!$T23^2+UncBudget!$W23^2+UncBudget!$Z23^2))))	=> '–'
K60	=IF(NOT(ISNUMBER(UncBudget!$AB23)),IF(UncBudget!$AB23="-","–",1),ABS(UncBudget!$AB23-(SQRT(UncBudget!$I23^2+UncBudget!$N23^2+UncBudget!$AA23^2))))	=> '–'
L60	=IF(NOT(ISNUMBER(UncBudget!$AE23)),IF(UncBudget!$AE23="-","–",1),ABS(UncBudget!$AE23-(UncBudget!$AB23*UncBudget!$AD23)))	=> '–'
N60	=IF(NOT(ISNUMBER(RelErr!$D72)),IF(RelErr!$D72="-","–",1),ABS(RelErr!$D72-((RelErr!$B72-RelErr!$C72)/RelErr!$C72*100)))	=> '–'
O60	=IF(NOT(ISNUMBER(RelErr!$K72)),IF(RelErr!$K72="-","–",1),ABS(RelErr!$K72-((RelErr!$D72+RelErr!$G72+RelErr!$J72)/3)))	=> '–'
P60	=IF(NOT(ISNUMBER(RelErr!$L72)),IF(RelErr!$L72="-","–",1),ABS(RelErr!$L72-(MAX(RelErr!$D72,RelErr!$G72,RelErr!$J72)-MIN(RelErr!$D72,RelErr!$G72,RelErr!$J72))))	=> '–'
Q60	=IF(NOT(ISNUMBER(RelErr!$O72)),IF(RelErr!$O72="-","–",1),ABS(RelErr!$O72-(RawData!$H$39/RelErr!$A72*100)))	=> '–'
R60	=IF(NOT(ISNUMBER(UncBudget!$I48)),IF(UncBudget!$I48="-","–",1),ABS(UncBudget!$I48-(UncBudget!$G48/SQRT(3))))	=> '–'
S60	=IF(NOT(ISNUMBER(UncBudget!$N48)),IF(UncBudget!$N48="-","–",1),ABS(UncBudget!$N48-(UncBudget!$L48/SQRT(3))))	=> '–'
T60	=IF(NOT(ISNUMBER(UncBudget!$AA48)),IF(UncBudget!$AA48="-","–",1),ABS(UncBudget!$AA48-(SQRT(UncBudget!$Q48^2+UncBudget!$T48^2+UncBudget!$W48^2+UncBudget!$Z48^2))))	=> '–'
U60	=IF(NOT(ISNUMBER(UncBudget!$AB48)),IF(UncBudget!$AB48="-","–",1),ABS(UncBudget!$AB48-(SQRT(UncBudget!$I48^2+UncBudget!$N48^2+UncBudget!$AA48^2))))	=> '–'
V60	=IF(NOT(ISNUMBER(UncBudget!$AE48)),IF(UncBudget!$AE48="-","–",1),ABS(UncBudget!$AE48-(UncBudget!$AB48*UncBudget!$AD48)))	=> '–'
A61	=IF(RawData!$A$33="","-",RawData!$A$33)	=> '-'
D61	=IF(NOT(ISNUMBER(RelErr!$D41)),IF(RelErr!$D41="-","–",1),ABS(RelErr!$D41-((RelErr!$B41-RelErr!$C41)/RelErr!$C41*100)))	=> '–'
E61	=IF(NOT(ISNUMBER(RelErr!$K41)),IF(RelErr!$K41="-","–",1),ABS(RelErr!$K41-((RelErr!$D41+RelErr!$G41+RelErr!$J41)/3)))	=> '–'
F61	=IF(NOT(ISNUMBER(RelErr!$L41)),IF(RelErr!$L41="-","–",1),ABS(RelErr!$L41-(MAX(RelErr!$D41,RelErr!$G41,RelErr!$J41)-MIN(RelErr!$D41,RelErr!$G41,RelErr!$J41))))	=> '–'
G61	=IF(NOT(ISNUMBER(RelErr!$O41)),IF(RelErr!$O41="-","–",1),ABS(RelErr!$O41-(RawData!$H$13/RelErr!$A41*100)))	=> '–'
H61	=IF(NOT(ISNUMBER(UncBudget!$I24)),IF(UncBudget!$I24="-","–",1),ABS(UncBudget!$I24-(UncBudget!$G24/SQRT(3))))	=> '–'
I61	=IF(NOT(ISNUMBER(UncBudget!$N24)),IF(UncBudget!$N24="-","–",1),ABS(UncBudget!$N24-(UncBudget!$L24/SQRT(3))))	=> '–'
J61	=IF(NOT(ISNUMBER(UncBudget!$AA24)),IF(UncBudget!$AA24="-","–",1),ABS(UncBudget!$AA24-(SQRT(UncBudget!$Q24^2+UncBudget!$T24^2+UncBudget!$W24^2+UncBudget!$Z24^2))))	=> '–'
K61	=IF(NOT(ISNUMBER(UncBudget!$AB24)),IF(UncBudget!$AB24="-","–",1),ABS(UncBudget!$AB24-(SQRT(UncBudget!$I24^2+UncBudget!$N24^2+UncBudget!$AA24^2))))	=> '–'
L61	=IF(NOT(ISNUMBER(UncBudget!$AE24)),IF(UncBudget!$AE24="-","–",1),ABS(UncBudget!$AE24-(UncBudget!$AB24*UncBudget!$AD24)))	=> '–'
N61	=IF(NOT(ISNUMBER(RelErr!$D73)),IF(RelErr!$D73="-","–",1),ABS(RelErr!$D73-((RelErr!$B73-RelErr!$C73)/RelErr!$C73*100)))	=> '–'
O61	=IF(NOT(ISNUMBER(RelErr!$K73)),IF(RelErr!$K73="-","–",1),ABS(RelErr!$K73-((RelErr!$D73+RelErr!$G73+RelErr!$J73)/3)))	=> '–'
P61	=IF(NOT(ISNUMBER(RelErr!$L73)),IF(RelErr!$L73="-","–",1),ABS(RelErr!$L73-(MAX(RelErr!$D73,RelErr!$G73,RelErr!$J73)-MIN(RelErr!$D73,RelErr!$G73,RelErr!$J73))))	=> '–'
Q61	=IF(NOT(ISNUMBER(RelErr!$O73)),IF(RelErr!$O73="-","–",1),ABS(RelErr!$O73-(RawData!$H$39/RelErr!$A73*100)))	=> '–'
R61	=IF(NOT(ISNUMBER(UncBudget!$I49)),IF(UncBudget!$I49="-","–",1),ABS(UncBudget!$I49-(UncBudget!$G49/SQRT(3))))	=> '–'
S61	=IF(NOT(ISNUMBER(UncBudget!$N49)),IF(UncBudget!$N49="-","–",1),ABS(UncBudget!$N49-(UncBudget!$L49/SQRT(3))))	=> '–'
T61	=IF(NOT(ISNUMBER(UncBudget!$AA49)),IF(UncBudget!$AA49="-","–",1),ABS(UncBudget!$AA49-(SQRT(UncBudget!$Q49^2+UncBudget!$T49^2+UncBudget!$W49^2+UncBudget!$Z49^2))))	=> '–'
U61	=IF(NOT(ISNUMBER(UncBudget!$AB49)),IF(UncBudget!$AB49="-","–",1),ABS(UncBudget!$AB49-(SQRT(UncBudget!$I49^2+UncBudget!$N49^2+UncBudget!$AA49^2))))	=> '–'
V61	=IF(NOT(ISNUMBER(UncBudget!$AE49)),IF(UncBudget!$AE49="-","–",1),ABS(UncBudget!$AE49-(UncBudget!$AB49*UncBudget!$AD49)))	=> '–'
A62	=IF(RawData!$A$34="","-",RawData!$A$34)	=> '-'
D62	=IF(NOT(ISNUMBER(RelErr!$D42)),IF(RelErr!$D42="-","–",1),ABS(RelErr!$D42-((RelErr!$B42-RelErr!$C42)/RelErr!$C42*100)))	=> '–'
E62	=IF(NOT(ISNUMBER(RelErr!$K42)),IF(RelErr!$K42="-","–",1),ABS(RelErr!$K42-((RelErr!$D42+RelErr!$G42+RelErr!$J42)/3)))	=> '–'
F62	=IF(NOT(ISNUMBER(RelErr!$L42)),IF(RelErr!$L42="-","–",1),ABS(RelErr!$L42-(MAX(RelErr!$D42,RelErr!$G42,RelErr!$J42)-MIN(RelErr!$D42,RelErr!$G42,RelErr!$J42))))	=> '–'
G62	=IF(NOT(ISNUMBER(RelErr!$O42)),IF(RelErr!$O42="-","–",1),ABS(RelErr!$O42-(RawData!$H$13/RelErr!$A42*100)))	=> '–'
H62	=IF(NOT(ISNUMBER(UncBudget!$I25)),IF(UncBudget!$I25="-","–",1),ABS(UncBudget!$I25-(UncBudget!$G25/SQRT(3))))	=> '–'
I62	=IF(NOT(ISNUMBER(UncBudget!$N25)),IF(UncBudget!$N25="-","–",1),ABS(UncBudget!$N25-(UncBudget!$L25/SQRT(3))))	=> '–'
J62	=IF(NOT(ISNUMBER(UncBudget!$AA25)),IF(UncBudget!$AA25="-","–",1),ABS(UncBudget!$AA25-(SQRT(UncBudget!$Q25^2+UncBudget!$T25^2+UncBudget!$W25^2+UncBudget!$Z25^2))))	=> '–'
K62	=IF(NOT(ISNUMBER(UncBudget!$AB25)),IF(UncBudget!$AB25="-","–",1),ABS(UncBudget!$AB25-(SQRT(UncBudget!$I25^2+UncBudget!$N25^2+UncBudget!$AA25^2))))	=> '–'
L62	=IF(NOT(ISNUMBER(UncBudget!$AE25)),IF(UncBudget!$AE25="-","–",1),ABS(UncBudget!$AE25-(UncBudget!$AB25*UncBudget!$AD25)))	=> '–'
N62	=IF(NOT(ISNUMBER(RelErr!$D74)),IF(RelErr!$D74="-","–",1),ABS(RelErr!$D74-((RelErr!$B74-RelErr!$C74)/RelErr!$C74*100)))	=> '–'
O62	=IF(NOT(ISNUMBER(RelErr!$K74)),IF(RelErr!$K74="-","–",1),ABS(RelErr!$K74-((RelErr!$D74+RelErr!$G74+RelErr!$J74)/3)))	=> '–'
P62	=IF(NOT(ISNUMBER(RelErr!$L74)),IF(RelErr!$L74="-","–",1),ABS(RelErr!$L74-(MAX(RelErr!$D74,RelErr!$G74,RelErr!$J74)-MIN(RelErr!$D74,RelErr!$G74,RelErr!$J74))))	=> '–'
Q62	=IF(NOT(ISNUMBER(RelErr!$O74)),IF(RelErr!$O74="-","–",1),ABS(RelErr!$O74-(RawData!$H$39/RelErr!$A74*100)))	=> '–'
R62	=IF(NOT(ISNUMBER(UncBudget!$I50)),IF(UncBudget!$I50="-","–",1),ABS(UncBudget!$I50-(UncBudget!$G50/SQRT(3))))	=> '–'
S62	=IF(NOT(ISNUMBER(UncBudget!$N50)),IF(UncBudget!$N50="-","–",1),ABS(UncBudget!$N50-(UncBudget!$L50/SQRT(3))))	=> '–'
T62	=IF(NOT(ISNUMBER(UncBudget!$AA50)),IF(UncBudget!$AA50="-","–",1),ABS(UncBudget!$AA50-(SQRT(UncBudget!$Q50^2+UncBudget!$T50^2+UncBudget!$W50^2+UncBudget!$Z50^2))))	=> '–'
U62	=IF(NOT(ISNUMBER(UncBudget!$AB50)),IF(UncBudget!$AB50="-","–",1),ABS(UncBudget!$AB50-(SQRT(UncBudget!$I50^2+UncBudget!$N50^2+UncBudget!$AA50^2))))	=> '–'
V62	=IF(NOT(ISNUMBER(UncBudget!$AE50)),IF(UncBudget!$AE50="-","–",1),ABS(UncBudget!$AE50-(UncBudget!$AB50*UncBudget!$AD50)))	=> '–'
A63	=IF(RawData!$A$35="","-",RawData!$A$35)	=> '-'
D63	=IF(NOT(ISNUMBER(RelErr!$D43)),IF(RelErr!$D43="-","–",1),ABS(RelErr!$D43-((RelErr!$B43-RelErr!$C43)/RelErr!$C43*100)))	=> '–'
E63	=IF(NOT(ISNUMBER(RelErr!$K43)),IF(RelErr!$K43="-","–",1),ABS(RelErr!$K43-((RelErr!$D43+RelErr!$G43+RelErr!$J43)/3)))	=> '–'
F63	=IF(NOT(ISNUMBER(RelErr!$L43)),IF(RelErr!$L43="-","–",1),ABS(RelErr!$L43-(MAX(RelErr!$D43,RelErr!$G43,RelErr!$J43)-MIN(RelErr!$D43,RelErr!$G43,RelErr!$J43))))	=> '–'
G63	=IF(NOT(ISNUMBER(RelErr!$O43)),IF(RelErr!$O43="-","–",1),ABS(RelErr!$O43-(RawData!$H$13/RelErr!$A43*100)))	=> '–'
H63	=IF(NOT(ISNUMBER(UncBudget!$I26)),IF(UncBudget!$I26="-","–",1),ABS(UncBudget!$I26-(UncBudget!$G26/SQRT(3))))	=> '–'
I63	=IF(NOT(ISNUMBER(UncBudget!$N26)),IF(UncBudget!$N26="-","–",1),ABS(UncBudget!$N26-(UncBudget!$L26/SQRT(3))))	=> '–'
J63	=IF(NOT(ISNUMBER(UncBudget!$AA26)),IF(UncBudget!$AA26="-","–",1),ABS(UncBudget!$AA26-(SQRT(UncBudget!$Q26^2+UncBudget!$T26^2+UncBudget!$W26^2+UncBudget!$Z26^2))))	=> '–'
K63	=IF(NOT(ISNUMBER(UncBudget!$AB26)),IF(UncBudget!$AB26="-","–",1),ABS(UncBudget!$AB26-(SQRT(UncBudget!$I26^2+UncBudget!$N26^2+UncBudget!$AA26^2))))	=> '–'
L63	=IF(NOT(ISNUMBER(UncBudget!$AE26)),IF(UncBudget!$AE26="-","–",1),ABS(UncBudget!$AE26-(UncBudget!$AB26*UncBudget!$AD26)))	=> '–'
N63	=IF(NOT(ISNUMBER(RelErr!$D75)),IF(RelErr!$D75="-","–",1),ABS(RelErr!$D75-((RelErr!$B75-RelErr!$C75)/RelErr!$C75*100)))	=> '–'
O63	=IF(NOT(ISNUMBER(RelErr!$K75)),IF(RelErr!$K75="-","–",1),ABS(RelErr!$K75-((RelErr!$D75+RelErr!$G75+RelErr!$J75)/3)))	=> '–'
P63	=IF(NOT(ISNUMBER(RelErr!$L75)),IF(RelErr!$L75="-","–",1),ABS(RelErr!$L75-(MAX(RelErr!$D75,RelErr!$G75,RelErr!$J75)-MIN(RelErr!$D75,RelErr!$G75,RelErr!$J75))))	=> '–'
Q63	=IF(NOT(ISNUMBER(RelErr!$O75)),IF(RelErr!$O75="-","–",1),ABS(RelErr!$O75-(RawData!$H$39/RelErr!$A75*100)))	=> '–'
R63	=IF(NOT(ISNUMBER(UncBudget!$I51)),IF(UncBudget!$I51="-","–",1),ABS(UncBudget!$I51-(UncBudget!$G51/SQRT(3))))	=> '–'
S63	=IF(NOT(ISNUMBER(UncBudget!$N51)),IF(UncBudget!$N51="-","–",1),ABS(UncBudget!$N51-(UncBudget!$L51/SQRT(3))))	=> '–'
T63	=IF(NOT(ISNUMBER(UncBudget!$AA51)),IF(UncBudget!$AA51="-","–",1),ABS(UncBudget!$AA51-(SQRT(UncBudget!$Q51^2+UncBudget!$T51^2+UncBudget!$W51^2+UncBudget!$Z51^2))))	=> '–'
U63	=IF(NOT(ISNUMBER(UncBudget!$AB51)),IF(UncBudget!$AB51="-","–",1),ABS(UncBudget!$AB51-(SQRT(UncBudget!$I51^2+UncBudget!$N51^2+UncBudget!$AA51^2))))	=> '–'
V63	=IF(NOT(ISNUMBER(UncBudget!$AE51)),IF(UncBudget!$AE51="-","–",1),ABS(UncBudget!$AE51-(UncBudget!$AB51*UncBudget!$AD51)))	=> '–'
A64	'6.  สรุปผลและข้อสรุป'
A65	'การตรวจระดับข้อ'
B65	="ผ่าน "&COUNTIF($AC$17:$AC$39,"ผ่าน")&" จาก "&(COUNTIF($AC$17:$AC$39,"ผ่าน")+COUNTIF($AC$17:$AC$39,"ไม่ผ่าน"))&" ข้อการตรวจ"	=> 'ผ่าน 3 จาก 3 ข้อการตรวจ'
AE65	'จุดที่ตรวจ (ทิศทาง 1)'
AF65	'ไม่ผ่าน (ทิศทาง 1)'
AG65	'จุดที่ตรวจ (ทิศทาง 2)'
AH65	'ไม่ผ่าน (ทิศทาง 2)'
A66	'การตรวจทุกจุด'
B66	="ผ่าน "&(AE66+AG66-AF66-AH66)&" จาก "&(AE66+AG66)&" จุดสอบเทียบรวมสองทิศทาง (ไม่ผ่าน "&(AF66+AH66)&" จุด)"	=> 'ผ่าน 20 จาก 20 จุดสอบเทียบรวมสองทิศทาง (ไม่ผ่าน 0 จุด)'
AE66	{array} =SUMPRODUCT(--(UncBudget!$A$7:$A$26<>"-"))	=> 10
AF66	{array} =SUMPRODUCT(--(UncBudget!$A$7:$A$26<>"-"),--(_xlfn.BYROW(D44:L63,_xlfn.LAMBDA(_xlpm.r,MAX(_xlpm.r)))>=0.000000001))	=> 0
AG66	{array} =SUMPRODUCT(--(UncBudget!$A$32:$A$51<>"-"))	=> 10
AH66	{array} =SUMPRODUCT(--(UncBudget!$A$32:$A$51<>"-"),--(_xlfn.BYROW(N44:V63,_xlfn.LAMBDA(_xlpm.r,MAX(_xlpm.r)))>=0.000000001))	=> 0
A67	'ผลสรุปรวม'
B67	=IF(AND(COUNTIF($AC$17:$AC$39,"ไม่ผ่าน")=0,AF66=0,AH66=0),"ทวนสอบและตรวจสอบความใช้ได้แล้ว — การคำนวณทุกรายการให้ผลตรงกับสูตรที่ ISO 7500-1:2018 / GUM กำหนดไว้ และทุกจุดสอบเทียบให้ค่าตัวเลขที่ถูกต้องในช่วง 1E-9","ยังไม่ผ่านการตรวจสอบ — มี "&(COUNTIF($AC$17:$AC$39,"ไม่ผ่าน")+AF66+AH66)&" รายการที่ไม่ผ่าน ต้องตรวจสอบก่อนออกใบรับรองใด ๆ")	=> 'ทวนสอบและตรวจสอบความใช้ได้แล้ว — การคำนวณทุกรายการให้ผลตรงกับสูตรที่ ISO 7500-1:2018 / GUM กำหนดไว้ และทุกจุดสอบเทียบให้ค่าตัวเลขที่ถูกต้องในช่วง 1E-9'
A68	'ผลการกำหนด class'
B68	="ทิศทางที่ 1 ("&RawData!$B$13&"): class "&TEXT(RelErr!$D$51,"0.0")&"    |    ทิศทางที่ 2 ("&RawData!$B$39&"): class "&TEXT(RelErr!$D$83,"0.0")&".  ทั้งสองทิศทางกำหนด class อย่างเป็นอิสระต่อกัน หากจะระบุ class ของเครื่องในภาพรวม ต้องใช้ class ที่แย่กว่าเป็นตัวกำหนด"	=> 'ทิศทางที่ 1 (Tension): class 2.0    |    ทิศทางที่ 2 (): class 2.0.  ทั้งสองทิศทางกำหนด class อย่างเป็นอิสระต่อกัน หากจะระบุ class ของเครื่องในภาพรวม ต้องใช้ class ที่แย่กว่าเป็นตัวกำหนด'
A70	'7.  ข้อค้นพบและการแก้ไขที่เกิดขึ้นระหว่างการทวนสอบครั้งนี้'
A71	'ข้อค้นพบ'
F71	'รายละเอียดและการแก้ไข'
W71	'สถานะการแก้ไข'
A72	'F-01  ค่า Resolution ขัดแย้งกัน'
F72	'มีการใช้ค่าสองค่าสำหรับปริมาณทางกายภาพเดียวกัน กล่าวคือ RawData!H13 / H39 เก็บค่า 0.001 N ซึ่งส่งเข้าสู่ relative resolution (a) ที่ใช้กำหนด class ส่วน JobSetup!B27 เก็บค่า 0.1 N ซึ่งส่งเข้าสู่ a_F / a_Z ที่ใช้ในงบประมาณความไม่แน่นอน ต่างกันอยู่ 100 เท่า ส่งผลให้การกำหนด class และงบประมาณความไม่แน่นอนถูกสร้างบนสมมติฐานที่ขัดกัน\n\nการแก้ไข: เปลี่ยน RawData!H13 และ H39 ให้เชื่อมสูตรไปที่ JobSetup!B27 เพื่อให้ค่าในชีทงานเป็นแหล่งเดียวที่ควบคุม เซลล์สถานะที่คอลัมน์ขวาจะทดสอบซ้ำทุกครั้งที่มีการคำนวณใหม่'
W72	=IF(AND(RawData!$H$13=JobSetup!$B$27*1,RawData!$H$39=JobSetup!$B$27*1),"ปิด — ทั้งสามค่าตรงกันที่ "&TEXT(JobSetup!$B$27*1,"0.00000")&" N","เปิด — ค่าไม่ตรงกัน")	=> 'ปิด — ทั้งสามค่าตรงกันที่ 0.01000 N'
A73	'F-02  จำนวนแถวสำรองระหว่างชีทไม่ตรงกัน'
F73	'ชีท RelErr สำรองแถวจุดสอบเทียบไว้ 21 แถวต่อทิศทาง ขณะที่ชีท UncBudget สำรองไว้เพียง 20 แถว หากมีการป้อนค่าอ่านลงในแถวที่ 21 ค่านั้นจะปรากฏในการวิเคราะห์ relative indication error และการกำหนด class แต่จะหายไปจากตารางการประมาณ uncertainty โดยไม่มีการแจ้งเตือนใด ๆ\n\nการแก้ไข: ลบแถวที่ 21 ส่วนเกินออกจากชีท RawData และ RelErr เพื่อให้ทั้งสามชีทสำรองเท่ากันที่ 20 จุดต่อทิศทาง เซลล์สถานะจะตรวจว่าจำนวนจุดของทั้งสามชีทยังเท่ากันอยู่'
W73	=IF(AND(COUNTA(RawData!$A$16:$A$35)=20,COUNTA(RelErr!$A$24:$A$43)=20,COUNTA(UncBudget!$A$7:$A$26)=20,COUNTA(RawData!$A$42:$A$61)=20,COUNTA(RelErr!$A$56:$A$75)=20,COUNTA(UncBudget!$A$32:$A$51)=20),"ปิด — 20 จุดต่อทิศทางครบทั้งสามชีท","เปิด — จำนวนแถวไม่ตรงกัน")	=> 'เปิด — จำนวนแถวไม่ตรงกัน'
A74	'F-03  ตัวหารของ Relative Resolution ผิด'
F74	'ชีท RelErr คำนวณ relative resolution เป็น a = r / F คือหารด้วยค่าแรงอ้างอิงที่วัดได้จากมาตรฐาน ขณะที่สูตรที่ 4 ของ ISO 7500-1 นิยามไว้ว่า a = r / Fi คือหารด้วยค่าแรงที่เครื่องทดสอบแสดง ผลต่างเชิงตัวเลขมีเพียงเล็กน้อย (ระดับ 0.3 % ของค่า a) และไม่ทำให้ class เปลี่ยนแปลงในกรณีนี้ แต่การนำมาใช้ไม่ตรงตามที่สมการเขียนไว้\n\nการแก้ไข: คอลัมน์ O ของชีท RelErr เปลี่ยนไปหารด้วยค่าแรงที่แสดงในคอลัมน์ A ซึ่งตรงทั้งกับสูตรที่ 4 และกับวิธีคิด a_F ที่ชีท UncBudget ใช้อยู่แล้ว เซลล์สถานะยืนยันว่าทั้งสองชีทให้ค่าตรงกันณ จุดอ้างอิง'
W74	=IF(ABS(RelErr!$O$25-UncBudget!$K$8)<0.000000001,"ปิด — RelErr a = UncBudget a_F = "&TEXT(RelErr!$O$25,"0.00000")&" %","เปิด — ยังไม่สอดคล้องกัน")	=> 'ปิด — RelErr a = UncBudget a_F = 0.50000 %'
A75	'F-04  เส้นทางคำนวณ Zero Error ไม่ได้รับการทดสอบ'
F75	'ค่าที่อ่านค้างหลังจากปลดแรงเป็นศูนย์ทั้งหมด ทำให้ zero error (f0) เท่ากับ 0.000 % พอดี ส่งผลให้เส้นทาง f0 ของตรรกะการกำหนด class คืน class ที่ดีที่สุดโดยที่ไม่เคยถูกทดสอบด้วยค่าอินพุตที่ไม่เป็นศูนย์เลย\n\nการแก้ไข: ป้อนค่าอ่านค้างหลังที่ไม่เป็นศูนย์ลงในแถวค่าค้างหลังของทั้งสองทิศทาง ได้ค่า f0 ที่ไม่เป็นศูนย์แต่ยังอยู่ในเกณฑ์ class 0.5 อย่างมาก การคำนวณ f0 และการกำหนด class จึงได้รับการทดสอบจริงแล้ว ตามหลักฐานในข้อ 3.6'
W75	=IF(AND(RelErr!$F$46<>0,RelErr!$F$78<>0),"ปิด — f0 = "&TEXT(RelErr!$F$46,"0.00000")&" % / "&TEXT(RelErr!$F$78,"0.00000")&" % (ไม่เป็นศูนย์)","เปิด — f0 ยังเป็นศูนย์ เส้นทางยังไม่ได้ทดสอบ")	=> 'ปิด — f0 = 0.02995 % / 0.02995 % (ไม่เป็นศูนย์)'
A77	'8.  ข้อจำกัดและสมมติฐานที่ระบุไว้'
A78	'L-01  degree of freedomขององค์ประกอบแบบ Type B'
F78	'องค์ประกอบของ resolution และ transfer standard กำหนดให้มีdegree of freedomเป็นอนันต์ เนื่องจากไม่มีข้อมูลการสุ่มตัวอย่างที่จะนำมาประมาณค่าได้ ทำให้เทอม Welch–Satterthwaite ขององค์ประกอบเหล่านี้เข้าสู่ศูนย์ และ ν_eff จึงถูกกำหนดด้วยองค์ประกอบ repeatability เพียงตัวเดียว วิธีนี้เป็นแนวปฏิบัติปกติของ GUM แต่ก็หมายความว่า ν_eff ที่ได้เป็นค่าประมาณขอบเขตบน หากกำหนดdegree of freedomที่มีค่าจำกัดให้องค์ประกอบ Type B ค่า ν_eff จะลดลงและค่า k จะสูงขึ้นเล็กน้อย'
A79	'L-02  ค่าคลาดเคลื่อนเชิงตัวเลขของตัวประกอบการคลุม'
F79	'ค่า T.INV.2T ที่ได้จากสเปรดชีตถูกเทียบกับการคำนวณส่วนกลับของการแจกแจงแบบ t ของ Student จากโปรแกรมอิสระ พบว่าตรงกันในช่วง 3.6E-06 ของค่า k ผลต่างที่เหลืออยู่เกิดจากค่าความคลาดเคลื่อนของการลู่เข้าของตัวแก้สมการเท่านั้น ไม่ใช่ความผิดพลาดของสูตร และมีขนาดเล็กกว่าการปัดเหลือเป็น 2 เลขนัยสำคัญที่ใช้กับค่าที่รายงานอยู่สี่อันดับ จึงไม่มีผลต่อค่าที่รายงานใด ๆ'
A80	'L-03  Reversibility ถูกนำมาใช้ในการกำหนด Class เมื่อมีการวัดขาลง'
F80	{array} =IFERROR("ISO 7500-1 ข้อ 6.4.8 และหมายเหตุ (a) ของตารางที่ 2 ระบุเพียงว่า reversibility error (v) 'จะถูกกำหนดเมื่อจำเป็นเท่านั้น' ซึ่งหมายถึงเงื่อนไขการวัด ไม่ใช่การยกเว้น v จากการตัดสิน class เมื่อวัดแล้ว"&"เมื่อมีการบันทึกค่าขาลงจริงในคอลัมน์ M ของ RawData คอลัมน์ P ของชีท RelErr จะทดสอบ v เทียบกับเกณฑ์ตารางที่ 2 ร่วมกับ q, b, a เสมอ ข้อมูลชุดนี้มีค่า v สูงสุดที่พบ = "&TEXT(MAX(_xlfn.AGGREGATE(14,6,ABS(RelErr!N24:N43),1),_xlfn.AGGREGATE(14,6,ABS(RelErr!N56:N75),1)),"0.000")&"% ซึ่งต่ำกว่าเกณฑ์ class 0.5 มาก จึงไม่กระทบ class ที่รายงานในชุดข้อมูลนี้","ไม่สามารถตรวจสอบได้ — ไม่มีข้อมูลจุดสอบเทียบสำหรับทิศทางนี้")	=> "ISO 7500-1 ข้อ 6.4.8 และหมายเหตุ (a) ของตารางที่ 2 ระบุเพียงว่า reversibility error (v) 'จะถูกกำหนดเมื่อจำเป็นเท่านั้น' ซึ่งหมายถึงเงื่อนไขการวัด ไม่ใช่การยกเว้น v จากการตัดสิน class เมื่อวัดแล้วเมื่อมีการบันทึกค่าขาลงจริงในคอลัมน์ M ของ RawData คอลัมน์ P ของชีท RelErr จะทดสอบ v เทียบกับเกณฑ์ตารางที่ 2 ร่วมกับ q, b, a เสมอ ข้อมูลชุดนี้มีค่า v สูงสุดที่พบ = 0.063% ซึ่งต่ำกว่าเกณฑ์ class 0.5 มาก จึงไม่กระทบ class ที่รายงานในชุดข้อมูลนี้"
A81	'L-04  จำนวนชุดการวัดของ Repeatability'
F81	'ค่า u_rep คำนวณจากชุดการวัดแรงเพิ่มขึ้นสามชุดตามที่ ISO 7500-1 ข้อ 6.4.5 กำหนด จึงมีdegree of freedomเพียง 2 ส่วนชุดการวัดที่สี่ที่บันทึกไว้ในชีท RawData คือชุดเสริมที่ใช้สำหรับการตรวจอุปกรณ์เสริมและ reversibility ตาม ข้อ 6.4.6 / ข้อ 6.4.8 จึงจงใจไม่นำมารวมใน u_rep เพราะเก็บข้อมูลในสภาวะที่ต่างกัน'
A82	'L-05  ฐานข้อมูลที่ใช้จัดทำรายงานนี้'
F82	'การทวนสอบครั้งนี้ดำเนินการกับชุดข้อมูลสมมุติ 20 จุด ครอบคลุมช่วง 500 N ถึง 10 000 N ทั้งสองทิศทาง ซึ่งสร้างขึ้นโดยเจาะจงเพื่อเติมทุกแถวที่สำรองไว้และทดสอบทุกเส้นทางการคำนวณ รวมทั้งจุดแรงศูนย์ การเปลี่ยนช่วงมาตรฐานอ้างอิงกลางตาราง และเส้นทางค่าความคลาดเคลื่อนศูนย์ที่ไม่เป็นศูนย์ รายงานนี้แสดงว่าไฟล์งานคำนวณได้ถูกต้องตลอดขอบเขตความจุที่สำรองไว้ แต่ ไม่ใช่บันทึกผลการสอบเทียบ และต้องไม่นำไปออกเป็นใบรับรองผลการสอบเทียบ เมื่อป้อนค่าอ่านจริงลงแทน รายการทุกข้อและการตรวจทุกรายการจะคำนวณใหม่เองทั้งหมด เนื่องจากตัวอย่างและการตรวจทั้งหมดผูกด้วยสูตรเข้ากับเซลล์จริง'
A84	'9.  การอนุมัติ'
A85	'ผู้ทวนสอบ'
F85	=IF(JobSetup!$B$5="","…………………………",JobSetup!$B$5)&"          Sign ………………………………………………………………          วันที่: ………………………………………………………………"	=> 'Nattawat Rooplor          Sign ………………………………………………………………          วันที่: ………………………………………………………………'
A86	'ผู้อนุมัติ'
F86	=IF(JobSetup!$B$5="","…………………………",JobSetup!$B$5)&"          Sign ………………………………………………………………          วันที่: ………………………………………………………………"	=> 'Nattawat Rooplor          Sign ………………………………………………………………          วันที่: ………………………………………………………………'
```

## Sheet: Report (A1:X248, visible)
```
Q1	'Request No.:'
R1	=IF(JobSetup!B2="","-",JobSetup!B2)	=> 'SCS-CAL-26040'
Q2	'Certificate No.:'
R2	=IF(JobSetup!B33="","-",JobSetup!B33)	=> 'SCS-UTM-26084'
A4	'- CERTIFICATE OF CALIBRATION -'
A6	'- Customer Information -'
A7	"Customer's Name:"
G7	=IF(Customer="","-",Customer)	=> 'SIAM FIBRE CEMENT GROUP COMPANY LIMITED'
A8	"Customer's Address:"
G8	=IF(JobSetup!$B$14="","-",JobSetup!$B$14)	=> '11 Moo 1 Nong Khae Industrial Estate, Nong Khai Nam, Nong Khae, Saraburi 18140'
A11	'- Equipment Information -'
A12	"Equipment's Name:"
G12	=IF(UUC="","-",UUC)	=> 'Universal Testing Machine'
A13	'Manufacturer:'
G13	=IF(Manufacturer="","-",Manufacturer)	=> 'Zwick/Roell'
A14	'Model/Type:'
G14	=IF(Model="","-",Model)	=> 'Z050'
A15	'Serial Number:'
G15	=IF(SerialNumber="","-",SerialNumber)	=> 'DO748487'
A16	'ID:'
G16	=IF(ID="","-",ID)	=> '-'
A17	'Accessories:'
G17	=IF(Accs="","-",Accs)	=> 'Load Cell 50 kN, Model: Xforce K, Serial No.:834479'
A18	'Mode of Calibration:'
G18	=IF(AND(COUNTA(RawData!$A$17:$A$35)=0,COUNTA(RawData!$A$43:$A$61)=0),"-",IF(COUNTA(RawData!$A$43:$A$61)=0,RawData!$B$13,IF(COUNTA(RawData!$A$17:$A$35)=0,RawData!$B$39,RawData!$B$13&" and "&RawData!$B$39)))	=> 'Tension and '
A19	'Calibration Range:'
G19	=IF(COUNT(RawData!$A$16:$A$62)-COUNTIF(RawData!$A$16:$A$62,0)=0,"-",TEXT(SMALL(RawData!$A$16:$A$62,COUNTIF(RawData!$A$16:$A$62,0)+1),"#,##0")&"-"&TEXT(MAX(RawData!$A$16:$A$62),"#,##0")&IF(RawData!$D$13="",""," "&RawData!$D$13))	=> '2-50 kN'
A20	'Condition of Machine:'
G20	=IF(RawData!$C$11="","-",RawData!$C$11)	=> 'Normal'
A21	'Location of Machine:'
G21	=IF(JobSetup!$B$31="","-",JobSetup!$B$31)	=> 'QC Laboratory'
A23	'- Calibration Details -'
A24	'Recieved Date:'
G24	=IF(JobSetup!$B$7="","-",TEXT(JobSetup!$B$7,"[$-en-US]mmmm d, yyyy"))	=> 'September 11, 2026'
A25	'Calibration Date:'
G25	=IF(CalDate="","-",TEXT(CalDate,"[$-en-US]mmmm d, yyyy"))	=> 'September 11, 2026'
V25	'Environmental Condition — temperature (auto from RawData, outside print area)'
A26	'Issued Date:'
G26	=IF(JobSetup!$B$9="","-",TEXT(JobSetup!$B$9,"[$-en-US]mmmm d, yyyy"))	=> '-'
V26	'Mean temperature (°C)'
W26	=IFERROR(ROUND(AVERAGE(RawData!$C$15,RawData!$F$15,RawData!$I$15,RawData!$L$15,RawData!$C$37,RawData!$F$37,RawData!$I$37,RawData!$L$37,RawData!$C$41,RawData!$F$41,RawData!$I$41,RawData!$L$41,RawData!$C$63,RawData!$F$63,RawData!$I$63,RawData!$L$63),1),"")	=> 25.4
A27	'Environmental Condition:'
G27	=IF(OR(NOT(ISNUMBER($W$26)),NOT(ISNUMBER($W$29))),"-","Temperature "&TEXT($W$26,"0.0")&" "&_xlfn.UNICHAR(177)&" "&TEXT($W$29,"0.0")&" "&_xlfn.UNICHAR(176)&"C")	=> 'Temperature 25.4 ± 0.4 °C'
V27	'Min temperature (°C)'
W27	=IFERROR(IF(COUNT(RawData!$C$15,RawData!$F$15,RawData!$I$15,RawData!$L$15,RawData!$C$37,RawData!$F$37,RawData!$I$37,RawData!$L$37,RawData!$C$41,RawData!$F$41,RawData!$I$41,RawData!$L$41,RawData!$C$63,RawData!$F$63,RawData!$I$63,RawData!$L$63)=0,"",MIN(RawData!$C$15,RawData!$F$15,RawData!$I$15,RawData!$L$15,RawData!$C$37,RawData!$F$37,RawData!$I$37,RawData!$L$37,RawData!$C$41,RawData!$F$41,RawData!$I$41,RawData!$L$41,RawData!$C$63,RawData!$F$63,RawData!$I$63,RawData!$L$63)),"")	=> 25
V28	'Max temperature (°C)'
W28	=IFERROR(IF(COUNT(RawData!$C$15,RawData!$F$15,RawData!$I$15,RawData!$L$15,RawData!$C$37,RawData!$F$37,RawData!$I$37,RawData!$L$37,RawData!$C$41,RawData!$F$41,RawData!$I$41,RawData!$L$41,RawData!$C$63,RawData!$F$63,RawData!$I$63,RawData!$L$63)=0,"",MAX(RawData!$C$15,RawData!$F$15,RawData!$I$15,RawData!$L$15,RawData!$C$37,RawData!$F$37,RawData!$I$37,RawData!$L$37,RawData!$C$41,RawData!$F$41,RawData!$I$41,RawData!$L$41,RawData!$C$63,RawData!$F$63,RawData!$I$63,RawData!$L$63)),"")	=> 25.7
V29	'Variation, ± (°C)'
W29	=IF(OR(NOT(ISNUMBER($W$26)),NOT(ISNUMBER($W$27)),NOT(ISNUMBER($W$28))),"",ROUND(MAX($W$28-$W$26,$W$26-$W$27),1))	=> 0.4
A30	'Calibrated by:'
K30	'Approved by:'
A33	=IF(JobSetup!$B$5="","-","Mr."&JobSetup!$B$5)	=> 'Mr.Nattawat Rooplor'
K33	=IF(RawData!$L$2="","-","Mr."&RawData!$L$2)	=> 'Mr.Surasit Tangtaweekiat'
A34	'Technician'
K34	'Laboratory Manager'
A38	'- Methodology Description -'
A40	'Calibration Method:'
D41	="This device was calibrated using reference standards traceable to the SI unit system. The process follows internal procedure "&IF(JobSetup!$B$29="","-",JobSetup!$B$29)&" and complies with ISO 7500-1:2018 requirements."	=> 'This device was calibrated using reference standards traceable to the SI unit system. The process follows internal procedure SCS-CP-01 and complies with ISO 7500-1:2018 requirements.'
A44	'Measurement Uncertainty:'
D45	'The reported expanded uncertainty is based on a standard uncertainty multiplied by a coverage factor k ≈ 2, providing a confidence level of approximately 95.45%. Calculations follow EURAMET Calibration Guide No. 4.'
A49	'Machine Classification Basis:'
D50	'In accordance with ISO 7500-1:2018 (E), the machine class is assigned based on the maximum permissible limits as shown in the reference table below.'
D53	'Class of range'
G53	'Maximum permissible value (%)'
O53	'Relative resolution (%)'
G54	=TRIM(LEFT(RelErr!$B$14,FIND(" ",RelErr!$B$14&" ")-1))	=> 'q'
I54	=TRIM(LEFT(RelErr!$C$14,FIND(" ",RelErr!$C$14&" ")-1))	=> 'b'
K54	=TRIM(LEFT(RelErr!$D$14,FIND(" ",RelErr!$D$14&" ")-1))	=> 'v'
M54	=TRIM(LEFT(RelErr!$E$14,FIND(" ",RelErr!$E$14&" ")-1))	=> 'f0'
D55	=IF(RelErr!$A$15="","-",TEXT(RelErr!$A$15,"General"))	=> '0.5'
G55	=IF(RelErr!$B$15="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$B$15,"General"))	=> '±0.5'
I55	=IF(RelErr!$C$15="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$C$15,"General"))	=> '±0.5'
K55	=IF(RelErr!$D$15="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$D$15,"General"))	=> '±0.75'
M55	=IF(RelErr!$E$15="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$E$15,"General"))	=> '±0.05'
O55	=IF(RelErr!$F$15="","-",TEXT(RelErr!$F$15,"0.00"))	=> '0.25'
D56	=IF(RelErr!$A$16="","-",TEXT(RelErr!$A$16,"General"))	=> '1'
G56	=IF(RelErr!$B$16="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$B$16,"General"))	=> '±1'
I56	=IF(RelErr!$C$16="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$C$16,"General"))	=> '±1'
K56	=IF(RelErr!$D$16="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$D$16,"General"))	=> '±1.5'
M56	=IF(RelErr!$E$16="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$E$16,"General"))	=> '±0.1'
O56	=IF(RelErr!$F$16="","-",TEXT(RelErr!$F$16,"0.00"))	=> '0.50'
D57	=IF(RelErr!$A$17="","-",TEXT(RelErr!$A$17,"General"))	=> '2'
G57	=IF(RelErr!$B$17="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$B$17,"General"))	=> '±2'
I57	=IF(RelErr!$C$17="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$C$17,"General"))	=> '±2'
K57	=IF(RelErr!$D$17="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$D$17,"General"))	=> '±3'
M57	=IF(RelErr!$E$17="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$E$17,"General"))	=> '±0.2'
O57	=IF(RelErr!$F$17="","-",TEXT(RelErr!$F$17,"0.00"))	=> '1.00'
D58	=IF(RelErr!$A$18="","-",TEXT(RelErr!$A$18,"General"))	=> '3'
G58	=IF(RelErr!$B$18="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$B$18,"General"))	=> '±3'
I58	=IF(RelErr!$C$18="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$C$18,"General"))	=> '±3'
K58	=IF(RelErr!$D$18="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$D$18,"General"))	=> '±4.5'
M58	=IF(RelErr!$E$18="","-",_xlfn.UNICHAR(177)&TEXT(RelErr!$E$18,"General"))	=> '±0.3'
O58	=IF(RelErr!$F$18="","-",TEXT(RelErr!$F$18,"0.00"))	=> '1.50'
A60	'Where '
E60	'q: Relative indication error'
M60	'f0: Relative zero error'
E61	'b: Relative repeatability error'
M61	'a: Relative resolution'
E62	'v: Relative reversibility error'
A64	'Reference Standards:'
V64	'Reference-standard overrides (outside print area)'
A65	'Standard Name'
E65	'Calibrated Range'
I65	'Serial Number'
M65	'Due Date'
Q65	'Traceability'
V65	'Standard ID'
W65	'Calibrated Range (override)'
X65	'Traceability'
A66	=IF(RefStd!$AA2="","",IF(RefStd!$AB2="","-",RefStd!$AB2))	=> 'Thermo-Hygrometer'
E66	=IF(RefStd!$AA2="","",IF($W66<>"",$W66,IF(RefStd!$AD2="","-",RefStd!$AD2)))	=> '-20 to 70 ℃'
I66	=IF(RefStd!$AA2="","",IF(RefStd!$AC2="","-",RefStd!$AC2))	=> 'SMART1704050462A'
M66	=IF(RefStd!$AA2="","",IF(RefStd!$AE2="","-",TEXT(RefStd!$AE2,"[$-en-US]mmmm d, yyyy")))	=> 'December 4, 2026'
Q66	=IF(RefStd!$AA2="","",IF($X66="","-",$X66))	=> 'NIMT'
V66	=IF(RefStd!$AA2="","",RefStd!$AA2)	=> 'CAL-TMP-001'
X66	'NIMT'
A67	=IF(RefStd!$AA3="","",IF(RefStd!$AB3="","-",RefStd!$AB3))	=> 'Standard Load Cell'
E67	=IF(RefStd!$AA3="","",IF($W67<>"",$W67,IF(RefStd!$AD3="","-",RefStd!$AD3)))	=> '20 kN'
I67	=IF(RefStd!$AA3="","",IF(RefStd!$AC3="","-",RefStd!$AC3))	=> '66841'
M67	=IF(RefStd!$AA3="","",IF(RefStd!$AE3="","-",TEXT(RefStd!$AE3,"[$-en-US]mmmm d, yyyy")))	=> 'December 16, 2026'
Q67	=IF(RefStd!$AA3="","",IF($X67="","-",$X67))	=> 'NIMT'
V67	=IF(RefStd!$AA3="","",RefStd!$AA3)	=> 'CAL-FRC-003'
X67	'NIMT'
A68	=IF(RefStd!$AA4="","",IF(RefStd!$AB4="","-",RefStd!$AB4))	=> 'Standard Load Cell'
E68	=IF(RefStd!$AA4="","",IF($W68<>"",$W68,IF(RefStd!$AD4="","-",RefStd!$AD4)))	=> '250 kN'
I68	=IF(RefStd!$AA4="","",IF(RefStd!$AC4="","-",RefStd!$AC4))	=> '66782'
M68	=IF(RefStd!$AA4="","",IF(RefStd!$AE4="","-",TEXT(RefStd!$AE4,"[$-en-US]mmmm d, yyyy")))	=> 'December 16, 2026'
Q68	=IF(RefStd!$AA4="","",IF($X68="","-",$X68))	=> 'NIMT'
V68	=IF(RefStd!$AA4="","",RefStd!$AA4)	=> 'CAL-FRC-004'
X68	'NIMT'
A69	=IF(RefStd!$AA5="","",IF(RefStd!$AB5="","-",RefStd!$AB5))	=> None
E69	=IF(RefStd!$AA5="","",IF($W69<>"",$W69,IF(RefStd!$AD5="","-",RefStd!$AD5)))	=> None
I69	=IF(RefStd!$AA5="","",IF(RefStd!$AC5="","-",RefStd!$AC5))	=> None
M69	=IF(RefStd!$AA5="","",IF(RefStd!$AE5="","-",TEXT(RefStd!$AE5,"[$-en-US]mmmm d, yyyy")))	=> None
Q69	=IF(RefStd!$AA5="","",IF($X69="","-",$X69))	=> None
V69	=IF(RefStd!$AA5="","",RefStd!$AA5)	=> None
X69	'NIMT'
A70	=IF(RefStd!$AA6="","",IF(RefStd!$AB6="","-",RefStd!$AB6))	=> None
E70	=IF(RefStd!$AA6="","",IF($W70<>"",$W70,IF(RefStd!$AD6="","-",RefStd!$AD6)))	=> None
I70	=IF(RefStd!$AA6="","",IF(RefStd!$AC6="","-",RefStd!$AC6))	=> None
M70	=IF(RefStd!$AA6="","",IF(RefStd!$AE6="","-",TEXT(RefStd!$AE6,"[$-en-US]mmmm d, yyyy")))	=> None
Q70	=IF(RefStd!$AA6="","",IF($X70="","-",$X70))	=> None
V70	=IF(RefStd!$AA6="","",RefStd!$AA6)	=> None
X70	'NIMT'
A71	=IF(RefStd!$AA7="","",IF(RefStd!$AB7="","-",RefStd!$AB7))	=> None
E71	=IF(RefStd!$AA7="","",IF($W71<>"",$W71,IF(RefStd!$AD7="","-",RefStd!$AD7)))	=> None
I71	=IF(RefStd!$AA7="","",IF(RefStd!$AC7="","-",RefStd!$AC7))	=> None
M71	=IF(RefStd!$AA7="","",IF(RefStd!$AE7="","-",TEXT(RefStd!$AE7,"[$-en-US]mmmm d, yyyy")))	=> None
Q71	=IF(RefStd!$AA7="","",IF($X71="","-",$X71))	=> None
V71	=IF(RefStd!$AA7="","",RefStd!$AA7)	=> None
X71	'NIMT'
A74	'- Measurement Results -'
A76	="Machine Resolution, r:   "&IF(JobSetup!$B$27="","-",TEXT(JobSetup!$B$27,"General")&IF(RawData!$D$13="",""," "&RawData!$D$13))	=> 'Machine Resolution, r:   0.01 kN'
K76	="Mode of Calibration:   "&IF(RawData!$B$13="","-",RawData!$B$13)	=> 'Mode of Calibration:   Tension'
V76	'Page 3 helper (outside print area)'
A77	=IF(OR(JobSetup!$B$27="",$V$77=""),"-","The Lower Limit of Verification = r "&_xlfn.UNICHAR(215)&" "&TEXT($V$77,"0")&" = "&TEXT(JobSetup!$B$27*$V$77,"General")&IF(RawData!$D$13="",""," "&RawData!$D$13)&" for class "&TEXT(RelErr!$D$51,"General"))	=> 'The Lower Limit of Verification = r × 100 = 1 kN for class 2'
V77	=IFERROR(CHOOSE(MATCH(RelErr!$D$51,{0.5;1;2;3},0),400,200,100,50),"")	=> 100
W77	'Lower-limit multiplier per ISO 7500-1 (class 0.5/1/2/3 = 400/200/100/50 × r)'
V78	=IFERROR(IF(COUNT(RelErr!$A$24:$A$43)=0,"",MAX(RelErr!$A$24:$A$43)),"")	=> 50
W78	'F_N = maximum force of the calibrated range (Tension)'
A79	'Machine Indication, Fi'
E79	'Reference Force from Standard, F'
P79	'Coverage Factor, k'
S79	'Expanded Uncertainty, U'
A80	'Fₙ'
E80	'Run 1'
G80	'Run 2'
I80	'Run 3'
K80	'Run 3\n(Decreasing)'
M80	'Mean'
A81	'%'
C81	=IF(RawData!$D$13="","-",RawData!$D$13)	=> 'kN'
E81	=IF(RawData!$F$13="","-",RawData!$F$13)	=> 'kN'
G81	=IF(RawData!$F$13="","-",RawData!$F$13)	=> 'kN'
I81	=IF(RawData!$F$13="","-",RawData!$F$13)	=> 'kN'
K81	=IF(RawData!$F$13="","-",RawData!$F$13)	=> 'kN'
M81	=IF(RawData!$F$13="","-",RawData!$F$13)	=> 'kN'
P81	'C.F. 95.45%'
S81	'%'
A82	=IF(OR(NOT(ISNUMBER(RelErr!$A24)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A24/$V$78*100,"0.0"))	=> '0.0'
C82	=IF(NOT(ISNUMBER(RelErr!$A24)),"",TEXT(RelErr!$A24,"#,##0"))	=> '0'
E82	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(RelErr!$C24),TEXT(RelErr!$C24,"#,##0.00"),"-"))	=> '0.00'
G82	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(RelErr!$F24),TEXT(RelErr!$F24,"#,##0.00"),"-"))	=> '0.00'
I82	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(RelErr!$I24),TEXT(RelErr!$I24,"#,##0.00"),"-"))	=> '0.00'
K82	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(RelErr!$M24),TEXT(RelErr!$M24,"#,##0.00"),"-"))	=> '-'
M82	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(COUNT(RelErr!$C24,RelErr!$F24,RelErr!$I24)=0,"-",TEXT(AVERAGE(RelErr!$C24,RelErr!$F24,RelErr!$I24),"#,##0.00")))	=> '0.00'
P82	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(UncBudget!$AD7),TEXT(UncBudget!$AD7,"0.00"),"-"))	=> '-'
S82	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(UncBudget!$AG7),TEXT(UncBudget!$AG7,"0.00"),"-"))	=> '-'
A83	=IF(OR(NOT(ISNUMBER(RelErr!$A25)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A25/$V$78*100,"0.0"))	=> '4.0'
C83	=IF(NOT(ISNUMBER(RelErr!$A25)),"",TEXT(RelErr!$A25,"#,##0"))	=> '2'
E83	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(RelErr!$C25),TEXT(RelErr!$C25,"#,##0.00"),"-"))	=> '2.00'
G83	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(RelErr!$F25),TEXT(RelErr!$F25,"#,##0.00"),"-"))	=> '2.00'
I83	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(RelErr!$I25),TEXT(RelErr!$I25,"#,##0.00"),"-"))	=> '2.00'
K83	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(RelErr!$M25),TEXT(RelErr!$M25,"#,##0.00"),"-"))	=> '2.00'
M83	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(COUNT(RelErr!$C25,RelErr!$F25,RelErr!$I25)=0,"-",TEXT(AVERAGE(RelErr!$C25,RelErr!$F25,RelErr!$I25),"#,##0.00")))	=> '2.00'
P83	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(UncBudget!$AD8),TEXT(UncBudget!$AD8,"0.00"),"-"))	=> '2.00'
S83	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(UncBudget!$AG8),TEXT(UncBudget!$AG8,"0.00"),"-"))	=> '0.61'
A84	=IF(OR(NOT(ISNUMBER(RelErr!$A26)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A26/$V$78*100,"0.0"))	=> '10.0'
C84	=IF(NOT(ISNUMBER(RelErr!$A26)),"",TEXT(RelErr!$A26,"#,##0"))	=> '5'
E84	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(RelErr!$C26),TEXT(RelErr!$C26,"#,##0.00"),"-"))	=> '5.00'
G84	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(RelErr!$F26),TEXT(RelErr!$F26,"#,##0.00"),"-"))	=> '5.00'
I84	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(RelErr!$I26),TEXT(RelErr!$I26,"#,##0.00"),"-"))	=> '5.00'
K84	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(RelErr!$M26),TEXT(RelErr!$M26,"#,##0.00"),"-"))	=> '5.00'
M84	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(COUNT(RelErr!$C26,RelErr!$F26,RelErr!$I26)=0,"-",TEXT(AVERAGE(RelErr!$C26,RelErr!$F26,RelErr!$I26),"#,##0.00")))	=> '5.00'
P84	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(UncBudget!$AD9),TEXT(UncBudget!$AD9,"0.00"),"-"))	=> '2.00'
S84	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(UncBudget!$AG9),TEXT(UncBudget!$AG9,"0.00"),"-"))	=> '0.31'
A85	=IF(OR(NOT(ISNUMBER(RelErr!$A27)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A27/$V$78*100,"0.0"))	=> '20.0'
C85	=IF(NOT(ISNUMBER(RelErr!$A27)),"",TEXT(RelErr!$A27,"#,##0"))	=> '10'
E85	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(RelErr!$C27),TEXT(RelErr!$C27,"#,##0.00"),"-"))	=> '10.00'
G85	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(RelErr!$F27),TEXT(RelErr!$F27,"#,##0.00"),"-"))	=> '10.00'
I85	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(RelErr!$I27),TEXT(RelErr!$I27,"#,##0.00"),"-"))	=> '10.00'
K85	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(RelErr!$M27),TEXT(RelErr!$M27,"#,##0.00"),"-"))	=> '9.99'
M85	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(COUNT(RelErr!$C27,RelErr!$F27,RelErr!$I27)=0,"-",TEXT(AVERAGE(RelErr!$C27,RelErr!$F27,RelErr!$I27),"#,##0.00")))	=> '10.00'
P85	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(UncBudget!$AD10),TEXT(UncBudget!$AD10,"0.00"),"-"))	=> '2.00'
S85	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(UncBudget!$AG10),TEXT(UncBudget!$AG10,"0.00"),"-"))	=> '0.26'
A86	=IF(OR(NOT(ISNUMBER(RelErr!$A28)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A28/$V$78*100,"0.0"))	=> '30.0'
C86	=IF(NOT(ISNUMBER(RelErr!$A28)),"",TEXT(RelErr!$A28,"#,##0"))	=> '15'
E86	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(RelErr!$C28),TEXT(RelErr!$C28,"#,##0.00"),"-"))	=> '15.00'
G86	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(RelErr!$F28),TEXT(RelErr!$F28,"#,##0.00"),"-"))	=> '15.00'
I86	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(RelErr!$I28),TEXT(RelErr!$I28,"#,##0.00"),"-"))	=> '15.00'
K86	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(RelErr!$M28),TEXT(RelErr!$M28,"#,##0.00"),"-"))	=> '14.99'
M86	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(COUNT(RelErr!$C28,RelErr!$F28,RelErr!$I28)=0,"-",TEXT(AVERAGE(RelErr!$C28,RelErr!$F28,RelErr!$I28),"#,##0.00")))	=> '15.00'
P86	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(UncBudget!$AD11),TEXT(UncBudget!$AD11,"0.00"),"-"))	=> '2.00'
S86	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(UncBudget!$AG11),TEXT(UncBudget!$AG11,"0.00"),"-"))	=> '0.26'
A87	=IF(OR(NOT(ISNUMBER(RelErr!$A29)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A29/$V$78*100,"0.0"))	=> '40.0'
C87	=IF(NOT(ISNUMBER(RelErr!$A29)),"",TEXT(RelErr!$A29,"#,##0"))	=> '20'
E87	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(RelErr!$C29),TEXT(RelErr!$C29,"#,##0.00"),"-"))	=> '20.00'
G87	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(RelErr!$F29),TEXT(RelErr!$F29,"#,##0.00"),"-"))	=> '20.00'
I87	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(RelErr!$I29),TEXT(RelErr!$I29,"#,##0.00"),"-"))	=> '20.00'
K87	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(RelErr!$M29),TEXT(RelErr!$M29,"#,##0.00"),"-"))	=> '19.99'
M87	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(COUNT(RelErr!$C29,RelErr!$F29,RelErr!$I29)=0,"-",TEXT(AVERAGE(RelErr!$C29,RelErr!$F29,RelErr!$I29),"#,##0.00")))	=> '20.00'
P87	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(UncBudget!$AD12),TEXT(UncBudget!$AD12,"0.00"),"-"))	=> '2.00'
S87	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(UncBudget!$AG12),TEXT(UncBudget!$AG12,"0.00"),"-"))	=> '0.26'
A88	=IF(OR(NOT(ISNUMBER(RelErr!$A30)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A30/$V$78*100,"0.0"))	=> '50.0'
C88	=IF(NOT(ISNUMBER(RelErr!$A30)),"",TEXT(RelErr!$A30,"#,##0"))	=> '25'
E88	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(RelErr!$C30),TEXT(RelErr!$C30,"#,##0.00"),"-"))	=> '25.00'
G88	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(RelErr!$F30),TEXT(RelErr!$F30,"#,##0.00"),"-"))	=> '25.00'
I88	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(RelErr!$I30),TEXT(RelErr!$I30,"#,##0.00"),"-"))	=> '25.01'
K88	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(RelErr!$M30),TEXT(RelErr!$M30,"#,##0.00"),"-"))	=> '24.99'
M88	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(COUNT(RelErr!$C30,RelErr!$F30,RelErr!$I30)=0,"-",TEXT(AVERAGE(RelErr!$C30,RelErr!$F30,RelErr!$I30),"#,##0.00")))	=> '25.00'
P88	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(UncBudget!$AD13),TEXT(UncBudget!$AD13,"0.00"),"-"))	=> '2.00'
S88	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(UncBudget!$AG13),TEXT(UncBudget!$AG13,"0.00"),"-"))	=> '0.26'
A89	=IF(OR(NOT(ISNUMBER(RelErr!$A31)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A31/$V$78*100,"0.0"))	=> '60.0'
C89	=IF(NOT(ISNUMBER(RelErr!$A31)),"",TEXT(RelErr!$A31,"#,##0"))	=> '30'
E89	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(RelErr!$C31),TEXT(RelErr!$C31,"#,##0.00"),"-"))	=> '29.99'
G89	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(RelErr!$F31),TEXT(RelErr!$F31,"#,##0.00"),"-"))	=> '30.00'
I89	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(RelErr!$I31),TEXT(RelErr!$I31,"#,##0.00"),"-"))	=> '30.01'
K89	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(RelErr!$M31),TEXT(RelErr!$M31,"#,##0.00"),"-"))	=> '29.98'
M89	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(COUNT(RelErr!$C31,RelErr!$F31,RelErr!$I31)=0,"-",TEXT(AVERAGE(RelErr!$C31,RelErr!$F31,RelErr!$I31),"#,##0.00")))	=> '30.00'
P89	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(UncBudget!$AD14),TEXT(UncBudget!$AD14,"0.00"),"-"))	=> '2.00'
S89	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(UncBudget!$AG14),TEXT(UncBudget!$AG14,"0.00"),"-"))	=> '0.26'
A90	=IF(OR(NOT(ISNUMBER(RelErr!$A32)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A32/$V$78*100,"0.0"))	=> '80.0'
C90	=IF(NOT(ISNUMBER(RelErr!$A32)),"",TEXT(RelErr!$A32,"#,##0"))	=> '40'
E90	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(RelErr!$C32),TEXT(RelErr!$C32,"#,##0.00"),"-"))	=> '39.99'
G90	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(RelErr!$F32),TEXT(RelErr!$F32,"#,##0.00"),"-"))	=> '40.00'
I90	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(RelErr!$I32),TEXT(RelErr!$I32,"#,##0.00"),"-"))	=> '40.01'
K90	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(RelErr!$M32),TEXT(RelErr!$M32,"#,##0.00"),"-"))	=> '39.98'
M90	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(COUNT(RelErr!$C32,RelErr!$F32,RelErr!$I32)=0,"-",TEXT(AVERAGE(RelErr!$C32,RelErr!$F32,RelErr!$I32),"#,##0.00")))	=> '40.00'
P90	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(UncBudget!$AD15),TEXT(UncBudget!$AD15,"0.00"),"-"))	=> '2.00'
S90	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(UncBudget!$AG15),TEXT(UncBudget!$AG15,"0.00"),"-"))	=> '0.26'
A91	=IF(OR(NOT(ISNUMBER(RelErr!$A33)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A33/$V$78*100,"0.0"))	=> '100.0'
C91	=IF(NOT(ISNUMBER(RelErr!$A33)),"",TEXT(RelErr!$A33,"#,##0"))	=> '50'
E91	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(RelErr!$C33),TEXT(RelErr!$C33,"#,##0.00"),"-"))	=> '49.99'
G91	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(RelErr!$F33),TEXT(RelErr!$F33,"#,##0.00"),"-"))	=> '50.00'
I91	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(RelErr!$I33),TEXT(RelErr!$I33,"#,##0.00"),"-"))	=> '50.01'
K91	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(RelErr!$M33),TEXT(RelErr!$M33,"#,##0.00"),"-"))	=> '49.97'
M91	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(COUNT(RelErr!$C33,RelErr!$F33,RelErr!$I33)=0,"-",TEXT(AVERAGE(RelErr!$C33,RelErr!$F33,RelErr!$I33),"#,##0.00")))	=> '50.00'
P91	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(UncBudget!$AD16),TEXT(UncBudget!$AD16,"0.00"),"-"))	=> '2.00'
S91	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(UncBudget!$AG16),TEXT(UncBudget!$AG16,"0.00"),"-"))	=> '0.26'
A92	=IF(OR(NOT(ISNUMBER(RelErr!$A34)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A34/$V$78*100,"0.0"))	=> None
C92	=IF(NOT(ISNUMBER(RelErr!$A34)),"",TEXT(RelErr!$A34,"#,##0"))	=> None
E92	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(RelErr!$C34),TEXT(RelErr!$C34,"#,##0.00"),"-"))	=> None
G92	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(RelErr!$F34),TEXT(RelErr!$F34,"#,##0.00"),"-"))	=> None
I92	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(RelErr!$I34),TEXT(RelErr!$I34,"#,##0.00"),"-"))	=> None
K92	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(RelErr!$M34),TEXT(RelErr!$M34,"#,##0.00"),"-"))	=> None
M92	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(COUNT(RelErr!$C34,RelErr!$F34,RelErr!$I34)=0,"-",TEXT(AVERAGE(RelErr!$C34,RelErr!$F34,RelErr!$I34),"#,##0.00")))	=> None
P92	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(UncBudget!$AD17),TEXT(UncBudget!$AD17,"0.00"),"-"))	=> None
S92	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(UncBudget!$AG17),TEXT(UncBudget!$AG17,"0.00"),"-"))	=> None
A93	=IF(OR(NOT(ISNUMBER(RelErr!$A35)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A35/$V$78*100,"0.0"))	=> None
C93	=IF(NOT(ISNUMBER(RelErr!$A35)),"",TEXT(RelErr!$A35,"#,##0"))	=> None
E93	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(RelErr!$C35),TEXT(RelErr!$C35,"#,##0.00"),"-"))	=> None
G93	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(RelErr!$F35),TEXT(RelErr!$F35,"#,##0.00"),"-"))	=> None
I93	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(RelErr!$I35),TEXT(RelErr!$I35,"#,##0.00"),"-"))	=> None
K93	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(RelErr!$M35),TEXT(RelErr!$M35,"#,##0.00"),"-"))	=> None
M93	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(COUNT(RelErr!$C35,RelErr!$F35,RelErr!$I35)=0,"-",TEXT(AVERAGE(RelErr!$C35,RelErr!$F35,RelErr!$I35),"#,##0.00")))	=> None
P93	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(UncBudget!$AD18),TEXT(UncBudget!$AD18,"0.00"),"-"))	=> None
S93	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(UncBudget!$AG18),TEXT(UncBudget!$AG18,"0.00"),"-"))	=> None
A94	=IF(OR(NOT(ISNUMBER(RelErr!$A36)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A36/$V$78*100,"0.0"))	=> None
C94	=IF(NOT(ISNUMBER(RelErr!$A36)),"",TEXT(RelErr!$A36,"#,##0"))	=> None
E94	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(RelErr!$C36),TEXT(RelErr!$C36,"#,##0.00"),"-"))	=> None
G94	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(RelErr!$F36),TEXT(RelErr!$F36,"#,##0.00"),"-"))	=> None
I94	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(RelErr!$I36),TEXT(RelErr!$I36,"#,##0.00"),"-"))	=> None
K94	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(RelErr!$M36),TEXT(RelErr!$M36,"#,##0.00"),"-"))	=> None
M94	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(COUNT(RelErr!$C36,RelErr!$F36,RelErr!$I36)=0,"-",TEXT(AVERAGE(RelErr!$C36,RelErr!$F36,RelErr!$I36),"#,##0.00")))	=> None
P94	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(UncBudget!$AD19),TEXT(UncBudget!$AD19,"0.00"),"-"))	=> None
S94	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(UncBudget!$AG19),TEXT(UncBudget!$AG19,"0.00"),"-"))	=> None
A95	=IF(OR(NOT(ISNUMBER(RelErr!$A37)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A37/$V$78*100,"0.0"))	=> None
C95	=IF(NOT(ISNUMBER(RelErr!$A37)),"",TEXT(RelErr!$A37,"#,##0"))	=> None
E95	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(RelErr!$C37),TEXT(RelErr!$C37,"#,##0.00"),"-"))	=> None
G95	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(RelErr!$F37),TEXT(RelErr!$F37,"#,##0.00"),"-"))	=> None
I95	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(RelErr!$I37),TEXT(RelErr!$I37,"#,##0.00"),"-"))	=> None
K95	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(RelErr!$M37),TEXT(RelErr!$M37,"#,##0.00"),"-"))	=> None
M95	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(COUNT(RelErr!$C37,RelErr!$F37,RelErr!$I37)=0,"-",TEXT(AVERAGE(RelErr!$C37,RelErr!$F37,RelErr!$I37),"#,##0.00")))	=> None
P95	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(UncBudget!$AD20),TEXT(UncBudget!$AD20,"0.00"),"-"))	=> None
S95	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(UncBudget!$AG20),TEXT(UncBudget!$AG20,"0.00"),"-"))	=> None
A96	=IF(OR(NOT(ISNUMBER(RelErr!$A38)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A38/$V$78*100,"0.0"))	=> None
C96	=IF(NOT(ISNUMBER(RelErr!$A38)),"",TEXT(RelErr!$A38,"#,##0"))	=> None
E96	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(RelErr!$C38),TEXT(RelErr!$C38,"#,##0.00"),"-"))	=> None
G96	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(RelErr!$F38),TEXT(RelErr!$F38,"#,##0.00"),"-"))	=> None
I96	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(RelErr!$I38),TEXT(RelErr!$I38,"#,##0.00"),"-"))	=> None
K96	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(RelErr!$M38),TEXT(RelErr!$M38,"#,##0.00"),"-"))	=> None
M96	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(COUNT(RelErr!$C38,RelErr!$F38,RelErr!$I38)=0,"-",TEXT(AVERAGE(RelErr!$C38,RelErr!$F38,RelErr!$I38),"#,##0.00")))	=> None
P96	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(UncBudget!$AD21),TEXT(UncBudget!$AD21,"0.00"),"-"))	=> None
S96	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(UncBudget!$AG21),TEXT(UncBudget!$AG21,"0.00"),"-"))	=> None
A97	=IF(OR(NOT(ISNUMBER(RelErr!$A39)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A39/$V$78*100,"0.0"))	=> None
C97	=IF(NOT(ISNUMBER(RelErr!$A39)),"",TEXT(RelErr!$A39,"#,##0"))	=> None
E97	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(RelErr!$C39),TEXT(RelErr!$C39,"#,##0.00"),"-"))	=> None
G97	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(RelErr!$F39),TEXT(RelErr!$F39,"#,##0.00"),"-"))	=> None
I97	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(RelErr!$I39),TEXT(RelErr!$I39,"#,##0.00"),"-"))	=> None
K97	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(RelErr!$M39),TEXT(RelErr!$M39,"#,##0.00"),"-"))	=> None
M97	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(COUNT(RelErr!$C39,RelErr!$F39,RelErr!$I39)=0,"-",TEXT(AVERAGE(RelErr!$C39,RelErr!$F39,RelErr!$I39),"#,##0.00")))	=> None
P97	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(UncBudget!$AD22),TEXT(UncBudget!$AD22,"0.00"),"-"))	=> None
S97	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(UncBudget!$AG22),TEXT(UncBudget!$AG22,"0.00"),"-"))	=> None
A98	=IF(OR(NOT(ISNUMBER(RelErr!$A40)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A40/$V$78*100,"0.0"))	=> None
C98	=IF(NOT(ISNUMBER(RelErr!$A40)),"",TEXT(RelErr!$A40,"#,##0"))	=> None
E98	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(RelErr!$C40),TEXT(RelErr!$C40,"#,##0.00"),"-"))	=> None
G98	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(RelErr!$F40),TEXT(RelErr!$F40,"#,##0.00"),"-"))	=> None
I98	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(RelErr!$I40),TEXT(RelErr!$I40,"#,##0.00"),"-"))	=> None
K98	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(RelErr!$M40),TEXT(RelErr!$M40,"#,##0.00"),"-"))	=> None
M98	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(COUNT(RelErr!$C40,RelErr!$F40,RelErr!$I40)=0,"-",TEXT(AVERAGE(RelErr!$C40,RelErr!$F40,RelErr!$I40),"#,##0.00")))	=> None
P98	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(UncBudget!$AD23),TEXT(UncBudget!$AD23,"0.00"),"-"))	=> None
S98	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(UncBudget!$AG23),TEXT(UncBudget!$AG23,"0.00"),"-"))	=> None
A99	=IF(OR(NOT(ISNUMBER(RelErr!$A41)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A41/$V$78*100,"0.0"))	=> None
C99	=IF(NOT(ISNUMBER(RelErr!$A41)),"",TEXT(RelErr!$A41,"#,##0"))	=> None
E99	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(RelErr!$C41),TEXT(RelErr!$C41,"#,##0.00"),"-"))	=> None
G99	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(RelErr!$F41),TEXT(RelErr!$F41,"#,##0.00"),"-"))	=> None
I99	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(RelErr!$I41),TEXT(RelErr!$I41,"#,##0.00"),"-"))	=> None
K99	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(RelErr!$M41),TEXT(RelErr!$M41,"#,##0.00"),"-"))	=> None
M99	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(COUNT(RelErr!$C41,RelErr!$F41,RelErr!$I41)=0,"-",TEXT(AVERAGE(RelErr!$C41,RelErr!$F41,RelErr!$I41),"#,##0.00")))	=> None
P99	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(UncBudget!$AD24),TEXT(UncBudget!$AD24,"0.00"),"-"))	=> None
S99	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(UncBudget!$AG24),TEXT(UncBudget!$AG24,"0.00"),"-"))	=> None
A100	=IF(OR(NOT(ISNUMBER(RelErr!$A42)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A42/$V$78*100,"0.0"))	=> None
C100	=IF(NOT(ISNUMBER(RelErr!$A42)),"",TEXT(RelErr!$A42,"#,##0"))	=> None
E100	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(RelErr!$C42),TEXT(RelErr!$C42,"#,##0.00"),"-"))	=> None
G100	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(RelErr!$F42),TEXT(RelErr!$F42,"#,##0.00"),"-"))	=> None
I100	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(RelErr!$I42),TEXT(RelErr!$I42,"#,##0.00"),"-"))	=> None
K100	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(RelErr!$M42),TEXT(RelErr!$M42,"#,##0.00"),"-"))	=> None
M100	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(COUNT(RelErr!$C42,RelErr!$F42,RelErr!$I42)=0,"-",TEXT(AVERAGE(RelErr!$C42,RelErr!$F42,RelErr!$I42),"#,##0.00")))	=> None
P100	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(UncBudget!$AD25),TEXT(UncBudget!$AD25,"0.00"),"-"))	=> None
S100	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(UncBudget!$AG25),TEXT(UncBudget!$AG25,"0.00"),"-"))	=> None
A101	=IF(OR(NOT(ISNUMBER(RelErr!$A43)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A43/$V$78*100,"0.0"))	=> None
C101	=IF(NOT(ISNUMBER(RelErr!$A43)),"",TEXT(RelErr!$A43,"#,##0"))	=> None
E101	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(RelErr!$C43),TEXT(RelErr!$C43,"#,##0.00"),"-"))	=> None
G101	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(RelErr!$F43),TEXT(RelErr!$F43,"#,##0.00"),"-"))	=> None
I101	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(RelErr!$I43),TEXT(RelErr!$I43,"#,##0.00"),"-"))	=> None
K101	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(RelErr!$M43),TEXT(RelErr!$M43,"#,##0.00"),"-"))	=> None
M101	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(COUNT(RelErr!$C43,RelErr!$F43,RelErr!$I43)=0,"-",TEXT(AVERAGE(RelErr!$C43,RelErr!$F43,RelErr!$I43),"#,##0.00")))	=> None
P101	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(UncBudget!$AD26),TEXT(UncBudget!$AD26,"0.00"),"-"))	=> None
S101	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(UncBudget!$AG26),TEXT(UncBudget!$AG26,"0.00"),"-"))	=> None
A103	="F"&_xlfn.UNICHAR(8345)&" = maximum force of the calibrated range = "&IF($V$78="","-",TEXT($V$78,"#,##0")&IF(RawData!$D$13="",""," "&RawData!$D$13))&".  Nominal force is expressed as a percentage of F"&_xlfn.UNICHAR(8345)&"."	=> 'Fₙ = maximum force of the calibrated range = 50 kN.  Nominal force is expressed as a percentage of Fₙ.'
A104	'Fᵢ is the force indicated by the testing machine at each calibration point. F (Run 1–3) are the reference forces measured by the standard load cell for the corresponding measurement series; Run 3′ ↓ is the decreasing-force series, reported where performed.'
A105	'U is the expanded relative uncertainty of the reference force at each calibration point, using the coverage factor k listed for that point (confidence level approx. 95.45%).'
A106	"Where the calculated expanded uncertainty was smaller than the laboratory's accredited calibration and measurement capability (CMC), the CMC value is reported instead."
A108	'Calibration Curve'
V108	'Page 4 helper — calibration curve fit (Tension)'
V109	="Machine Reading, R ("&IF(RawData!$D$13="","-",RawData!$D$13)&")"	=> 'Machine Reading, R (kN)'
W109	="Standard Force, F ("&IF(RawData!$F$13="","-",RawData!$F$13)&")"	=> 'Standard Force, F (kN)'
V110	=IF(NOT(ISNUMBER(RelErr!$A24)),"",RelErr!$A24)	=> 0
W110	=IF(OR(NOT(ISNUMBER(RelErr!$A24)),COUNT(RelErr!$C24,RelErr!$F24,RelErr!$I24)=0),"",AVERAGE(RelErr!$C24,RelErr!$F24,RelErr!$I24))	=> 0
V111	=IF(NOT(ISNUMBER(RelErr!$A25)),"",RelErr!$A25)	=> 2
W111	=IF(OR(NOT(ISNUMBER(RelErr!$A25)),COUNT(RelErr!$C25,RelErr!$F25,RelErr!$I25)=0),"",AVERAGE(RelErr!$C25,RelErr!$F25,RelErr!$I25))	=> 2.0000171796040553
V112	=IF(NOT(ISNUMBER(RelErr!$A26)),"",RelErr!$A26)	=> 5
W112	=IF(OR(NOT(ISNUMBER(RelErr!$A26)),COUNT(RelErr!$C26,RelErr!$F26,RelErr!$I26)=0),"",AVERAGE(RelErr!$C26,RelErr!$F26,RelErr!$I26))	=> 5.000029670542815
V113	=IF(NOT(ISNUMBER(RelErr!$A27)),"",RelErr!$A27)	=> 10
W113	=IF(OR(NOT(ISNUMBER(RelErr!$A27)),COUNT(RelErr!$C27,RelErr!$F27,RelErr!$I27)=0),"",AVERAGE(RelErr!$C27,RelErr!$F27,RelErr!$I27))	=> 10.00000902161028
V114	=IF(NOT(ISNUMBER(RelErr!$A28)),"",RelErr!$A28)	=> 15
W114	=IF(OR(NOT(ISNUMBER(RelErr!$A28)),COUNT(RelErr!$C28,RelErr!$F28,RelErr!$I28)=0),"",AVERAGE(RelErr!$C28,RelErr!$F28,RelErr!$I28))	=> 15.000025987144484
V115	=IF(NOT(ISNUMBER(RelErr!$A29)),"",RelErr!$A29)	=> 20
W115	=IF(OR(NOT(ISNUMBER(RelErr!$A29)),COUNT(RelErr!$C29,RelErr!$F29,RelErr!$I29)=0),"",AVERAGE(RelErr!$C29,RelErr!$F29,RelErr!$I29))	=> 19.999820029329893
V116	=IF(NOT(ISNUMBER(RelErr!$A30)),"",RelErr!$A30)	=> 25
W116	=IF(OR(NOT(ISNUMBER(RelErr!$A30)),COUNT(RelErr!$C30,RelErr!$F30,RelErr!$I30)=0),"",AVERAGE(RelErr!$C30,RelErr!$F30,RelErr!$I30))	=> 25.000349431463892
V117	=IF(NOT(ISNUMBER(RelErr!$A31)),"",RelErr!$A31)	=> 30
W117	=IF(OR(NOT(ISNUMBER(RelErr!$A31)),COUNT(RelErr!$C31,RelErr!$F31,RelErr!$I31)=0),"",AVERAGE(RelErr!$C31,RelErr!$F31,RelErr!$I31))	=> 30.000014543063575
V118	=IF(NOT(ISNUMBER(RelErr!$A32)),"",RelErr!$A32)	=> 40
W118	=IF(OR(NOT(ISNUMBER(RelErr!$A32)),COUNT(RelErr!$C32,RelErr!$F32,RelErr!$I32)=0),"",AVERAGE(RelErr!$C32,RelErr!$F32,RelErr!$I32))	=> 40.000064366998735
A119	="The relationship between the machine reading and the standard "&LOWER(IF(RawData!$B$13="","",RawData!$B$13))&" force is established using a linear equation derived from the calibration curve."	=> 'The relationship between the machine reading and the standard tension force is established using a linear equation derived from the calibration curve.'
V119	=IF(NOT(ISNUMBER(RelErr!$A33)),"",RelErr!$A33)	=> 50
W119	=IF(OR(NOT(ISNUMBER(RelErr!$A33)),COUNT(RelErr!$C33,RelErr!$F33,RelErr!$I33)=0),"",AVERAGE(RelErr!$C33,RelErr!$F33,RelErr!$I33))	=> 49.999927092721926
V120	=IF(NOT(ISNUMBER(RelErr!$A34)),"",RelErr!$A34)	=> None
W120	=IF(OR(NOT(ISNUMBER(RelErr!$A34)),COUNT(RelErr!$C34,RelErr!$F34,RelErr!$I34)=0),"",AVERAGE(RelErr!$C34,RelErr!$F34,RelErr!$I34))	=> None
A121	=IF(OR($W$132="",$W$133=""),"-","F = "&TEXT($W$132,"0.000000")&"R + ("&TEXT($W$133,"0.000000")&")")	=> 'F = 1.000000R + (0.000025)'
V121	=IF(NOT(ISNUMBER(RelErr!$A35)),"",RelErr!$A35)	=> None
W121	=IF(OR(NOT(ISNUMBER(RelErr!$A35)),COUNT(RelErr!$C35,RelErr!$F35,RelErr!$I35)=0),"",AVERAGE(RelErr!$C35,RelErr!$F35,RelErr!$I35))	=> None
A122	="Where    F is standard force ("&IF(RawData!$F$13="","-",RawData!$F$13)&")"	=> 'Where    F is standard force (kN)'
V122	=IF(NOT(ISNUMBER(RelErr!$A36)),"",RelErr!$A36)	=> None
W122	=IF(OR(NOT(ISNUMBER(RelErr!$A36)),COUNT(RelErr!$C36,RelErr!$F36,RelErr!$I36)=0),"",AVERAGE(RelErr!$C36,RelErr!$F36,RelErr!$I36))	=> None
A123	="R is machine reading force ("&IF(RawData!$D$13="","-",RawData!$D$13)&")"	=> 'R is machine reading force (kN)'
V123	=IF(NOT(ISNUMBER(RelErr!$A37)),"",RelErr!$A37)	=> None
W123	=IF(OR(NOT(ISNUMBER(RelErr!$A37)),COUNT(RelErr!$C37,RelErr!$F37,RelErr!$I37)=0),"",AVERAGE(RelErr!$C37,RelErr!$F37,RelErr!$I37))	=> None
A124	="Least-squares linear fit over "&TEXT($W$131,"0")&" calibration points from "&TEXT($W$135,"#,##0")&" to "&TEXT($W$136,"#,##0")&IF(RawData!$D$13="",""," "&RawData!$D$13)&";  coefficient of determination R"&_xlfn.UNICHAR(178)&" = "&TEXT($W$134,"0.000000")	=> 'Least-squares linear fit over 10 calibration points from 0 to 50 kN;  coefficient of determination R² = 1.000000'
V124	=IF(NOT(ISNUMBER(RelErr!$A38)),"",RelErr!$A38)	=> None
W124	=IF(OR(NOT(ISNUMBER(RelErr!$A38)),COUNT(RelErr!$C38,RelErr!$F38,RelErr!$I38)=0),"",AVERAGE(RelErr!$C38,RelErr!$F38,RelErr!$I38))	=> None
A125	'The equation is provided for information only. It is not a correction factor and does not replace the indication-error and class data reported below.'
V125	=IF(NOT(ISNUMBER(RelErr!$A39)),"",RelErr!$A39)	=> None
W125	=IF(OR(NOT(ISNUMBER(RelErr!$A39)),COUNT(RelErr!$C39,RelErr!$F39,RelErr!$I39)=0),"",AVERAGE(RelErr!$C39,RelErr!$F39,RelErr!$I39))	=> None
V126	=IF(NOT(ISNUMBER(RelErr!$A40)),"",RelErr!$A40)	=> None
W126	=IF(OR(NOT(ISNUMBER(RelErr!$A40)),COUNT(RelErr!$C40,RelErr!$F40,RelErr!$I40)=0),"",AVERAGE(RelErr!$C40,RelErr!$F40,RelErr!$I40))	=> None
A127	'- Machine Classification -'
V127	=IF(NOT(ISNUMBER(RelErr!$A41)),"",RelErr!$A41)	=> None
W127	=IF(OR(NOT(ISNUMBER(RelErr!$A41)),COUNT(RelErr!$C41,RelErr!$F41,RelErr!$I41)=0),"",AVERAGE(RelErr!$C41,RelErr!$F41,RelErr!$I41))	=> None
A128	'Nominal Force'
F128	'Relative Error (%)'
O128	'Relative Resolution (%)'
R128	'Class of Machine'
V128	=IF(NOT(ISNUMBER(RelErr!$A42)),"",RelErr!$A42)	=> None
W128	=IF(OR(NOT(ISNUMBER(RelErr!$A42)),COUNT(RelErr!$C42,RelErr!$F42,RelErr!$I42)=0),"",AVERAGE(RelErr!$C42,RelErr!$F42,RelErr!$I42))	=> None
A129	'Fₙ'
F129	=IF(RelErr!$K$22="","q̄",RelErr!$K$22)	=> 'q (mean)'
I129	=IF(RelErr!$L$22="","b",RelErr!$L$22)	=> 'b'
L129	=IF(RelErr!$N$22="","v",RelErr!$N$22)	=> 'v'
V129	=IF(NOT(ISNUMBER(RelErr!$A43)),"",RelErr!$A43)	=> None
W129	=IF(OR(NOT(ISNUMBER(RelErr!$A43)),COUNT(RelErr!$C43,RelErr!$F43,RelErr!$I43)=0),"",AVERAGE(RelErr!$C43,RelErr!$F43,RelErr!$I43))	=> None
A130	'%'
C130	=IF(RawData!$D$13="","-",RawData!$D$13)	=> 'kN'
F130	'%'
I130	'%'
L130	'%'
O130	'%'
R130	'-'
A131	=IF(OR(NOT(ISNUMBER(RelErr!$A24)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A24/$V$78*100,"0.0"))	=> '0.0'
C131	=IF(NOT(ISNUMBER(RelErr!$A24)),"",TEXT(RelErr!$A24,"#,##0"))	=> '0'
F131	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(RelErr!$K24),TEXT(RelErr!$K24,"0.000"),"-"))	=> '-'
I131	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(RelErr!$L24),TEXT(RelErr!$L24,"0.000"),"-"))	=> '-'
L131	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(RelErr!$N24),TEXT(RelErr!$N24,"0.000"),"-"))	=> '-'
O131	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(RelErr!$O24),TEXT(RelErr!$O24,"0.0000"),"-"))	=> '-'
R131	=IF(NOT(ISNUMBER(RelErr!$A24)),"",IF(ISNUMBER(RelErr!$P24),TEXT(RelErr!$P24,"General"),"-"))	=> '-'
V131	'n (points)'
W131	=COUNT($W$110:$W$129)	=> 10
A132	=IF(OR(NOT(ISNUMBER(RelErr!$A25)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A25/$V$78*100,"0.0"))	=> '4.0'
C132	=IF(NOT(ISNUMBER(RelErr!$A25)),"",TEXT(RelErr!$A25,"#,##0"))	=> '2'
F132	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(RelErr!$K25),TEXT(RelErr!$K25,"0.000"),"-"))	=> '-0.001'
I132	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(RelErr!$L25),TEXT(RelErr!$L25,"0.000"),"-"))	=> '0.040'
L132	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(RelErr!$N25),TEXT(RelErr!$N25,"0.000"),"-"))	=> '0.060'
O132	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(RelErr!$O25),TEXT(RelErr!$O25,"0.0000"),"-"))	=> '0.5000'
R132	=IF(NOT(ISNUMBER(RelErr!$A25)),"",IF(ISNUMBER(RelErr!$P25),TEXT(RelErr!$P25,"General"),"-"))	=> '1'
V132	'Slope, a'
W132	=IFERROR(SLOPE($W$110:$W$129,$V$110:$V$129),"")	=> 1.0000000382144396
A133	=IF(OR(NOT(ISNUMBER(RelErr!$A26)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A26/$V$78*100,"0.0"))	=> '10.0'
C133	=IF(NOT(ISNUMBER(RelErr!$A26)),"",TEXT(RelErr!$A26,"#,##0"))	=> '5'
F133	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(RelErr!$K26),TEXT(RelErr!$K26,"0.000"),"-"))	=> '0.199'
I133	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(RelErr!$L26),TEXT(RelErr!$L26,"0.000"),"-"))	=> '0.040'
L133	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(RelErr!$N26),TEXT(RelErr!$N26,"0.000"),"-"))	=> '0.060'
O133	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(RelErr!$O26),TEXT(RelErr!$O26,"0.0000"),"-"))	=> '0.2000'
R133	=IF(NOT(ISNUMBER(RelErr!$A26)),"",IF(ISNUMBER(RelErr!$P26),TEXT(RelErr!$P26,"General"),"-"))	=> '0.5'
V133	'Intercept, b'
W133	=IFERROR(INTERCEPT($W$110:$W$129,$V$110:$V$129),"")	=> 2.497942350387916e-05
A134	=IF(OR(NOT(ISNUMBER(RelErr!$A27)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A27/$V$78*100,"0.0"))	=> '20.0'
C134	=IF(NOT(ISNUMBER(RelErr!$A27)),"",TEXT(RelErr!$A27,"#,##0"))	=> '10'
F134	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(RelErr!$K27),TEXT(RelErr!$K27,"0.000"),"-"))	=> '0.233'
I134	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(RelErr!$L27),TEXT(RelErr!$L27,"0.000"),"-"))	=> '0.080'
L134	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(RelErr!$N27),TEXT(RelErr!$N27,"0.000"),"-"))	=> '0.060'
O134	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(RelErr!$O27),TEXT(RelErr!$O27,"0.0000"),"-"))	=> '0.1000'
R134	=IF(NOT(ISNUMBER(RelErr!$A27)),"",IF(ISNUMBER(RelErr!$P27),TEXT(RelErr!$P27,"General"),"-"))	=> '0.5'
V134	'R²'
W134	=IFERROR(RSQ($W$110:$W$129,$V$110:$V$129),"")	=> 0.999999999936164
A135	=IF(OR(NOT(ISNUMBER(RelErr!$A28)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A28/$V$78*100,"0.0"))	=> '30.0'
C135	=IF(NOT(ISNUMBER(RelErr!$A28)),"",TEXT(RelErr!$A28,"#,##0"))	=> '15'
F135	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(RelErr!$K28),TEXT(RelErr!$K28,"0.000"),"-"))	=> '0.355'
I135	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(RelErr!$L28),TEXT(RelErr!$L28,"0.000"),"-"))	=> '0.047'
L135	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(RelErr!$N28),TEXT(RelErr!$N28,"0.000"),"-"))	=> '0.060'
O135	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(RelErr!$O28),TEXT(RelErr!$O28,"0.0000"),"-"))	=> '0.0667'
R135	=IF(NOT(ISNUMBER(RelErr!$A28)),"",IF(ISNUMBER(RelErr!$P28),TEXT(RelErr!$P28,"General"),"-"))	=> '0.5'
V135	'Fit from (N)'
W135	=IFERROR(MIN($V$110:$V$129),"")	=> 0
A136	=IF(OR(NOT(ISNUMBER(RelErr!$A29)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A29/$V$78*100,"0.0"))	=> '40.0'
C136	=IF(NOT(ISNUMBER(RelErr!$A29)),"",TEXT(RelErr!$A29,"#,##0"))	=> '20'
F136	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(RelErr!$K29),TEXT(RelErr!$K29,"0.000"),"-"))	=> '0.451'
I136	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(RelErr!$L29),TEXT(RelErr!$L29,"0.000"),"-"))	=> '0.038'
L136	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(RelErr!$N29),TEXT(RelErr!$N29,"0.000"),"-"))	=> '0.056'
O136	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(RelErr!$O29),TEXT(RelErr!$O29,"0.0000"),"-"))	=> '0.0500'
R136	=IF(NOT(ISNUMBER(RelErr!$A29)),"",IF(ISNUMBER(RelErr!$P29),TEXT(RelErr!$P29,"General"),"-"))	=> '0.5'
V136	'Fit to (N)'
W136	=IFERROR(MAX($V$110:$V$129),"")	=> 50
A137	=IF(OR(NOT(ISNUMBER(RelErr!$A30)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A30/$V$78*100,"0.0"))	=> '50.0'
C137	=IF(NOT(ISNUMBER(RelErr!$A30)),"",TEXT(RelErr!$A30,"#,##0"))	=> '25'
F137	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(RelErr!$K30),TEXT(RelErr!$K30,"0.000"),"-"))	=> '0.545'
I137	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(RelErr!$L30),TEXT(RelErr!$L30,"0.000"),"-"))	=> '0.020'
L137	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(RelErr!$N30),TEXT(RelErr!$N30,"0.000"),"-"))	=> '0.060'
O137	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(RelErr!$O30),TEXT(RelErr!$O30,"0.0000"),"-"))	=> '0.0400'
R137	=IF(NOT(ISNUMBER(RelErr!$A30)),"",IF(ISNUMBER(RelErr!$P30),TEXT(RelErr!$P30,"General"),"-"))	=> '1'
V137	'Residual force after unloading (N)'
W137	=IFERROR(IF(COUNT(RelErr!$C44,RelErr!$F44)=0,"",AVERAGE(RelErr!$C44,RelErr!$F44)),"")	=> 0.01487674230035384
A138	=IF(OR(NOT(ISNUMBER(RelErr!$A31)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A31/$V$78*100,"0.0"))	=> '60.0'
C138	=IF(NOT(ISNUMBER(RelErr!$A31)),"",TEXT(RelErr!$A31,"#,##0"))	=> '30'
F138	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(RelErr!$K31),TEXT(RelErr!$K31,"0.000"),"-"))	=> '0.744'
I138	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(RelErr!$L31),TEXT(RelErr!$L31,"0.000"),"-"))	=> '0.017'
L138	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(RelErr!$N31),TEXT(RelErr!$N31,"0.000"),"-"))	=> '0.060'
O138	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(RelErr!$O31),TEXT(RelErr!$O31,"0.0000"),"-"))	=> '0.0333'
R138	=IF(NOT(ISNUMBER(RelErr!$A31)),"",IF(ISNUMBER(RelErr!$P31),TEXT(RelErr!$P31,"General"),"-"))	=> '1'
V138	'f0 limit for achieved class (%)'
W138	=IFERROR(INDEX(RelErr!$E$15:$E$18,MATCH(RelErr!$H$46,RelErr!$A$15:$A$18,0)),"")	=> 0.05
A139	=IF(OR(NOT(ISNUMBER(RelErr!$A32)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A32/$V$78*100,"0.0"))	=> '80.0'
C139	=IF(NOT(ISNUMBER(RelErr!$A32)),"",TEXT(RelErr!$A32,"#,##0"))	=> '40'
F139	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(RelErr!$K32),TEXT(RelErr!$K32,"0.000"),"-"))	=> '0.950'
I139	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(RelErr!$L32),TEXT(RelErr!$L32,"0.000"),"-"))	=> '0.009'
L139	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(RelErr!$N32),TEXT(RelErr!$N32,"0.000"),"-"))	=> '0.061'
O139	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(RelErr!$O32),TEXT(RelErr!$O32,"0.0000"),"-"))	=> '0.0250'
R139	=IF(NOT(ISNUMBER(RelErr!$A32)),"",IF(ISNUMBER(RelErr!$P32),TEXT(RelErr!$P32,"General"),"-"))	=> '1'
A140	=IF(OR(NOT(ISNUMBER(RelErr!$A33)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A33/$V$78*100,"0.0"))	=> '100.0'
C140	=IF(NOT(ISNUMBER(RelErr!$A33)),"",TEXT(RelErr!$A33,"#,##0"))	=> '50'
F140	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(RelErr!$K33),TEXT(RelErr!$K33,"0.000"),"-"))	=> '1.600'
I140	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(RelErr!$L33),TEXT(RelErr!$L33,"0.000"),"-"))	=> '0.001'
L140	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(RelErr!$N33),TEXT(RelErr!$N33,"0.000"),"-"))	=> '0.060'
O140	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(RelErr!$O33),TEXT(RelErr!$O33,"0.0000"),"-"))	=> '0.0200'
R140	=IF(NOT(ISNUMBER(RelErr!$A33)),"",IF(ISNUMBER(RelErr!$P33),TEXT(RelErr!$P33,"General"),"-"))	=> '2'
A141	=IF(OR(NOT(ISNUMBER(RelErr!$A34)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A34/$V$78*100,"0.0"))	=> None
C141	=IF(NOT(ISNUMBER(RelErr!$A34)),"",TEXT(RelErr!$A34,"#,##0"))	=> None
F141	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(RelErr!$K34),TEXT(RelErr!$K34,"0.000"),"-"))	=> None
I141	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(RelErr!$L34),TEXT(RelErr!$L34,"0.000"),"-"))	=> None
L141	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(RelErr!$N34),TEXT(RelErr!$N34,"0.000"),"-"))	=> None
O141	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(RelErr!$O34),TEXT(RelErr!$O34,"0.0000"),"-"))	=> None
R141	=IF(NOT(ISNUMBER(RelErr!$A34)),"",IF(ISNUMBER(RelErr!$P34),TEXT(RelErr!$P34,"General"),"-"))	=> None
V141	'Remark triggers — 1st direction'
A142	=IF(OR(NOT(ISNUMBER(RelErr!$A35)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A35/$V$78*100,"0.0"))	=> None
C142	=IF(NOT(ISNUMBER(RelErr!$A35)),"",TEXT(RelErr!$A35,"#,##0"))	=> None
F142	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(RelErr!$K35),TEXT(RelErr!$K35,"0.000"),"-"))	=> None
I142	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(RelErr!$L35),TEXT(RelErr!$L35,"0.000"),"-"))	=> None
L142	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(RelErr!$N35),TEXT(RelErr!$N35,"0.000"),"-"))	=> None
O142	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(RelErr!$O35),TEXT(RelErr!$O35,"0.0000"),"-"))	=> None
R142	=IF(NOT(ISNUMBER(RelErr!$A35)),"",IF(ISNUMBER(RelErr!$P35),TEXT(RelErr!$P35,"General"),"-"))	=> None
V142	'Points below 20% of Fₙ (count, excl. zero)'
W142	=IF(NOT(ISNUMBER($V$78)),"",COUNTIFS(RelErr!$A$24:$A$43,">0",RelErr!$A$24:$A$43,"<"&0.2*$V$78))	=> 2
A143	=IF(OR(NOT(ISNUMBER(RelErr!$A36)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A36/$V$78*100,"0.0"))	=> None
C143	=IF(NOT(ISNUMBER(RelErr!$A36)),"",TEXT(RelErr!$A36,"#,##0"))	=> None
F143	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(RelErr!$K36),TEXT(RelErr!$K36,"0.000"),"-"))	=> None
I143	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(RelErr!$L36),TEXT(RelErr!$L36,"0.000"),"-"))	=> None
L143	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(RelErr!$N36),TEXT(RelErr!$N36,"0.000"),"-"))	=> None
O143	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(RelErr!$O36),TEXT(RelErr!$O36,"0.0000"),"-"))	=> None
R143	=IF(NOT(ISNUMBER(RelErr!$A36)),"",IF(ISNUMBER(RelErr!$P36),TEXT(RelErr!$P36,"General"),"-"))	=> None
V143	'Crossover point — duplicated cal point, different load cell'
W143	{array} =IFERROR(INDEX(RawData!$A$17:$A$35,MATCH(1,(RawData!$A$17:$A$35=RawData!$A$16:$A$34)*(RawData!$A$17:$A$35<>"")*(LEFT(RawData!$B$17:$B$35,11)<>LEFT(RawData!$B$16:$B$34,11)),0)),"")	=> None
A144	=IF(OR(NOT(ISNUMBER(RelErr!$A37)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A37/$V$78*100,"0.0"))	=> None
C144	=IF(NOT(ISNUMBER(RelErr!$A37)),"",TEXT(RelErr!$A37,"#,##0"))	=> None
F144	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(RelErr!$K37),TEXT(RelErr!$K37,"0.000"),"-"))	=> None
I144	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(RelErr!$L37),TEXT(RelErr!$L37,"0.000"),"-"))	=> None
L144	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(RelErr!$N37),TEXT(RelErr!$N37,"0.000"),"-"))	=> None
O144	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(RelErr!$O37),TEXT(RelErr!$O37,"0.0000"),"-"))	=> None
R144	=IF(NOT(ISNUMBER(RelErr!$A37)),"",IF(ISNUMBER(RelErr!$P37),TEXT(RelErr!$P37,"General"),"-"))	=> None
V144	'Accredited minimum force (CMC scope)'
W144	=IFERROR(_xlfn.MINIFS(CMC!$B$5:$B$10,CMC!$A$5:$A$10,RawData!$B$13),"")	=> 1
A145	=IF(OR(NOT(ISNUMBER(RelErr!$A38)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A38/$V$78*100,"0.0"))	=> None
C145	=IF(NOT(ISNUMBER(RelErr!$A38)),"",TEXT(RelErr!$A38,"#,##0"))	=> None
F145	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(RelErr!$K38),TEXT(RelErr!$K38,"0.000"),"-"))	=> None
I145	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(RelErr!$L38),TEXT(RelErr!$L38,"0.000"),"-"))	=> None
L145	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(RelErr!$N38),TEXT(RelErr!$N38,"0.000"),"-"))	=> None
O145	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(RelErr!$O38),TEXT(RelErr!$O38,"0.0000"),"-"))	=> None
R145	=IF(NOT(ISNUMBER(RelErr!$A38)),"",IF(ISNUMBER(RelErr!$P38),TEXT(RelErr!$P38,"General"),"-"))	=> None
V145	'Points below accredited minimum (count)'
W145	=IF(NOT(ISNUMBER($W$144)),"",COUNTIFS(RelErr!$A$24:$A$43,">0",RelErr!$A$24:$A$43,"<"&$W$144))	=> 0
A146	=IF(OR(NOT(ISNUMBER(RelErr!$A39)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A39/$V$78*100,"0.0"))	=> None
C146	=IF(NOT(ISNUMBER(RelErr!$A39)),"",TEXT(RelErr!$A39,"#,##0"))	=> None
F146	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(RelErr!$K39),TEXT(RelErr!$K39,"0.000"),"-"))	=> None
I146	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(RelErr!$L39),TEXT(RelErr!$L39,"0.000"),"-"))	=> None
L146	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(RelErr!$N39),TEXT(RelErr!$N39,"0.000"),"-"))	=> None
O146	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(RelErr!$O39),TEXT(RelErr!$O39,"0.0000"),"-"))	=> None
R146	=IF(NOT(ISNUMBER(RelErr!$A39)),"",IF(ISNUMBER(RelErr!$P39),TEXT(RelErr!$P39,"General"),"-"))	=> None
V146	'Non-accredited points (list)'
W146	{array} =IF(OR($W$145="",$W$145=0),"",_xlfn.TEXTJOIN(", ",TRUE,IF((RelErr!$A$24:$A$43>0)*(RelErr!$A$24:$A$43<$W$144),IF(RelErr!$A$24:$A$43=INT(RelErr!$A$24:$A$43),TEXT(RelErr!$A$24:$A$43,"#,##0"),TEXT(RelErr!$A$24:$A$43,"#,##0.###")),"")))	=> None
A147	=IF(OR(NOT(ISNUMBER(RelErr!$A40)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A40/$V$78*100,"0.0"))	=> None
C147	=IF(NOT(ISNUMBER(RelErr!$A40)),"",TEXT(RelErr!$A40,"#,##0"))	=> None
F147	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(RelErr!$K40),TEXT(RelErr!$K40,"0.000"),"-"))	=> None
I147	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(RelErr!$L40),TEXT(RelErr!$L40,"0.000"),"-"))	=> None
L147	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(RelErr!$N40),TEXT(RelErr!$N40,"0.000"),"-"))	=> None
O147	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(RelErr!$O40),TEXT(RelErr!$O40,"0.0000"),"-"))	=> None
R147	=IF(NOT(ISNUMBER(RelErr!$A40)),"",IF(ISNUMBER(RelErr!$P40),TEXT(RelErr!$P40,"General"),"-"))	=> None
V147	'Remark text — 1st direction'
W147	=TRIM(IF(AND(ISNUMBER($W$142),$W$142>=1,$W$142<5),"Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information. ","")&IF(ISNUMBER($W$143),"In accordance with ISO 7500-1 multi-range verification, the two "&IF($W$143=INT($W$143),TEXT($W$143,"#,##0"),TEXT($W$143,"#,##0.###"))&IF(RawData!$F$13="",""," "&RawData!$F$13)&" calibration points define the crossover between the low-capacity and high-capacity load cells. ","")&IF(AND(ISNUMBER($W$145),$W$145>0),"Measurement results at the "&$W$146&IF(RawData!$F$13="",""," "&RawData!$F$13)&" point"&IF($W$145>1,"s","")&" lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results. ",""))	=> 'Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.'
A148	=IF(OR(NOT(ISNUMBER(RelErr!$A41)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A41/$V$78*100,"0.0"))	=> None
C148	=IF(NOT(ISNUMBER(RelErr!$A41)),"",TEXT(RelErr!$A41,"#,##0"))	=> None
F148	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(RelErr!$K41),TEXT(RelErr!$K41,"0.000"),"-"))	=> None
I148	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(RelErr!$L41),TEXT(RelErr!$L41,"0.000"),"-"))	=> None
L148	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(RelErr!$N41),TEXT(RelErr!$N41,"0.000"),"-"))	=> None
O148	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(RelErr!$O41),TEXT(RelErr!$O41,"0.0000"),"-"))	=> None
R148	=IF(NOT(ISNUMBER(RelErr!$A41)),"",IF(ISNUMBER(RelErr!$P41),TEXT(RelErr!$P41,"General"),"-"))	=> None
A149	=IF(OR(NOT(ISNUMBER(RelErr!$A42)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A42/$V$78*100,"0.0"))	=> None
C149	=IF(NOT(ISNUMBER(RelErr!$A42)),"",TEXT(RelErr!$A42,"#,##0"))	=> None
F149	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(RelErr!$K42),TEXT(RelErr!$K42,"0.000"),"-"))	=> None
I149	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(RelErr!$L42),TEXT(RelErr!$L42,"0.000"),"-"))	=> None
L149	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(RelErr!$N42),TEXT(RelErr!$N42,"0.000"),"-"))	=> None
O149	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(RelErr!$O42),TEXT(RelErr!$O42,"0.0000"),"-"))	=> None
R149	=IF(NOT(ISNUMBER(RelErr!$A42)),"",IF(ISNUMBER(RelErr!$P42),TEXT(RelErr!$P42,"General"),"-"))	=> None
A150	=IF(OR(NOT(ISNUMBER(RelErr!$A43)),NOT(ISNUMBER($V$78)),$V$78=0),"",TEXT(RelErr!$A43/$V$78*100,"0.0"))	=> None
C150	=IF(NOT(ISNUMBER(RelErr!$A43)),"",TEXT(RelErr!$A43,"#,##0"))	=> None
F150	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(RelErr!$K43),TEXT(RelErr!$K43,"0.000"),"-"))	=> None
I150	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(RelErr!$L43),TEXT(RelErr!$L43,"0.000"),"-"))	=> None
L150	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(RelErr!$N43),TEXT(RelErr!$N43,"0.000"),"-"))	=> None
O150	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(RelErr!$O43),TEXT(RelErr!$O43,"0.0000"),"-"))	=> None
R150	=IF(NOT(ISNUMBER(RelErr!$A43)),"",IF(ISNUMBER(RelErr!$P43),TEXT(RelErr!$P43,"General"),"-"))	=> None
A152	=IF($W$137="","Residual force after unloading:  not recorded","Residual force after unloading (mean of reference readings) = "&TEXT($W$137,"#,##0.00")&IF(RawData!$F$13="",""," "&RawData!$F$13))	=> 'Residual force after unloading (mean of reference readings) = 0.01 kN'
A153	=IF(NOT(ISNUMBER(RelErr!$F$46)),"Relative zero error, f₀:  not determined — no calibration points were recorded for this direction.","Relative zero error, f₀ = "&TEXT(RelErr!$F$46,"0.0000")&" %"&IF($W$138="",""," (maximum permissible for class "&TEXT(RelErr!$H$46,"General")&" = "&_xlfn.UNICHAR(177)&TEXT($W$138,"General")&" %)")&"  →  Class "&TEXT(RelErr!$H$46,"General"))	=> 'Relative zero error, f₀ = 0.0300 % (maximum permissible for class 0.5 = ±0.05 %)  →  Class 0.5'
A154	=IF(COUNT(RelErr!$N$24:$N$43)=0,"Reversibility error, v:  not determined — no decreasing-force series was performed.","Reversibility error, v:  determined from the decreasing-force series (Run 3′); values listed in the table above.")	=> 'Reversibility error, v:  determined from the decreasing-force series (Run 3′); values listed in the table above.'
A155	="Worst-case point class (q̄, b, v, a) = "&IF(RelErr!$D$49="","-",TEXT(RelErr!$D$49,"General"))	=> 'Worst-case point class (q̄, b, v, a) = 2'
A156	="Zero error class (f₀) = "&IF(RelErr!$D$50="","-",TEXT(RelErr!$D$50,"General"))	=> 'Zero error class (f₀) = 0.5'
A157	="Overall class of the calibrated range"&IF(RawData!$B$13="",""," ("&RawData!$B$13&")")&" = "&IF(RelErr!$D$51="","-",TEXT(RelErr!$D$51,"General"))	=> 'Overall class of the calibrated range (Tension) = 2'
A158	=IF($W$147="","","Remark:  "&$W$147)	=> 'Remark:  Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.'
A159	=IF(RawData!$B$39="","- End of Certificate -","")	=> '- End of Certificate -'
A162	'- Measurement Results -'
A164	="Machine Resolution, r:   "&IF(JobSetup!$B$27="","-",TEXT(JobSetup!$B$27,"General")&IF(RawData!$D$39="",""," "&RawData!$D$39))	=> 'Machine Resolution, r:   0.01 kN'
K164	="Mode of Calibration:   "&IF(RawData!$B$39="","-",RawData!$B$39)	=> 'Mode of Calibration:   -'
V164	'Page 5 helper (outside print area)'
A165	=IF(OR(JobSetup!$B$27="",$V$165=""),"-","The Lower Limit of Verification = r "&_xlfn.UNICHAR(215)&" "&TEXT($V$165,"0")&" = "&TEXT(JobSetup!$B$27*$V$165,"General")&IF(RawData!$D$39="",""," "&RawData!$D$39)&" for class "&TEXT(RelErr!$D$83,"General"))	=> 'The Lower Limit of Verification = r × 100 = 1 kN for class 2'
V165	=IFERROR(CHOOSE(MATCH(RelErr!$D$83,{0.5;1;2;3},0),400,200,100,50),"")	=> 100
W165	'Lower-limit multiplier per ISO 7500-1 (class 0.5/1/2/3 = 400/200/100/50 × r)'
V166	=IFERROR(IF(COUNT(RelErr!$A$56:$A$75)=0,"",MAX(RelErr!$A$56:$A$75)),"")	=> 50
W166	'F_N = maximum force of the calibrated range (Compression)'
A167	'Machine Indication, Fi'
E167	'Reference Force from Standard, F'
P167	'Coverage Factor, k'
S167	'Expanded Uncertainty, U'
A168	'Fₙ'
E168	'Run 1'
G168	'Run 2'
I168	'Run 3'
K168	'Run 3\n(Decreasing)'
M168	'Mean'
A169	'%'
C169	=IF(RawData!$D$39="","-",RawData!$D$39)	=> 'kN'
E169	=IF(RawData!$F$39="","-",RawData!$F$39)	=> 'kN'
G169	=IF(RawData!$F$39="","-",RawData!$F$39)	=> 'kN'
I169	=IF(RawData!$F$39="","-",RawData!$F$39)	=> 'kN'
K169	=IF(RawData!$F$39="","-",RawData!$F$39)	=> 'kN'
M169	=IF(RawData!$F$39="","-",RawData!$F$39)	=> 'kN'
P169	'C.F. 95.45%'
S169	'%'
A170	=IF(OR(NOT(ISNUMBER(RelErr!$A56)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A56/$V$166*100,"0.0"))	=> '0.0'
C170	=IF(NOT(ISNUMBER(RelErr!$A56)),"",TEXT(RelErr!$A56,"#,##0"))	=> '0'
E170	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(RelErr!$C56),TEXT(RelErr!$C56,"#,##0.00"),"-"))	=> '0.00'
G170	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(RelErr!$F56),TEXT(RelErr!$F56,"#,##0.00"),"-"))	=> '0.00'
I170	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(RelErr!$I56),TEXT(RelErr!$I56,"#,##0.00"),"-"))	=> '0.00'
K170	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(RelErr!$M56),TEXT(RelErr!$M56,"#,##0.00"),"-"))	=> '-'
M170	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(COUNT(RelErr!$C56,RelErr!$F56,RelErr!$I56)=0,"-",TEXT(AVERAGE(RelErr!$C56,RelErr!$F56,RelErr!$I56),"#,##0.00")))	=> '0.00'
P170	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(UncBudget!$AD32),TEXT(UncBudget!$AD32,"0.00"),"-"))	=> '-'
S170	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(UncBudget!$AG32),TEXT(UncBudget!$AG32,"0.00"),"-"))	=> '-'
A171	=IF(OR(NOT(ISNUMBER(RelErr!$A57)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A57/$V$166*100,"0.0"))	=> '4.0'
C171	=IF(NOT(ISNUMBER(RelErr!$A57)),"",TEXT(RelErr!$A57,"#,##0"))	=> '2'
E171	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(RelErr!$C57),TEXT(RelErr!$C57,"#,##0.00"),"-"))	=> '2.00'
G171	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(RelErr!$F57),TEXT(RelErr!$F57,"#,##0.00"),"-"))	=> '2.00'
I171	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(RelErr!$I57),TEXT(RelErr!$I57,"#,##0.00"),"-"))	=> '2.00'
K171	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(RelErr!$M57),TEXT(RelErr!$M57,"#,##0.00"),"-"))	=> '2.00'
M171	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(COUNT(RelErr!$C57,RelErr!$F57,RelErr!$I57)=0,"-",TEXT(AVERAGE(RelErr!$C57,RelErr!$F57,RelErr!$I57),"#,##0.00")))	=> '2.00'
P171	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(UncBudget!$AD33),TEXT(UncBudget!$AD33,"0.00"),"-"))	=> '2.00'
S171	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(UncBudget!$AG33),TEXT(UncBudget!$AG33,"0.00"),"-"))	=> '0.61'
A172	=IF(OR(NOT(ISNUMBER(RelErr!$A58)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A58/$V$166*100,"0.0"))	=> '10.0'
C172	=IF(NOT(ISNUMBER(RelErr!$A58)),"",TEXT(RelErr!$A58,"#,##0"))	=> '5'
E172	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(RelErr!$C58),TEXT(RelErr!$C58,"#,##0.00"),"-"))	=> '5.00'
G172	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(RelErr!$F58),TEXT(RelErr!$F58,"#,##0.00"),"-"))	=> '5.00'
I172	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(RelErr!$I58),TEXT(RelErr!$I58,"#,##0.00"),"-"))	=> '5.00'
K172	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(RelErr!$M58),TEXT(RelErr!$M58,"#,##0.00"),"-"))	=> '5.00'
M172	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(COUNT(RelErr!$C58,RelErr!$F58,RelErr!$I58)=0,"-",TEXT(AVERAGE(RelErr!$C58,RelErr!$F58,RelErr!$I58),"#,##0.00")))	=> '5.00'
P172	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(UncBudget!$AD34),TEXT(UncBudget!$AD34,"0.00"),"-"))	=> '2.00'
S172	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(UncBudget!$AG34),TEXT(UncBudget!$AG34,"0.00"),"-"))	=> '0.31'
A173	=IF(OR(NOT(ISNUMBER(RelErr!$A59)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A59/$V$166*100,"0.0"))	=> '20.0'
C173	=IF(NOT(ISNUMBER(RelErr!$A59)),"",TEXT(RelErr!$A59,"#,##0"))	=> '10'
E173	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(RelErr!$C59),TEXT(RelErr!$C59,"#,##0.00"),"-"))	=> '10.00'
G173	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(RelErr!$F59),TEXT(RelErr!$F59,"#,##0.00"),"-"))	=> '10.00'
I173	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(RelErr!$I59),TEXT(RelErr!$I59,"#,##0.00"),"-"))	=> '10.00'
K173	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(RelErr!$M59),TEXT(RelErr!$M59,"#,##0.00"),"-"))	=> '9.99'
M173	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(COUNT(RelErr!$C59,RelErr!$F59,RelErr!$I59)=0,"-",TEXT(AVERAGE(RelErr!$C59,RelErr!$F59,RelErr!$I59),"#,##0.00")))	=> '10.00'
P173	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(UncBudget!$AD35),TEXT(UncBudget!$AD35,"0.00"),"-"))	=> '2.00'
S173	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(UncBudget!$AG35),TEXT(UncBudget!$AG35,"0.00"),"-"))	=> '0.26'
A174	=IF(OR(NOT(ISNUMBER(RelErr!$A60)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A60/$V$166*100,"0.0"))	=> '30.0'
C174	=IF(NOT(ISNUMBER(RelErr!$A60)),"",TEXT(RelErr!$A60,"#,##0"))	=> '15'
E174	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(RelErr!$C60),TEXT(RelErr!$C60,"#,##0.00"),"-"))	=> '15.00'
G174	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(RelErr!$F60),TEXT(RelErr!$F60,"#,##0.00"),"-"))	=> '15.00'
I174	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(RelErr!$I60),TEXT(RelErr!$I60,"#,##0.00"),"-"))	=> '15.00'
K174	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(RelErr!$M60),TEXT(RelErr!$M60,"#,##0.00"),"-"))	=> '14.99'
M174	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(COUNT(RelErr!$C60,RelErr!$F60,RelErr!$I60)=0,"-",TEXT(AVERAGE(RelErr!$C60,RelErr!$F60,RelErr!$I60),"#,##0.00")))	=> '15.00'
P174	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(UncBudget!$AD36),TEXT(UncBudget!$AD36,"0.00"),"-"))	=> '2.00'
S174	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(UncBudget!$AG36),TEXT(UncBudget!$AG36,"0.00"),"-"))	=> '0.26'
A175	=IF(OR(NOT(ISNUMBER(RelErr!$A61)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A61/$V$166*100,"0.0"))	=> '40.0'
C175	=IF(NOT(ISNUMBER(RelErr!$A61)),"",TEXT(RelErr!$A61,"#,##0"))	=> '20'
E175	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(RelErr!$C61),TEXT(RelErr!$C61,"#,##0.00"),"-"))	=> '20.00'
G175	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(RelErr!$F61),TEXT(RelErr!$F61,"#,##0.00"),"-"))	=> '20.00'
I175	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(RelErr!$I61),TEXT(RelErr!$I61,"#,##0.00"),"-"))	=> '20.00'
K175	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(RelErr!$M61),TEXT(RelErr!$M61,"#,##0.00"),"-"))	=> '19.99'
M175	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(COUNT(RelErr!$C61,RelErr!$F61,RelErr!$I61)=0,"-",TEXT(AVERAGE(RelErr!$C61,RelErr!$F61,RelErr!$I61),"#,##0.00")))	=> '20.00'
P175	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(UncBudget!$AD37),TEXT(UncBudget!$AD37,"0.00"),"-"))	=> '2.00'
S175	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(UncBudget!$AG37),TEXT(UncBudget!$AG37,"0.00"),"-"))	=> '0.26'
A176	=IF(OR(NOT(ISNUMBER(RelErr!$A62)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A62/$V$166*100,"0.0"))	=> '50.0'
C176	=IF(NOT(ISNUMBER(RelErr!$A62)),"",TEXT(RelErr!$A62,"#,##0"))	=> '25'
E176	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(RelErr!$C62),TEXT(RelErr!$C62,"#,##0.00"),"-"))	=> '25.00'
G176	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(RelErr!$F62),TEXT(RelErr!$F62,"#,##0.00"),"-"))	=> '25.00'
I176	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(RelErr!$I62),TEXT(RelErr!$I62,"#,##0.00"),"-"))	=> '25.01'
K176	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(RelErr!$M62),TEXT(RelErr!$M62,"#,##0.00"),"-"))	=> '24.99'
M176	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(COUNT(RelErr!$C62,RelErr!$F62,RelErr!$I62)=0,"-",TEXT(AVERAGE(RelErr!$C62,RelErr!$F62,RelErr!$I62),"#,##0.00")))	=> '25.00'
P176	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(UncBudget!$AD38),TEXT(UncBudget!$AD38,"0.00"),"-"))	=> '2.00'
S176	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(UncBudget!$AG38),TEXT(UncBudget!$AG38,"0.00"),"-"))	=> '0.26'
A177	=IF(OR(NOT(ISNUMBER(RelErr!$A63)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A63/$V$166*100,"0.0"))	=> '60.0'
C177	=IF(NOT(ISNUMBER(RelErr!$A63)),"",TEXT(RelErr!$A63,"#,##0"))	=> '30'
E177	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(RelErr!$C63),TEXT(RelErr!$C63,"#,##0.00"),"-"))	=> '29.99'
G177	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(RelErr!$F63),TEXT(RelErr!$F63,"#,##0.00"),"-"))	=> '30.00'
I177	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(RelErr!$I63),TEXT(RelErr!$I63,"#,##0.00"),"-"))	=> '30.01'
K177	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(RelErr!$M63),TEXT(RelErr!$M63,"#,##0.00"),"-"))	=> '29.98'
M177	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(COUNT(RelErr!$C63,RelErr!$F63,RelErr!$I63)=0,"-",TEXT(AVERAGE(RelErr!$C63,RelErr!$F63,RelErr!$I63),"#,##0.00")))	=> '30.00'
P177	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(UncBudget!$AD39),TEXT(UncBudget!$AD39,"0.00"),"-"))	=> '2.00'
S177	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(UncBudget!$AG39),TEXT(UncBudget!$AG39,"0.00"),"-"))	=> '0.26'
A178	=IF(OR(NOT(ISNUMBER(RelErr!$A64)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A64/$V$166*100,"0.0"))	=> '80.0'
C178	=IF(NOT(ISNUMBER(RelErr!$A64)),"",TEXT(RelErr!$A64,"#,##0"))	=> '40'
E178	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(RelErr!$C64),TEXT(RelErr!$C64,"#,##0.00"),"-"))	=> '39.99'
G178	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(RelErr!$F64),TEXT(RelErr!$F64,"#,##0.00"),"-"))	=> '40.00'
I178	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(RelErr!$I64),TEXT(RelErr!$I64,"#,##0.00"),"-"))	=> '40.01'
K178	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(RelErr!$M64),TEXT(RelErr!$M64,"#,##0.00"),"-"))	=> '39.98'
M178	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(COUNT(RelErr!$C64,RelErr!$F64,RelErr!$I64)=0,"-",TEXT(AVERAGE(RelErr!$C64,RelErr!$F64,RelErr!$I64),"#,##0.00")))	=> '40.00'
P178	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(UncBudget!$AD40),TEXT(UncBudget!$AD40,"0.00"),"-"))	=> '2.00'
S178	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(UncBudget!$AG40),TEXT(UncBudget!$AG40,"0.00"),"-"))	=> '0.26'
A179	=IF(OR(NOT(ISNUMBER(RelErr!$A65)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A65/$V$166*100,"0.0"))	=> '100.0'
C179	=IF(NOT(ISNUMBER(RelErr!$A65)),"",TEXT(RelErr!$A65,"#,##0"))	=> '50'
E179	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(RelErr!$C65),TEXT(RelErr!$C65,"#,##0.00"),"-"))	=> '49.99'
G179	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(RelErr!$F65),TEXT(RelErr!$F65,"#,##0.00"),"-"))	=> '50.00'
I179	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(RelErr!$I65),TEXT(RelErr!$I65,"#,##0.00"),"-"))	=> '50.01'
K179	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(RelErr!$M65),TEXT(RelErr!$M65,"#,##0.00"),"-"))	=> '49.97'
M179	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(COUNT(RelErr!$C65,RelErr!$F65,RelErr!$I65)=0,"-",TEXT(AVERAGE(RelErr!$C65,RelErr!$F65,RelErr!$I65),"#,##0.00")))	=> '50.00'
P179	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(UncBudget!$AD41),TEXT(UncBudget!$AD41,"0.00"),"-"))	=> '2.00'
S179	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(UncBudget!$AG41),TEXT(UncBudget!$AG41,"0.00"),"-"))	=> '0.26'
A180	=IF(OR(NOT(ISNUMBER(RelErr!$A66)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A66/$V$166*100,"0.0"))	=> None
C180	=IF(NOT(ISNUMBER(RelErr!$A66)),"",TEXT(RelErr!$A66,"#,##0"))	=> None
E180	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(RelErr!$C66),TEXT(RelErr!$C66,"#,##0.00"),"-"))	=> None
G180	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(RelErr!$F66),TEXT(RelErr!$F66,"#,##0.00"),"-"))	=> None
I180	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(RelErr!$I66),TEXT(RelErr!$I66,"#,##0.00"),"-"))	=> None
K180	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(RelErr!$M66),TEXT(RelErr!$M66,"#,##0.00"),"-"))	=> None
M180	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(COUNT(RelErr!$C66,RelErr!$F66,RelErr!$I66)=0,"-",TEXT(AVERAGE(RelErr!$C66,RelErr!$F66,RelErr!$I66),"#,##0.00")))	=> None
P180	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(UncBudget!$AD42),TEXT(UncBudget!$AD42,"0.00"),"-"))	=> None
S180	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(UncBudget!$AG42),TEXT(UncBudget!$AG42,"0.00"),"-"))	=> None
A181	=IF(OR(NOT(ISNUMBER(RelErr!$A67)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A67/$V$166*100,"0.0"))	=> None
C181	=IF(NOT(ISNUMBER(RelErr!$A67)),"",TEXT(RelErr!$A67,"#,##0"))	=> None
E181	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(RelErr!$C67),TEXT(RelErr!$C67,"#,##0.00"),"-"))	=> None
G181	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(RelErr!$F67),TEXT(RelErr!$F67,"#,##0.00"),"-"))	=> None
I181	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(RelErr!$I67),TEXT(RelErr!$I67,"#,##0.00"),"-"))	=> None
K181	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(RelErr!$M67),TEXT(RelErr!$M67,"#,##0.00"),"-"))	=> None
M181	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(COUNT(RelErr!$C67,RelErr!$F67,RelErr!$I67)=0,"-",TEXT(AVERAGE(RelErr!$C67,RelErr!$F67,RelErr!$I67),"#,##0.00")))	=> None
P181	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(UncBudget!$AD43),TEXT(UncBudget!$AD43,"0.00"),"-"))	=> None
S181	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(UncBudget!$AG43),TEXT(UncBudget!$AG43,"0.00"),"-"))	=> None
A182	=IF(OR(NOT(ISNUMBER(RelErr!$A68)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A68/$V$166*100,"0.0"))	=> None
C182	=IF(NOT(ISNUMBER(RelErr!$A68)),"",TEXT(RelErr!$A68,"#,##0"))	=> None
E182	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(RelErr!$C68),TEXT(RelErr!$C68,"#,##0.00"),"-"))	=> None
G182	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(RelErr!$F68),TEXT(RelErr!$F68,"#,##0.00"),"-"))	=> None
I182	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(RelErr!$I68),TEXT(RelErr!$I68,"#,##0.00"),"-"))	=> None
K182	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(RelErr!$M68),TEXT(RelErr!$M68,"#,##0.00"),"-"))	=> None
M182	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(COUNT(RelErr!$C68,RelErr!$F68,RelErr!$I68)=0,"-",TEXT(AVERAGE(RelErr!$C68,RelErr!$F68,RelErr!$I68),"#,##0.00")))	=> None
P182	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(UncBudget!$AD44),TEXT(UncBudget!$AD44,"0.00"),"-"))	=> None
S182	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(UncBudget!$AG44),TEXT(UncBudget!$AG44,"0.00"),"-"))	=> None
A183	=IF(OR(NOT(ISNUMBER(RelErr!$A69)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A69/$V$166*100,"0.0"))	=> None
C183	=IF(NOT(ISNUMBER(RelErr!$A69)),"",TEXT(RelErr!$A69,"#,##0"))	=> None
E183	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(RelErr!$C69),TEXT(RelErr!$C69,"#,##0.00"),"-"))	=> None
G183	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(RelErr!$F69),TEXT(RelErr!$F69,"#,##0.00"),"-"))	=> None
I183	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(RelErr!$I69),TEXT(RelErr!$I69,"#,##0.00"),"-"))	=> None
K183	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(RelErr!$M69),TEXT(RelErr!$M69,"#,##0.00"),"-"))	=> None
M183	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(COUNT(RelErr!$C69,RelErr!$F69,RelErr!$I69)=0,"-",TEXT(AVERAGE(RelErr!$C69,RelErr!$F69,RelErr!$I69),"#,##0.00")))	=> None
P183	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(UncBudget!$AD45),TEXT(UncBudget!$AD45,"0.00"),"-"))	=> None
S183	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(UncBudget!$AG45),TEXT(UncBudget!$AG45,"0.00"),"-"))	=> None
A184	=IF(OR(NOT(ISNUMBER(RelErr!$A70)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A70/$V$166*100,"0.0"))	=> None
C184	=IF(NOT(ISNUMBER(RelErr!$A70)),"",TEXT(RelErr!$A70,"#,##0"))	=> None
E184	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(RelErr!$C70),TEXT(RelErr!$C70,"#,##0.00"),"-"))	=> None
G184	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(RelErr!$F70),TEXT(RelErr!$F70,"#,##0.00"),"-"))	=> None
I184	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(RelErr!$I70),TEXT(RelErr!$I70,"#,##0.00"),"-"))	=> None
K184	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(RelErr!$M70),TEXT(RelErr!$M70,"#,##0.00"),"-"))	=> None
M184	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(COUNT(RelErr!$C70,RelErr!$F70,RelErr!$I70)=0,"-",TEXT(AVERAGE(RelErr!$C70,RelErr!$F70,RelErr!$I70),"#,##0.00")))	=> None
P184	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(UncBudget!$AD46),TEXT(UncBudget!$AD46,"0.00"),"-"))	=> None
S184	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(UncBudget!$AG46),TEXT(UncBudget!$AG46,"0.00"),"-"))	=> None
A185	=IF(OR(NOT(ISNUMBER(RelErr!$A71)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A71/$V$166*100,"0.0"))	=> None
C185	=IF(NOT(ISNUMBER(RelErr!$A71)),"",TEXT(RelErr!$A71,"#,##0"))	=> None
E185	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(RelErr!$C71),TEXT(RelErr!$C71,"#,##0.00"),"-"))	=> None
G185	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(RelErr!$F71),TEXT(RelErr!$F71,"#,##0.00"),"-"))	=> None
I185	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(RelErr!$I71),TEXT(RelErr!$I71,"#,##0.00"),"-"))	=> None
K185	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(RelErr!$M71),TEXT(RelErr!$M71,"#,##0.00"),"-"))	=> None
M185	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(COUNT(RelErr!$C71,RelErr!$F71,RelErr!$I71)=0,"-",TEXT(AVERAGE(RelErr!$C71,RelErr!$F71,RelErr!$I71),"#,##0.00")))	=> None
P185	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(UncBudget!$AD47),TEXT(UncBudget!$AD47,"0.00"),"-"))	=> None
S185	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(UncBudget!$AG47),TEXT(UncBudget!$AG47,"0.00"),"-"))	=> None
A186	=IF(OR(NOT(ISNUMBER(RelErr!$A72)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A72/$V$166*100,"0.0"))	=> None
C186	=IF(NOT(ISNUMBER(RelErr!$A72)),"",TEXT(RelErr!$A72,"#,##0"))	=> None
E186	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(RelErr!$C72),TEXT(RelErr!$C72,"#,##0.00"),"-"))	=> None
G186	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(RelErr!$F72),TEXT(RelErr!$F72,"#,##0.00"),"-"))	=> None
I186	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(RelErr!$I72),TEXT(RelErr!$I72,"#,##0.00"),"-"))	=> None
K186	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(RelErr!$M72),TEXT(RelErr!$M72,"#,##0.00"),"-"))	=> None
M186	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(COUNT(RelErr!$C72,RelErr!$F72,RelErr!$I72)=0,"-",TEXT(AVERAGE(RelErr!$C72,RelErr!$F72,RelErr!$I72),"#,##0.00")))	=> None
P186	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(UncBudget!$AD48),TEXT(UncBudget!$AD48,"0.00"),"-"))	=> None
S186	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(UncBudget!$AG48),TEXT(UncBudget!$AG48,"0.00"),"-"))	=> None
A187	=IF(OR(NOT(ISNUMBER(RelErr!$A73)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A73/$V$166*100,"0.0"))	=> None
C187	=IF(NOT(ISNUMBER(RelErr!$A73)),"",TEXT(RelErr!$A73,"#,##0"))	=> None
E187	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(RelErr!$C73),TEXT(RelErr!$C73,"#,##0.00"),"-"))	=> None
G187	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(RelErr!$F73),TEXT(RelErr!$F73,"#,##0.00"),"-"))	=> None
I187	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(RelErr!$I73),TEXT(RelErr!$I73,"#,##0.00"),"-"))	=> None
K187	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(RelErr!$M73),TEXT(RelErr!$M73,"#,##0.00"),"-"))	=> None
M187	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(COUNT(RelErr!$C73,RelErr!$F73,RelErr!$I73)=0,"-",TEXT(AVERAGE(RelErr!$C73,RelErr!$F73,RelErr!$I73),"#,##0.00")))	=> None
P187	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(UncBudget!$AD49),TEXT(UncBudget!$AD49,"0.00"),"-"))	=> None
S187	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(UncBudget!$AG49),TEXT(UncBudget!$AG49,"0.00"),"-"))	=> None
A188	=IF(OR(NOT(ISNUMBER(RelErr!$A74)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A74/$V$166*100,"0.0"))	=> None
C188	=IF(NOT(ISNUMBER(RelErr!$A74)),"",TEXT(RelErr!$A74,"#,##0"))	=> None
E188	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(RelErr!$C74),TEXT(RelErr!$C74,"#,##0.00"),"-"))	=> None
G188	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(RelErr!$F74),TEXT(RelErr!$F74,"#,##0.00"),"-"))	=> None
I188	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(RelErr!$I74),TEXT(RelErr!$I74,"#,##0.00"),"-"))	=> None
K188	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(RelErr!$M74),TEXT(RelErr!$M74,"#,##0.00"),"-"))	=> None
M188	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(COUNT(RelErr!$C74,RelErr!$F74,RelErr!$I74)=0,"-",TEXT(AVERAGE(RelErr!$C74,RelErr!$F74,RelErr!$I74),"#,##0.00")))	=> None
P188	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(UncBudget!$AD50),TEXT(UncBudget!$AD50,"0.00"),"-"))	=> None
S188	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(UncBudget!$AG50),TEXT(UncBudget!$AG50,"0.00"),"-"))	=> None
A189	=IF(OR(NOT(ISNUMBER(RelErr!$A75)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A75/$V$166*100,"0.0"))	=> None
C189	=IF(NOT(ISNUMBER(RelErr!$A75)),"",TEXT(RelErr!$A75,"#,##0"))	=> None
E189	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(RelErr!$C75),TEXT(RelErr!$C75,"#,##0.00"),"-"))	=> None
G189	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(RelErr!$F75),TEXT(RelErr!$F75,"#,##0.00"),"-"))	=> None
I189	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(RelErr!$I75),TEXT(RelErr!$I75,"#,##0.00"),"-"))	=> None
K189	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(RelErr!$M75),TEXT(RelErr!$M75,"#,##0.00"),"-"))	=> None
M189	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(COUNT(RelErr!$C75,RelErr!$F75,RelErr!$I75)=0,"-",TEXT(AVERAGE(RelErr!$C75,RelErr!$F75,RelErr!$I75),"#,##0.00")))	=> None
P189	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(UncBudget!$AD51),TEXT(UncBudget!$AD51,"0.00"),"-"))	=> None
S189	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(UncBudget!$AG51),TEXT(UncBudget!$AG51,"0.00"),"-"))	=> None
A191	="F"&_xlfn.UNICHAR(8345)&" = maximum force of the calibrated range = "&IF($V$166="","-",TEXT($V$166,"#,##0")&IF(RawData!$D$39="",""," "&RawData!$D$39))&".  Nominal force is expressed as a percentage of F"&_xlfn.UNICHAR(8345)&"."	=> 'Fₙ = maximum force of the calibrated range = 50 kN.  Nominal force is expressed as a percentage of Fₙ.'
A192	'Fᵢ is the force indicated by the testing machine at each calibration point. F (Run 1–3) are the reference forces measured by the standard load cell for the corresponding measurement series; Run 3′ ↓ is the decreasing-force series, reported where performed.'
A193	'U is the expanded relative uncertainty of the reference force at each calibration point, using the coverage factor k listed for that point (confidence level approx. 95.45%).'
A194	"Where the calculated expanded uncertainty was smaller than the laboratory's accredited calibration and measurement capability (CMC), the CMC value is reported instead."
V196	'Page 6 helper — calibration curve fit (Compression)'
A197	'Calibration Curve'
V198	="Machine Reading, R ("&IF(RawData!$D$39="","-",RawData!$D$39)&")"	=> 'Machine Reading, R (kN)'
W198	="Standard Force, F ("&IF(RawData!$F$39="","-",RawData!$F$39)&")"	=> 'Standard Force, F (kN)'
V199	=IF(NOT(ISNUMBER(RelErr!$A56)),"",RelErr!$A56)	=> 0
W199	=IF(OR(NOT(ISNUMBER(RelErr!$A56)),COUNT(RelErr!$C56,RelErr!$F56,RelErr!$I56)=0),"",AVERAGE(RelErr!$C56,RelErr!$F56,RelErr!$I56))	=> 0
V200	=IF(NOT(ISNUMBER(RelErr!$A57)),"",RelErr!$A57)	=> 2
W200	=IF(OR(NOT(ISNUMBER(RelErr!$A57)),COUNT(RelErr!$C57,RelErr!$F57,RelErr!$I57)=0),"",AVERAGE(RelErr!$C57,RelErr!$F57,RelErr!$I57))	=> 1.9999630224751141
V201	=IF(NOT(ISNUMBER(RelErr!$A58)),"",RelErr!$A58)	=> 5
W201	=IF(OR(NOT(ISNUMBER(RelErr!$A58)),COUNT(RelErr!$C58,RelErr!$F58,RelErr!$I58)=0),"",AVERAGE(RelErr!$C58,RelErr!$F58,RelErr!$I58))	=> 4.999957147576212
V202	=IF(NOT(ISNUMBER(RelErr!$A59)),"",RelErr!$A59)	=> 10
W202	=IF(OR(NOT(ISNUMBER(RelErr!$A59)),COUNT(RelErr!$C59,RelErr!$F59,RelErr!$I59)=0),"",AVERAGE(RelErr!$C59,RelErr!$F59,RelErr!$I59))	=> 10.000003754251177
V203	=IF(NOT(ISNUMBER(RelErr!$A60)),"",RelErr!$A60)	=> 15
W203	=IF(OR(NOT(ISNUMBER(RelErr!$A60)),COUNT(RelErr!$C60,RelErr!$F60,RelErr!$I60)=0),"",AVERAGE(RelErr!$C60,RelErr!$F60,RelErr!$I60))	=> 14.999972579408288
V204	=IF(NOT(ISNUMBER(RelErr!$A61)),"",RelErr!$A61)	=> 20
W204	=IF(OR(NOT(ISNUMBER(RelErr!$A61)),COUNT(RelErr!$C61,RelErr!$F61,RelErr!$I61)=0),"",AVERAGE(RelErr!$C61,RelErr!$F61,RelErr!$I61))	=> 19.999680183721093
V205	=IF(NOT(ISNUMBER(RelErr!$A62)),"",RelErr!$A62)	=> 25
W205	=IF(OR(NOT(ISNUMBER(RelErr!$A62)),COUNT(RelErr!$C62,RelErr!$F62,RelErr!$I62)=0),"",AVERAGE(RelErr!$C62,RelErr!$F62,RelErr!$I62))	=> 25.00062196975496
V206	=IF(NOT(ISNUMBER(RelErr!$A63)),"",RelErr!$A63)	=> 30
W206	=IF(OR(NOT(ISNUMBER(RelErr!$A63)),COUNT(RelErr!$C63,RelErr!$F63,RelErr!$I63)=0),"",AVERAGE(RelErr!$C63,RelErr!$F63,RelErr!$I63))	=> 30.00032054657858
V207	=IF(NOT(ISNUMBER(RelErr!$A64)),"",RelErr!$A64)	=> 40
W207	=IF(OR(NOT(ISNUMBER(RelErr!$A64)),COUNT(RelErr!$C64,RelErr!$F64,RelErr!$I64)=0),"",AVERAGE(RelErr!$C64,RelErr!$F64,RelErr!$I64))	=> 40.00010233063796
A208	="The relationship between the machine reading and the standard "&LOWER(IF(RawData!$B$39="","",RawData!$B$39))&" force is established using a linear equation derived from the calibration curve."	=> 'The relationship between the machine reading and the standard  force is established using a linear equation derived from the calibration curve.'
V208	=IF(NOT(ISNUMBER(RelErr!$A65)),"",RelErr!$A65)	=> 50
W208	=IF(OR(NOT(ISNUMBER(RelErr!$A65)),COUNT(RelErr!$C65,RelErr!$F65,RelErr!$I65)=0),"",AVERAGE(RelErr!$C65,RelErr!$F65,RelErr!$I65))	=> 50.00016937680544
V209	=IF(NOT(ISNUMBER(RelErr!$A66)),"",RelErr!$A66)	=> None
W209	=IF(OR(NOT(ISNUMBER(RelErr!$A66)),COUNT(RelErr!$C66,RelErr!$F66,RelErr!$I66)=0),"",AVERAGE(RelErr!$C66,RelErr!$F66,RelErr!$I66))	=> None
A210	=IF(OR($W$221="",$W$222=""),"-","F = "&TEXT($W$221,"0.000000")&"R + ("&TEXT($W$222,"0.000000")&")")	=> 'F = 1.000006R + (-0.000040)'
V210	=IF(NOT(ISNUMBER(RelErr!$A67)),"",RelErr!$A67)	=> None
W210	=IF(OR(NOT(ISNUMBER(RelErr!$A67)),COUNT(RelErr!$C67,RelErr!$F67,RelErr!$I67)=0),"",AVERAGE(RelErr!$C67,RelErr!$F67,RelErr!$I67))	=> None
A211	="Where    F is standard force ("&IF(RawData!$F$39="","-",RawData!$F$39)&")"	=> 'Where    F is standard force (kN)'
V211	=IF(NOT(ISNUMBER(RelErr!$A68)),"",RelErr!$A68)	=> None
W211	=IF(OR(NOT(ISNUMBER(RelErr!$A68)),COUNT(RelErr!$C68,RelErr!$F68,RelErr!$I68)=0),"",AVERAGE(RelErr!$C68,RelErr!$F68,RelErr!$I68))	=> None
A212	="R is machine reading force ("&IF(RawData!$D$39="","-",RawData!$D$39)&")"	=> 'R is machine reading force (kN)'
V212	=IF(NOT(ISNUMBER(RelErr!$A69)),"",RelErr!$A69)	=> None
W212	=IF(OR(NOT(ISNUMBER(RelErr!$A69)),COUNT(RelErr!$C69,RelErr!$F69,RelErr!$I69)=0),"",AVERAGE(RelErr!$C69,RelErr!$F69,RelErr!$I69))	=> None
A213	="Least-squares linear fit over "&TEXT($W$220,"0")&" calibration points from "&TEXT($W$224,"#,##0")&" to "&TEXT($W$225,"#,##0")&IF(RawData!$D$39="",""," "&RawData!$D$39)&";  coefficient of determination R"&_xlfn.UNICHAR(178)&" = "&TEXT($W$223,"0.000000")	=> 'Least-squares linear fit over 10 calibration points from 0 to 50 kN;  coefficient of determination R² = 1.000000'
V213	=IF(NOT(ISNUMBER(RelErr!$A70)),"",RelErr!$A70)	=> None
W213	=IF(OR(NOT(ISNUMBER(RelErr!$A70)),COUNT(RelErr!$C70,RelErr!$F70,RelErr!$I70)=0),"",AVERAGE(RelErr!$C70,RelErr!$F70,RelErr!$I70))	=> None
A214	'The equation is provided for information only. It is not a correction factor and does not replace the indication-error and class data reported below.'
V214	=IF(NOT(ISNUMBER(RelErr!$A71)),"",RelErr!$A71)	=> None
W214	=IF(OR(NOT(ISNUMBER(RelErr!$A71)),COUNT(RelErr!$C71,RelErr!$F71,RelErr!$I71)=0),"",AVERAGE(RelErr!$C71,RelErr!$F71,RelErr!$I71))	=> None
V215	=IF(NOT(ISNUMBER(RelErr!$A72)),"",RelErr!$A72)	=> None
W215	=IF(OR(NOT(ISNUMBER(RelErr!$A72)),COUNT(RelErr!$C72,RelErr!$F72,RelErr!$I72)=0),"",AVERAGE(RelErr!$C72,RelErr!$F72,RelErr!$I72))	=> None
A216	'- Machine Classification -'
V216	=IF(NOT(ISNUMBER(RelErr!$A73)),"",RelErr!$A73)	=> None
W216	=IF(OR(NOT(ISNUMBER(RelErr!$A73)),COUNT(RelErr!$C73,RelErr!$F73,RelErr!$I73)=0),"",AVERAGE(RelErr!$C73,RelErr!$F73,RelErr!$I73))	=> None
A217	'Nominal Force'
F217	'Relative Error (%)'
O217	'Relative Resolution (%)'
R217	'Class of Machine'
V217	=IF(NOT(ISNUMBER(RelErr!$A74)),"",RelErr!$A74)	=> None
W217	=IF(OR(NOT(ISNUMBER(RelErr!$A74)),COUNT(RelErr!$C74,RelErr!$F74,RelErr!$I74)=0),"",AVERAGE(RelErr!$C74,RelErr!$F74,RelErr!$I74))	=> None
A218	'Fₙ'
F218	=IF(RelErr!$K$54="","q̄",RelErr!$K$54)	=> 'q (mean)'
I218	=IF(RelErr!$L$54="","b",RelErr!$L$54)	=> 'b'
L218	=IF(RelErr!$N$54="","v",RelErr!$N$54)	=> 'v'
V218	=IF(NOT(ISNUMBER(RelErr!$A75)),"",RelErr!$A75)	=> None
W218	=IF(OR(NOT(ISNUMBER(RelErr!$A75)),COUNT(RelErr!$C75,RelErr!$F75,RelErr!$I75)=0),"",AVERAGE(RelErr!$C75,RelErr!$F75,RelErr!$I75))	=> None
A219	'%'
C219	=IF(RawData!$D$39="","-",RawData!$D$39)	=> 'kN'
F219	'%'
I219	'%'
L219	'%'
O219	'%'
R219	'-'
A220	=IF(OR(NOT(ISNUMBER(RelErr!$A56)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A56/$V$166*100,"0.0"))	=> '0.0'
C220	=IF(NOT(ISNUMBER(RelErr!$A56)),"",TEXT(RelErr!$A56,"#,##0"))	=> '0'
F220	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(RelErr!$K56),TEXT(RelErr!$K56,"0.000"),"-"))	=> '-'
I220	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(RelErr!$L56),TEXT(RelErr!$L56,"0.000"),"-"))	=> '-'
L220	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(RelErr!$N56),TEXT(RelErr!$N56,"0.000"),"-"))	=> '-'
O220	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(RelErr!$O56),TEXT(RelErr!$O56,"0.0000"),"-"))	=> '-'
R220	=IF(NOT(ISNUMBER(RelErr!$A56)),"",IF(ISNUMBER(RelErr!$P56),TEXT(RelErr!$P56,"General"),"-"))	=> '-'
V220	'n (points)'
W220	=COUNT($W$199:$W$218)	=> 10
A221	=IF(OR(NOT(ISNUMBER(RelErr!$A57)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A57/$V$166*100,"0.0"))	=> '4.0'
C221	=IF(NOT(ISNUMBER(RelErr!$A57)),"",TEXT(RelErr!$A57,"#,##0"))	=> '2'
F221	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(RelErr!$K57),TEXT(RelErr!$K57,"0.000"),"-"))	=> '0.002'
I221	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(RelErr!$L57),TEXT(RelErr!$L57,"0.000"),"-"))	=> '0.040'
L221	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(RelErr!$N57),TEXT(RelErr!$N57,"0.000"),"-"))	=> '0.060'
O221	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(RelErr!$O57),TEXT(RelErr!$O57,"0.0000"),"-"))	=> '0.5000'
R221	=IF(NOT(ISNUMBER(RelErr!$A57)),"",IF(ISNUMBER(RelErr!$P57),TEXT(RelErr!$P57,"General"),"-"))	=> '1'
V221	'Slope, a'
W221	=IFERROR(SLOPE($W$199:$W$218,$V$199:$V$218),"")	=> 1.0000060399692154
A222	=IF(OR(NOT(ISNUMBER(RelErr!$A58)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A58/$V$166*100,"0.0"))	=> '10.0'
C222	=IF(NOT(ISNUMBER(RelErr!$A58)),"",TEXT(RelErr!$A58,"#,##0"))	=> '5'
F222	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(RelErr!$K58),TEXT(RelErr!$K58,"0.000"),"-"))	=> '0.201'
I222	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(RelErr!$L58),TEXT(RelErr!$L58,"0.000"),"-"))	=> '0.040'
L222	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(RelErr!$N58),TEXT(RelErr!$N58,"0.000"),"-"))	=> '0.060'
O222	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(RelErr!$O58),TEXT(RelErr!$O58,"0.0000"),"-"))	=> '0.2000'
R222	=IF(NOT(ISNUMBER(RelErr!$A58)),"",IF(ISNUMBER(RelErr!$P58),TEXT(RelErr!$P58,"General"),"-"))	=> '0.5'
V222	'Intercept, b'
W222	=IFERROR(INTERCEPT($W$199:$W$218,$V$199:$V$218),"")	=> -3.9896272664208254e-05
A223	=IF(OR(NOT(ISNUMBER(RelErr!$A59)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A59/$V$166*100,"0.0"))	=> '20.0'
C223	=IF(NOT(ISNUMBER(RelErr!$A59)),"",TEXT(RelErr!$A59,"#,##0"))	=> '10'
F223	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(RelErr!$K59),TEXT(RelErr!$K59,"0.000"),"-"))	=> '0.233'
I223	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(RelErr!$L59),TEXT(RelErr!$L59,"0.000"),"-"))	=> '0.080'
L223	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(RelErr!$N59),TEXT(RelErr!$N59,"0.000"),"-"))	=> '0.060'
O223	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(RelErr!$O59),TEXT(RelErr!$O59,"0.0000"),"-"))	=> '0.1000'
R223	=IF(NOT(ISNUMBER(RelErr!$A59)),"",IF(ISNUMBER(RelErr!$P59),TEXT(RelErr!$P59,"General"),"-"))	=> '0.5'
V223	'R²'
W223	=IFERROR(RSQ($W$199:$W$218,$V$199:$V$218),"")	=> 0.9999999998073272
A224	=IF(OR(NOT(ISNUMBER(RelErr!$A60)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A60/$V$166*100,"0.0"))	=> '30.0'
C224	=IF(NOT(ISNUMBER(RelErr!$A60)),"",TEXT(RelErr!$A60,"#,##0"))	=> '15'
F224	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(RelErr!$K60),TEXT(RelErr!$K60,"0.000"),"-"))	=> '0.356'
I224	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(RelErr!$L60),TEXT(RelErr!$L60,"0.000"),"-"))	=> '0.047'
L224	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(RelErr!$N60),TEXT(RelErr!$N60,"0.000"),"-"))	=> '0.060'
O224	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(RelErr!$O60),TEXT(RelErr!$O60,"0.0000"),"-"))	=> '0.0667'
R224	=IF(NOT(ISNUMBER(RelErr!$A60)),"",IF(ISNUMBER(RelErr!$P60),TEXT(RelErr!$P60,"General"),"-"))	=> '0.5'
V224	'Fit from (N)'
W224	=IFERROR(MIN($V$199:$V$218),"")	=> 0
A225	=IF(OR(NOT(ISNUMBER(RelErr!$A61)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A61/$V$166*100,"0.0"))	=> '40.0'
C225	=IF(NOT(ISNUMBER(RelErr!$A61)),"",TEXT(RelErr!$A61,"#,##0"))	=> '20'
F225	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(RelErr!$K61),TEXT(RelErr!$K61,"0.000"),"-"))	=> '0.452'
I225	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(RelErr!$L61),TEXT(RelErr!$L61,"0.000"),"-"))	=> '0.038'
L225	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(RelErr!$N61),TEXT(RelErr!$N61,"0.000"),"-"))	=> '0.056'
O225	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(RelErr!$O61),TEXT(RelErr!$O61,"0.0000"),"-"))	=> '0.0500'
R225	=IF(NOT(ISNUMBER(RelErr!$A61)),"",IF(ISNUMBER(RelErr!$P61),TEXT(RelErr!$P61,"General"),"-"))	=> '0.5'
V225	'Fit to (N)'
W225	=IFERROR(MAX($V$199:$V$218),"")	=> 50
A226	=IF(OR(NOT(ISNUMBER(RelErr!$A62)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A62/$V$166*100,"0.0"))	=> '50.0'
C226	=IF(NOT(ISNUMBER(RelErr!$A62)),"",TEXT(RelErr!$A62,"#,##0"))	=> '25'
F226	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(RelErr!$K62),TEXT(RelErr!$K62,"0.000"),"-"))	=> '0.544'
I226	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(RelErr!$L62),TEXT(RelErr!$L62,"0.000"),"-"))	=> '0.020'
L226	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(RelErr!$N62),TEXT(RelErr!$N62,"0.000"),"-"))	=> '0.060'
O226	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(RelErr!$O62),TEXT(RelErr!$O62,"0.0000"),"-"))	=> '0.0400'
R226	=IF(NOT(ISNUMBER(RelErr!$A62)),"",IF(ISNUMBER(RelErr!$P62),TEXT(RelErr!$P62,"General"),"-"))	=> '1'
V226	'Residual force after unloading (N)'
W226	=IFERROR(IF(COUNT(RelErr!$C76,RelErr!$F76)=0,"",AVERAGE(RelErr!$C76,RelErr!$F76)),"")	=> 0.01487487686429995
A227	=IF(OR(NOT(ISNUMBER(RelErr!$A63)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A63/$V$166*100,"0.0"))	=> '60.0'
C227	=IF(NOT(ISNUMBER(RelErr!$A63)),"",TEXT(RelErr!$A63,"#,##0"))	=> '30'
F227	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(RelErr!$K63),TEXT(RelErr!$K63,"0.000"),"-"))	=> '0.743'
I227	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(RelErr!$L63),TEXT(RelErr!$L63,"0.000"),"-"))	=> '0.021'
L227	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(RelErr!$N63),TEXT(RelErr!$N63,"0.000"),"-"))	=> '0.063'
O227	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(RelErr!$O63),TEXT(RelErr!$O63,"0.0000"),"-"))	=> '0.0333'
R227	=IF(NOT(ISNUMBER(RelErr!$A63)),"",IF(ISNUMBER(RelErr!$P63),TEXT(RelErr!$P63,"General"),"-"))	=> '1'
V227	'f0 limit for achieved class (%)'
W227	=IFERROR(INDEX(RelErr!$E$15:$E$18,MATCH(RelErr!$H$78,RelErr!$A$15:$A$18,0)),"")	=> 0.05
A228	=IF(OR(NOT(ISNUMBER(RelErr!$A64)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A64/$V$166*100,"0.0"))	=> '80.0'
C228	=IF(NOT(ISNUMBER(RelErr!$A64)),"",TEXT(RelErr!$A64,"#,##0"))	=> '40'
F228	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(RelErr!$K64),TEXT(RelErr!$K64,"0.000"),"-"))	=> '0.950'
I228	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(RelErr!$L64),TEXT(RelErr!$L64,"0.000"),"-"))	=> '0.009'
L228	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(RelErr!$N64),TEXT(RelErr!$N64,"0.000"),"-"))	=> '0.060'
O228	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(RelErr!$O64),TEXT(RelErr!$O64,"0.0000"),"-"))	=> '0.0250'
R228	=IF(NOT(ISNUMBER(RelErr!$A64)),"",IF(ISNUMBER(RelErr!$P64),TEXT(RelErr!$P64,"General"),"-"))	=> '1'
A229	=IF(OR(NOT(ISNUMBER(RelErr!$A65)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A65/$V$166*100,"0.0"))	=> '100.0'
C229	=IF(NOT(ISNUMBER(RelErr!$A65)),"",TEXT(RelErr!$A65,"#,##0"))	=> '50'
F229	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(RelErr!$K65),TEXT(RelErr!$K65,"0.000"),"-"))	=> '1.600'
I229	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(RelErr!$L65),TEXT(RelErr!$L65,"0.000"),"-"))	=> '0.001'
L229	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(RelErr!$N65),TEXT(RelErr!$N65,"0.000"),"-"))	=> '0.060'
O229	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(RelErr!$O65),TEXT(RelErr!$O65,"0.0000"),"-"))	=> '0.0200'
R229	=IF(NOT(ISNUMBER(RelErr!$A65)),"",IF(ISNUMBER(RelErr!$P65),TEXT(RelErr!$P65,"General"),"-"))	=> '2'
V229	'Remark triggers — 2nd direction'
A230	=IF(OR(NOT(ISNUMBER(RelErr!$A66)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A66/$V$166*100,"0.0"))	=> None
C230	=IF(NOT(ISNUMBER(RelErr!$A66)),"",TEXT(RelErr!$A66,"#,##0"))	=> None
F230	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(RelErr!$K66),TEXT(RelErr!$K66,"0.000"),"-"))	=> None
I230	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(RelErr!$L66),TEXT(RelErr!$L66,"0.000"),"-"))	=> None
L230	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(RelErr!$N66),TEXT(RelErr!$N66,"0.000"),"-"))	=> None
O230	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(RelErr!$O66),TEXT(RelErr!$O66,"0.0000"),"-"))	=> None
R230	=IF(NOT(ISNUMBER(RelErr!$A66)),"",IF(ISNUMBER(RelErr!$P66),TEXT(RelErr!$P66,"General"),"-"))	=> None
V230	'Points below 20% of Fₙ (count, excl. zero)'
W230	=IF(NOT(ISNUMBER($V$166)),"",COUNTIFS(RelErr!$A$56:$A$75,">0",RelErr!$A$56:$A$75,"<"&0.2*$V$166))	=> 2
A231	=IF(OR(NOT(ISNUMBER(RelErr!$A67)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A67/$V$166*100,"0.0"))	=> None
C231	=IF(NOT(ISNUMBER(RelErr!$A67)),"",TEXT(RelErr!$A67,"#,##0"))	=> None
F231	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(RelErr!$K67),TEXT(RelErr!$K67,"0.000"),"-"))	=> None
I231	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(RelErr!$L67),TEXT(RelErr!$L67,"0.000"),"-"))	=> None
L231	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(RelErr!$N67),TEXT(RelErr!$N67,"0.000"),"-"))	=> None
O231	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(RelErr!$O67),TEXT(RelErr!$O67,"0.0000"),"-"))	=> None
R231	=IF(NOT(ISNUMBER(RelErr!$A67)),"",IF(ISNUMBER(RelErr!$P67),TEXT(RelErr!$P67,"General"),"-"))	=> None
V231	'Crossover point — duplicated cal point, different load cell'
W231	{array} =IFERROR(INDEX(RawData!$A$43:$A$61,MATCH(1,(RawData!$A$43:$A$61=RawData!$A$42:$A$60)*(RawData!$A$43:$A$61<>"")*(LEFT(RawData!$B$43:$B$61,11)<>LEFT(RawData!$B$42:$B$60,11)),0)),"")	=> None
A232	=IF(OR(NOT(ISNUMBER(RelErr!$A68)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A68/$V$166*100,"0.0"))	=> None
C232	=IF(NOT(ISNUMBER(RelErr!$A68)),"",TEXT(RelErr!$A68,"#,##0"))	=> None
F232	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(RelErr!$K68),TEXT(RelErr!$K68,"0.000"),"-"))	=> None
I232	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(RelErr!$L68),TEXT(RelErr!$L68,"0.000"),"-"))	=> None
L232	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(RelErr!$N68),TEXT(RelErr!$N68,"0.000"),"-"))	=> None
O232	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(RelErr!$O68),TEXT(RelErr!$O68,"0.0000"),"-"))	=> None
R232	=IF(NOT(ISNUMBER(RelErr!$A68)),"",IF(ISNUMBER(RelErr!$P68),TEXT(RelErr!$P68,"General"),"-"))	=> None
V232	'Accredited minimum force (CMC scope)'
W232	=IFERROR(_xlfn.MINIFS(CMC!$B$5:$B$10,CMC!$A$5:$A$10,RawData!$B$39),"")	=> 0
A233	=IF(OR(NOT(ISNUMBER(RelErr!$A69)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A69/$V$166*100,"0.0"))	=> None
C233	=IF(NOT(ISNUMBER(RelErr!$A69)),"",TEXT(RelErr!$A69,"#,##0"))	=> None
F233	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(RelErr!$K69),TEXT(RelErr!$K69,"0.000"),"-"))	=> None
I233	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(RelErr!$L69),TEXT(RelErr!$L69,"0.000"),"-"))	=> None
L233	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(RelErr!$N69),TEXT(RelErr!$N69,"0.000"),"-"))	=> None
O233	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(RelErr!$O69),TEXT(RelErr!$O69,"0.0000"),"-"))	=> None
R233	=IF(NOT(ISNUMBER(RelErr!$A69)),"",IF(ISNUMBER(RelErr!$P69),TEXT(RelErr!$P69,"General"),"-"))	=> None
V233	'Points below accredited minimum (count)'
W233	=IF(NOT(ISNUMBER($W$232)),"",COUNTIFS(RelErr!$A$56:$A$75,">0",RelErr!$A$56:$A$75,"<"&$W$232))	=> 0
A234	=IF(OR(NOT(ISNUMBER(RelErr!$A70)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A70/$V$166*100,"0.0"))	=> None
C234	=IF(NOT(ISNUMBER(RelErr!$A70)),"",TEXT(RelErr!$A70,"#,##0"))	=> None
F234	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(RelErr!$K70),TEXT(RelErr!$K70,"0.000"),"-"))	=> None
I234	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(RelErr!$L70),TEXT(RelErr!$L70,"0.000"),"-"))	=> None
L234	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(RelErr!$N70),TEXT(RelErr!$N70,"0.000"),"-"))	=> None
O234	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(RelErr!$O70),TEXT(RelErr!$O70,"0.0000"),"-"))	=> None
R234	=IF(NOT(ISNUMBER(RelErr!$A70)),"",IF(ISNUMBER(RelErr!$P70),TEXT(RelErr!$P70,"General"),"-"))	=> None
V234	'Non-accredited points (list)'
W234	{array} =IF(OR($W$233="",$W$233=0),"",_xlfn.TEXTJOIN(", ",TRUE,IF((RelErr!$A$56:$A$75>0)*(RelErr!$A$56:$A$75<$W$232),IF(RelErr!$A$56:$A$75=INT(RelErr!$A$56:$A$75),TEXT(RelErr!$A$56:$A$75,"#,##0"),TEXT(RelErr!$A$56:$A$75,"#,##0.###")),"")))	=> None
A235	=IF(OR(NOT(ISNUMBER(RelErr!$A71)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A71/$V$166*100,"0.0"))	=> None
C235	=IF(NOT(ISNUMBER(RelErr!$A71)),"",TEXT(RelErr!$A71,"#,##0"))	=> None
F235	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(RelErr!$K71),TEXT(RelErr!$K71,"0.000"),"-"))	=> None
I235	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(RelErr!$L71),TEXT(RelErr!$L71,"0.000"),"-"))	=> None
L235	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(RelErr!$N71),TEXT(RelErr!$N71,"0.000"),"-"))	=> None
O235	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(RelErr!$O71),TEXT(RelErr!$O71,"0.0000"),"-"))	=> None
R235	=IF(NOT(ISNUMBER(RelErr!$A71)),"",IF(ISNUMBER(RelErr!$P71),TEXT(RelErr!$P71,"General"),"-"))	=> None
V235	'Remark text — 2nd direction'
W235	=TRIM(IF(AND(ISNUMBER($W$230),$W$230>=1,$W$230<5),"Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information. ","")&IF(ISNUMBER($W$231),"In accordance with ISO 7500-1 multi-range verification, the two "&IF($W$231=INT($W$231),TEXT($W$231,"#,##0"),TEXT($W$231,"#,##0.###"))&IF(RawData!$F$39="",""," "&RawData!$F$39)&" calibration points define the crossover between the low-capacity and high-capacity load cells. ","")&IF(AND(ISNUMBER($W$233),$W$233>0),"Measurement results at the "&$W$234&IF(RawData!$F$39="",""," "&RawData!$F$39)&" point"&IF($W$233>1,"s","")&" lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results. ",""))	=> 'Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.'
A236	=IF(OR(NOT(ISNUMBER(RelErr!$A72)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A72/$V$166*100,"0.0"))	=> None
C236	=IF(NOT(ISNUMBER(RelErr!$A72)),"",TEXT(RelErr!$A72,"#,##0"))	=> None
F236	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(RelErr!$K72),TEXT(RelErr!$K72,"0.000"),"-"))	=> None
I236	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(RelErr!$L72),TEXT(RelErr!$L72,"0.000"),"-"))	=> None
L236	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(RelErr!$N72),TEXT(RelErr!$N72,"0.000"),"-"))	=> None
O236	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(RelErr!$O72),TEXT(RelErr!$O72,"0.0000"),"-"))	=> None
R236	=IF(NOT(ISNUMBER(RelErr!$A72)),"",IF(ISNUMBER(RelErr!$P72),TEXT(RelErr!$P72,"General"),"-"))	=> None
A237	=IF(OR(NOT(ISNUMBER(RelErr!$A73)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A73/$V$166*100,"0.0"))	=> None
C237	=IF(NOT(ISNUMBER(RelErr!$A73)),"",TEXT(RelErr!$A73,"#,##0"))	=> None
F237	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(RelErr!$K73),TEXT(RelErr!$K73,"0.000"),"-"))	=> None
I237	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(RelErr!$L73),TEXT(RelErr!$L73,"0.000"),"-"))	=> None
L237	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(RelErr!$N73),TEXT(RelErr!$N73,"0.000"),"-"))	=> None
O237	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(RelErr!$O73),TEXT(RelErr!$O73,"0.0000"),"-"))	=> None
R237	=IF(NOT(ISNUMBER(RelErr!$A73)),"",IF(ISNUMBER(RelErr!$P73),TEXT(RelErr!$P73,"General"),"-"))	=> None
A238	=IF(OR(NOT(ISNUMBER(RelErr!$A74)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A74/$V$166*100,"0.0"))	=> None
C238	=IF(NOT(ISNUMBER(RelErr!$A74)),"",TEXT(RelErr!$A74,"#,##0"))	=> None
F238	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(RelErr!$K74),TEXT(RelErr!$K74,"0.000"),"-"))	=> None
I238	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(RelErr!$L74),TEXT(RelErr!$L74,"0.000"),"-"))	=> None
L238	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(RelErr!$N74),TEXT(RelErr!$N74,"0.000"),"-"))	=> None
O238	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(RelErr!$O74),TEXT(RelErr!$O74,"0.0000"),"-"))	=> None
R238	=IF(NOT(ISNUMBER(RelErr!$A74)),"",IF(ISNUMBER(RelErr!$P74),TEXT(RelErr!$P74,"General"),"-"))	=> None
A239	=IF(OR(NOT(ISNUMBER(RelErr!$A75)),NOT(ISNUMBER($V$166)),$V$166=0),"",TEXT(RelErr!$A75/$V$166*100,"0.0"))	=> None
C239	=IF(NOT(ISNUMBER(RelErr!$A75)),"",TEXT(RelErr!$A75,"#,##0"))	=> None
F239	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(RelErr!$K75),TEXT(RelErr!$K75,"0.000"),"-"))	=> None
I239	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(RelErr!$L75),TEXT(RelErr!$L75,"0.000"),"-"))	=> None
L239	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(RelErr!$N75),TEXT(RelErr!$N75,"0.000"),"-"))	=> None
O239	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(RelErr!$O75),TEXT(RelErr!$O75,"0.0000"),"-"))	=> None
R239	=IF(NOT(ISNUMBER(RelErr!$A75)),"",IF(ISNUMBER(RelErr!$P75),TEXT(RelErr!$P75,"General"),"-"))	=> None
A241	=IF($W$226="","Residual force after unloading:  not recorded","Residual force after unloading (mean of reference readings) = "&TEXT($W$226,"#,##0.00")&IF(RawData!$F$39="",""," "&RawData!$F$39))	=> 'Residual force after unloading (mean of reference readings) = 0.01 kN'
A242	=IF(NOT(ISNUMBER(RelErr!$F$78)),"Relative zero error, f₀:  not determined — no calibration points were recorded for this direction.","Relative zero error, f₀ = "&TEXT(RelErr!$F$78,"0.0000")&" %"&IF($W$227="",""," (maximum permissible for class "&TEXT(RelErr!$H$78,"General")&" = "&_xlfn.UNICHAR(177)&TEXT($W$227,"General")&" %)")&"  →  Class "&TEXT(RelErr!$H$78,"General"))	=> 'Relative zero error, f₀ = 0.0299 % (maximum permissible for class 0.5 = ±0.05 %)  →  Class 0.5'
A243	=IF(COUNT(RelErr!$N$56:$N$75)=0,"Reversibility error, v:  not determined — no decreasing-force series was performed.","Reversibility error, v:  determined from the decreasing-force series (Run 3′); values listed in the table above.")	=> 'Reversibility error, v:  determined from the decreasing-force series (Run 3′); values listed in the table above.'
A244	="Worst-case point class (q̄, b, v, a) = "&IF(RelErr!$D$81="","-",TEXT(RelErr!$D$81,"General"))	=> 'Worst-case point class (q̄, b, v, a) = 2'
A245	="Zero error class (f₀) = "&IF(RelErr!$D$82="","-",TEXT(RelErr!$D$82,"General"))	=> 'Zero error class (f₀) = 0.5'
A246	="Overall class of the calibrated range"&IF(RawData!$B$39="",""," ("&RawData!$B$39&")")&" = "&IF(RelErr!$D$83="","-",TEXT(RelErr!$D$83,"General"))	=> 'Overall class of the calibrated range = 2'
A247	=IF($W$235="","","Remark:  "&$W$235)	=> 'Remark:  Points within 20–100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.'
A248	=IF(RawData!$B$39<>"","- End of Certificate -","")	=> None
```

## Sheet: CMC (A1:D10, visible)
```
A1	'CMC (Calibration and Measurement Capability) Table'
A2	'Source: TISI_SCS-Lab Scope.pdf (uploaded 2026-09-23), Certificate No. 26-LB0031, Accreditation No. Calibration 0527. CMC expressed at ~95% confidence per TLA-03.'
A4	'Direction'
B4	'Force Range Min (N)'
C4	'Force Range Max (N)'
D4	'CMC (%)'
A5	'Compression'
B5	1
C5	100
D5	0.26
A6	'Compression'
B6	100
C6	2000
D6	0.59
A7	'Compression'
B7	2000
C7	247000
D7	0.29
A8	'Tension'
B8	1
C8	100
D8	0.26
A9	'Tension'
B9	100
C9	2000
D9	0.21
A10	'Tension'
B10	2000
C10	247000
D10	0.26
```

## Sheet: RefStd (A1:AI21, visible)
```
A1	'ID'
B1	'Name'
C1	'Capacity'
D1	'Category'
E1	'Serial No.'
F1	'Location'
G1	'Custodian'
H1	'Status'
I1	'Last Cal.'
J1	'Next Cal.'
K1	'Equation Name'
L1	'Input Unit'
M1	'Output Unit'
N1	'Constant'
O1	'Coeff x^1'
P1	'Coeff x^2'
Q1	'Coeff x^3'
R1	'Coeff x^4'
S1	'Coeff x^5'
T1	'k1 Value'
U1	'k2 Value'
V1	'k3 Value'
W1	'k4 Value'
X1	'Base ID'
Y1	'Used in Record?'
Z1	'Slot#'
AA1	'Standard ID (env fixed + force used)'
AB1	'Name2'
AC1	'Serial No.2'
AD1	'Capacity2'
AE1	'Next Cal.2'
AF1	'Input Unit2'
AG1	'Output Unit2'
AH1	'Conversion Equation (Coefficients)'
AI1	'Unit Conversion Used'
A2	'CAL-DMN-001'
B2	'Cable Extension Transducer'
C2	'1,500 mm'
D2	'DMN'
E2	'24218'
F2	'SCS Instruments Laboratory'
G2	'Issraphong Phudonpho'
H2	'Active'
I2	datetime.datetime(2024, 12, 12, 0, 0)
J2	datetime.datetime(2026, 12, 12, 0, 0)
K2	'-'
L2	'-'
M2	'-'
N2	'-'
O2	'-'
P2	'-'
Q2	'-'
R2	'-'
S2	'-'
T2	'-'
U2	'-'
V2	'-'
W2	'-'
X2	=IFERROR(LEFT(A2,FIND(" - ",A2)-1),A2)	=> 'CAL-DMN-001'
Y2	=IF(COUNTIF(RawData!$B$16:$B$36,X2&" - *")+COUNTIF(RawData!$B$42:$B$62,X2&" - *")+COUNTIF(RawData!$B$16:$B$36,X2)+COUNTIF(RawData!$B$42:$B$62,X2)>0,1,0)	=> 0
Z2	0
AA2	'CAL-TMP-001'
AB2	=IF($AA2="","",INDEX($B:$B,MATCH($AA2&"*",$A:$A,0)))	=> 'Thermo-Hygrometer'
AC2	=IF($AA2="","",INDEX($E:$E,MATCH($AA2&"*",$A:$A,0)))	=> 'SMART1704050462A'
AD2	=IF($AA2="","",INDEX($C:$C,MATCH($AA2&"*",$A:$A,0)))	=> '-20 to 70 ℃'
AE2	=IF($AA2="","",INDEX($J:$J,MATCH($AA2&"*",$A:$A,0)))	=> 46360
AF2	=IF($AA2="","",INDEX($L:$L,MATCH($AA2&"*",$A:$A,0)))	=> '-'
AG2	=IF($AA2="","",INDEX($M:$M,MATCH($AA2&"*",$A:$A,0)))	=> '-'
AH2	{array} =IF($AA2="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA2)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI2	=IF($AA2="","",IF(OR($AG2="-",$AG2=""),"None",IF($AG2=RawData!$F$13,"None",$AG2&" → "&RawData!$F$13)))	=> 'None'
A3	'CAL-DMN-002'
B3	'Digital Length Gauge'
C3	'50 mm'
D3	'DMN'
E3	'329 352-02'
F3	'SCS Instruments Laboratory'
G3	'Issraphong Phudonpho'
H3	'Active'
I3	datetime.datetime(2025, 3, 25, 0, 0)
J3	datetime.datetime(2027, 3, 25, 0, 0)
K3	'-'
L3	'-'
M3	'-'
N3	'-'
O3	'-'
P3	'-'
Q3	'-'
R3	'-'
S3	'-'
T3	'-'
U3	'-'
V3	'-'
W3	'-'
X3	=IFERROR(LEFT(A3,FIND(" - ",A3)-1),A3)	=> 'CAL-DMN-002'
Y3	=IF(COUNTIF(RawData!$B$16:$B$36,X3&" - *")+COUNTIF(RawData!$B$42:$B$62,X3&" - *")+COUNTIF(RawData!$B$16:$B$36,X3)+COUNTIF(RawData!$B$42:$B$62,X3)>0,1,0)	=> 0
Z3	1
AA3	{array} =IFERROR(INDEX($X$5:$X$20,MATCH(1,($Y$5:$Y$20=1)*(COUNTIF($AA$2:AA2,$X$5:$X$20)=0),0)),"")	=> 'CAL-FRC-003'
AB3	=IF($AA3="","",INDEX($B:$B,MATCH($AA3&"*",$A:$A,0)))	=> 'Standard Load Cell'
AC3	=IF($AA3="","",INDEX($E:$E,MATCH($AA3&"*",$A:$A,0)))	=> '66841'
AD3	=IF($AA3="","",INDEX($C:$C,MATCH($AA3&"*",$A:$A,0)))	=> '20 kN'
AE3	=IF($AA3="","",INDEX($J:$J,MATCH($AA3&"*",$A:$A,0)))	=> 46372
AF3	=IF($AA3="","",INDEX($L:$L,MATCH($AA3&"*",$A:$A,0)))	=> 'mV/V'
AG3	=IF($AA3="","",INDEX($M:$M,MATCH($AA3&"*",$A:$A,0)))	=> 'kN'
AH3	{array} =IF($AA3="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA3)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> 'Compressive 0.4-2 kN: y=0.000E+00 + 9.991E+00x + -1.081E-01x^2 + 3.418E-01x^3; Tensile 0.4-2 kN: y=0.000E+00 + -9.980E+00x + 2.241E-02x^2 + 5.784E-02x^3; Compressive 2-20 kN: y=0.000E+00 + 9.983E+00x + -1.677E-03x^2 + 9.699E-04x^3; Tensile 2-20 kN: y=0.000E+00 + -9.984E+00x + -1.670E-03x^2 + -1.310E-03x^3'
AI3	=IF($AA3="","",IF(OR($AG3="-",$AG3=""),"None",IF($AG3=RawData!$F$13,"None",$AG3&" → "&RawData!$F$13)))	=> 'None'
A4	'CAL-ELC-001'
B4	'Stop Watch'
C4	'Up to 3,600,000 s'
D4	'ELC'
E4	'2O0140'
F4	'SCS Instruments Laboratory'
G4	'Issraphong Phudonpho'
H4	'Active'
I4	datetime.datetime(2025, 10, 22, 0, 0)
J4	datetime.datetime(2026, 10, 22, 0, 0)
K4	'-'
L4	'-'
M4	'-'
N4	'-'
O4	'-'
P4	'-'
Q4	'-'
R4	'-'
S4	'-'
T4	'-'
U4	'-'
V4	'-'
W4	'-'
X4	=IFERROR(LEFT(A4,FIND(" - ",A4)-1),A4)	=> 'CAL-ELC-001'
Y4	=IF(COUNTIF(RawData!$B$16:$B$36,X4&" - *")+COUNTIF(RawData!$B$42:$B$62,X4&" - *")+COUNTIF(RawData!$B$16:$B$36,X4)+COUNTIF(RawData!$B$42:$B$62,X4)>0,1,0)	=> 0
Z4	2
AA4	{array} =IFERROR(INDEX($X$5:$X$20,MATCH(1,($Y$5:$Y$20=1)*(COUNTIF($AA$2:AA3,$X$5:$X$20)=0),0)),"")	=> 'CAL-FRC-004'
AB4	=IF($AA4="","",INDEX($B:$B,MATCH($AA4&"*",$A:$A,0)))	=> 'Standard Load Cell'
AC4	=IF($AA4="","",INDEX($E:$E,MATCH($AA4&"*",$A:$A,0)))	=> '66782'
AD4	=IF($AA4="","",INDEX($C:$C,MATCH($AA4&"*",$A:$A,0)))	=> '250 kN'
AE4	=IF($AA4="","",INDEX($J:$J,MATCH($AA4&"*",$A:$A,0)))	=> 46372
AF4	=IF($AA4="","",INDEX($L:$L,MATCH($AA4&"*",$A:$A,0)))	=> 'mV/V'
AG4	=IF($AA4="","",INDEX($M:$M,MATCH($AA4&"*",$A:$A,0)))	=> 'kN'
AH4	{array} =IF($AA4="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA4)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> 'Compressive 10-100 kN: y=0.000E+00 + 1.250E+02x + 2.298E-02x^2 + -3.465E-02x^3; Tensile 10-100 kN: y=0.000E+00 + -1.250E+02x + -1.365E-03x^2 + 1.381E-02x^3; Compressive 100-250 kN: y=0.000E+00 + 1.250E+02x + -2.325E-02x^2 + 5.431E-03x^3; Tensile 100-250 kN: y=0.000E+00 + -1.250E+02x + -3.988E-02x^2 + -1.438E-02x^3'
AI4	=IF($AA4="","",IF(OR($AG4="-",$AG4=""),"None",IF($AG4=RawData!$F$13,"None",$AG4&" → "&RawData!$F$13)))	=> 'None'
A5	'CAL-FRC-001 - Compressive 1-10 N'
B5	'Standard Load Cell'
C5	'50 N'
D5	'FRC'
E5	'66925'
F5	'SCS Instruments Laboratory'
G5	'Issraphong Phudonpho'
H5	'Active'
I5	datetime.datetime(2024, 12, 11, 0, 0)
J5	datetime.datetime(2027, 12, 11, 0, 0)
K5	'Compressive 1-10 N'
L5	'mV/V'
M5	'N'
N5	'0'
O5	'2.5001904548237E+1'
P5	'-3.9616880251316E-2'
Q5	'7.5709296790966E-2'
R5	'-'
S5	'-'
T5	'0.01'
U5	'0.094'
V5	'0.02'
W5	'0.094'
X5	=IFERROR(LEFT(A5,FIND(" - ",A5)-1),A5)	=> 'CAL-FRC-001'
Y5	=IF(COUNTIF(RawData!$B$16:$B$36,X5&" - *")+COUNTIF(RawData!$B$42:$B$62,X5&" - *")+COUNTIF(RawData!$B$16:$B$36,X5)+COUNTIF(RawData!$B$42:$B$62,X5)>0,1,0)	=> 0
Z5	3
AA5	{array} =IFERROR(INDEX($X$5:$X$20,MATCH(1,($Y$5:$Y$20=1)*(COUNTIF($AA$2:AA4,$X$5:$X$20)=0),0)),"")	=> None
AB5	=IF($AA5="","",INDEX($B:$B,MATCH($AA5&"*",$A:$A,0)))	=> None
AC5	=IF($AA5="","",INDEX($E:$E,MATCH($AA5&"*",$A:$A,0)))	=> None
AD5	=IF($AA5="","",INDEX($C:$C,MATCH($AA5&"*",$A:$A,0)))	=> None
AE5	=IF($AA5="","",INDEX($J:$J,MATCH($AA5&"*",$A:$A,0)))	=> None
AF5	=IF($AA5="","",INDEX($L:$L,MATCH($AA5&"*",$A:$A,0)))	=> None
AG5	=IF($AA5="","",INDEX($M:$M,MATCH($AA5&"*",$A:$A,0)))	=> None
AH5	{array} =IF($AA5="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA5)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI5	=IF($AA5="","",IF(OR($AG5="-",$AG5=""),"None",IF($AG5=RawData!$F$13,"None",$AG5&" → "&RawData!$F$13)))	=> None
A6	'CAL-FRC-001 - Tensile 1-10 N'
B6	'Standard Load Cell'
C6	'50 N'
D6	'FRC'
E6	'66925'
F6	'SCS Instruments Laboratory'
G6	'Issraphong Phudonpho'
H6	'Active'
I6	datetime.datetime(2024, 12, 11, 0, 0)
J6	datetime.datetime(2027, 12, 11, 0, 0)
K6	'Tensile 1-10 N'
L6	'mV/V'
M6	'N'
N6	'0'
O6	'-24.991175048892'
P6	'0.045416541650419'
Q6	'0.061727077418498'
R6	'-'
S6	'-'
T6	'0.01'
U6	'0.094'
V6	'0.02'
W6	'0.094'
X6	=IFERROR(LEFT(A6,FIND(" - ",A6)-1),A6)	=> 'CAL-FRC-001'
Y6	=IF(COUNTIF(RawData!$B$16:$B$36,X6&" - *")+COUNTIF(RawData!$B$42:$B$62,X6&" - *")+COUNTIF(RawData!$B$16:$B$36,X6)+COUNTIF(RawData!$B$42:$B$62,X6)>0,1,0)	=> 0
Z6	4
AA6	{array} =IFERROR(INDEX($X$5:$X$20,MATCH(1,($Y$5:$Y$20=1)*(COUNTIF($AA$2:AA5,$X$5:$X$20)=0),0)),"")	=> None
AB6	=IF($AA6="","",INDEX($B:$B,MATCH($AA6&"*",$A:$A,0)))	=> None
AC6	=IF($AA6="","",INDEX($E:$E,MATCH($AA6&"*",$A:$A,0)))	=> None
AD6	=IF($AA6="","",INDEX($C:$C,MATCH($AA6&"*",$A:$A,0)))	=> None
AE6	=IF($AA6="","",INDEX($J:$J,MATCH($AA6&"*",$A:$A,0)))	=> None
AF6	=IF($AA6="","",INDEX($L:$L,MATCH($AA6&"*",$A:$A,0)))	=> None
AG6	=IF($AA6="","",INDEX($M:$M,MATCH($AA6&"*",$A:$A,0)))	=> None
AH6	{array} =IF($AA6="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA6)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI6	=IF($AA6="","",IF(OR($AG6="-",$AG6=""),"None",IF($AG6=RawData!$F$13,"None",$AG6&" → "&RawData!$F$13)))	=> None
A7	'CAL-FRC-001 - Compressive 10-50 N'
B7	'Standard Load Cell'
C7	'50 N'
D7	'FRC'
E7	'66925'
F7	'SCS Instruments Laboratory'
G7	'Issraphong Phudonpho'
H7	'Active'
I7	datetime.datetime(2024, 12, 11, 0, 0)
J7	datetime.datetime(2027, 12, 11, 0, 0)
K7	'Compressive 10-50 N'
L7	'mV/V'
M7	'N'
N7	'0'
O7	'24.99872189'
P7	'-0.000816844'
Q7	'0.000655855'
R7	'-'
S7	'-'
T7	'0.01'
U7	'0.094'
V7	'0.02'
W7	'0.094'
X7	=IFERROR(LEFT(A7,FIND(" - ",A7)-1),A7)	=> 'CAL-FRC-001'
Y7	=IF(COUNTIF(RawData!$B$16:$B$36,X7&" - *")+COUNTIF(RawData!$B$42:$B$62,X7&" - *")+COUNTIF(RawData!$B$16:$B$36,X7)+COUNTIF(RawData!$B$42:$B$62,X7)>0,1,0)	=> 0
Z7	5
AA7	{array} =IFERROR(INDEX($X$5:$X$20,MATCH(1,($Y$5:$Y$20=1)*(COUNTIF($AA$2:AA6,$X$5:$X$20)=0),0)),"")	=> None
AB7	=IF($AA7="","",INDEX($B:$B,MATCH($AA7&"*",$A:$A,0)))	=> None
AC7	=IF($AA7="","",INDEX($E:$E,MATCH($AA7&"*",$A:$A,0)))	=> None
AD7	=IF($AA7="","",INDEX($C:$C,MATCH($AA7&"*",$A:$A,0)))	=> None
AE7	=IF($AA7="","",INDEX($J:$J,MATCH($AA7&"*",$A:$A,0)))	=> None
AF7	=IF($AA7="","",INDEX($L:$L,MATCH($AA7&"*",$A:$A,0)))	=> None
AG7	=IF($AA7="","",INDEX($M:$M,MATCH($AA7&"*",$A:$A,0)))	=> None
AH7	{array} =IF($AA7="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA7)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI7	=IF($AA7="","",IF(OR($AG7="-",$AG7=""),"None",IF($AG7=RawData!$F$13,"None",$AG7&" → "&RawData!$F$13)))	=> None
A8	'CAL-FRC-001 - 10-50 N Tensile'
B8	'Standard Load Cell'
C8	'50 N'
D8	'FRC'
E8	'66925'
F8	'SCS Instruments Laboratory'
G8	'Issraphong Phudonpho'
H8	'Active'
I8	datetime.datetime(2024, 12, 11, 0, 0)
J8	datetime.datetime(2027, 12, 11, 0, 0)
K8	'10-50 N Tensile'
L8	'mV/V'
M8	'N'
N8	'0'
O8	'-24.99959516'
P8	'0.000861963'
Q8	'-0.000480302'
R8	'-'
S8	'-'
T8	'0.01'
U8	'0.094'
V8	'0.02'
W8	'0.094'
X8	=IFERROR(LEFT(A8,FIND(" - ",A8)-1),A8)	=> 'CAL-FRC-001'
Y8	=IF(COUNTIF(RawData!$B$16:$B$36,X8&" - *")+COUNTIF(RawData!$B$42:$B$62,X8&" - *")+COUNTIF(RawData!$B$16:$B$36,X8)+COUNTIF(RawData!$B$42:$B$62,X8)>0,1,0)	=> 0
Z8	6
AA8	{array} =IFERROR(INDEX($X$5:$X$20,MATCH(1,($Y$5:$Y$20=1)*(COUNTIF($AA$2:AA7,$X$5:$X$20)=0),0)),"")	=> None
AB8	=IF($AA8="","",INDEX($B:$B,MATCH($AA8&"*",$A:$A,0)))	=> None
AC8	=IF($AA8="","",INDEX($E:$E,MATCH($AA8&"*",$A:$A,0)))	=> None
AD8	=IF($AA8="","",INDEX($C:$C,MATCH($AA8&"*",$A:$A,0)))	=> None
AE8	=IF($AA8="","",INDEX($J:$J,MATCH($AA8&"*",$A:$A,0)))	=> None
AF8	=IF($AA8="","",INDEX($L:$L,MATCH($AA8&"*",$A:$A,0)))	=> None
AG8	=IF($AA8="","",INDEX($M:$M,MATCH($AA8&"*",$A:$A,0)))	=> None
AH8	{array} =IF($AA8="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA8)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI8	=IF($AA8="","",IF(OR($AG8="-",$AG8=""),"None",IF($AG8=RawData!$F$13,"None",$AG8&" → "&RawData!$F$13)))	=> None
A9	'CAL-FRC-002 - Compressive 20-100 N'
B9	'Standard Load Cell'
C9	'1,000 N'
D9	'FRC'
E9	'66855'
F9	'SCS Instruments Laboratory'
G9	'Issraphong Phudonpho'
H9	'Active'
I9	datetime.datetime(2024, 12, 18, 0, 0)
J9	datetime.datetime(2026, 12, 18, 0, 0)
K9	'Compressive 20-100 N'
L9	'mV/V'
M9	'N'
N9	'0'
O9	'497.065765'
P9	'0.402787384'
Q9	'-4.652890247'
R9	'-'
S9	'-'
T9	'0.01'
U9	'0.19'
V9	'0.02'
W9	'0.19'
X9	=IFERROR(LEFT(A9,FIND(" - ",A9)-1),A9)	=> 'CAL-FRC-002'
Y9	=IF(COUNTIF(RawData!$B$16:$B$36,X9&" - *")+COUNTIF(RawData!$B$42:$B$62,X9&" - *")+COUNTIF(RawData!$B$16:$B$36,X9)+COUNTIF(RawData!$B$42:$B$62,X9)>0,1,0)	=> 0
Z9	7
AA9	{array} =IFERROR(INDEX($X$5:$X$20,MATCH(1,($Y$5:$Y$20=1)*(COUNTIF($AA$2:AA8,$X$5:$X$20)=0),0)),"")	=> None
AB9	=IF($AA9="","",INDEX($B:$B,MATCH($AA9&"*",$A:$A,0)))	=> None
AC9	=IF($AA9="","",INDEX($E:$E,MATCH($AA9&"*",$A:$A,0)))	=> None
AD9	=IF($AA9="","",INDEX($C:$C,MATCH($AA9&"*",$A:$A,0)))	=> None
AE9	=IF($AA9="","",INDEX($J:$J,MATCH($AA9&"*",$A:$A,0)))	=> None
AF9	=IF($AA9="","",INDEX($L:$L,MATCH($AA9&"*",$A:$A,0)))	=> None
AG9	=IF($AA9="","",INDEX($M:$M,MATCH($AA9&"*",$A:$A,0)))	=> None
AH9	{array} =IF($AA9="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA9)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI9	=IF($AA9="","",IF(OR($AG9="-",$AG9=""),"None",IF($AG9=RawData!$F$13,"None",$AG9&" → "&RawData!$F$13)))	=> None
A10	'CAL-FRC-002 - Tensile 20-100 N'
B10	'Standard Load Cell'
C10	'1,000 N'
D10	'FRC'
E10	'66855'
F10	'SCS Instruments Laboratory'
G10	'Issraphong Phudonpho'
H10	'Active'
I10	datetime.datetime(2024, 12, 18, 0, 0)
J10	datetime.datetime(2026, 12, 18, 0, 0)
K10	'Tensile 20-100 N'
L10	'mV/V'
M10	'N'
N10	'0'
O10	'-497.0085365'
P10	'0.137313772'
Q10	'1.346780509'
R10	'-'
S10	'-'
T10	'0.01'
U10	'0.19'
V10	'0.02'
W10	'0.19'
X10	=IFERROR(LEFT(A10,FIND(" - ",A10)-1),A10)	=> 'CAL-FRC-002'
Y10	=IF(COUNTIF(RawData!$B$16:$B$36,X10&" - *")+COUNTIF(RawData!$B$42:$B$62,X10&" - *")+COUNTIF(RawData!$B$16:$B$36,X10)+COUNTIF(RawData!$B$42:$B$62,X10)>0,1,0)	=> 0
Z10	8
AB10	=IF($AA10="","",INDEX($B:$B,MATCH($AA10&"*",$A:$A,0)))	=> None
AC10	=IF($AA10="","",INDEX($E:$E,MATCH($AA10&"*",$A:$A,0)))	=> None
AD10	=IF($AA10="","",INDEX($C:$C,MATCH($AA10&"*",$A:$A,0)))	=> None
AE10	=IF($AA10="","",INDEX($J:$J,MATCH($AA10&"*",$A:$A,0)))	=> None
AF10	=IF($AA10="","",INDEX($L:$L,MATCH($AA10&"*",$A:$A,0)))	=> None
AG10	=IF($AA10="","",INDEX($M:$M,MATCH($AA10&"*",$A:$A,0)))	=> None
AH10	{array} =IF($AA10="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA10)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI10	=IF($AA10="","",IF(OR($AG10="-",$AG10=""),"None",IF($AG10=RawData!$F$13,"None",$AG10&" → "&RawData!$F$13)))	=> None
A11	'CAL-FRC-002 - Compressive 100-1,000 N'
B11	'Standard Load Cell'
C11	'1,000 N'
D11	'FRC'
E11	'66855'
F11	'SCS Instruments Laboratory'
G11	'Issraphong Phudonpho'
H11	'Active'
I11	datetime.datetime(2024, 12, 18, 0, 0)
J11	datetime.datetime(2026, 12, 18, 0, 0)
K11	'Compressive 100-1,000 N'
L11	'mV/V'
M11	'kN'
N11	'0'
O11	'0.4970223590871'
P11	'-0.0002564417321'
Q11	'0.0000518361216'
R11	'-'
S11	'-'
T11	'0.01'
U11	'0.19'
V11	'0.02'
W11	'0.19'
X11	=IFERROR(LEFT(A11,FIND(" - ",A11)-1),A11)	=> 'CAL-FRC-002'
Y11	=IF(COUNTIF(RawData!$B$16:$B$36,X11&" - *")+COUNTIF(RawData!$B$42:$B$62,X11&" - *")+COUNTIF(RawData!$B$16:$B$36,X11)+COUNTIF(RawData!$B$42:$B$62,X11)>0,1,0)	=> 0
AB11	=IF($AA11="","",INDEX($B:$B,MATCH($AA11&"*",$A:$A,0)))	=> None
AC11	=IF($AA11="","",INDEX($E:$E,MATCH($AA11&"*",$A:$A,0)))	=> None
AD11	=IF($AA11="","",INDEX($C:$C,MATCH($AA11&"*",$A:$A,0)))	=> None
AE11	=IF($AA11="","",INDEX($J:$J,MATCH($AA11&"*",$A:$A,0)))	=> None
AF11	=IF($AA11="","",INDEX($L:$L,MATCH($AA11&"*",$A:$A,0)))	=> None
AG11	=IF($AA11="","",INDEX($M:$M,MATCH($AA11&"*",$A:$A,0)))	=> None
AH11	{array} =IF($AA11="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA11)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI11	=IF($AA11="","",IF(OR($AG11="-",$AG11=""),"None",IF($AG11=RawData!$F$13,"None",$AG11&" → "&RawData!$F$13)))	=> None
A12	'CAL-FRC-002 - Tensile 100-1,000 N'
B12	'Standard Load Cell'
C12	'1,000 N'
D12	'FRC'
E12	'66855'
F12	'SCS Instruments Laboratory'
G12	'Issraphong Phudonpho'
H12	'Active'
I12	datetime.datetime(2024, 12, 18, 0, 0)
J12	datetime.datetime(2026, 12, 18, 0, 0)
K12	'Tensile 100-1,000 N'
L12	'mV/V'
M12	'kN'
N12	'0'
O12	'-0.4971081082620'
P12	'-0.0002447720461'
Q12	'-0.0000797112528'
R12	'-'
S12	'-'
T12	'0.01'
U12	'0.19'
V12	'0.02'
W12	'0.19'
X12	=IFERROR(LEFT(A12,FIND(" - ",A12)-1),A12)	=> 'CAL-FRC-002'
Y12	=IF(COUNTIF(RawData!$B$16:$B$36,X12&" - *")+COUNTIF(RawData!$B$42:$B$62,X12&" - *")+COUNTIF(RawData!$B$16:$B$36,X12)+COUNTIF(RawData!$B$42:$B$62,X12)>0,1,0)	=> 0
AB12	=IF($AA12="","",INDEX($B:$B,MATCH($AA12&"*",$A:$A,0)))	=> None
AC12	=IF($AA12="","",INDEX($E:$E,MATCH($AA12&"*",$A:$A,0)))	=> None
AD12	=IF($AA12="","",INDEX($C:$C,MATCH($AA12&"*",$A:$A,0)))	=> None
AE12	=IF($AA12="","",INDEX($J:$J,MATCH($AA12&"*",$A:$A,0)))	=> None
AF12	=IF($AA12="","",INDEX($L:$L,MATCH($AA12&"*",$A:$A,0)))	=> None
AG12	=IF($AA12="","",INDEX($M:$M,MATCH($AA12&"*",$A:$A,0)))	=> None
AH12	{array} =IF($AA12="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA12)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI12	=IF($AA12="","",IF(OR($AG12="-",$AG12=""),"None",IF($AG12=RawData!$F$13,"None",$AG12&" → "&RawData!$F$13)))	=> None
A13	'CAL-FRC-003 - Compressive 0.4-2 kN'
B13	'Standard Load Cell'
C13	'20 kN'
D13	'FRC'
E13	'66841'
F13	'SCS Instruments Laboratory'
G13	'Issraphong Phudonpho'
H13	'Active'
I13	datetime.datetime(2024, 12, 16, 0, 0)
J13	datetime.datetime(2026, 12, 16, 0, 0)
K13	'Compressive 0.4-2 kN'
L13	'mV/V'
M13	'kN'
N13	'0'
O13	'9.9905838151980'
P13	'-0.1081307478671'
Q13	'0.3417613375746'
R13	'-'
S13	'-'
T13	'0.01'
U13	'0.13'
V13	'0.02'
W13	'0.13'
X13	=IFERROR(LEFT(A13,FIND(" - ",A13)-1),A13)	=> 'CAL-FRC-003'
Y13	=IF(COUNTIF(RawData!$B$16:$B$36,X13&" - *")+COUNTIF(RawData!$B$42:$B$62,X13&" - *")+COUNTIF(RawData!$B$16:$B$36,X13)+COUNTIF(RawData!$B$42:$B$62,X13)>0,1,0)	=> 1
AB13	=IF($AA13="","",INDEX($B:$B,MATCH($AA13&"*",$A:$A,0)))	=> None
AC13	=IF($AA13="","",INDEX($E:$E,MATCH($AA13&"*",$A:$A,0)))	=> None
AD13	=IF($AA13="","",INDEX($C:$C,MATCH($AA13&"*",$A:$A,0)))	=> None
AE13	=IF($AA13="","",INDEX($J:$J,MATCH($AA13&"*",$A:$A,0)))	=> None
AF13	=IF($AA13="","",INDEX($L:$L,MATCH($AA13&"*",$A:$A,0)))	=> None
AG13	=IF($AA13="","",INDEX($M:$M,MATCH($AA13&"*",$A:$A,0)))	=> None
AH13	{array} =IF($AA13="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA13)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI13	=IF($AA13="","",IF(OR($AG13="-",$AG13=""),"None",IF($AG13=RawData!$F$13,"None",$AG13&" → "&RawData!$F$13)))	=> None
A14	'CAL-FRC-003 - Tensile 0.4-2 kN'
B14	'Standard Load Cell'
C14	'20 kN'
D14	'FRC'
E14	'66841'
F14	'SCS Instruments Laboratory'
G14	'Issraphong Phudonpho'
H14	'Active'
I14	datetime.datetime(2024, 12, 16, 0, 0)
J14	datetime.datetime(2026, 12, 16, 0, 0)
K14	'Tensile 0.4-2 kN'
L14	'mV/V'
M14	'kN'
N14	'0'
O14	'-9.9799897755495'
P14	'0.0224060135970'
Q14	'0.0578407335718'
R14	'-'
S14	'-'
T14	'0.01'
U14	'0.13'
V14	'0.02'
W14	'0.13'
X14	=IFERROR(LEFT(A14,FIND(" - ",A14)-1),A14)	=> 'CAL-FRC-003'
Y14	=IF(COUNTIF(RawData!$B$16:$B$36,X14&" - *")+COUNTIF(RawData!$B$42:$B$62,X14&" - *")+COUNTIF(RawData!$B$16:$B$36,X14)+COUNTIF(RawData!$B$42:$B$62,X14)>0,1,0)	=> 1
AB14	=IF($AA14="","",INDEX($B:$B,MATCH($AA14&"*",$A:$A,0)))	=> None
AC14	=IF($AA14="","",INDEX($E:$E,MATCH($AA14&"*",$A:$A,0)))	=> None
AD14	=IF($AA14="","",INDEX($C:$C,MATCH($AA14&"*",$A:$A,0)))	=> None
AE14	=IF($AA14="","",INDEX($J:$J,MATCH($AA14&"*",$A:$A,0)))	=> None
AF14	=IF($AA14="","",INDEX($L:$L,MATCH($AA14&"*",$A:$A,0)))	=> None
AG14	=IF($AA14="","",INDEX($M:$M,MATCH($AA14&"*",$A:$A,0)))	=> None
AH14	{array} =IF($AA14="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA14)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI14	=IF($AA14="","",IF(OR($AG14="-",$AG14=""),"None",IF($AG14=RawData!$F$13,"None",$AG14&" → "&RawData!$F$13)))	=> None
A15	'CAL-FRC-003 - Compressive 2-20 kN'
B15	'Standard Load Cell'
C15	'20 kN'
D15	'FRC'
E15	'66841'
F15	'SCS Instruments Laboratory'
G15	'Issraphong Phudonpho'
H15	'Active'
I15	datetime.datetime(2024, 12, 16, 0, 0)
J15	datetime.datetime(2026, 12, 16, 0, 0)
K15	'Compressive 2-20 kN'
L15	'mV/V'
M15	'kN'
N15	'0'
O15	'9.9831413318964'
P15	'-0.0016770717245'
Q15	'0.0009699434692'
R15	'-'
S15	'-'
T15	'0.01'
U15	'0.13'
V15	'0.02'
W15	'0.13'
X15	=IFERROR(LEFT(A15,FIND(" - ",A15)-1),A15)	=> 'CAL-FRC-003'
Y15	=IF(COUNTIF(RawData!$B$16:$B$36,X15&" - *")+COUNTIF(RawData!$B$42:$B$62,X15&" - *")+COUNTIF(RawData!$B$16:$B$36,X15)+COUNTIF(RawData!$B$42:$B$62,X15)>0,1,0)	=> 1
AB15	=IF($AA15="","",INDEX($B:$B,MATCH($AA15&"*",$A:$A,0)))	=> None
AC15	=IF($AA15="","",INDEX($E:$E,MATCH($AA15&"*",$A:$A,0)))	=> None
AD15	=IF($AA15="","",INDEX($C:$C,MATCH($AA15&"*",$A:$A,0)))	=> None
AE15	=IF($AA15="","",INDEX($J:$J,MATCH($AA15&"*",$A:$A,0)))	=> None
AF15	=IF($AA15="","",INDEX($L:$L,MATCH($AA15&"*",$A:$A,0)))	=> None
AG15	=IF($AA15="","",INDEX($M:$M,MATCH($AA15&"*",$A:$A,0)))	=> None
AH15	{array} =IF($AA15="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA15)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI15	=IF($AA15="","",IF(OR($AG15="-",$AG15=""),"None",IF($AG15=RawData!$F$13,"None",$AG15&" → "&RawData!$F$13)))	=> None
A16	'CAL-FRC-003 - Tensile 2-20 kN'
B16	'Standard Load Cell'
C16	'20 kN'
D16	'FRC'
E16	'66841'
F16	'SCS Instruments Laboratory'
G16	'Issraphong Phudonpho'
H16	'Active'
I16	datetime.datetime(2024, 12, 16, 0, 0)
J16	datetime.datetime(2026, 12, 16, 0, 0)
K16	'Tensile 2-20 kN'
L16	'mV/V'
M16	'kN'
N16	'0'
O16	'-9.9843932910607'
P16	'-0.0016699665217'
Q16	'-0.0013097191970'
R16	'-'
S16	'-'
T16	'0.01'
U16	'0.13'
V16	'0.02'
W16	'0.13'
X16	=IFERROR(LEFT(A16,FIND(" - ",A16)-1),A16)	=> 'CAL-FRC-003'
Y16	=IF(COUNTIF(RawData!$B$16:$B$36,X16&" - *")+COUNTIF(RawData!$B$42:$B$62,X16&" - *")+COUNTIF(RawData!$B$16:$B$36,X16)+COUNTIF(RawData!$B$42:$B$62,X16)>0,1,0)	=> 1
AB16	=IF($AA16="","",INDEX($B:$B,MATCH($AA16&"*",$A:$A,0)))	=> None
AC16	=IF($AA16="","",INDEX($E:$E,MATCH($AA16&"*",$A:$A,0)))	=> None
AD16	=IF($AA16="","",INDEX($C:$C,MATCH($AA16&"*",$A:$A,0)))	=> None
AE16	=IF($AA16="","",INDEX($J:$J,MATCH($AA16&"*",$A:$A,0)))	=> None
AF16	=IF($AA16="","",INDEX($L:$L,MATCH($AA16&"*",$A:$A,0)))	=> None
AG16	=IF($AA16="","",INDEX($M:$M,MATCH($AA16&"*",$A:$A,0)))	=> None
AH16	{array} =IF($AA16="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA16)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI16	=IF($AA16="","",IF(OR($AG16="-",$AG16=""),"None",IF($AG16=RawData!$F$13,"None",$AG16&" → "&RawData!$F$13)))	=> None
A17	'CAL-FRC-004 - Compressive 10-100 kN'
B17	'Standard Load Cell'
C17	'250 kN'
D17	'FRC'
E17	'66782'
F17	'SCS Instruments Laboratory'
G17	'Issraphong Phudonpho'
H17	'Active'
I17	datetime.datetime(2024, 12, 16, 0, 0)
J17	datetime.datetime(2026, 12, 16, 0, 0)
K17	'Compressive 10-100 kN'
L17	'mV/V'
M17	'kN'
N17	'0'
O17	'125.0186526736500'
P17	'0.0229839330505'
Q17	'-0.0346514574026'
R17	'-'
S17	'-'
T17	'0.01'
U17	'0.11'
V17	'0.02'
W17	'0.11'
X17	=IFERROR(LEFT(A17,FIND(" - ",A17)-1),A17)	=> 'CAL-FRC-004'
Y17	=IF(COUNTIF(RawData!$B$16:$B$36,X17&" - *")+COUNTIF(RawData!$B$42:$B$62,X17&" - *")+COUNTIF(RawData!$B$16:$B$36,X17)+COUNTIF(RawData!$B$42:$B$62,X17)>0,1,0)	=> 1
AB17	=IF($AA17="","",INDEX($B:$B,MATCH($AA17&"*",$A:$A,0)))	=> None
AC17	=IF($AA17="","",INDEX($E:$E,MATCH($AA17&"*",$A:$A,0)))	=> None
AD17	=IF($AA17="","",INDEX($C:$C,MATCH($AA17&"*",$A:$A,0)))	=> None
AE17	=IF($AA17="","",INDEX($J:$J,MATCH($AA17&"*",$A:$A,0)))	=> None
AF17	=IF($AA17="","",INDEX($L:$L,MATCH($AA17&"*",$A:$A,0)))	=> None
AG17	=IF($AA17="","",INDEX($M:$M,MATCH($AA17&"*",$A:$A,0)))	=> None
AH17	{array} =IF($AA17="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA17)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI17	=IF($AA17="","",IF(OR($AG17="-",$AG17=""),"None",IF($AG17=RawData!$F$13,"None",$AG17&" → "&RawData!$F$13)))	=> None
A18	'CAL-FRC-004 - Tensile 10-100 kN'
B18	'Standard Load Cell'
C18	'250 kN'
D18	'FRC'
E18	'66782'
F18	'SCS Instruments Laboratory'
G18	'Issraphong Phudonpho'
H18	'Active'
I18	datetime.datetime(2024, 12, 16, 0, 0)
J18	datetime.datetime(2026, 12, 16, 0, 0)
K18	'Tensile 10-100 kN'
L18	'mV/V'
M18	'kN'
N18	'0'
O18	'-125.0150737594200'
P18	'-0.0013649195817'
Q18	'0.0138082758396'
R18	'-'
S18	'-'
T18	'0.01'
U18	'0.11'
V18	'0.02'
W18	'0.11'
X18	=IFERROR(LEFT(A18,FIND(" - ",A18)-1),A18)	=> 'CAL-FRC-004'
Y18	=IF(COUNTIF(RawData!$B$16:$B$36,X18&" - *")+COUNTIF(RawData!$B$42:$B$62,X18&" - *")+COUNTIF(RawData!$B$16:$B$36,X18)+COUNTIF(RawData!$B$42:$B$62,X18)>0,1,0)	=> 1
AB18	=IF($AA18="","",INDEX($B:$B,MATCH($AA18&"*",$A:$A,0)))	=> None
AC18	=IF($AA18="","",INDEX($E:$E,MATCH($AA18&"*",$A:$A,0)))	=> None
AD18	=IF($AA18="","",INDEX($C:$C,MATCH($AA18&"*",$A:$A,0)))	=> None
AE18	=IF($AA18="","",INDEX($J:$J,MATCH($AA18&"*",$A:$A,0)))	=> None
AF18	=IF($AA18="","",INDEX($L:$L,MATCH($AA18&"*",$A:$A,0)))	=> None
AG18	=IF($AA18="","",INDEX($M:$M,MATCH($AA18&"*",$A:$A,0)))	=> None
AH18	{array} =IF($AA18="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA18)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI18	=IF($AA18="","",IF(OR($AG18="-",$AG18=""),"None",IF($AG18=RawData!$F$13,"None",$AG18&" → "&RawData!$F$13)))	=> None
A19	'CAL-FRC-004 - Compressive 100-250 kN'
B19	'Standard Load Cell'
C19	'250 kN'
D19	'FRC'
E19	'66782'
F19	'SCS Instruments Laboratory'
G19	'Issraphong Phudonpho'
H19	'Active'
I19	datetime.datetime(2024, 12, 16, 0, 0)
J19	datetime.datetime(2026, 12, 16, 0, 0)
K19	'Compressive 100-250 kN'
L19	'mV/V'
M19	'kN'
N19	'0'
O19	'125.0202039778200'
P19	'-0.0232515675814'
Q19	'0.0054307536298'
R19	'-'
S19	'-'
T19	'0.01'
U19	'0.11'
V19	'0.02'
W19	'0.11'
X19	=IFERROR(LEFT(A19,FIND(" - ",A19)-1),A19)	=> 'CAL-FRC-004'
Y19	=IF(COUNTIF(RawData!$B$16:$B$36,X19&" - *")+COUNTIF(RawData!$B$42:$B$62,X19&" - *")+COUNTIF(RawData!$B$16:$B$36,X19)+COUNTIF(RawData!$B$42:$B$62,X19)>0,1,0)	=> 1
AB19	=IF($AA19="","",INDEX($B:$B,MATCH($AA19&"*",$A:$A,0)))	=> None
AC19	=IF($AA19="","",INDEX($E:$E,MATCH($AA19&"*",$A:$A,0)))	=> None
AD19	=IF($AA19="","",INDEX($C:$C,MATCH($AA19&"*",$A:$A,0)))	=> None
AE19	=IF($AA19="","",INDEX($J:$J,MATCH($AA19&"*",$A:$A,0)))	=> None
AF19	=IF($AA19="","",INDEX($L:$L,MATCH($AA19&"*",$A:$A,0)))	=> None
AG19	=IF($AA19="","",INDEX($M:$M,MATCH($AA19&"*",$A:$A,0)))	=> None
AH19	{array} =IF($AA19="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA19)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI19	=IF($AA19="","",IF(OR($AG19="-",$AG19=""),"None",IF($AG19=RawData!$F$13,"None",$AG19&" → "&RawData!$F$13)))	=> None
A20	'CAL-FRC-004 - Tensile 100-250 kN'
B20	'Standard Load Cell'
C20	'250 kN'
D20	'FRC'
E20	'66782'
F20	'SCS Instruments Laboratory'
G20	'Issraphong Phudonpho'
H20	'Active'
I20	datetime.datetime(2024, 12, 16, 0, 0)
J20	datetime.datetime(2026, 12, 16, 0, 0)
K20	'Tensile 100-250 kN'
L20	'mV/V'
M20	'kN'
N20	'0'
O20	'-125.0129429540200'
P20	'-0.0398784033325'
Q20	'-0.0143843296418'
R20	'-'
S20	'-'
T20	'0.01'
U20	'0.11'
V20	'0.02'
W20	'0.11'
X20	=IFERROR(LEFT(A20,FIND(" - ",A20)-1),A20)	=> 'CAL-FRC-004'
Y20	=IF(COUNTIF(RawData!$B$16:$B$36,X20&" - *")+COUNTIF(RawData!$B$42:$B$62,X20&" - *")+COUNTIF(RawData!$B$16:$B$36,X20)+COUNTIF(RawData!$B$42:$B$62,X20)>0,1,0)	=> 1
AB20	=IF($AA20="","",INDEX($B:$B,MATCH($AA20&"*",$A:$A,0)))	=> None
AC20	=IF($AA20="","",INDEX($E:$E,MATCH($AA20&"*",$A:$A,0)))	=> None
AD20	=IF($AA20="","",INDEX($C:$C,MATCH($AA20&"*",$A:$A,0)))	=> None
AE20	=IF($AA20="","",INDEX($J:$J,MATCH($AA20&"*",$A:$A,0)))	=> None
AF20	=IF($AA20="","",INDEX($L:$L,MATCH($AA20&"*",$A:$A,0)))	=> None
AG20	=IF($AA20="","",INDEX($M:$M,MATCH($AA20&"*",$A:$A,0)))	=> None
AH20	{array} =IF($AA20="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA20)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI20	=IF($AA20="","",IF(OR($AG20="-",$AG20=""),"None",IF($AG20=RawData!$F$13,"None",$AG20&" → "&RawData!$F$13)))	=> None
A21	'CAL-TMP-001'
B21	'Thermo-Hygrometer'
C21	'-20 to 70 ℃'
D21	'TMP'
E21	'SMART1704050462A'
F21	'SCS Intruments Laboratory'
G21	'Issraphong Phudonpho'
H21	'Active'
I21	datetime.datetime(2025, 12, 4, 0, 0)
J21	datetime.datetime(2026, 12, 4, 0, 0)
K21	'-'
L21	'-'
M21	'-'
N21	'-'
O21	'-'
P21	'-'
Q21	'-'
R21	'-'
S21	'-'
T21	'-'
U21	'-'
V21	'-'
W21	'-'
X21	=IFERROR(LEFT(A21,FIND(" - ",A21)-1),A21)	=> 'CAL-TMP-001'
Y21	=IF(COUNTIF(RawData!$B$16:$B$36,X21&" - *")+COUNTIF(RawData!$B$42:$B$62,X21&" - *")+COUNTIF(RawData!$B$16:$B$36,X21)+COUNTIF(RawData!$B$42:$B$62,X21)>0,1,0)	=> 0
AB21	=IF($AA21="","",INDEX($B:$B,MATCH($AA21&"*",$A:$A,0)))	=> None
AC21	=IF($AA21="","",INDEX($E:$E,MATCH($AA21&"*",$A:$A,0)))	=> None
AD21	=IF($AA21="","",INDEX($C:$C,MATCH($AA21&"*",$A:$A,0)))	=> None
AE21	=IF($AA21="","",INDEX($J:$J,MATCH($AA21&"*",$A:$A,0)))	=> None
AF21	=IF($AA21="","",INDEX($L:$L,MATCH($AA21&"*",$A:$A,0)))	=> None
AG21	=IF($AA21="","",INDEX($M:$M,MATCH($AA21&"*",$A:$A,0)))	=> None
AH21	{array} =IF($AA21="","",_xlfn.TEXTJOIN("; ",TRUE,IF(($X$2:$X$21=$AA21)*($K$2:$K$21<>"-"),$K$2:$K$21&": y="&TEXT(VALUE($N$2:$N$21),"0.000E+00")&" + "&TEXT(VALUE($O$2:$O$21),"0.000E+00")&"x"&IF(ISERROR(VALUE($P$2:$P$21)),""," + "&TEXT(VALUE($P$2:$P$21),"0.000E+00")&"x^2")&IF(ISERROR(VALUE($Q$2:$Q$21)),""," + "&TEXT(VALUE($Q$2:$Q$21),"0.000E+00")&"x^3"),"")))	=> None
AI21	=IF($AA21="","",IF(OR($AG21="-",$AG21=""),"None",IF($AG21=RawData!$F$13,"None",$AG21&" → "&RawData!$F$13)))	=> None
```
