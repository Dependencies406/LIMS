"""Generate Excel Master/Force_Record_Template.xlsx per docs/FORCE_V2_BUILD_PROMPT.md.

Pure openpyxl, no VBA, no Excel Table, no XLOOKUP. Run with:
    python scripts/build_force_record.py
"""
import datetime as dt
import re

from openpyxl import Workbook
from openpyxl.chart import LineChart, Reference
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.utils.datetime import from_excel
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation

OUT_PATH = "Excel Master/Force_Record_Template.xlsx"

BOLD = Font(bold=True)
TITLE_FONT = Font(bold=True, size=13)
HEADER_FILL = PatternFill("solid", fgColor="DDEBF7")
NOTE_FONT = Font(italic=True, size=9, color="808080")
THIN = Side(style="thin", color="BFBFBF")
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)

N_RAW_ROWS = 200
RAW_HEADER_LAST = 12
RAW_TABLE_HEADER_ROW = 14
RAW_DATA_START = 15
RAW_DATA_END = RAW_DATA_START + N_RAW_ROWS - 1

N_ERR_ROWS = 60
ERR_HEADER_ROW = 1
ERR_DATA_START = 2
ERR_DATA_END = ERR_DATA_START + N_ERR_ROWS - 1

wb = Workbook()
wb.remove(wb.active)


def defname(nm, sheet, ref):
    wb.defined_names[nm] = DefinedName(nm, attr_text=f"'{sheet}'!{ref}")


def setc(ws, row, col, value, *, bold=False, italic=False, fmt=None, fill=None,
         align=None, border=False, size=None):
    c = ws.cell(row=row, column=col, value=value)
    if bold or size:
        c.font = Font(bold=bold, size=size or 11)
    if italic:
        c.font = NOTE_FONT
    if fmt:
        c.number_format = fmt
    if fill:
        c.fill = fill
    if align:
        c.alignment = Alignment(horizontal=align, wrap_text=True, vertical="top")
    if border:
        c.border = BOX
    return c


# ============================================================ Equipment ====
ws = wb.create_sheet("Equipment")
setc(ws, 1, 1, "Equipment", bold=True, size=13)
eq_rows = [
    ("Name", "UUCName", "Universal Testing Machine"),
    ("Manufacturer", "UUCMan", "Zwick/Roell"),
    ("Model", "UUCModel", "Z010"),
    ("Serial Number", "UUCSN", "DO727075/2016"),
    ("Accessories", "UUCAccessories", ""),
    ("Location", "UUCLocation", "QC Saraburi Factory 3"),
    ("Customer", "UUCCustomer", "Sika (Thailand) Limited"),
    ("Customer Address", "UUCCustomerAddress", ""),
    ("Unit", "UUCUnit", "N"),
    ("Resolution", "UUCRes", 0.1),
    ("F_N (max of calibrated range)", "F_N", 8000),
    ("Target Class", "TargetClass", 0.5),
]
r = 3
for label, nm, val in eq_rows:
    setc(ws, r, 1, label, bold=True)
    setc(ws, r, 2, val)
    defname(nm, "Equipment", f"$B${r}")
    r += 1
ws.column_dimensions["A"].width = 30
ws.column_dimensions["B"].width = 30

# =========================================================== Setup (paste) ==
ws = wb.create_sheet("Setup (paste)")
setup_labels = {
    1: "Job Information", 2: "Job ID", 3: "Title", 4: "Status", 5: "Staff",
    6: "Contact", 7: "Received", 8: "Appointment", 9: "Completed",
    11: "Customer Information", 12: "Company / Organization", 13: "Customer Code",
    14: "Address", 15: "Contact Person", 16: "Phone", 17: "Email",
    19: "Equipment", 20: "Name", 21: "Manufacturer", 22: "Model",
    23: "Serial Number", 24: "Calibration Point", 25: "Calibration Date",
    26: "Resolution", 27: "Unit", 28: "Calibration Methods", 29: "Accessories",
    30: "Location", 31: "Remark", 32: "Certificate Number",
}
for row, label in setup_labels.items():
    is_title = row in (1, 11, 19)
    setc(ws, row, 1, label, bold=is_title)
ws.column_dimensions["A"].width = 22
ws.column_dimensions["B"].width = 20
setc(ws, 1, 4, "Paste Check", bold=True)
ws["E1"] = (
    '=IF(B2="","Job ID missing",'
    'IF(NOT(ISNUMBER(B25)),"Calibration Date not a date",'
    'IF(NOT(ISNUMBER(B26)),"Resolution not numeric",'
    'IF(B26<=0,"Resolution not > 0",'
    'IF(COUNTIF(UnitList,B27)=0,"Unit not in Config","OK")))))'
)
setc(ws, 2, 4, "(checks the SHAPE of the paste, not the labels — B2 non-empty, "
     "B25 a date, B26 numeric>0, B27 a known unit)", italic=True)
ws.column_dimensions["D"].width = 14
ws.column_dimensions["E"].width = 40

# ================================================================ Events ====
ws = wb.create_sheet("Events")
ev_headers = ["Event ID", "Calibration Date", "Job ID", "Certificate No.",
              "Recorded By", "Recorded Date", "Verified By", "Verified Date",
              "Status", "Rev Of", "Reason"]
for i, h in enumerate(ev_headers, start=1):
    setc(ws, 1, i, h, bold=True, fill=HEADER_FILL, border=True)
ev_row = [
    "2026", dt.date(2026, 9, 10), "SCS-CAL-26039", "SCS-UTM-26083",
    "Demo Recorder", dt.date(2026, 9, 10), "Demo Verifier", dt.date(2026, 9, 11),
    "Closed", "", "",
]
for i, v in enumerate(ev_row, start=1):
    c = setc(ws, 2, i, v)
    if isinstance(v, dt.date):
        c.number_format = "yyyy-mm-dd"
for col, w in zip("ABCDEFGHIJK", [10, 16, 16, 16, 14, 14, 14, 14, 10, 10, 24]):
    ws.column_dimensions[col].width = w
setc(ws, 4, 1, "Recorder/Verifier names and dates are placeholders — not given "
     "in the build prompt. See build report.", italic=True)

# ================================================================ Std Info ==
ws = wb.create_sheet("Std Info")
LCDB_ROWS = [
    (1, "CAL-FRC-001 (50 N, Compressive 1-10 N )", "Force Transducer", "1-50 N", 45637.0, 46367.0, "NIMT", "CAL-FRC-001", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66925.0, 0.047, 0.00577, 0.05427, 0.00816, 1e-05, 25.001904548237, -0.039616880251316, 0.075709296790966, "mV/V", "N"),
    (2, "CAL-FRC-001 (50 N, Tensile 1-10 N)", "Force Transducer", "1-50 N", 45637.0, 46367.0, "NIMT", "CAL-FRC-001", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66925.0, 0.037, 0.00577, 0.04272, 0.00816, 1e-05, -24.991175048892, 0.045416541650419, 0.061727077418498, "mV/V", "N"),
    (3, "CAL-FRC-001 (50 N, Compressive 10-50 N)", "Force Transducer", "1-50 N", 45637.0, 46367.0, "NIMT", "CAL-FRC-001", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66925.0, 0.0135, 0.00577, 0.01559, 0.00816, 1e-05, 24.998721887145, -0.000816844470529, 0.000655854655343, "mV/V", "N"),
    (4, "CAL-FRC-001 (50 N, Tensile 10-50 N)", "Force Transducer", "1-50 N", 45637.0, 46367.0, "NIMT", "CAL-FRC-001", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66925.0, 0.009, 0.00577, 0.01039, 0.00816, 1e-05, -24.99959515759, 0.000861962752927, -0.000480301553663, "mV/V", "N"),
    (5, "CAL-FRC-002 (1000 N, Compressive 20-100 N)", "Force Transducer", "20-1,000 N", 45644.0, 46374.0, "NIMT", "CAL-FRC-002", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66855.0, 0.02, 0.00577, 0.02309, 0.00816, 1e-05, 497.0657650435, 0.40278738409125, -4.6528902467264, "mV/V", "N"),
    (6, "CAL-FRC-002 (1000 N, Tensile 20-100 N)", "Force Transducer", "20-1,000 N", 45644.0, 46374.0, "NIMT", "CAL-FRC-002", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66855.0, 0.0495, 0.00577, 0.05716, 0.00816, 1e-05, -497.0085364853, 0.13731377176832, 1.3467805094257, "mV/V", "N"),
    (7, "CAL-FRC-002 (1 kN, Compressive 0.1-1 kN )", "Force Transducer", "20-1,000 N", 45644.0, 46374.0, "NIMT", "CAL-FRC-002", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66855.0, 0.07, 0.00577, 0.08083, 0.00816, 1e-05, 0.49702235908712, -0.000256441732112, 5.1836121592e-05, "mV/V", "kN"),  # C fixed 0.00051->0.00816
    (8, "CAL-FRC-002 (1 kN, Tensile 0.1-1 kN )", "Force Transducer", "20-1,000 N", 45644.0, 46374.0, "NIMT", "CAL-FRC-002", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66855.0, 0.07, 0.00577, 0.08083, 0.00816, 1e-05, -0.49710810826204, -0.000244772046145, -7.9711252758e-05, "mV/V", "kN"),
    (9, "CAL-FRC-003 (20 kN, Compressive 0.4-2 kN)", "Force Transducer", "0.4-2 kN", 45642.0, 46372.0, "NIMT", "CAL-FRC-003", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66841.0, 0.0435, 0.00577, 0.05023, 0.00816, 1e-05, 9.990583815198, -0.10813074786707, 0.34176133757455, "mV/V", "kN"),
    (10, "CAL-FRC-003 (20 kN, Tensile 0.4-2 kN)", "Force Transducer", "0.4-2 kN", 45642.0, 46372.0, "NIMT", "CAL-FRC-003", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66841.0, 0.0235, 0.00577, 0.02714, 0.00816, 1e-05, -9.9799897755495, 0.022406013596979, 0.057840733571845, "mV/V", "kN"),
    (11, "CAL-FRC-003 (20 kN, Compressive 2-20 kN)", "Force Transducer", "0.4-2 kN", 45642.0, 46372.0, "NIMT", "CAL-FRC-003", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66841.0, 0.016, 0.00577, 0.01848, 0.00816, 1e-05, 9.9831413318964, -0.001677071724521, 0.000969943469159, "mV/V", "kN"),
    (12, "CAL-FRC-003 (20 kN, Tensile 2-20 kN)", "Force Transducer", "0.4-2 kN", 45642.0, 46372.0, "NIMT", "CAL-FRC-003", "Gassmann Testing and Metrology (GTM) / KTN-Z/D", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66841.0, 0.0115, 0.00577, 0.01328, 0.00816, 1e-05, -9.9843932910607, -0.001669966521687, -0.001309719196996, "mV/V", "kN"),
    (13, "CAL-FRC-004 (250 kN, Compressive 10-100 kN)", "Force Transducer", "10-247 kN", 45639.0, 46369.0, "NIMT", "CAL-FRC-004", "Gassmann Testing and Metrology (GTM) / KTN-P", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66782.0, 0.011, 0.00577, 0.0127, 0.00816, 1e-05, 125.01865267365, 0.022983933050462, -0.034651457402553, "mV/V", "kN"),
    (14, "CAL-FRC-004 (250 kN, Tensile 10-100 kN)", "Force Transducer", "10-247 kN", 45639.0, 46369.0, "NIMT", "CAL-FRC-004", "Gassmann Testing and Metrology (GTM) / KTN-P", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66782.0, 0.006, 0.00577, 0.00693, 0.00816, 1e-05, -125.01507375942, -0.001364919581744, 0.013808275839619, "mV/V", "kN"),
    (15, "CAL-FRC-004 (250 kN, Compressive 100-250 kN)", "Force Transducer", "10-247 kN", 45639.0, 46369.0, "NIMT", "CAL-FRC-004", "Gassmann Testing and Metrology (GTM) / KTN-P", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66782.0, 0.0315, 0.00577, 0.03637, 0.00816, 1e-05, 125.02020397782, -0.023251567581379, 0.00543075362982, "mV/V", "kN"),
    (16, "CAL-FRC-004 (250 kN, Tensile 100-250 kN)", "Force Transducer", "10-247 kN", 45639.0, 46369.0, "NIMT", "CAL-FRC-004", "Gassmann Testing and Metrology (GTM) / KTN-P", "Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)", 66782.0, 0.012, 0.00577, 0.01386, 0.00816, 1e-05, -125.01294295402, -0.039878403332462, -0.014384329641803, "mV/V", "kN"),
]
NAME_RANGE_RE = re.compile(
    r"\(([^,]+),\s*(Compressive|Tensile)\s+([\d.]+)-([\d.]+)\s*(kN|N)\s*\)"
)


def parse_direction_range(code):
    m = NAME_RANGE_RE.search(code)
    direction, rmin, rmax, unit = m.group(2), float(m.group(3)), float(m.group(4)), m.group(5)
    mult = 1000.0 if unit == "kN" else 1.0
    return direction, rmin * mult, rmax * mult


STDINFO_HEADERS = ["Code", "Name", "Direction", "RangeMin", "RangeMax", "Unit_In",
                   "Unit_Out", "Manufacturer", "Model", "SerialNo", "Accessories",
                   "CalDate", "DueDate", "CertNo", "Traceability", "Resolution",
                   "u_cal", "uA", "uB", "uC", "Deg1", "Deg2", "Deg3"]
setc(ws, 1, 1, "Exported:", bold=True)
setc(ws, 1, 2, dt.date(2026, 9, 16), fmt="yyyy-mm-dd")
for i, h in enumerate(STDINFO_HEADERS, start=1):
    setc(ws, 2, i, h, bold=True, fill=HEADER_FILL, border=True)
STDINFO_FIRST = 3
STDINFO_LAST = STDINFO_FIRST + len(LCDB_ROWS) - 1
for i, row in enumerate(LCDB_ROWS):
    (_no, code, name_, _range_text, caldate, duedate, trace, _eqcode, manmodel,
     accessories, serialno, u_cal, uA, uB, uC, resolution, deg1, deg2, deg3,
     unit_in, unit_out) = row
    direction, rmin, rmax = parse_direction_range(code)
    manufacturer, model = manmodel.split(" / ", 1)
    r = STDINFO_FIRST + i
    values = [code, name_, direction, rmin, rmax, unit_in, unit_out, manufacturer,
              model, serialno, accessories, from_excel(caldate), from_excel(duedate),
              "", trace, resolution, u_cal, uA, uB, uC, deg1, deg2, deg3]
    for col, v in enumerate(values, start=1):
        c = setc(ws, r, col, v, border=True)
        if col in (12, 13):
            c.number_format = "yyyy-mm-dd"
        if col in (4, 5, 16, 17, 18, 19, 20, 21, 22, 23):
            c.number_format = "0.######"
for col, w in zip(range(1, 24), [42, 16, 12, 10, 10, 8, 8, 32, 10, 10, 46, 11, 11,
                                  10, 12, 10, 8, 8, 8, 8, 14, 14, 14]):
    ws.column_dimensions[get_column_letter(col)].width = w
defname("StdCodeList", "Std Info", f"$A${STDINFO_FIRST}:$A${STDINFO_LAST}")
setc(ws, 2, 25, "Source: Excel Master\\Master-Force.xlsb, sheet LCDB (read-only). "
     "CAL-THM-001 (thermohygrometer) excluded — not a force transducer. Row 7's "
     "C(%) corrected from a typo'd 0.00051 to 0.00816 per the build prompt.",
     italic=True)

# ================================================================= Config ===
ws = wb.create_sheet("Config")
row = 1
setc(ws, row, 1, "ClassLimits — ISO 7500-1:2018 Table 2", bold=True)
row += 1
cl_hdr = row
for i, h in enumerate(["Class", "q", "b", "v", "f0", "a"], start=1):
    setc(ws, row, i, h, bold=True, fill=HEADER_FILL, border=True)
row += 1
CLASS_LIMITS = [(0.5, 0.5, 0.5, 0.75, 0.05, 0.25), (1, 1, 1, 1.5, 0.1, 0.5),
                (2, 2, 2, 3, 0.2, 1), (3, 3, 3, 4.5, 0.3, 1.5)]
cl_first = row
for cls, q, b, v, f0, a in CLASS_LIMITS:
    for i, val in enumerate([cls, q, b, v, f0, a], start=1):
        setc(ws, row, i, val, border=True)
    row += 1
cl_last = row - 1
defname("ClassLimits_Class", "Config", f"$A${cl_first}:$A${cl_last}")
defname("ClassLimits_q", "Config", f"$B${cl_first}:$B${cl_last}")
defname("ClassLimits_b", "Config", f"$C${cl_first}:$C${cl_last}")
defname("ClassLimits_v", "Config", f"$D${cl_first}:$D${cl_last}")
defname("ClassLimits_f0", "Config", f"$E${cl_first}:$E${cl_last}")
defname("ClassLimits_a", "Config", f"$F${cl_first}:$F${cl_last}")
CL_CLASS_ROW = {0.5: cl_first, 1: cl_first + 1, 2: cl_first + 2, 3: cl_first + 3}
row += 1

setc(ws, row, 1, "LowerLimit — multiplier r x class (ISO 6.4.5)", bold=True)
row += 1
for i, h in enumerate(["Class", "Multiplier"], start=1):
    setc(ws, row, i, h, bold=True, fill=HEADER_FILL, border=True)
row += 1
ll_first = row
for cls, mult in [(0.5, 400), (1, 200), (2, 100), (3, 67)]:
    setc(ws, row, 1, cls, border=True)
    setc(ws, row, 2, mult, border=True)
    row += 1
ll_last = row - 1
defname("LowerLimit_Class", "Config", f"$A${ll_first}:$A${ll_last}")
defname("LowerLimit_Mult", "Config", f"$B${ll_first}:$B${ll_last}")
row += 1

setc(ws, row, 1, "CMC — Direction x ForceMax(N) x CMC%", bold=True)
row += 1
for i, h in enumerate(["Direction", "ForceMax(N)", "CMC%", "Key"], start=1):
    setc(ws, row, i, h, bold=True, fill=HEADER_FILL, border=True)
row += 1
cmc_first = row
CMC_ROWS = [("Compressive", 100, 0.26), ("Compressive", 2000, 0.59),
            ("Compressive", 247000, 0.29), ("Tensile", 100, 0.26),
            ("Tensile", 2000, 0.21), ("Tensile", 247000, 0.26)]
for direction, fmax, pct in CMC_ROWS:
    setc(ws, row, 1, direction, border=True)
    setc(ws, row, 2, fmax, border=True)
    setc(ws, row, 3, pct, border=True)
    setc(ws, row, 4, f"{direction}|{fmax}", border=True)
    row += 1
cmc_last = row - 1
defname("CMC_Pct", "Config", f"$C${cmc_first}:$C${cmc_last}")
defname("CMC_Key", "Config", f"$D${cmc_first}:$D${cmc_last}")
row += 1

setc(ws, row, 1, "UnitConv — From x To x Factor", bold=True)
row += 1
for i, h in enumerate(["From", "To", "Factor", "Key"], start=1):
    setc(ws, row, i, h, bold=True, fill=HEADER_FILL, border=True)
row += 1
uc_first = row
UNIT_CONV = [("N", "N", 1), ("kN", "kN", 1), ("kN", "N", 1000), ("N", "kN", 0.001)]
for f, t, factor in UNIT_CONV:
    setc(ws, row, 1, f, border=True)
    setc(ws, row, 2, t, border=True)
    setc(ws, row, 3, factor, border=True)
    setc(ws, row, 4, f"{f}|{t}", border=True)
    row += 1
uc_last = row - 1
defname("UnitConv_Factor", "Config", f"$C${uc_first}:$C${uc_last}")
defname("UnitConv_Key", "Config", f"$D${uc_first}:$D${uc_last}")
defname("UnitList", "Config", f"$A${uc_first}:$A${uc_last}")
row += 1

setc(ws, row, 1, "Coverage", bold=True)
row += 1
setc(ws, row, 1, "Confidence level")
setc(ws, row, 2, 0.9545)
defname("CoverageLevel", "Config", f"$B${row}")
row += 1
setc(ws, row, 1, "Alpha")
setc(ws, row, 2, 0.0455)
defname("Alpha", "Config", f"$B${row}")
row += 1
setc(ws, row, 1, "20-100% F_N coverage rule (ISO §7)", italic=True)

ws.column_dimensions["A"].width = 26
for col in "BCDEF":
    ws.column_dimensions[col].width = 13

# =========================================================== helper: sheets =

def add_check_valid_col(ws_, col_letter, values, first, last):
    dv = DataValidation(type="list", formula1=f'"{",".join(values)}"', allow_blank=True)
    ws_.add_data_validation(dv)
    dv.add(f"{col_letter}{first}:{col_letter}{last}")


def build_raw_sheet(name, event_id_literal):
    ws_ = wb.create_sheet(name)
    setc(ws_, 1, 1, "Event ID", bold=True)
    setc(ws_, 1, 2, event_id_literal)
    setc(ws_, 1, 4, "Job ID", bold=True)
    ws_["E1"] = '=IFERROR(INDEX(Events!$C:$C,MATCH($B$1,Events!$A:$A,0)),"")'
    setc(ws_, 2, 1, "Certificate No.", bold=True)
    ws_["B2"] = '=IFERROR(INDEX(Events!$D:$D,MATCH($B$1,Events!$A:$A,0)),"")'
    setc(ws_, 2, 4, "Calibration Date", bold=True)
    ws_["E2"] = '=IFERROR(INDEX(Events!$B:$B,MATCH($B$1,Events!$A:$A,0)),"")'
    ws_["E2"].number_format = "yyyy-mm-dd"
    setc(ws_, 3, 1, "Equipment", bold=True)
    ws_["B3"] = "=UUCName"
    setc(ws_, 4, 1, "Manufacturer", bold=True)
    ws_["B4"] = "=UUCMan"
    setc(ws_, 4, 4, "Model", bold=True)
    ws_["E4"] = "=UUCModel"
    setc(ws_, 5, 1, "Serial No.", bold=True)
    ws_["B5"] = "=UUCSN"
    setc(ws_, 5, 4, "Unit", bold=True)
    ws_["E5"] = "=UUCUnit"
    setc(ws_, 6, 1, "Resolution", bold=True)
    ws_["B6"] = "=UUCRes"
    setc(ws_, 6, 4, "F_N", bold=True)
    ws_["E6"] = "=F_N"
    setc(ws_, 7, 1, "Target Class", bold=True)
    ws_["B7"] = "=TargetClass"
    setc(ws_, 7, 4, "Lower Limit (N)", bold=True)
    ws_["E7"] = "=UUCRes*INDEX(LowerLimit_Mult,MATCH(TargetClass,LowerLimit_Class,0))"
    setc(ws_, 8, 1, "Decimal Places", bold=True)
    ws_["B8"] = "=SUMPRODUCT(--(ROUND(--$B$6,{0,1,2,3,4,5,6,7,8,9,10})<>--$B$6))"
    setc(ws_, 9, 1, "Recorded By", bold=True)
    ws_["B9"] = '=IFERROR(INDEX(Events!$E:$E,MATCH($B$1,Events!$A:$A,0)),"")'
    setc(ws_, 9, 4, "Recorded Date", bold=True)
    ws_["E9"] = '=IFERROR(INDEX(Events!$F:$F,MATCH($B$1,Events!$A:$A,0)),"")'
    ws_["E9"].number_format = "yyyy-mm-dd"
    setc(ws_, 10, 1, "Verified By", bold=True)
    ws_["B10"] = '=IFERROR(INDEX(Events!$G:$G,MATCH($B$1,Events!$A:$A,0)),"")'
    setc(ws_, 10, 4, "Verified Date", bold=True)
    ws_["E10"] = '=IFERROR(INDEX(Events!$H:$H,MATCH($B$1,Events!$A:$A,0)),"")'
    ws_["E10"].number_format = "yyyy-mm-dd"
    setc(ws_, 12, 1,
         "ISO 7500-1 §6.4.5 — zero the machine before each series and read the "
         "residual indication about 30 s after the force has been fully removed "
         "(Run = Z1/Z2/Z3, one per series).", italic=True)
    ws_.merge_cells("A12:M12")

    headers = ["Direction", "Point", "Nominal", "Run", "StdCode", "UUC_Reading",
               "Std_Signal", "Std_Force", "Temp", "RH", "Note", "Check", "Check Std",
               "MatchKey"]
    for i, h in enumerate(headers, start=1):
        setc(ws_, RAW_TABLE_HEADER_ROW, i, h, bold=True, fill=HEADER_FILL, border=True)
    ws_.column_dimensions["N"].hidden = True

    SI = "'Std Info'"
    for rr in range(RAW_DATA_START, RAW_DATA_END + 1):
        std_match = f"MATCH($E{rr},{SI}!$A${STDINFO_FIRST}:$A${STDINFO_LAST},0)"
        deg1 = f"INDEX({SI}!$U${STDINFO_FIRST}:$U${STDINFO_LAST},{std_match})"
        deg2 = f"INDEX({SI}!$V${STDINFO_FIRST}:$V${STDINFO_LAST},{std_match})"
        deg3 = f"INDEX({SI}!$W${STDINFO_FIRST}:$W${STDINFO_LAST},{std_match})"
        unit_out = f"INDEX({SI}!$G${STDINFO_FIRST}:$G${STDINFO_LAST},{std_match})"
        factor = f'INDEX(UnitConv_Factor,MATCH({unit_out}&"|"&UUCUnit,UnitConv_Key,0))'
        ws_.cell(row=rr, column=8).value = (
            f'=IF(OR($E{rr}="",$G{rr}=""),"",'
            f"({deg1}*$G{rr}+{deg2}*$G{rr}^2+{deg3}*$G{rr}^3)*{factor})"
        )
        dir_match = f"INDEX({SI}!$C${STDINFO_FIRST}:$C${STDINFO_LAST},{std_match})"
        rmin = f"INDEX({SI}!$D${STDINFO_FIRST}:$D${STDINFO_LAST},{std_match})"
        rmax = f"INDEX({SI}!$E${STDINFO_FIRST}:$E${STDINFO_LAST},{std_match})"
        due = f"INDEX({SI}!$M${STDINFO_FIRST}:$M${STDINFO_LAST},{std_match})"
        ws_.cell(row=rr, column=12).value = (
            f'=IF(AND($A{rr}="",$B{rr}="",$D{rr}=""),"",'
            f'IF(LEFT($D{rr},1)="Z","Zero-check (ISO §6.4.5)",'
            f'IF($E{rr}="","StdCode not selected",'
            f'IF({dir_match}<>$A{rr},"Direction mismatch",'
            f'IF(OR($C{rr}="",$C{rr}<$E$7),"Below lower limit (ISO §6.4.5)",'
            f'IF(OR($C{rr}<{rmin},$C{rr}>{rmax}),"Out of standard range",'
            f'IF({due}<$E$2,"Standard due date expired",'
            f'IF(OR($I{rr}="",$I{rr}<10,$I{rr}>35),"Temperature out of range (ISO §6.4.2)",'
            f'"OK"))))))))'
        )
        ws_.cell(row=rr, column=13).value = (
            f'=IF(AND($A{rr}="",$B{rr}=""),"",IF(LEFT($D{rr},1)="Z","",'
            f"IF(COUNTIFS($A${RAW_DATA_START}:$A${RAW_DATA_END},$A{rr},"
            f"$B${RAW_DATA_START}:$B${RAW_DATA_END},$B{rr})="
            f"COUNTIFS($A${RAW_DATA_START}:$A${RAW_DATA_END},$A{rr},"
            f"$B${RAW_DATA_START}:$B${RAW_DATA_END},$B{rr},"
            f"$E${RAW_DATA_START}:$E${RAW_DATA_END},$E{rr}),"
            f'"OK","StdCode differs within point")))'
        )
        ws_.cell(row=rr, column=14).value = f'=$A{rr}&"|"&$B{rr}&"|"&$D{rr}'

    add_check_valid_col(ws_, "A", ["Tensile", "Compressive"], RAW_DATA_START, RAW_DATA_END)
    add_check_valid_col(ws_, "D", ["1", "2", "3", "D", "Z1", "Z2", "Z3"], RAW_DATA_START, RAW_DATA_END)
    dv_std = DataValidation(type="list", formula1="=StdCodeList", allow_blank=True)
    ws_.add_data_validation(dv_std)
    dv_std.add(f"E{RAW_DATA_START}:E{RAW_DATA_END}")

    widths = [12, 8, 10, 6, 34, 12, 11, 13, 7, 7, 16, 22, 22]
    for col, w in zip(range(1, 14), widths):
        ws_.column_dimensions[get_column_letter(col)].width = w
    ws_.freeze_panes = f"A{RAW_DATA_START}"
    ws_.auto_filter.ref = f"A{RAW_TABLE_HEADER_ROW}:M{RAW_DATA_END}"
    return ws_


def fill_raw_data(ws_, direction, data, std_code):
    """data: {point: (r1,r2,r3,rd_or_None)}; writes runs 1,2,3,D."""
    rr = RAW_DATA_START
    while ws_.cell(row=rr, column=1).value not in (None, ""):
        rr += 1
    for point, (r1, r2, r3, rd) in data.items():
        for run_label, sig in (("1", r1), ("2", r2), ("3", r3), ("D", rd)):
            if sig is None:
                continue
            setc(ws_, rr, 1, direction)
            setc(ws_, rr, 2, point)
            setc(ws_, rr, 3, point)
            setc(ws_, rr, 4, run_label)
            setc(ws_, rr, 5, std_code)
            setc(ws_, rr, 6, float(point))
            setc(ws_, rr, 7, sig)
            temps, rhs = TEMP_RH[direction]
            if run_label in ("1", "2", "3"):
                setc(ws_, rr, 9, temps[int(run_label) - 1])
                setc(ws_, rr, 10, rhs[int(run_label) - 1])
            rr += 1
    return rr


def fill_raw_z_rows(ws_, direction, z_vals):
    rr = RAW_DATA_START
    while ws_.cell(row=rr, column=1).value not in (None, ""):
        rr += 1
    for i, (label, val) in enumerate(z_vals.items(), start=1):
        setc(ws_, rr, 1, direction)
        setc(ws_, rr, 3, 0)
        setc(ws_, rr, 4, label)
        setc(ws_, rr, 6, val)
        setc(ws_, rr, 11, "Synthetic — not recorded on the real job; see build report")
        rr += 1
    return rr


TENSILE_SIGNALS = {
    500: (-0.05, -0.05002, -0.05003, -0.05015),
    750: (-0.07499, -0.07504, -0.07506, -0.07547),
    1000: (-0.09998, -0.10005, -0.10009, -0.10003),
    1250: (-0.12498, -0.12507, -0.12511, -0.12501),
    1500: (-0.14999, -0.15008, -0.15012, -0.14996),
    2000: (-0.19997, -0.20009, -0.20014, -0.20008),
    3000: (-0.29997, -0.30011, -0.30017, -0.29998),
    4000: (-0.39998, -0.40014, -0.40022, -0.39997),
    6000: (-0.60001, -0.60023, -0.60036, -0.60024),
    8000: (-0.80008, -0.80032, -0.80052, None),
}
COMPRESSIVE_SIGNALS = {
    500: (0.05035, 0.0503, 0.05033, 0.05026),
    750: (0.07546, 0.07545, 0.07551, 0.0755),
    1000: (0.10063, 0.10065, 0.10064, 0.10055),
    1250: (0.12568, 0.12579, 0.12579, 0.1257),
    1500: (0.15092, 0.15091, 0.15091, 0.15085),
    2000: (0.20118, 0.20116, 0.20114, 0.20129),
    3000: (0.30164, 0.30162, 0.30161, 0.3015),
    4000: (0.40205, 0.40201, 0.402, 0.40181),
    6000: (0.60279, 0.60277, 0.60278, 0.60262),
    8000: (0.80353, 0.80338, 0.80349, 0.80349),
}
TEMP_RH = {
    "Tensile": ((26.1, 25.9, 25.9), (62.9, 63.7, 63.7)),
    "Compressive": ((25.8, 25.9, 25.9), (62.6, 64.0, 64.0)),
}
Z_VALUES = {"Z1": 0.1, "Z2": 0.0, "Z3": 0.2}
TENSILE_STD = "CAL-FRC-003 (20 kN, Tensile 2-20 kN)"
COMPRESSIVE_STD = "CAL-FRC-003 (20 kN, Compressive 2-20 kN)"


def build_error_sheet(name, raw_sheet_name):
    ws_ = wb.create_sheet(name)
    headers = ["Direction", "Point", "F1", "F2", "F3", "Fd", "UUC1", "UUC2", "UUC3",
               "q1", "q2", "q3", "q", "b", "v", "a", "PointClass"]
    for i, h in enumerate(headers, start=1):
        setc(ws_, ERR_HEADER_ROW, i, h, bold=True, fill=HEADER_FILL, border=True)
    RAW = f"'{raw_sheet_name}'"
    for rr in range(ERR_DATA_START, ERR_DATA_END + 1):
        def sumifs(col_letter, run):
            count = (f'COUNTIFS({RAW}!$A${RAW_DATA_START}:$A${RAW_DATA_END},$A{rr},'
                     f'{RAW}!$B${RAW_DATA_START}:$B${RAW_DATA_END},$B{rr},'
                     f'{RAW}!$D${RAW_DATA_START}:$D${RAW_DATA_END},"{run}")')
            total = (f'SUMIFS({RAW}!${col_letter}${RAW_DATA_START}:${col_letter}${RAW_DATA_END},'
                     f'{RAW}!$A${RAW_DATA_START}:$A${RAW_DATA_END},$A{rr},'
                     f'{RAW}!$B${RAW_DATA_START}:$B${RAW_DATA_END},$B{rr},'
                     f'{RAW}!$D${RAW_DATA_START}:$D${RAW_DATA_END},"{run}")')
            return f'=IF({count}=0,"",{total})'
        ws_.cell(row=rr, column=3).value = sumifs("H", "1")
        ws_.cell(row=rr, column=4).value = sumifs("H", "2")
        ws_.cell(row=rr, column=5).value = sumifs("H", "3")
        ws_.cell(row=rr, column=6).value = sumifs("H", "D")
        ws_.cell(row=rr, column=7).value = sumifs("F", "1")
        ws_.cell(row=rr, column=8).value = sumifs("F", "2")
        ws_.cell(row=rr, column=9).value = sumifs("F", "3")
        ws_.cell(row=rr, column=10).value = f'=IF(OR($C{rr}="",$G{rr}=""),"",($G{rr}-$C{rr})/$C{rr}*100)'
        ws_.cell(row=rr, column=11).value = f'=IF(OR($D{rr}="",$H{rr}=""),"",($H{rr}-$D{rr})/$D{rr}*100)'
        ws_.cell(row=rr, column=12).value = f'=IF(OR($E{rr}="",$I{rr}=""),"",($I{rr}-$E{rr})/$E{rr}*100)'
        ws_.cell(row=rr, column=13).value = f'=IFERROR(AVERAGE($J{rr}:$L{rr}),"")'
        ws_.cell(row=rr, column=14).value = f'=IFERROR(MAX($J{rr}:$L{rr})-MIN($J{rr}:$L{rr}),"")'
        ws_.cell(row=rr, column=15).value = f'=IF(OR($F{rr}="",$E{rr}=""),"",($F{rr}-$E{rr})/$E{rr}*100)'
        ws_.cell(row=rr, column=16).value = f'=IFERROR(UUCRes/AVERAGE($G{rr}:$I{rr})*100,"")'

    f0_title = ERR_DATA_END + 3
    f0_hdr = f0_title + 1
    f0_first = f0_hdr + 1
    f0_last = f0_first + 5
    setc(ws_, f0_title, 1, "f0 block — per series (ISO §6.4.5, Formula 5)", bold=True)
    for i, h in enumerate(["Direction", "Series", "F_i0", "f0%"], start=1):
        setc(ws_, f0_hdr, i, h, bold=True, fill=HEADER_FILL, border=True)
    rr = f0_first
    for direction in ("Tensile", "Compressive"):
        for series in ("Z1", "Z2", "Z3"):
            setc(ws_, rr, 1, direction)
            setc(ws_, rr, 2, series)
            ws_.cell(row=rr, column=3).value = (
                f'=IFERROR(SUMIFS({RAW}!$F${RAW_DATA_START}:$F${RAW_DATA_END},'
                f'{RAW}!$A${RAW_DATA_START}:$A${RAW_DATA_END},$A{rr},'
                f'{RAW}!$D${RAW_DATA_START}:$D${RAW_DATA_END},$B{rr}),"")'
            )
            ws_.cell(row=rr, column=4).value = f'=IFERROR($C{rr}/F_N*100,"")'
            rr += 1
    worst_row = f0_last + 2
    setc(ws_, worst_row, 1, "Worst f0 by direction", bold=True)
    setc(ws_, worst_row + 1, 1, "Tensile")
    ws_.cell(row=worst_row + 1, column=2).value = (
        f'=_xlfn.MAXIFS($D${f0_first}:$D${f0_last},$A${f0_first}:$A${f0_last},"Tensile")'
    )
    setc(ws_, worst_row + 2, 1, "Compressive")
    ws_.cell(row=worst_row + 2, column=2).value = (
        f'=_xlfn.MAXIFS($D${f0_first}:$D${f0_last},$A${f0_first}:$A${f0_last},"Compressive")'
    )
    f0_t_cell = f"$B${worst_row + 1}"
    f0_c_cell = f"$B${worst_row + 2}"

    def class_check(rr, cls):
        crow = CL_CLASS_ROW[cls]
        f0_ref = f'IF($A{rr}="Tensile",{f0_t_cell},{f0_c_cell})'
        return (
            f'AND(ABS($M{rr})<=Config!$B${crow},$N{rr}<=Config!$C${crow},'
            f'IF($O{rr}="",TRUE,ABS($O{rr})<=Config!$D${crow}),'
            f'$P{rr}<=Config!$F${crow},{f0_ref}<=Config!$E${crow})'
        )

    for rr in range(ERR_DATA_START, ERR_DATA_END + 1):
        ws_.cell(row=rr, column=17).value = (
            f'=IF(OR($A{rr}="",$B{rr}="",$M{rr}=""),"",'
            f'IF({class_check(rr, 0.5)},"0.5",'
            f'IF({class_check(rr, 1)},"1",'
            f'IF({class_check(rr, 2)},"2",'
            f'IF({class_check(rr, 3)},"3","Fail")))))'
        )

    ov_row = worst_row + 4
    setc(ws_, ov_row, 1, "Overall class (worst point wins)", bold=True)
    for i, direction in enumerate(("Tensile", "Compressive")):
        rlabel = ov_row + 1 + i
        setc(ws_, rlabel, 1, direction)
        rng = f"$Q${ERR_DATA_START}:$Q${ERR_DATA_END}"
        dir_rng = f"$A${ERR_DATA_START}:$A${ERR_DATA_END}"
        ws_.cell(row=rlabel, column=2).value = (
            f'=IF(COUNTIFS({dir_rng},"{direction}",{rng},"Fail")>0,"Fail",'
            f'IF(COUNTIFS({dir_rng},"{direction}",{rng},"3")>0,"3",'
            f'IF(COUNTIFS({dir_rng},"{direction}",{rng},"2")>0,"2",'
            f'IF(COUNTIFS({dir_rng},"{direction}",{rng},"1")>0,"1","0.5"))))'
        )

    cov_row = ov_row + 4
    setc(ws_, cov_row, 1, "Coverage check — 20-100% of F_N (ISO §7)", bold=True)
    for i, h in enumerate(["Direction", "Min Point", "Max Point", "Min %F_N",
                            "Max %F_N", "Result"], start=1):
        setc(ws_, cov_row + 1, i, h, bold=True, fill=HEADER_FILL, border=True)
    for i, direction in enumerate(("Tensile", "Compressive")):
        rr = cov_row + 2 + i
        setc(ws_, rr, 1, direction)
        dir_rng = f"$A${ERR_DATA_START}:$A${ERR_DATA_END}"
        pt_rng = f"$B${ERR_DATA_START}:$B${ERR_DATA_END}"
        ws_.cell(row=rr, column=2).value = f'=_xlfn.MINIFS({pt_rng},{dir_rng},"{direction}")'
        ws_.cell(row=rr, column=3).value = f'=_xlfn.MAXIFS({pt_rng},{dir_rng},"{direction}")'
        ws_.cell(row=rr, column=4).value = f"=$B{rr}/F_N*100"
        ws_.cell(row=rr, column=5).value = f"=$C{rr}/F_N*100"
        ws_.cell(row=rr, column=6).value = (
            f'=IF($E{rr}<99.9,"Max point below F_N",IF($D{rr}<20,'
            f'"Lowest point below 20% F_N (informational)","OK"))'
        )

    cross_row = cov_row + 6
    setc(ws_, cross_row, 1,
         "Crossover check (ISO §6.5.3) — fill in manually when a point was "
         "measured with two overlapping standards: |q_T1-q_T2| should be <= "
         "b_allow of the target class.", italic=True)
    for i, h in enumerate(["Point", "StdCode A", "qA", "StdCode B", "qB",
                            "|qA-qB|", "b_allow", "Result"], start=1):
        setc(ws_, cross_row + 1, i, h, bold=True, fill=HEADER_FILL, border=True)
    for rr in range(cross_row + 2, cross_row + 7):
        ws_.cell(row=rr, column=6).value = f'=IF(OR($C{rr}="",$E{rr}=""),"",ABS($C{rr}-$E{rr}))'
        ws_.cell(row=rr, column=8).value = (
            f'=IF(OR($F{rr}="",$G{rr}=""),"",IF($F{rr}<=$G{rr},"OK","FAIL"))'
        )

    for col, w in zip(range(1, 18), [12, 8, 10, 10, 10, 10, 10, 10, 10, 9, 9, 9,
                                      9, 9, 9, 8, 10]):
        ws_.column_dimensions[get_column_letter(col)].width = w
    return ws_


def build_unc_sheet(name, error_sheet_name):
    ws_ = wb.create_sheet(name)
    headers = ["Direction", "Point", "s(q)", "u_rep", "a_F", "a_Z", "u_res",
               "StdCode", "u_cal", "uA", "uB", "uC", "u_std", "u_c", "v_eff",
               "k", "Guard", "U", "U'", "CMC", "U_report"]
    for i, h in enumerate(headers, start=1):
        setc(ws_, ERR_HEADER_ROW, i, h, bold=True, fill=HEADER_FILL, border=True)
    ERR = f"'{error_sheet_name}'"
    SI = "'Std Info'"
    for rr in range(ERR_DATA_START, ERR_DATA_END + 1):
        setc(ws_, rr, 1, f"={ERR}!A{rr}")
        setc(ws_, rr, 2, f"={ERR}!B{rr}")
        ws_.cell(row=rr, column=3).value = (
            f'=IFERROR(STDEV({ERR}!J{rr}:L{rr}),"")'
        )
        ws_.cell(row=rr, column=4).value = f'=IFERROR($C{rr}/SQRT(3),0)'
        ws_.cell(row=rr, column=5).value = f'=IFERROR({ERR}!P{rr},"")'
        ws_.cell(row=rr, column=6).value = f'=$E{rr}'
        ws_.cell(row=rr, column=7).value = (
            f'=IF(OR($E{rr}="",$F{rr}=""),"",SQRT(($E{rr}/(2*SQRT(3)))^2+($F{rr}/(2*SQRT(3)))^2))'
        )
        raw_ref = "'" + name.replace("Unc ", "Raw ") + "'"
        ws_.cell(row=rr, column=8).value = (
            f'=IFERROR(INDEX({raw_ref}!$E${RAW_DATA_START}:$E${RAW_DATA_END},'
            f'MATCH($A{rr}&"|"&$B{rr}&"|1",{raw_ref}!$N${RAW_DATA_START}:$N${RAW_DATA_END},0)),"")'
        )
        std_match = f"MATCH($H{rr},{SI}!$A${STDINFO_FIRST}:$A${STDINFO_LAST},0)"
        ws_.cell(row=rr, column=9).value = (
            f'=IFERROR(INDEX({SI}!$Q${STDINFO_FIRST}:$Q${STDINFO_LAST},{std_match}),"")'
        )
        ws_.cell(row=rr, column=10).value = (
            f'=IFERROR(INDEX({SI}!$R${STDINFO_FIRST}:$R${STDINFO_LAST},{std_match}),"")'
        )
        ws_.cell(row=rr, column=11).value = (
            f'=IFERROR(INDEX({SI}!$S${STDINFO_FIRST}:$S${STDINFO_LAST},{std_match}),"")'
        )
        ws_.cell(row=rr, column=12).value = (
            f'=IFERROR(INDEX({SI}!$T${STDINFO_FIRST}:$T${STDINFO_LAST},{std_match}),"")'
        )
        ws_.cell(row=rr, column=13).value = (
            f'=IF(OR($I{rr}="",$J{rr}="",$K{rr}="",$L{rr}=""),"",'
            f'SQRT($I{rr}^2+$J{rr}^2+$K{rr}^2+$L{rr}^2))'
        )
        ws_.cell(row=rr, column=14).value = (
            f'=IF(OR($D{rr}="",$G{rr}="",$M{rr}=""),"",SQRT($D{rr}^2+$G{rr}^2+$M{rr}^2))'
        )
        ws_.cell(row=rr, column=15).value = (
            f'=IF(OR($N{rr}="",$D{rr}=""),"",IF($D{rr}=0,"",$N{rr}^4/($D{rr}^4/2)))'
        )
        ws_.cell(row=rr, column=16).value = (
            f'=IF($N{rr}="","",IF($D{rr}=0,2,TINV(Alpha,$O{rr})))'
        )
        ws_.cell(row=rr, column=17).value = f'=IF($D{rr}=0,"s=0 guard applied (k=2, ISO C.2.5)","")'
        ws_.cell(row=rr, column=18).value = f'=IF(OR($P{rr}="",$N{rr}=""),"",$P{rr}*$N{rr})'
        ws_.cell(row=rr, column=19).value = f'=IF(OR($P{rr}="",$N{rr}=""),"",$P{rr}*SQRT(2)*$N{rr})'
        cmc_tier = f'IF($B{rr}<=100,100,IF($B{rr}<=2000,2000,247000))'
        ws_.cell(row=rr, column=20).value = (
            f'=IFERROR(INDEX(CMC_Pct,MATCH($A{rr}&"|"&{cmc_tier},CMC_Key,0)),"")'
        )
        ws_.cell(row=rr, column=21).value = (
            f'=IF(OR($R{rr}="",$T{rr}=""),"",'
            f'ROUNDUP(MAX($R{rr},$T{rr}),1-INT(LOG10(ABS(MAX($R{rr},$T{rr}))))))'
        )
    for col, w in zip(range(1, 22), [12, 8, 9, 9, 8, 8, 9, 34, 8, 8, 8, 8, 9, 9,
                                      12, 8, 24, 9, 9, 8, 9]):
        ws_.column_dimensions[get_column_letter(col)].width = w
    return ws_


def build_report_sheet(name):
    ws_ = wb.create_sheet(name)
    setc(ws_, 1, 1, f"Calibration Report — {name}", bold=True, size=14)
    setc(ws_, 3, 1, "(left blank per build scope — interface reserved for a "
         "later phase)", italic=True)
    ws_.column_dimensions["A"].width = 50
    return ws_


# ---- TEMPLATE set (empty) ----
raw_t = build_raw_sheet("Raw TEMPLATE", "")
err_t = build_error_sheet("Error TEMPLATE", "Raw TEMPLATE")
unc_t = build_unc_sheet("Unc TEMPLATE", "Error TEMPLATE")
build_report_sheet("Report TEMPLATE")

# ---- 2026 example set (filled) ----
raw_26 = build_raw_sheet("Raw 2026", "2026")
next_row = fill_raw_data(raw_26, "Tensile", TENSILE_SIGNALS, TENSILE_STD)
next_row = fill_raw_data(raw_26, "Compressive", COMPRESSIVE_SIGNALS, COMPRESSIVE_STD)
fill_raw_z_rows(raw_26, "Tensile", Z_VALUES)
fill_raw_z_rows(raw_26, "Compressive", Z_VALUES)

err_26 = build_error_sheet("Error 2026", "Raw 2026")
rr = ERR_DATA_START
for direction, data in (("Tensile", TENSILE_SIGNALS), ("Compressive", COMPRESSIVE_SIGNALS)):
    for point in data:
        setc(err_26, rr, 1, direction)
        setc(err_26, rr, 2, point)
        rr += 1

unc_26 = build_unc_sheet("Unc 2026", "Error 2026")
build_report_sheet("Report 2026")

# ================================================================ History ===
ws = wb.create_sheet("History")
setc(ws, 1, 1, "History", bold=True, size=13)
setc(ws, 3, 1, "Block A — per-event summary", bold=True)
hdrs_a = ["Event ID", "Cal Date", "Class Tensile", "Class Compressive",
          "Max U_report", "Recorded By", "Verified By", "Next Due"]
for i, h in enumerate(hdrs_a, start=1):
    setc(ws, 4, i, h, bold=True, fill=HEADER_FILL, border=True)
row_a = [
    "2026", dt.date(2026, 9, 10), "0.5", "0.5", 0.59, "Demo Recorder",
    "Demo Verifier", None,
]
for i, v in enumerate(row_a, start=1):
    c = setc(ws, 5, i, v, border=True)
    if isinstance(v, dt.date):
        c.number_format = "yyyy-mm-dd"
setc(ws, 6, 1, "Next Due left blank — no calibration interval was given in "
     "the build prompt.", italic=True)

GOLDEN_Q = {
    "Tensile": {500: 0.12375, 750: 0.11746, 1000: 0.11783, 1250: 0.11550,
                1500: 0.11627, 2000: 0.12577, 3000: 0.13235, 4000: 0.13255,
                6000: 0.12826, 8000: 0.12293},
    "Compressive": {500: -0.48048, 750: -0.45812, 1000: -0.46655, 1250: -0.42923,
                    1500: -0.43505, 2000: -0.40578, 3000: -0.36607, 4000: -0.32927,
                    6000: -0.28653, 8000: -0.25611},
}
b_start = 9
setc(ws, b_start - 1, 1, "Block B — q (%) across years (values entered when a "
     "job is closed, per year's actual calibration points)", bold=True)
for direction in ("Tensile", "Compressive"):
    setc(ws, b_start, 1, direction, bold=True)
    setc(ws, b_start + 1, 1, "Point (N)", bold=True, fill=HEADER_FILL, border=True)
    setc(ws, b_start + 1, 2, "2026", bold=True, fill=HEADER_FILL, border=True)
    r = b_start + 2
    for point, q in GOLDEN_Q[direction].items():
        setc(ws, r, 1, point, border=True)
        setc(ws, r, 2, q, border=True)
        r += 1
    b_start = r + 2

ws.column_dimensions["A"].width = 16
for col in "BCDEFGH":
    ws.column_dimensions[col].width = 13

chart_row = b_start
tens_first, tens_last = 11, 20
comp_first, comp_last = 24, 33
chart1 = LineChart()
chart1.title = "Tensile q (%) by point"
chart1.y_axis.title = "q %"
chart1.x_axis.title = "Point (N)"
data1 = Reference(ws, min_col=2, min_row=tens_first - 1, max_row=tens_last)
cats1 = Reference(ws, min_col=1, min_row=tens_first, max_row=tens_last)
chart1.add_data(data1, titles_from_data=True)
chart1.set_categories(cats1)
ws.add_chart(chart1, f"D{chart_row}")

chart2 = LineChart()
chart2.title = "Compressive q (%) by point"
chart2.y_axis.title = "q %"
chart2.x_axis.title = "Point (N)"
data2 = Reference(ws, min_col=2, min_row=comp_first - 1, max_row=comp_last)
cats2 = Reference(ws, min_col=1, min_row=comp_first, max_row=comp_last)
chart2.add_data(data2, titles_from_data=True)
chart2.set_categories(cats2)
ws.add_chart(chart2, f"D{chart_row + 16}")

# reorder sheets per spec
order = ["Equipment", "Setup (paste)", "Events", "Std Info", "Config", "History",
         "Raw TEMPLATE", "Error TEMPLATE", "Unc TEMPLATE", "Report TEMPLATE",
         "Raw 2026", "Error 2026", "Unc 2026", "Report 2026"]
wb._sheets = [wb[n] for n in order]
wb.active = 0

wb.save(OUT_PATH)
print(f"Saved {OUT_PATH}")
