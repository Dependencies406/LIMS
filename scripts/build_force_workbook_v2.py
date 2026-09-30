"""Build ``Excel Master/force_workbook_v2.xlsx`` — Force workbook V2 (Phase 42A Rev.02).

The script is the single source of truth for the workbook: no cell is ever written by hand, so the
file is reproducible and diffable, which is what ISO/IEC 17025 clause 7.11.2 validation depends on.

Run from the repository root::

    python scripts/build_force_workbook_v2.py

It first recomputes the reference dataset independently (``selftest``) and compares it with the
golden table from the phase prompt.  If any golden value disagrees it reports both numbers and
exits without writing the workbook.

Naming rule (design Rev.04 P3b), binding everywhere in this file and in the workbook:

* ``Deg1/Deg2/Deg3`` are the polynomial coefficients (LCDB "Convert D-F Degree 1/2/3").
* ``u_cal/uA/uB/uC`` are the uncertainty components in % (LCDB "u_cal (%)", "A (%)", ...).

The single letters A, B and C never name a polynomial coefficient — in LCDB they mean uncertainty,
and mixing the two computes force from uncertainty percentages without raising an error.
"""
from __future__ import annotations

import argparse
import datetime
import math
import os
import re
import sys
from decimal import Decimal, ROUND_CEILING

import openpyxl
from openpyxl.formatting.rule import FormulaRule
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.worksheet.filters import AutoFilter
from openpyxl.worksheet.table import Table, TableColumn, TableFormula, TableStyleInfo

# --------------------------------------------------------------------------------------------
# Reference data.  Source marks follow the phase prompt: [EXCEL] read from Master-Force.xlsb
# through Excel COM, [CACHED] a cached value from the job copy Example.xlsb, [PYTHON] computed.
# --------------------------------------------------------------------------------------------
JOB_NO = "SCS-CAL-26039"
CAL_DATE = datetime.date(2026, 9, 10)          # [CACHED] Example.xlsb Setup!B25
UUC_UNIT = "N"
UUC_RESOLUTION = 0.1
F_N = 8000.0
TARGET_CLASS = 0.5
RUN_COUNT = 3

TENSION = "Tension"
COMPRESSION = "Compression"
DIRECTIONS = (TENSION, COMPRESSION)

STD_CODE = {TENSION: "CAL-FRC-003 (20 kN, Tensile 2-20 kN)",
            COMPRESSION: "CAL-FRC-003 (20 kN, Compressive 2-20 kN)"}

# StdInfo seed.  Coefficients and uncertainties [EXCEL] LCDB rows 12-13; range per the prompt
# (the standards' true calibrated sub-range, not LCDB's "0.4-2 kN" text, which is defect B2).
STD_INFO = {
    TENSION: dict(Code=STD_CODE[TENSION], Name="Force Transducer", Type="", Direction=TENSION,
                  RangeText="2-20 kN", RangeMin=2000.0, RangeMax=20000.0, Unit_In="mV/V", Unit_Out="kN",
                  CalDate=datetime.date(2024, 12, 16), DueDate=datetime.date(2026, 12, 16), CertNo="", Traceability="NIMT",
                  Manufacturer="Gassmann Testing and Metrology (GTM)", Model="KTN-Z/D",
                  Accessories="Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)",
                  SerialNo="66841", Resolution=1e-05,
                  u_cal=0.0115, uA=0.00577, uB=0.01328, uC=0.00816,
                  Deg1=-9.9843932910607, Deg2=-0.001669966521687, Deg3=-0.001309719196996),
    COMPRESSION: dict(Code=STD_CODE[COMPRESSION], Name="Force Transducer", Type="", Direction=COMPRESSION,
                      RangeText="2-20 kN", RangeMin=2000.0, RangeMax=20000.0, Unit_In="mV/V", Unit_Out="kN",
                      CalDate=datetime.date(2024, 12, 16), DueDate=datetime.date(2026, 12, 16), CertNo="", Traceability="NIMT",
                      Manufacturer="Gassmann Testing and Metrology (GTM)", Model="KTN-Z/D",
                      Accessories="Digital Measuring Unit (GTM, model: CFA225-P, S/N: 60147)",
                      SerialNo="66841", Resolution=1e-05,
                      u_cal=0.016, uA=0.00577, uB=0.01848, uC=0.00816,
                      Deg1=9.9831413318964, Deg2=-0.001677071724521, Deg3=0.000969943469159),
}

NOMINALS = [500, 750, 1000, 1250, 1500, 2000, 3000, 4000, 6000, 8000]

# [CACHED] real SCS-CAL-26039 readings: three increasing runs and the decreasing run (None = not measured)
SIGNALS = {
    TENSION: [(-0.05, -0.05002, -0.05003, -0.05015), (-0.07499, -0.07504, -0.07506, -0.07547),
              (-0.09998, -0.10005, -0.10009, -0.10003), (-0.12498, -0.12507, -0.12511, -0.12501),
              (-0.14999, -0.15008, -0.15012, -0.14996), (-0.19997, -0.20009, -0.20014, -0.20008),
              (-0.29997, -0.30011, -0.30017, -0.29998), (-0.39998, -0.40014, -0.40022, -0.39997),
              (-0.60001, -0.60023, -0.60036, -0.60024), (-0.80008, -0.80032, -0.80052, None)],
    COMPRESSION: [(0.05035, 0.0503, 0.05033, 0.05026), (0.07546, 0.07545, 0.07551, 0.0755),
                  (0.10063, 0.10065, 0.10064, 0.10055), (0.12568, 0.12579, 0.12579, 0.1257),
                  (0.15092, 0.15091, 0.15091, 0.15085), (0.20118, 0.20116, 0.20114, 0.20129),
                  (0.30164, 0.30162, 0.30161, 0.3015), (0.40205, 0.40201, 0.402, 0.40181),
                  (0.60279, 0.60277, 0.60278, 0.60262), (0.80353, 0.80338, 0.80349, 0.80349)],
}
TEMP = {TENSION: [26.1, 25.9, 25.9], COMPRESSION: [25.8, 25.9, 25.9]}      # [CACHED] per series
RH = {TENSION: [62.9, 63.7, 63.7], COMPRESSION: [62.6, 64.0, 64.0]}        # [CACHED] per series
# Z rows are SYNTHETIC: the job recorded no post-unload residual, so f0 cannot be exercised from
# real data.  The Verify sheet says so on its face.
Z_READINGS = [0.1, 0.0, 0.2]
F0_EXPECTED = [0.00125, 0.0, 0.0025]

# [PYTHON] golden table from the phase prompt: q, b, a, v, u_rep, u_res, u_c, v_eff, k, U, U', U_report
GOLDEN = {
    TENSION: [
        (0.12375, 0.06006, 0.0200, 0.2399, 0.01766, 0.00816, 0.02805, 12.7437, 2.2314, 0.06259, 0.08852, "0.21"),
        (0.11746, 0.09342, 0.0133, 0.5462, 0.02778, 0.00544, 0.03478, 4.9149, 2.8693, 0.09981, 0.14115, "0.21"),
        (0.11783, 0.11010, 0.0100, -0.0599, 0.03217, 0.00408, 0.03821, 3.9801, 3.3068, 0.12637, 0.17871, "0.21"),
        (0.11550, 0.10409, 0.0080, -0.0799, 0.03078, 0.00327, 0.03697, 4.1610, 2.8693, 0.10607, 0.15001, "0.21"),
        (0.11627, 0.08674, 0.0067, -0.1066, 0.02565, 0.00272, 0.03277, 5.3276, 2.6487, 0.08679, 0.12275, "0.21"),
        (0.12577, 0.08509, 0.0050, -0.0300, 0.02525, 0.00204, 0.03241, 5.4274, 2.6487, 0.08583, 0.12138, "0.21"),
        (0.13235, 0.06674, 0.0033, -0.0633, 0.01977, 0.00136, 0.02831, 8.4002, 2.3664, 0.06699, 0.09474, "0.26"),
        (0.13255, 0.06007, 0.0025, -0.0625, 0.01766, 0.00102, 0.02686, 10.7038, 2.2837, 0.06133, 0.08674, "0.26"),
        (0.12826, 0.05839, 0.0017, -0.0200, 0.01704, 0.00068, 0.02645, 11.5990, 2.2549, 0.05963, 0.08433, "0.26"),
        (0.12293, 0.05505, 0.0013, None, 0.01591, 0.00051, 0.02573, 13.6670, 2.2118, 0.05691, 0.08048, "0.26"),
    ],
    COMPRESSION: [
        (-0.48048, 0.09888, 0.0200, -0.1391, 0.02873, 0.00816, 0.03987, 7.4141, 2.4288, 0.09684, 0.13695, "0.59"),
        (-0.45812, 0.07912, 0.0133, -0.0132, 0.02447, 0.00544, 0.03641, 9.8032, 2.3198, 0.08447, 0.11946, "0.59"),
        (-0.46655, 0.01978, 0.0100, -0.0894, 0.00571, 0.00408, 0.02733, 1048.9366, 2.0024, 0.05472, 0.07738, "0.59"),
        (-0.42923, 0.08712, 0.0080, -0.0715, 0.02904, 0.00327, 0.03939, 6.7681, 2.5165, 0.09912, 0.14018, "0.59"),
        (-0.43505, 0.00660, 0.0067, -0.0398, 0.00220, 0.00272, 0.02664, 43066.6330, 2.0001, 0.05328, 0.07535, "0.59"),
        (-0.40578, 0.01980, 0.0050, 0.0746, 0.00572, 0.00204, 0.02710, 1009.4856, 2.0025, 0.05426, 0.07674, "0.59"),
        (-0.36607, 0.00991, 0.0033, -0.0365, 0.00291, 0.00136, 0.02660, 13911.2271, 2.0002, 0.05321, 0.07525, "0.29"),
        (-0.32927, 0.01240, 0.0025, -0.0473, 0.00379, 0.00102, 0.02670, 4940.9987, 2.0005, 0.05341, 0.07553, "0.29"),
        (-0.28653, 0.00331, 0.0017, -0.0265, 0.00096, 0.00068, 0.02643, 1173834.1142, 2.0000, 0.05287, 0.07477, "0.29"),
        (-0.25611, 0.01862, 0.0013, 0.0000, 0.00557, 0.00051, 0.02699, 1105.2580, 2.0023, 0.05405, 0.07644, "0.29"),
    ],
}
GOLDEN_F1 = {  # Std_Force of run 1, in N
    TENSION: [499.215653, 748.720814, 998.224257, 1247.825945, 1497.526000, 1996.522821,
              2994.903540, 3993.374270, 5990.417524, 7987.915169],
    COMPRESSION: [502.647038, 753.318712, 1004.587518, 1254.656638, 1506.620826, 2008.348394,
                  3011.188780, 4013.513919, 6017.340834, 8021.173950],
}
GOLDEN_USTD = {TENSION: 0.020211059, COMPRESSION: 0.026408122}
QUANTITY_TOL = dict(q=1e-4, b=1e-4, a=1e-4, v=1e-4, u_rep=1e-4, u_res=1e-4, u_c=1e-4, u_std=1e-8,
                    k=1e-4, U=1e-4, U_prime=1e-4, Std_Force=1e-5, f0=1e-9)

# Two-tailed Student t at p = 0.0455 for every degree of freedom this dataset needs.  Computed with
# a regularized incomplete beta (stdlib) and cross-checked against Excel's own TINV on 2026-09-15
# (df 3, 4, 5, 7, 8 also match the TINV values cached inside Example.xlsb).
T_TABLE = {
    3: 3.3068299207, 4: 2.8693151697, 5: 2.6486542543, 6: 2.5165283481, 7: 2.4288090822,
    8: 2.3664194997, 9: 2.3198094410, 10: 2.2836816133, 11: 2.2548660037, 12: 2.2313513171,
    13: 2.2118006973, 15: 2.1811656819, 23: 2.1147294371, 1009: 2.0024831634, 1048: 2.0023907386,
    1105: 2.0022674048, 4940: 2.0005086439, 13911: 2.0001821742, 43066: 2.0000604962,
    1173834: 2.0000045739,
}

# ISO 7500-1:2018 Table 2 [EXCEL] master Relative Error!B38:G43; the clause and formula numbers
# quoted in the workbook come from the approved design and were not re-checked against the standard.
CLASS_LIMITS = [(0.5, 0.5, 0.5, 0.75, 0.05, 0.25), (1.0, 1.0, 1.0, 1.5, 0.1, 0.5),
                (2.0, 2.0, 2.0, 3.0, 0.2, 1.0), (3.0, 3.0, 3.0, 4.5, 0.3, 1.5)]
LOWER_LIMIT = [(0.5, 400, "master Report_1 Direction!B67 text"), (1.0, 200, "design Rev.04 §5.3"),
               (2.0, 100, "design Rev.04 §5.3"), (3.0, 67, "design Rev.04 §5.3")]
CMC_ROWS = [(TENSION, 100, 0.26), (TENSION, 2000, 0.21), (TENSION, 247000, 0.26),
            (COMPRESSION, 100, 0.26), (COMPRESSION, 2000, 0.59), (COMPRESSION, 247000, 0.29)]
UNIT_CONV = [("N", "N", 1.0), ("kN", "kN", 1.0), ("kN", "N", 1000.0), ("N", "kN", 0.001)]
PARAMS = [
    ("ConfidenceLevel", 0.9545, "Coverage probability for U (ISO 7500-1 C.2.5)"),
    ("TwoTailedP", 0.0455, "1 - ConfidenceLevel; the first argument of TINV"),
    ("k_if_s_zero", 2.0, "k when every run agrees exactly, so s = 0 and v_eff is undefined"),
    ("U_SigFigs", 2.0, "U_report is rounded UP to this many significant figures"),
    ("TempMin_C", 10.0, "ISO 7500-1 6.4.2 ambient range"),
    ("TempMax_C", 35.0, "ISO 7500-1 6.4.2 ambient range"),
    ("TempSpreadMax_C", 2.0, "Maximum temperature change within one series"),
    ("RangeCoverLowPct", 20.0, "ISO 7500-1 §7: the calibrated range must cover 20 %..."),
    ("RangeCoverHighPct", 100.0, "... to 100 % of F_N"),
    ("ZeroReadDelay_s", 30.0, "Z rows are read this many seconds after the force is fully removed"),
]

MAX_POINTS = 25          # RelErr/UncBudget grid: points per direction
MAX_DIR_SLOTS = 3        # and direction slots
SHEETS = ("Setup", "Std Info", "Config", "Raw", "RelErr", "UncBudget", "Report", "Verify", "Signs")

GREY = PatternFill("solid", fgColor="EDEDED")
HEAD = PatternFill("solid", fgColor="0D47A1")
NOTE_FILL = PatternFill("solid", fgColor="FFF8E1")
BAD = PatternFill("solid", fgColor="FFC7CE")
GOOD = PatternFill("solid", fgColor="C6EFCE")
BOLD = Font(bold=True)
WHITE_BOLD = Font(bold=True, color="FFFFFF")
TITLE = Font(bold=True, size=13)

FUTURE_FUNCS = ("XLOOKUP", "MAXIFS", "MINIFS", "FORMULATEXT")


def xl(formula: str) -> str:
    """Add the ``_xlfn.`` prefix that the file format needs for post-2007 functions."""
    out = formula
    for fn in FUTURE_FUNCS:
        out = re.sub(rf"(?<![A-Za-z0-9_.]){fn}\(", f"_xlfn.{fn}(", out)
    return out


def excel_display(formula: str, table: str | None = None) -> str:
    """Render a formula the way Excel shows it, for the fingerprint block.

    Observed in Excel 365 build 18025 (Phase 42A Rev.01 probe): the ``_xlfn.`` prefix disappears and
    ``Table[[#This Row],[Col]]`` collapses to ``[@Col]``, or ``[@[Col]]`` when the column name is not
    purely alphabetic.
    """
    out = formula.replace("_xlfn.", "").replace("_xlws.", "")
    if table:
        def repl(match: re.Match) -> str:
            col = match.group(1)
            return f"[@{col}]" if re.fullmatch(r"[A-Za-z]+", col) else f"[@[{col}]]"
        out = re.sub(rf"{re.escape(table)}\[\[#This Row\],\[([^\]]+)\]\]", repl, out)
    return out


def this(table: str, col: str) -> str:
    return f"{table}[[#This Row],[{col}]]"


# --------------------------------------------------------------------------------------------
# Independent recomputation (the script's own test), stdlib only
# --------------------------------------------------------------------------------------------
def force_n(std: dict, signal: float, factor: float = 1000.0) -> float:
    return (std["Deg1"] * signal + std["Deg2"] * signal ** 2 + std["Deg3"] * signal ** 3) * factor


def round_up_2sig(value: float, sig: int = 2) -> str:
    dec = Decimal(repr(value))
    digits = sig - 1 - dec.adjusted()
    quant = Decimal(1).scaleb(-digits)
    return str(dec.quantize(quant, rounding=ROUND_CEILING))


def cmc_for(direction: str, nominal_n: float) -> float | None:
    tiers = sorted((bound, value) for d, bound, value in CMC_ROWS if d == direction)
    for bound, value in tiers:
        if nominal_n <= bound:
            return value
    return None


def compute_point(direction: str, index: int, std: dict) -> dict:
    nominal = float(NOMINALS[index])
    sig = SIGNALS[direction][index]
    forces = [force_n(std, s) for s in sig[:RUN_COUNT]]
    readings = [nominal] * RUN_COUNT          # UUC_Reading equals Nominal on every recorded row
    qs = [(r - f) / f * 100 for r, f in zip(readings, forces)]
    n = len(qs)
    q = sum(qs) / n
    s = math.sqrt(sum((x - q) ** 2 for x in qs) / (n - 1))
    f_i = sum(readings) / n
    a = UUC_RESOLUTION / f_i * 100
    f_dec = None if sig[3] is None else force_n(std, sig[3])
    v = None if f_dec is None else (f_dec - forces[-1]) / forces[-1] * 100
    u_rep = s / math.sqrt(n)
    u_res = math.sqrt((a / (2 * math.sqrt(3))) ** 2 + (a / (2 * math.sqrt(3))) ** 2)
    u_std = math.sqrt(std["u_cal"] ** 2 + std["uA"] ** 2 + std["uB"] ** 2 + std["uC"] ** 2)
    u_c = math.sqrt(u_rep ** 2 + u_res ** 2 + u_std ** 2)
    if u_rep == 0:
        v_eff, k = float("inf"), 2.0
    else:
        v_eff = u_c ** 4 / (u_rep ** 4 / (n - 1))
        df = math.trunc(v_eff)
        if df not in T_TABLE:
            raise SystemExit(f"t-table has no entry for df={df} ({direction} {nominal:.0f} N); add it")
        k = T_TABLE[df]
    U = k * u_c
    cmc = cmc_for(direction, nominal)
    return dict(nominal=nominal, forces=forces, f_dec=f_dec, qs=qs, q=q, b=max(qs) - min(qs), a=a, v=v,
                s=s, u_rep=u_rep, u_res=u_res, u_std=u_std, u_c=u_c, v_eff=v_eff, k=k, U=U,
                U_prime=k * math.sqrt(2) * u_c, cmc=cmc,
                U_report=round_up_2sig(max(U, cmc)) if cmc is not None else "CMC?")


def selftest(verbose: bool = True) -> list[str]:
    """Recompute the reference dataset and compare it with the golden table."""
    failures: list[str] = []
    for direction in DIRECTIONS:
        std = STD_INFO[direction]
        for i, nominal in enumerate(NOMINALS):
            got = compute_point(direction, i, std)
            gold = GOLDEN[direction][i]
            named = dict(zip(("q", "b", "a", "v", "u_rep", "u_res", "u_c", "v_eff", "k", "U", "U_prime", "U_report"), gold))
            for key, expected in named.items():
                actual = got[key]
                if key == "U_report":
                    if actual != expected:
                        failures.append(f"{direction} {nominal:.0f} N U_report: golden {expected!r} computed {actual!r}")
                    continue
                if key == "v_eff":
                    if math.trunc(actual) != math.trunc(expected):
                        failures.append(f"{direction} {nominal:.0f} N INT(v_eff): golden {math.trunc(expected)} "
                                        f"computed {math.trunc(actual)} (raw {actual:.4f})")
                    continue
                if expected is None or actual is None:
                    if (expected is None) != (actual is None):
                        failures.append(f"{direction} {nominal:.0f} N {key}: golden {expected} computed {actual}")
                    continue
                dev = abs(actual - expected)
                if dev > QUANTITY_TOL[key]:
                    failures.append(f"{direction} {nominal:.0f} N {key}: golden {expected} computed {actual:.6f} "
                                    f"|dev| {dev:.2e} > {QUANTITY_TOL[key]}")
            dev_f1 = abs(got["forces"][0] - GOLDEN_F1[direction][i])
            if dev_f1 > QUANTITY_TOL["Std_Force"]:
                failures.append(f"{direction} {nominal:.0f} N Std_Force run 1: golden {GOLDEN_F1[direction][i]} "
                                f"computed {got['forces'][0]:.6f} |dev| {dev_f1:.2e}")
            dev_ustd = abs(got["u_std"] - GOLDEN_USTD[direction])
            if dev_ustd > QUANTITY_TOL["u_std"]:
                failures.append(f"{direction} {nominal:.0f} N u_std: golden {GOLDEN_USTD[direction]} "
                                f"computed {got['u_std']:.9f}")
    for i, reading in enumerate(Z_READINGS):
        f0 = reading / F_N * 100
        if abs(f0 - F0_EXPECTED[i]) > QUANTITY_TOL["f0"]:
            failures.append(f"f0 series {i + 1}: golden {F0_EXPECTED[i]} computed {f0}")
    if verbose:
        print(f"selftest: {len(NOMINALS) * len(DIRECTIONS)} points x 12 quantities + Std_Force, u_std and f0 "
              f"recomputed independently -> {'no disagreement' if not failures else str(len(failures)) + ' DISAGREEMENT(S)'}")
        for line in failures:
            print("   ", line)
    return failures


# --------------------------------------------------------------------------------------------
# Small writing helpers
# --------------------------------------------------------------------------------------------
def put(ws, row, col, value, font=None, fill=None, fmt=None, wrap=False, align=None):
    cell = ws.cell(row=row, column=col, value=value)
    if font:
        cell.font = font
    if fill:
        cell.fill = fill
    if fmt:
        cell.number_format = fmt
    if wrap or align:
        cell.alignment = Alignment(wrap_text=wrap, horizontal=align, vertical="center")
    return cell


def add_table(ws, name, row, col, headers, n_rows, calc=None, style="TableStyleLight9"):
    last_col = col + len(headers) - 1
    ref = f"{get_column_letter(col)}{row}:{get_column_letter(last_col)}{row + n_rows}"
    table = Table(displayName=name, ref=ref)
    for i, header in enumerate(headers, start=1):
        column = TableColumn(id=i, name=header)
        if calc and header in calc:
            column.calculatedColumnFormula = TableFormula(attr_text=xl(calc[header]).lstrip("="))
        table.tableColumns.append(column)
    table.autoFilter = AutoFilter(ref=ref)
    table.tableStyleInfo = TableStyleInfo(name=style, showRowStripes=True, showColumnStripes=False)
    ws.add_table(table)
    for i, header in enumerate(headers):
        put(ws, row, col + i, header, font=WHITE_BOLD, fill=HEAD, wrap=True, align="center")
    return ref


def widths(ws, spec):
    for column, width in spec.items():
        ws.column_dimensions[column].width = width


# --------------------------------------------------------------------------------------------
# Sheets
# --------------------------------------------------------------------------------------------
def build_config(ws, names):
    put(ws, 1, 1, "Config — every constant the workbook uses", font=TITLE)
    put(ws, 2, 1, "Nothing here is buried in a formula (design Rev.04 P4). ISO clause and formula numbers are "
                  "quoted from the approved design and were not re-checked against the standard text.", wrap=True)
    row = 4
    put(ws, row, 1, "ClassLimits — ISO 7500-1:2018 Table 2 (maximum permissible values, %)", font=BOLD)
    add_table(ws, "ClassLimits", row + 1, 1, ["Class", "q_lim", "b_lim", "v_lim", "f0_lim", "a_lim"], len(CLASS_LIMITS))
    for i, values in enumerate(CLASS_LIMITS):
        for j, value in enumerate(values):
            put(ws, row + 2 + i, 1 + j, value)

    row = 11
    put(ws, row, 1, "LowerLimit — lower limit of the range as a multiple of the resolution r", font=BOLD)
    add_table(ws, "LowerLimit", row + 1, 1, ["Class", "r_multiplier", "Source"], len(LOWER_LIMIT))
    for i, (cls, mult, src) in enumerate(LOWER_LIMIT):
        put(ws, row + 2 + i, 1, cls)
        put(ws, row + 2 + i, 2, mult)
        put(ws, row + 2 + i, 3, src)

    row = 18
    put(ws, row, 1, "CMC — accredited calibration and measurement capability, per direction", font=BOLD)
    put(ws, row, 4, "[EXCEL] Master-Force.xlsb Unc. Budget!R4:U8. The tiers are upper bounds in N: "
                    "<=100, >100 and <=2000, >2000 and <=247000.", wrap=True)
    add_table(ws, "CMC", row + 1, 1, ["Direction", "ForceMax_N", "CMC_pct"], len(CMC_ROWS))
    for i, (direction, bound, value) in enumerate(CMC_ROWS):
        put(ws, row + 2 + i, 1, direction)
        put(ws, row + 2 + i, 2, bound)
        put(ws, row + 2 + i, 3, value)

    row = 27
    put(ws, row, 1, "UnitConv — multiply a value in 'From' by Factor to get 'To'", font=BOLD)
    add_table(ws, "UnitConv", row + 1, 1, ["From", "To", "Factor", "Key"], len(UNIT_CONV))
    for i, (src, dst, factor) in enumerate(UNIT_CONV):
        put(ws, row + 2 + i, 1, src)
        put(ws, row + 2 + i, 2, dst)
        put(ws, row + 2 + i, 3, factor)
        put(ws, row + 2 + i, 4, f"{src}>{dst}")

    row = 34
    put(ws, row, 1, "Params — scalars used by the calculation sheets", font=BOLD)
    add_table(ws, "Params", row + 1, 1, ["Name", "Value", "Note"], len(PARAMS))
    first_value_row = row + 2
    for i, (name, value, note) in enumerate(PARAMS):
        put(ws, first_value_row + i, 1, name)
        put(ws, first_value_row + i, 2, value)
        put(ws, first_value_row + i, 3, note)
    for i, (name, _, _) in enumerate(PARAMS):
        names[f"Cfg{name}"] = f"Config!$B${first_value_row + i}"
    widths(ws, {"A": 22, "B": 14, "C": 52, "D": 60})


def build_setup(ws, names):
    labels = ["Job Information", "Job ID", "Title", "Status", "Staff", "Contact", "Received", "Appointment",
              "Completed", "", "Customer Information", "Company / Organization", "Customer Code", "Address",
              "Contact Person", "Phone", "Email", "", "Equipment", "Name", "Manufacturer", "Model",
              "Serial Number", "Calibration Point", "Calibration Date", "Resolution", "Unit",
              "Calibration Methods", "Accessories", "Location", "Remark", "Certificate Number"]
    for i, label in enumerate(labels, start=1):
        if label:
            put(ws, i, 1, label, font=BOLD if i in (1, 11, 19) else None)
    # The LIMS Copy button writes against these labels; only the values the reference dataset needs are filled.
    put(ws, 2, 2, JOB_NO)
    put(ws, 25, 2, CAL_DATE, fmt="yyyy-mm-dd")
    put(ws, 26, 2, UUC_RESOLUTION)
    put(ws, 27, 2, UUC_UNIT)

    put(ws, 1, 4, "Note:", font=BOLD)
    put(ws, 1, 5, "นำข้อมูลงานจาก")
    put(ws, 1, 7, "https://scs-lims.web.app")
    put(ws, 1, 10, "โดยดำเนินการดังต่อไปนี้")
    put(ws, 2, 5, "1. Log in เข้าเว็บไซต์โดยใช้รหัสผ่านที่ได้รับ")
    put(ws, 3, 5, "2. คลิกแถบเมนู Jobs (กดบริเวณโลโก้ 🛢 มุมบนซ้ายเมนูเพื่อขยายแถบเมนู)")
    put(ws, 4, 5, "3. เลือกงานที่ต้องการดึงข้อมูล > คลิกแถบ equipments > คลิกปุ่ม Copy (ไอคอน ⿻) ")
    put(ws, 5, 5, "> คลิกที่ Job Information (Highlight สีเหลือง) > กดปุ่ม Crtl + V")
    put(ws, 6, 5, "4. ข้อมูลจะปรากฎในคอลัมน์ B ของหน้านี้ และจะถูกลิงค์ไปยังชีทอื่นที่ตั้งค่าไว้")
    put(ws, 8, 5, "กรณีที่มีการอัพเดทข้อมูล เช่น เพิ่มเติมข้อมูลโหลดเซลล์, เปลี่ยนแปลง Serial Number, เพิ่ม Certificate No.")
    put(ws, 9, 5, "ให้ดำเนินการตามข้อ 3 อีกครั้ง")

    put(ws, 12, 4, "Job parameters — V2", font=BOLD)
    put(ws, 12, 5, "(these replace constants that used to be buried in formulas)")
    put(ws, 13, 4, "Directions calibrated")
    put(ws, 13, 5, TENSION)
    put(ws, 14, 5, COMPRESSION)
    put(ws, 16, 4, "Increasing runs per point")
    put(ws, 16, 5, RUN_COUNT)
    put(ws, 17, 4, "Decreasing run recorded?")
    put(ws, 17, 5, "Yes")
    put(ws, 18, 4, "Target class (ISO 7500-1 Table 2)")
    put(ws, 18, 5, TARGET_CLASS)
    put(ws, 19, 4, "F_N — maximum force of the calibrated range")
    put(ws, 19, 5, F_N)
    put(ws, 20, 4, "F_N unit (= UUC unit, B27)")
    put(ws, 20, 5, "=IF($B$27=\"\",\"\",$B$27)")
    put(ws, 21, 4, "Paste Check", font=BOLD)
    paste_check = ('=IF(TRIM($B$2&"")="","Job ID (B2) is empty",'
                   'IF(NOT(ISNUMBER($B$25)),"Calibration Date (B25) is not a date",'
                   'IF(NOT(ISNUMBER($B$26)),"Resolution (B26) is not a number",'
                   'IF($B$26<=0,"Resolution (B26) must be greater than 0",'
                   'IF(COUNTIF(UnitConv[From],$B$27)=0,"Unit (B27) is not one of the UnitConv units","OK")))))')
    put(ws, 21, 5, paste_check, font=BOLD)
    put(ws, 22, 4, "Std Info Rev")
    put(ws, 22, 5, "Seeded from LCDB of Master-Force.xlsb (SHA-256 F4602F46…, 2026-07-24 16:09:14); "
                   "ranges per Phase 42A Rev.02")
    put(ws, 23, 4, "Verify dataset")
    put(ws, 23, 5, f"{JOB_NO} real readings, both directions; Z rows synthetic — see the Verify sheet")
    ws.conditional_formatting.add("E21", FormulaRule(formula=['$E$21<>"OK"'], fill=BAD))
    ws.conditional_formatting.add("E21", FormulaRule(formula=['$E$21="OK"'], fill=GOOD))

    names["SetJobNo"] = "Setup!$B$2"
    names["SetCalDate"] = "Setup!$B$25"
    names["SetResolution"] = "Setup!$B$26"
    names["SetUnit"] = "Setup!$B$27"
    names["DirectionList"] = "Setup!$E$13:$E$15"
    names["SetRunCount"] = "Setup!$E$16"
    names["SetDecreasing"] = "Setup!$E$17"
    names["SetTargetClass"] = "Setup!$E$18"
    names["SetFN"] = "Setup!$E$19"
    widths(ws, {"A": 24, "B": 34, "D": 34, "E": 46})


def build_std_info(ws, names):
    put(ws, 1, 1, "Std Info — reference standards, snapshot for this job (replaces LCDB)", font=TITLE)
    put(ws, 2, 1, "Paste a LIMS export over the table. Deg1/Deg2/Deg3 are the polynomial coefficients; "
                  "u_cal/uA/uB/uC are the uncertainty components in %. RangeMin/RangeMax are in N.", wrap=True)
    headers = ["Code", "Name", "Type", "Direction", "RangeText", "RangeMin", "RangeMax", "Unit_In", "Unit_Out",
               "CalDate", "DueDate", "CertNo", "Traceability", "Manufacturer", "Model", "Accessories",
               "SerialNo", "Resolution", "u_cal", "uA", "uB", "uC", "Deg1", "Deg2", "Deg3"]
    add_table(ws, "StdInfo", 4, 1, headers, len(DIRECTIONS))
    for r, direction in enumerate(DIRECTIONS):
        std = STD_INFO[direction]
        for c, header in enumerate(headers):
            value = std[header]
            fmt = None
            if header in ("Deg1", "Deg2", "Deg3"):
                fmt = "0.000000000000000"
            elif header in ("u_cal", "uA", "uB", "uC"):
                fmt = "0.00000"
            elif header == "Resolution":
                fmt = "0.00000000"
            elif header in ("CalDate", "DueDate"):
                fmt = "yyyy-mm-dd"
            put(ws, 5 + r, 1 + c, value, fmt=fmt)
    names["StdCodeList"] = "StdInfo[Code]"
    widths(ws, {"A": 42, "B": 18, "C": 12, "D": 13, "E": 12, "N": 34, "O": 12, "P": 46, "W": 22, "X": 22, "Y": 22})


RAW_HEADERS = ["Direction", "Point", "Nominal", "Run", "StdCode", "UUC_Reading", "Std_Signal", "Std_Force",
               "Temp", "RH", "Note", "RowKey", "Key", "Kind", "Series", "UnitFactor", "q_i", "q_mean_pt", "q_dev2",
               "Chk1_StdSame", "Chk2_LowerLimit", "Chk3_StdRange", "Chk4_StdCal", "Chk5_Temp",
               "Chk6_Method", "Chk7_Duplicate"]
RAW_ENTRY_COLUMNS = 11


def raw_rows():
    """The reference dataset, one row per (Direction, Point, Run)."""
    rows = []
    for direction in DIRECTIONS:
        code = STD_CODE[direction]
        for index, nominal in enumerate(NOMINALS):
            sig = SIGNALS[direction][index]
            for run in range(1, RUN_COUNT + 1):
                rows.append(dict(Direction=direction, Point=index + 1, Nominal=float(nominal), Run=run,
                                 StdCode=code, UUC_Reading=float(nominal), Std_Signal=sig[run - 1],
                                 Temp=TEMP[direction][run - 1], RH=RH[direction][run - 1], Note=""))
            if sig[3] is not None:
                rows.append(dict(Direction=direction, Point=index + 1, Nominal=float(nominal), Run="D",
                                 StdCode=code, UUC_Reading=float(nominal), Std_Signal=sig[3],
                                 Temp=TEMP[direction][RUN_COUNT - 1], RH=RH[direction][RUN_COUNT - 1],
                                 Note="decreasing series"))
        for series in range(1, RUN_COUNT + 1):
            rows.append(dict(Direction=direction, Point=0, Nominal=0.0, Run=f"Z{series}", StdCode="",
                             UUC_Reading=Z_READINGS[series - 1], Std_Signal="",
                             Temp=TEMP[direction][series - 1], RH=RH[direction][series - 1],
                             Note="SYNTHETIC residual reading (see Verify)"))
    return rows


def build_raw(ws, names, data_rows):
    put(ws, 1, 1, "Raw — one row per reading (Direction x Point x Run)", font=TITLE)
    put(ws, 2, 1, "Type in the white columns only. Run is 1, 2, 3 … for the increasing series, D for the "
                  "decreasing series, and Z1, Z2, Z3 … for the residual indication read about 30 s AFTER the "
                  "force is completely removed at the end of series 1, 2, 3 … (ISO 7500-1:2018 6.4.5 as cited "
                  "in the approved design). A Z row has Nominal = 0, the residual in UUC_Reading and an empty "
                  "Std_Signal; f0 is computed from it per series.", wrap=True, fill=NOTE_FILL)
    put(ws, 3, 1, "q uses UUC_Reading, the force the machine indicates (ISO Table 1), not the nominal. "
                  "Chk6 flags any row where the two differ, which is the ISO 6.4.4 method (b) case.", wrap=True)
    ws.row_dimensions[2].height = 58

    calc = {
        "Std_Force": ('=IF(OR({sig}="",{code}=""),"",'
                      '(XLOOKUP({code},StdInfo[Code],StdInfo[Deg1])*{sig}'
                      '+XLOOKUP({code},StdInfo[Code],StdInfo[Deg2])*{sig}^2'
                      '+XLOOKUP({code},StdInfo[Code],StdInfo[Deg3])*{sig}^3)*{factor})').format(
            sig=this("RawData", "Std_Signal"), code=this("RawData", "StdCode"),
            factor=this("RawData", "UnitFactor")),
        "RowKey": f'={this("RawData", "Direction")}&"|"&{this("RawData", "Point")}&"|"&{this("RawData", "Run")}',
        "Key": f'={this("RawData", "Direction")}&"|"&{this("RawData", "Point")}',
        "Kind": ('=IF({run}="D","DEC",IF(LEFT({run},1)="Z","ZERO",IF(ISNUMBER({run}),"INC","?")))').format(
            run=this("RawData", "Run")),
        "Series": ('=IF(ISNUMBER({run}),{run},IF(LEFT({run},1)="Z",IFERROR(VALUE(MID({run},2,4)),""),'
                   'IF({run}="D",MAXIFS(RawData[Run],RawData[Key],{key}),"")))').format(
            run=this("RawData", "Run"), key=this("RawData", "Key")),
        "UnitFactor": ('=IF({code}="","",XLOOKUP(XLOOKUP({code},StdInfo[Code],StdInfo[Unit_Out])&">"&SetUnit,'
                       'UnitConv[Key],UnitConv[Factor]))').format(code=this("RawData", "StdCode")),
        "q_i": ('=IF({kind}<>"INC","",IF(OR({force}="",{read}=""),"",({read}-{force})/{force}*100))').format(
            kind=this("RawData", "Kind"), force=this("RawData", "Std_Force"), read=this("RawData", "UUC_Reading")),
        "q_mean_pt": ('=IF({kind}<>"INC","",AVERAGEIFS(RawData[q_i],RawData[Direction],{dir},RawData[Point],{pt},'
                      'RawData[Kind],"INC"))').format(kind=this("RawData", "Kind"), dir=this("RawData", "Direction"),
                                                      pt=this("RawData", "Point")),
        # Kept inside RawData on purpose: a calculated column that reaches into another table's calculated
        # column (RelErr[q]) makes Excel refuse the file, so the point mean is computed here instead.
        "q_dev2": ('=IF({q}="","",({q}-{mean})^2)').format(q=this("RawData", "q_i"),
                                                           mean=this("RawData", "q_mean_pt")),
        "Chk1_StdSame": ('=IF({kind}="ZERO","-",IF(SUMPRODUCT((RawData[Key]={key})*(RawData[Kind]<>"ZERO")'
                         '*(RawData[StdCode]<>{code}))>0,"MIXED STD AT POINT","OK"))').format(
            kind=this("RawData", "Kind"), key=this("RawData", "Key"), code=this("RawData", "StdCode")),
        "Chk2_LowerLimit": ('=IF({kind}="ZERO","-",IF({nom}="","",IF({nom}>=SetResolution*'
                            'XLOOKUP(SetTargetClass,LowerLimit[Class],LowerLimit[r_multiplier]),"OK",'
                            '"BELOW LOWER LIMIT "&TEXT(SetResolution*XLOOKUP(SetTargetClass,LowerLimit[Class],'
                            'LowerLimit[r_multiplier]),"0.###")&" "&SetUnit)))').format(
            kind=this("RawData", "Kind"), nom=this("RawData", "Nominal")),
        "Chk3_StdRange": ('=IF({kind}="ZERO","-",IF({code}="","NO STD",'
                          'IF(AND(XLOOKUP({code},StdInfo[Code],StdInfo[Direction])={dir},'
                          '{nom}*XLOOKUP(SetUnit&">N",UnitConv[Key],UnitConv[Factor])>='
                          'XLOOKUP({code},StdInfo[Code],StdInfo[RangeMin]),'
                          '{nom}*XLOOKUP(SetUnit&">N",UnitConv[Key],UnitConv[Factor])<='
                          'XLOOKUP({code},StdInfo[Code],StdInfo[RangeMax])),"OK",'
                          'TRIM(IF(XLOOKUP({code},StdInfo[Code],StdInfo[Direction])={dir},"",'
                          '"DIRECTION MISMATCH; ")&IF(AND({nom}*XLOOKUP(SetUnit&">N",UnitConv[Key],'
                          'UnitConv[Factor])>=XLOOKUP({code},StdInfo[Code],StdInfo[RangeMin]),'
                          '{nom}*XLOOKUP(SetUnit&">N",UnitConv[Key],UnitConv[Factor])<='
                          'XLOOKUP({code},StdInfo[Code],StdInfo[RangeMax])),"","OUT OF STD RANGE")))))').format(
            kind=this("RawData", "Kind"), code=this("RawData", "StdCode"), dir=this("RawData", "Direction"),
            nom=this("RawData", "Nominal")),
        "Chk4_StdCal": ('=IF({kind}="ZERO","-",IF({code}="","NO STD",IF(SetCalDate="","NO CALIBRATION DATE",'
                        'IF(AND(XLOOKUP({code},StdInfo[Code],StdInfo[DueDate])>=SetCalDate,'
                        'XLOOKUP({code},StdInfo[Code],StdInfo[CertNo])<>""),"OK",'
                        'TRIM(IF(XLOOKUP({code},StdInfo[Code],StdInfo[DueDate])>=SetCalDate,"","STD OVERDUE; ")'
                        '&IF(XLOOKUP({code},StdInfo[Code],StdInfo[CertNo])<>"","","CERT NO MISSING"))))))').format(
            kind=this("RawData", "Kind"), code=this("RawData", "StdCode")),
        "Chk5_Temp": ('=IF({temp}="","TEMP NOT RECORDED",IF(OR({temp}<CfgTempMin_C,{temp}>CfgTempMax_C),'
                      '"TEMP OUTSIDE "&CfgTempMin_C&"-"&CfgTempMax_C&" C",'
                      'IF(MAXIFS(RawData[Temp],RawData[Direction],{dir},RawData[Series],{ser})'
                      '-MINIFS(RawData[Temp],RawData[Direction],{dir},RawData[Series],{ser})>CfgTempSpreadMax_C,'
                      '"TEMP SPREAD OVER "&CfgTempSpreadMax_C&" C IN SERIES","OK")))').format(
            temp=this("RawData", "Temp"), dir=this("RawData", "Direction"), ser=this("RawData", "Series")),
        "Chk6_Method": ('=IF({kind}="ZERO","-",IF(OR({read}="",{nom}=""),"",IF({read}={nom},"OK",'
                        '"READING <> NOMINAL (ISO 6.4.4 method b)")))').format(
            kind=this("RawData", "Kind"), read=this("RawData", "UUC_Reading"), nom=this("RawData", "Nominal")),
        "Chk7_Duplicate": ('=IF(COUNTIFS(RawData[Direction],{dir},RawData[Point],{pt},RawData[Run],{run})>1,'
                           '"DUPLICATE ROW","OK")').format(dir=this("RawData", "Direction"),
                                                           pt=this("RawData", "Point"), run=this("RawData", "Run")),
    }
    header_row = 5
    add_table(ws, "RawData", header_row, 1, RAW_HEADERS, len(data_rows), calc=calc)
    for r, row in enumerate(data_rows):
        excel_row = header_row + 1 + r
        for c, header in enumerate(RAW_HEADERS):
            col = c + 1
            if header in row:
                fmt = None
                if header in ("Nominal", "UUC_Reading"):
                    fmt = "0.0##"
                elif header == "Std_Signal":
                    fmt = "0.00000"
                put(ws, excel_row, col, row[header], fmt=fmt)
            else:
                fmt = {"Std_Force": "0.000000", "q_i": "0.00000", "q_mean_pt": "0.00000",
                       "q_dev2": "0.00000000", "UnitFactor": "0.###"}.get(header)
                put(ws, excel_row, col, xl(calc[header]), fill=GREY, fmt=fmt)
    first = header_row + 1
    last = header_row + len(data_rows)
    dv_dir = DataValidation(type="list", formula1="=DirectionList", allow_blank=True, showErrorMessage=True)
    ws.add_data_validation(dv_dir)
    dv_dir.add(f"A{first}:A{last}")
    dv_run = DataValidation(type="list", formula1='"1,2,3,4,5,D,Z1,Z2,Z3,Z4,Z5"', allow_blank=True,
                            showErrorMessage=True)
    ws.add_data_validation(dv_run)
    dv_run.add(f"D{first}:D{last}")
    dv_code = DataValidation(type="list", formula1="=StdCodeList", allow_blank=True, showErrorMessage=True)
    ws.add_data_validation(dv_code)
    dv_code.add(f"E{first}:E{last}")
    for col in [get_column_letter(RAW_HEADERS.index(h) + 1) for h in RAW_HEADERS if h.startswith("Chk")]:
        ws.conditional_formatting.add(f"{col}{first}:{col}{last}",
                                      FormulaRule(formula=[f'AND(${col}{first}<>"",${col}{first}<>"OK",${col}{first}<>"-")'],
                                                  fill=BAD))
    ws.freeze_panes = f"A{first}"
    widths(ws, {"A": 13, "B": 7, "C": 10, "D": 6, "E": 38, "F": 12, "G": 11, "H": 13, "I": 7, "J": 7, "K": 24,
                "L": 18, "M": 14, "N": 7, "O": 7, "P": 10, "Q": 10, "R": 10, "S": 12, "T": 18, "U": 20,
                "V": 26, "W": 20, "X": 20, "Y": 26, "Z": 15})
    return calc


REL_HEADERS = ["Key", "Direction", "Point", "n", "Nominal", "NominalCheck", "StdCode", "F_i", "F_avg", "n_rev",
               "F_rev", "F_dec", "q", "q_max", "q_min", "b", "v", "a", "Class_q", "Class_b", "Class_v",
               "Class_a", "Class_point", "XO_Partner", "XO_dq", "XO_lim_b", "XO_lim_U", "XO_Result"]


def build_relerr(ws, names, header_row=5):
    put(ws, 1, 1, "RelErr — one row per (Direction, Point), aggregated from RawData", font=TITLE)
    put(ws, 2, 1, "Aggregation uses AVERAGEIFS / MAXIFS / MINIFS, so changing the number of runs needs no "
                  "formula edit. Rows are a fixed grid of the Setup direction list x "
                  f"{MAX_POINTS} points; rows with no data stay blank.", wrap=True)
    put(ws, 3, 1, "b = MAX(q1..qn) - MIN(q1..qn)  ISO 7500-1 Formula (14)   ·   "
                  "v = (F' - F)/F x 100  Formula (8), F the increasing force of the reversed run   ·   "
                  "a = r/F_i x 100", wrap=True)
    idx = f"ROW()-{header_row}"
    calc = {
        "Key": f'=IF({this("RelErr","Direction")}="","",{this("RelErr","Direction")}&"|"&{this("RelErr","Point")})',
        "Direction": f'=IFERROR(INDEX(DirectionList,INT(({idx}-1)/{MAX_POINTS})+1),"")',
        "Point": f'=MOD({idx}-1,{MAX_POINTS})+1',
        "n": ('=IF({dir}="","",COUNTIFS(RawData[Direction],{dir},RawData[Point],{pt},RawData[Kind],"INC"))').format(
            dir=this("RelErr", "Direction"), pt=this("RelErr", "Point")),
        "Nominal": ('=IF(N({n})=0,"",AVERAGEIFS(RawData[Nominal],RawData[Direction],{dir},RawData[Point],{pt},'
                    'RawData[Kind],"INC"))').format(n=this("RelErr", "n"), dir=this("RelErr", "Direction"),
                                                    pt=this("RelErr", "Point")),
        "NominalCheck": ('=IF(N({n})=0,"",IF(MAXIFS(RawData[Nominal],RawData[Direction],{dir},RawData[Point],{pt})='
                         'MINIFS(RawData[Nominal],RawData[Direction],{dir},RawData[Point],{pt}),"OK",'
                         '"NOMINAL VARIES AT POINT"))').format(n=this("RelErr", "n"),
                                                               dir=this("RelErr", "Direction"), pt=this("RelErr", "Point")),
        "StdCode": f'=IF(N({this("RelErr","n")})=0,"",XLOOKUP({this("RelErr","Key")},RawData[Key],RawData[StdCode]))',
        "F_i": ('=IF(N({n})=0,"",AVERAGEIFS(RawData[UUC_Reading],RawData[Direction],{dir},RawData[Point],{pt},'
                'RawData[Kind],"INC"))').format(n=this("RelErr", "n"), dir=this("RelErr", "Direction"),
                                                pt=this("RelErr", "Point")),
        "F_avg": ('=IF(N({n})=0,"",AVERAGEIFS(RawData[Std_Force],RawData[Direction],{dir},RawData[Point],{pt},'
                  'RawData[Kind],"INC"))').format(n=this("RelErr", "n"), dir=this("RelErr", "Direction"),
                                                  pt=this("RelErr", "Point")),
        "n_rev": ('=IF(N({n})=0,"",MAXIFS(RawData[Run],RawData[Direction],{dir},RawData[Point],{pt},'
                  'RawData[Kind],"INC"))').format(n=this("RelErr", "n"), dir=this("RelErr", "Direction"),
                                                  pt=this("RelErr", "Point")),
        "F_rev": ('=IF(N({n})=0,"",AVERAGEIFS(RawData[Std_Force],RawData[Direction],{dir},RawData[Point],{pt},'
                  'RawData[Run],{rev}))').format(n=this("RelErr", "n"), dir=this("RelErr", "Direction"),
                                                 pt=this("RelErr", "Point"), rev=this("RelErr", "n_rev")),
        "F_dec": ('=IF(COUNTIFS(RawData[Direction],{dir},RawData[Point],{pt},RawData[Kind],"DEC")=0,"",'
                  'AVERAGEIFS(RawData[Std_Force],RawData[Direction],{dir},RawData[Point],{pt},'
                  'RawData[Kind],"DEC"))').format(dir=this("RelErr", "Direction"), pt=this("RelErr", "Point")),
        "q": ('=IF(N({n})=0,"",AVERAGEIFS(RawData[q_i],RawData[Direction],{dir},RawData[Point],{pt},'
              'RawData[Kind],"INC"))').format(n=this("RelErr", "n"), dir=this("RelErr", "Direction"),
                                              pt=this("RelErr", "Point")),
        "q_max": ('=IF(N({n})=0,"",MAXIFS(RawData[q_i],RawData[Direction],{dir},RawData[Point],{pt},'
                  'RawData[Kind],"INC"))').format(n=this("RelErr", "n"), dir=this("RelErr", "Direction"),
                                                  pt=this("RelErr", "Point")),
        "q_min": ('=IF(N({n})=0,"",MINIFS(RawData[q_i],RawData[Direction],{dir},RawData[Point],{pt},'
                  'RawData[Kind],"INC"))').format(n=this("RelErr", "n"), dir=this("RelErr", "Direction"),
                                                  pt=this("RelErr", "Point")),
        "b": f'=IF(N({this("RelErr","n")})=0,"",{this("RelErr","q_max")}-{this("RelErr","q_min")})',
        "v": ('=IF(OR({dec}="",{rev}=""),"",({dec}-{rev})/{rev}*100)').format(
            dec=this("RelErr", "F_dec"), rev=this("RelErr", "F_rev")),
        "a": f'=IF(N({this("RelErr","n")})=0,"",SetResolution/{this("RelErr","F_i")}*100)',
        "Class_q": ('=IF(N({n})=0,"",IF(COUNTIFS(ClassLimits[q_lim],">="&ABS({q}))=0,"N/A",'
                    'MINIFS(ClassLimits[Class],ClassLimits[q_lim],">="&ABS({q}))))').format(
            n=this("RelErr", "n"), q=this("RelErr", "q")),
        "Class_b": ('=IF(N({n})=0,"",IF(COUNTIFS(ClassLimits[b_lim],">="&ABS({b}))=0,"N/A",'
                    'MINIFS(ClassLimits[Class],ClassLimits[b_lim],">="&ABS({b}))))').format(
            n=this("RelErr", "n"), b=this("RelErr", "b")),
        "Class_v": ('=IF({v}="","",IF(COUNTIFS(ClassLimits[v_lim],">="&ABS({v}))=0,"N/A",'
                    'MINIFS(ClassLimits[Class],ClassLimits[v_lim],">="&ABS({v}))))').format(v=this("RelErr", "v")),
        "Class_a": ('=IF(N({n})=0,"",IF(COUNTIFS(ClassLimits[a_lim],">="&ABS({a}))=0,"N/A",'
                    'MINIFS(ClassLimits[Class],ClassLimits[a_lim],">="&ABS({a}))))').format(
            n=this("RelErr", "n"), a=this("RelErr", "a")),
        "Class_point": ('=IF(N({n})=0,"",IF(OR({cq}="N/A",{cb}="N/A",{cv}="N/A",{ca}="N/A"),"N/A",'
                        'MAX(N({cq}),N({cb}),N({cv}),N({ca}))))').format(
            n=this("RelErr", "n"), cq=this("RelErr", "Class_q"), cb=this("RelErr", "Class_b"),
            cv=this("RelErr", "Class_v"), ca=this("RelErr", "Class_a")),
        "XO_Partner": ('=IF(N({n})=0,"",IF(COUNTIFS(RelErr[Direction],{dir},RelErr[Nominal],{nom},RelErr[Point],'
                       '"<>"&{pt},RelErr[StdCode],"<>"&{code})=0,"",MINIFS(RelErr[Point],RelErr[Direction],{dir},'
                       'RelErr[Nominal],{nom},RelErr[Point],"<>"&{pt},RelErr[StdCode],"<>"&{code})))').format(
            n=this("RelErr", "n"), dir=this("RelErr", "Direction"), nom=this("RelErr", "Nominal"),
            pt=this("RelErr", "Point"), code=this("RelErr", "StdCode")),
        "XO_dq": ('=IF({xo}="","",ABS({q}-XLOOKUP({dir}&"|"&{xo},RelErr[Key],RelErr[q])))').format(
            xo=this("RelErr", "XO_Partner"), q=this("RelErr", "q"), dir=this("RelErr", "Direction")),
        "XO_lim_b": ('=IF({xo}="","",XLOOKUP(SetTargetClass,ClassLimits[Class],ClassLimits[b_lim]))').format(
            xo=this("RelErr", "XO_Partner")),
        "XO_lim_U": ('=IF({xo}="","",SQRT(XLOOKUP({key},UncBudget[Key],UncBudget[U])^2'
                     '+XLOOKUP({dir}&"|"&{xo},UncBudget[Key],UncBudget[U])^2))').format(
            xo=this("RelErr", "XO_Partner"), key=this("RelErr", "Key"), dir=this("RelErr", "Direction")),
        "XO_Result": ('=IF({xo}="","-",IF(OR({dq}<={lb},{dq}<={lu}),"OK",'
                      '"CROSSOVER DIFFERENCE TOO LARGE (ISO 6.5.3)"))').format(
            xo=this("RelErr", "XO_Partner"), dq=this("RelErr", "XO_dq"), lb=this("RelErr", "XO_lim_b"),
            lu=this("RelErr", "XO_lim_U")),
    }
    n_rows = MAX_DIR_SLOTS * MAX_POINTS
    add_table(ws, "RelErr", header_row, 1, REL_HEADERS, n_rows, calc=calc)
    fmts = {"F_i": "0.000", "F_avg": "0.000000", "F_rev": "0.000000", "F_dec": "0.000000", "q": "0.00000",
            "q_max": "0.00000", "q_min": "0.00000", "b": "0.00000", "v": "0.0000", "a": "0.0000",
            "Nominal": "0.0##", "XO_dq": "0.00000", "XO_lim_b": "0.000", "XO_lim_U": "0.00000"}
    for r in range(n_rows):
        for c, header in enumerate(REL_HEADERS):
            put(ws, header_row + 1 + r, 1 + c, xl(calc[header]), fill=GREY, fmt=fmts.get(header))
    ws.freeze_panes = f"D{header_row + 1}"
    widths(ws, {"A": 16, "B": 13, "C": 6, "D": 5, "E": 10, "F": 20, "G": 38, "H": 10, "I": 12, "J": 7,
                "K": 12, "L": 12, "M": 10, "N": 10, "O": 10, "P": 10, "Q": 10, "R": 9, "S": 9, "T": 9,
                "U": 9, "V": 9, "W": 12, "X": 12, "Y": 10, "Z": 10, "AA": 10, "AB": 34})
    return calc, header_row + 1 + n_rows


def build_relerr_blocks(ws, start_row):
    """f0 per (Direction, series) and the ISO §7 coverage check, below the RelErr table."""
    row = start_row + 2
    put(ws, row, 1, "f0 — relative zero error, ONE value per (Direction, series), ISO Formula (5)", font=BOLD)
    put(ws, row, 6, "F_i0 is the residual indication from that series' Z row; f0 = F_i0 / F_N x 100. "
                    "The class is decided on the worst series.", wrap=True)
    header_row = row + 1
    idx = f"ROW()-{header_row}"
    calc = {
        "Key": f'=IF({this("F0Block","Direction")}="","",{this("F0Block","Direction")}&"|"&{this("F0Block","Series")})',
        "Direction": f'=IFERROR(INDEX(DirectionList,INT(({idx}-1)/{RUN_COUNT + 2})+1),"")',
        "Series": f'=MOD({idx}-1,{RUN_COUNT + 2})+1',
        "F_i0": ('=IF({dir}="","",IF(COUNTIFS(RawData[Direction],{dir},RawData[Kind],"ZERO",RawData[Series],{ser})'
                 '=0,"",SUMIFS(RawData[UUC_Reading],RawData[Direction],{dir},RawData[Kind],"ZERO",'
                 'RawData[Series],{ser})))').format(dir=this("F0Block", "Direction"), ser=this("F0Block", "Series")),
        "f0_pct": f'=IF({this("F0Block","F_i0")}="","",{this("F0Block","F_i0")}/SetFN*100)',
        "f0_abs": f'=IF({this("F0Block","f0_pct")}="","",ABS({this("F0Block","f0_pct")}))',
        "Class_f0": ('=IF({f0}="","",IF(COUNTIFS(ClassLimits[f0_lim],">="&{ab})=0,"N/A",'
                     'MINIFS(ClassLimits[Class],ClassLimits[f0_lim],">="&{ab})))').format(
            f0=this("F0Block", "f0_pct"), ab=this("F0Block", "f0_abs")),
        "Worst_in_direction": ('=IF({dir}="","",MAXIFS(F0Block[f0_abs],F0Block[Direction],{dir}))').format(
            dir=this("F0Block", "Direction")),
    }
    headers = ["Key", "Direction", "Series", "F_i0", "f0_pct", "f0_abs", "Class_f0", "Worst_in_direction"]
    n_rows = MAX_DIR_SLOTS * (RUN_COUNT + 2)
    add_table(ws, "F0Block", header_row, 1, headers, n_rows, calc=calc)
    for r in range(n_rows):
        for c, header in enumerate(headers):
            put(ws, header_row + 1 + r, 1 + c, xl(calc[header]), fill=GREY,
                fmt="0.00000" if header.startswith("f0") else None)

    row = header_row + n_rows + 2
    put(ws, row, 1, "Coverage — the calibrated range must cover 20 % to 100 % of F_N (ISO 7500-1 §7)", font=BOLD)
    header_row2 = row + 1
    idx2 = f"ROW()-{header_row2}"
    calc2 = {
        "Direction": f'=IFERROR(INDEX(DirectionList,{idx2}),"")',
        "Min_Nominal": ('=IF({dir}="","",IF(COUNTIFS(RawData[Direction],{dir},RawData[Kind],"INC")=0,"",'
                        'MINIFS(RawData[Nominal],RawData[Direction],{dir},RawData[Kind],"INC")))').format(
            dir=this("Coverage", "Direction")),
        "Max_Nominal": ('=IF({dir}="","",IF(COUNTIFS(RawData[Direction],{dir},RawData[Kind],"INC")=0,"",'
                        'MAXIFS(RawData[Nominal],RawData[Direction],{dir},RawData[Kind],"INC")))').format(
            dir=this("Coverage", "Direction")),
        "Low_Target": f'=IF({this("Coverage","Direction")}="","",SetFN*CfgRangeCoverLowPct/100)',
        "High_Target": f'=IF({this("Coverage","Direction")}="","",SetFN*CfgRangeCoverHighPct/100)',
        "Points_in_band": ('=IF({dir}="","",COUNTIFS(RawData[Direction],{dir},RawData[Kind],"INC",'
                           'RawData[Nominal],">="&{lo},RawData[Nominal],"<="&{hi}))').format(
            dir=this("Coverage", "Direction"), lo=this("Coverage", "Low_Target"), hi=this("Coverage", "High_Target")),
        "Result": ('=IF({lo}="","",IF(AND({mn}<={lo},{mx}>={hi}),"OK",'
                   '"RANGE DOES NOT COVER 20-100 % OF F_N"))').format(
            lo=this("Coverage", "Low_Target"), mn=this("Coverage", "Min_Nominal"),
            mx=this("Coverage", "Max_Nominal"), hi=this("Coverage", "High_Target")),
    }
    headers2 = ["Direction", "Min_Nominal", "Max_Nominal", "Low_Target", "High_Target", "Points_in_band", "Result"]
    add_table(ws, "Coverage", header_row2, 1, headers2, MAX_DIR_SLOTS, calc=calc2)
    for r in range(MAX_DIR_SLOTS):
        for c, header in enumerate(headers2):
            put(ws, header_row2 + 1 + r, 1 + c, xl(calc2[header]), fill=GREY)
    return dict(f0_calc=calc, f0_header=header_row, cov_calc=calc2, cov_header=header_row2)


UNC_HEADERS = ["Key", "Direction", "Point", "Nominal", "StdCode", "n", "s", "u_rep", "a_F", "a_Z", "u_res",
               "u_cal", "uA", "uB", "uC", "u_std", "u_c", "v_eff", "k", "k_note", "U", "U_prime",
               "Nominal_N", "CMC_tier", "CMC", "U_report"]


def build_uncbudget(ws, names, header_row=5):
    put(ws, 1, 1, "UncBudget — one row per (Direction, Point)", font=TITLE)
    put(ws, 2, 1, "u_rep = s/SQRT(n)  ISO 7500-1 C.2.2   ·   u_res = SQRT((a_F/(2*SQRT(3)))^2+(a_Z/(2*SQRT(3)))^2)  "
                  "Formula (C.3)   ·   u_std = SQRT(u_cal^2+uA^2+uB^2+uC^2)  Formula (C.4)   ·   "
                  "U' = k*SQRT(2)*u_c  C.2.6", wrap=True)
    put(ws, 3, 1, "k = TINV(0.0455, v_eff); Excel truncates the degrees of freedom to an integer, which is the "
                  "behaviour the golden values were computed with. When every run agrees exactly, s = 0 and "
                  "v_eff is undefined: k falls back to the Config value and k_note says so.", wrap=True)
    idx = f"ROW()-{header_row}"
    calc = {
        "Key": f'=IF({this("UncBudget","Direction")}="","",{this("UncBudget","Direction")}&"|"&{this("UncBudget","Point")})',
        "Direction": f'=IFERROR(INDEX(DirectionList,INT(({idx}-1)/{MAX_POINTS})+1),"")',
        "Point": f'=MOD({idx}-1,{MAX_POINTS})+1',
        "Nominal": f'=IF(N({this("UncBudget","n")})=0,"",XLOOKUP({this("UncBudget","Key")},RelErr[Key],RelErr[Nominal]))',
        "StdCode": f'=IF(N({this("UncBudget","n")})=0,"",XLOOKUP({this("UncBudget","Key")},RelErr[Key],RelErr[StdCode]))',
        "n": f'=IF({this("UncBudget","Direction")}="","",XLOOKUP({this("UncBudget","Key")},RelErr[Key],RelErr[n]))',
        "s": ('=IF(N({n})=0,"",SQRT(SUMIFS(RawData[q_dev2],RawData[Direction],{dir},RawData[Point],{pt},'
              'RawData[Kind],"INC")/({n}-1)))').format(n=this("UncBudget", "n"), dir=this("UncBudget", "Direction"),
                                                       pt=this("UncBudget", "Point")),
        "u_rep": f'=IF(N({this("UncBudget","n")})=0,"",{this("UncBudget","s")}/SQRT({this("UncBudget","n")}))',
        "a_F": f'=IF(N({this("UncBudget","n")})=0,"",XLOOKUP({this("UncBudget","Key")},RelErr[Key],RelErr[a]))',
        "a_Z": f'=IF(N({this("UncBudget","n")})=0,"",{this("UncBudget","a_F")})',
        "u_res": ('=IF(N({n})=0,"",SQRT(({af}/(2*SQRT(3)))^2+({az}/(2*SQRT(3)))^2))').format(
            n=this("UncBudget", "n"), af=this("UncBudget", "a_F"), az=this("UncBudget", "a_Z")),
        "u_cal": f'=IF({this("UncBudget","StdCode")}="","",XLOOKUP({this("UncBudget","StdCode")},StdInfo[Code],StdInfo[u_cal]))',
        "uA": f'=IF({this("UncBudget","StdCode")}="","",XLOOKUP({this("UncBudget","StdCode")},StdInfo[Code],StdInfo[uA]))',
        "uB": f'=IF({this("UncBudget","StdCode")}="","",XLOOKUP({this("UncBudget","StdCode")},StdInfo[Code],StdInfo[uB]))',
        "uC": f'=IF({this("UncBudget","StdCode")}="","",XLOOKUP({this("UncBudget","StdCode")},StdInfo[Code],StdInfo[uC]))',
        "u_std": ('=IF({code}="","",SQRT({uc}^2+{ua}^2+{ub}^2+{ucc}^2))').format(
            code=this("UncBudget", "StdCode"), uc=this("UncBudget", "u_cal"), ua=this("UncBudget", "uA"),
            ub=this("UncBudget", "uB"), ucc=this("UncBudget", "uC")),
        "u_c": ('=IF(N({n})=0,"",SQRT({ur}^2+{ures}^2+{ustd}^2))').format(
            n=this("UncBudget", "n"), ur=this("UncBudget", "u_rep"), ures=this("UncBudget", "u_res"),
            ustd=this("UncBudget", "u_std")),
        "v_eff": ('=IF(N({n})=0,"",IF({ur}=0,"",{ucm}^4/({ur}^4/({n}-1))))').format(
            n=this("UncBudget", "n"), ur=this("UncBudget", "u_rep"), ucm=this("UncBudget", "u_c")),
        "k": ('=IF(N({n})=0,"",IF({ur}=0,Cfgk_if_s_zero,TINV(CfgTwoTailedP,{ve})))').format(
            n=this("UncBudget", "n"), ur=this("UncBudget", "u_rep"), ve=this("UncBudget", "v_eff")),
        "k_note": ('=IF(N({n})=0,"",IF({ur}=0,"s = 0, k set to "&Cfgk_if_s_zero&" (runs agree exactly)",'
                   '"TINV("&CfgTwoTailedP&", INT("&TEXT({ve},"0.0000")&"))"))').format(
            n=this("UncBudget", "n"), ur=this("UncBudget", "u_rep"), ve=this("UncBudget", "v_eff")),
        "U": f'=IF(N({this("UncBudget","n")})=0,"",{this("UncBudget","k")}*{this("UncBudget","u_c")})',
        "U_prime": f'=IF(N({this("UncBudget","n")})=0,"",{this("UncBudget","k")}*SQRT(2)*{this("UncBudget","u_c")})',
        "Nominal_N": ('=IF(N({n})=0,"",{nom}*XLOOKUP(SetUnit&">N",UnitConv[Key],UnitConv[Factor]))').format(
            n=this("UncBudget", "n"), nom=this("UncBudget", "Nominal")),
        "CMC_tier": ('=IF(N({n})=0,"",IF(COUNTIFS(CMC[Direction],{dir},CMC[ForceMax_N],">="&{nn})=0,"",'
                     'MINIFS(CMC[ForceMax_N],CMC[Direction],{dir},CMC[ForceMax_N],">="&{nn})))').format(
            n=this("UncBudget", "n"), dir=this("UncBudget", "Direction"), nn=this("UncBudget", "Nominal_N")),
        "CMC": ('=IF(N({n})=0,"",IF({tier}="","OUT OF CMC SCOPE",SUMIFS(CMC[CMC_pct],CMC[Direction],{dir},'
                'CMC[ForceMax_N],{tier})))').format(n=this("UncBudget", "n"), tier=this("UncBudget", "CMC_tier"),
                                                    dir=this("UncBudget", "Direction")),
        "U_report": ('=IF(N({n})=0,"",IF(NOT(ISNUMBER({cmc})),"CMC?",TEXT(ROUNDUP(MAX({u},{cmc}),CfgU_SigFigs-1-'
                     'INT(LOG10(ABS(MAX({u},{cmc}))))),"0."&REPT("0",MAX(0,CfgU_SigFigs-1-'
                     'INT(LOG10(ABS(MAX({u},{cmc})))))))))').format(
            n=this("UncBudget", "n"), cmc=this("UncBudget", "CMC"), u=this("UncBudget", "U")),
    }
    n_rows = MAX_DIR_SLOTS * MAX_POINTS
    add_table(ws, "UncBudget", header_row, 1, UNC_HEADERS, n_rows, calc=calc)
    fmts = {"s": "0.00000", "u_rep": "0.00000", "a_F": "0.0000", "a_Z": "0.0000", "u_res": "0.00000",
            "u_cal": "0.00000", "uA": "0.00000", "uB": "0.00000", "uC": "0.00000", "u_std": "0.000000",
            "u_c": "0.00000", "v_eff": "0.0000", "k": "0.0000", "U": "0.00000", "U_prime": "0.00000",
            "CMC": "0.00", "Nominal": "0.0##", "Nominal_N": "0.0##"}
    for r in range(n_rows):
        for c, header in enumerate(UNC_HEADERS):
            put(ws, header_row + 1 + r, 1 + c, xl(calc[header]), fill=GREY, fmt=fmts.get(header))
    ws.freeze_panes = f"D{header_row + 1}"
    widths(ws, {"A": 16, "B": 13, "C": 6, "D": 10, "E": 38, "F": 5, "G": 10, "H": 10, "I": 9, "J": 9, "K": 10,
                "L": 9, "M": 9, "N": 9, "O": 9, "P": 10, "Q": 10, "R": 13, "S": 9, "T": 30, "U": 10, "V": 10,
                "W": 11, "X": 10, "Y": 8, "Z": 10})
    return calc


# --------------------------------------------------------------------------------------------
# Verify — the clause 7.11.2 evidence: locked dataset, calculation trace, comparison, fingerprints
# --------------------------------------------------------------------------------------------
def _raw(rowkey, col):
    return f'XLOOKUP("{rowkey}",RawData[RowKey],RawData[{col}])'


def _rel(key, col):
    return f'XLOOKUP("{key}",RelErr[Key],RelErr[{col}])'


def _unc(key, col):
    return f'XLOOKUP("{key}",UncBudget[Key],UncBudget[{col}])'


def _std(code, col):
    return f'XLOOKUP("{code}",StdInfo[Code],StdInfo[{col}])'


def _f0(key, col):
    return f'XLOOKUP("{key}",F0Block[Key],F0Block[{col}])'


def _addr(sheet, expr):
    return f'"{sheet}!"&CELL("address",{expr})'


def _tx(expr, fmt):
    return f'TEXT({expr},"{fmt}")'


def _join(parts, sep=' &" + "& '):
    return sep.join(parts)


TRACE_HEADERS = ["Direction", "Point", "Nominal", "Quantity", "ISO ref", "Symbolic formula",
                 "Formula with values substituted", "Computed", "Expected", "Deviation", "Tolerance",
                 "Mode", "OK", "Inputs from"]


def trace_rows():
    """One row per computed quantity: symbolic formula, the same formula with values, and the result."""
    rows = []
    for direction in DIRECTIONS:
        code = STD_CODE[direction]
        for i, nominal in enumerate(NOMINALS):
            point = i + 1
            key = f"{direction}|{point}"
            gq, gb, ga, gv, gu_rep, gu_res, gu_c, gv_eff, gk, gU, gUp, gUrep = GOLDEN[direction][i]
            sig = SIGNALS[direction][i]
            inc_runs = [str(r) for r in range(1, RUN_COUNT + 1)]
            runs = inc_runs + (["D"] if sig[3] is not None else [])
            n_expr = _rel(key, "n")

            def rk(run):
                return f"{key}|{run}"

            def add(quantity, iso, symbolic, substituted, computed, expected=None, tol=None, mode=None, source=""):
                rows.append(dict(direction=direction, point=point, nominal=nominal, quantity=quantity, iso=iso,
                                 symbolic=symbolic, substituted=substituted, computed=computed,
                                 expected=expected, tol=tol,
                                 mode=mode or ("TRACE" if expected is None else "NUM"), source=source))

            for run in runs:
                sub = ('="("&' + _tx(_std(code, "Deg1"), "0.000000000000") + '&" x "&' + _tx(_raw(rk(run), "Std_Signal"), "0.00000")
                       + '&" + "&' + _tx(_std(code, "Deg2"), "0.000000000000") + '&" x "&' + _tx(_raw(rk(run), "Std_Signal"), "0.00000") + '&"^2"'
                       + '&" + "&' + _tx(_std(code, "Deg3"), "0.000000000000") + '&" x "&' + _tx(_raw(rk(run), "Std_Signal"), "0.00000") + '&"^3)"'
                       + '&" x "&' + _tx(_raw(rk(run), "UnitFactor"), "0.###"))
                add(f"Std_Force run {run}", "Deg1/Deg2/Deg3 from StdInfo, factor from UnitConv",
                    "Std_Force = (Deg1 x R + Deg2 x R^2 + Deg3 x R^3) x unit factor", sub,
                    "=" + _raw(rk(run), "Std_Force"),
                    expected=GOLDEN_F1[direction][i] if run == "1" else None,
                    tol=QUANTITY_TOL["Std_Force"] if run == "1" else None,
                    source="=" + _addr("Raw", _raw(rk(run), "Std_Signal")) + '&"; "&' + _addr("Std Info", _std(code, "Deg1")))
            for run in inc_runs:
                sub = ('="("&' + _tx(_raw(rk(run), "UUC_Reading"), "0.0##") + '&" - "&' + _tx(_raw(rk(run), "Std_Force"), "0.000000")
                       + '&") / "&' + _tx(_raw(rk(run), "Std_Force"), "0.000000") + '&" x 100"')
                add(f"q_{run}", "q = (F_i - F)/F x 100", "q_i = (F_i - F_std) / F_std x 100", sub,
                    "=" + _raw(rk(run), "q_i"),
                    source="=" + _addr("Raw", _raw(rk(run), "UUC_Reading")) + '&"; "&' + _addr("Raw", _raw(rk(run), "Std_Force")))
            add("q", "mean of the q_i",
                "q = (q_1 + ... + q_n) / n",
                '="("&' + _join([_tx(_raw(rk(r), "q_i"), "0.000000") for r in inc_runs]) + '&") / "&' + _tx(n_expr, "0"),
                "=" + _rel(key, "q"), gq, QUANTITY_TOL["q"],
                source="=" + _addr("Raw", _raw(rk("1"), "q_i")) + '&" ... "&' + _addr("Raw", _raw(rk(inc_runs[-1]), "q_i")))
            add("b", "Formula (14)", "b = q_max - q_min",
                "=" + _tx(_rel(key, "q_max"), "0.000000") + '&" - "&' + _tx(_rel(key, "q_min"), "0.000000"),
                "=" + _rel(key, "b"), gb, QUANTITY_TOL["b"],
                source="=" + _addr("RelErr", _rel(key, "q_max")) + '&"; "&' + _addr("RelErr", _rel(key, "q_min")))
            add("v", "Formula (8)", "v = (F' - F) / F x 100, F the increasing force of the reversed run",
                '="("&' + _tx(_rel(key, "F_dec"), "0.000000") + '&" - "&' + _tx(_rel(key, "F_rev"), "0.000000")
                + '&") / "&' + _tx(_rel(key, "F_rev"), "0.000000") + '&" x 100"',
                "=" + _rel(key, "v"), gv, QUANTITY_TOL["v"] if gv is not None else None,
                source="=" + _addr("RelErr", _rel(key, "F_dec")) + '&"; "&' + _addr("RelErr", _rel(key, "F_rev")))
            add("a", "relative resolution", "a = r / F_i x 100",
                "=" + _tx("SetResolution", "0.0###") + '&" / "&' + _tx(_rel(key, "F_i"), "0.0##") + '&" x 100"',
                "=" + _rel(key, "a"), ga, QUANTITY_TOL["a"],
                source="=" + _addr("Setup", "SetResolution") + '&"; "&' + _addr("RelErr", _rel(key, "F_i")))
            add("s", "standard deviation of the q_i", "s = SQRT( SUM((q_i - q)^2) / (n - 1) )",
                '="SQRT(("&' + _join([_tx(_raw(rk(r), "q_dev2"), "0.00000000") for r in inc_runs])
                + '&") / ("&' + _tx(n_expr, "0") + '&" - 1))"',
                "=" + _unc(key, "s"),
                source="=" + _addr("Raw", _raw(rk("1"), "q_dev2")) + '&"; "&' + _addr("Raw", _raw(rk("1"), "q_mean_pt")))
            add("u_rep", "C.2.2", "u_rep = s / SQRT(n)",
                "=" + _tx(_unc(key, "s"), "0.000000") + '&" / SQRT("&' + _tx(n_expr, "0") + '&")"',
                "=" + _unc(key, "u_rep"), gu_rep, QUANTITY_TOL["u_rep"],
                source="=" + _addr("UncBudget", _unc(key, "s")))
            add("u_res", "Formula (C.3)", "u_res = SQRT( (a_F/(2 x SQRT(3)))^2 + (a_Z/(2 x SQRT(3)))^2 )",
                '="SQRT(("&' + _tx(_unc(key, "a_F"), "0.000000") + '&" / (2 x SQRT(3)))^2 + ("&'
                + _tx(_unc(key, "a_Z"), "0.000000") + '&" / (2 x SQRT(3)))^2)"',
                "=" + _unc(key, "u_res"), gu_res, QUANTITY_TOL["u_res"],
                source="=" + _addr("UncBudget", _unc(key, "a_F")) + '&"; "&' + _addr("UncBudget", _unc(key, "a_Z")))
            add("u_std", "Formula (C.4)", "u_std = SQRT( u_cal^2 + uA^2 + uB^2 + uC^2 )",
                '="SQRT("&' + _tx(_unc(key, "u_cal"), "0.00000") + '&"^2 + "&' + _tx(_unc(key, "uA"), "0.00000")
                + '&"^2 + "&' + _tx(_unc(key, "uB"), "0.00000") + '&"^2 + "&' + _tx(_unc(key, "uC"), "0.00000") + '&"^2)"',
                "=" + _unc(key, "u_std"), GOLDEN_USTD[direction], QUANTITY_TOL["u_std"],
                source="=" + _addr("Std Info", _std(code, "u_cal")))
            add("u_c", "combined standard uncertainty", "u_c = SQRT( u_rep^2 + u_res^2 + u_std^2 )",
                '="SQRT("&' + _tx(_unc(key, "u_rep"), "0.000000") + '&"^2 + "&' + _tx(_unc(key, "u_res"), "0.000000")
                + '&"^2 + "&' + _tx(_unc(key, "u_std"), "0.000000") + '&"^2)"',
                "=" + _unc(key, "u_c"), gu_c, QUANTITY_TOL["u_c"],
                source="=" + _addr("UncBudget", _unc(key, "u_rep")) + '&"; "&' + _addr("UncBudget", _unc(key, "u_std")))
            add("v_eff", "Welch-Satterthwaite", "v_eff = u_c^4 / ( u_rep^4 / (n - 1) )",
                "=" + _tx(_unc(key, "u_c"), "0.000000") + '&"^4 / ("&' + _tx(_unc(key, "u_rep"), "0.000000")
                + '&"^4 / ("&' + _tx(n_expr, "0") + '&" - 1))"',
                "=" + _unc(key, "v_eff"), gv_eff, 0, mode="INT",
                source="=" + _addr("UncBudget", _unc(key, "u_c")) + '&"; "&' + _addr("UncBudget", _unc(key, "u_rep")))
            add("k", "C.2.5 (Excel truncates the df)", "k = TINV(two-tailed p, INT(v_eff))",
                '="TINV("&' + _tx("CfgTwoTailedP", "0.0000") + '&", INT("&' + _tx(_unc(key, "v_eff"), "0.0000") + '&"))"',
                "=" + _unc(key, "k"), gk, QUANTITY_TOL["k"],
                source="=" + _addr("Config", "CfgTwoTailedP") + '&"; "&' + _addr("UncBudget", _unc(key, "v_eff")))
            add("U", "expanded uncertainty", "U = k x u_c",
                "=" + _tx(_unc(key, "k"), "0.0000") + '&" x "&' + _tx(_unc(key, "u_c"), "0.000000"),
                "=" + _unc(key, "U"), gU, QUANTITY_TOL["U"],
                source="=" + _addr("UncBudget", _unc(key, "k")) + '&"; "&' + _addr("UncBudget", _unc(key, "u_c")))
            add("U'", "C.2.6", "U' = k x SQRT(2) x u_c",
                "=" + _tx(_unc(key, "k"), "0.0000") + '&" x SQRT(2) x "&' + _tx(_unc(key, "u_c"), "0.000000"),
                "=" + _unc(key, "U_prime"), gUp, QUANTITY_TOL["U_prime"],
                source="=" + _addr("UncBudget", _unc(key, "k")) + '&"; "&' + _addr("UncBudget", _unc(key, "u_c")))
            add("U_report", "MAX(U, CMC), rounded up to 2 significant figures",
                "U_report = ROUNDUP( MAX(U, CMC), 2 significant figures )",
                '="ROUNDUP(MAX("&' + _tx(_unc(key, "U"), "0.00000") + '&", "&' + _tx(_unc(key, "CMC"), "0.00")
                + '&"), 2 significant figures)"',
                "=" + _unc(key, "U_report"), gUrep, None, mode="STR",
                source="=" + _addr("UncBudget", _unc(key, "U")) + '&"; "&' + _addr("UncBudget", _unc(key, "CMC")))
        for series in range(1, RUN_COUNT + 1):
            fkey = f"{direction}|{series}"
            rows.append(dict(direction=direction, point="", nominal="", quantity=f"f0 series {series}",
                             iso="Formula (5)", symbolic="f0 = F_i0 / F_N x 100",
                             substituted="=" + _tx(_f0(fkey, "F_i0"), "0.0###") + '&" / "&' + _tx("SetFN", "0")
                                         + '&" x 100"',
                             computed="=" + _f0(fkey, "f0_pct"), expected=F0_EXPECTED[series - 1],
                             tol=QUANTITY_TOL["f0"], mode="NUM",
                             source="=" + _addr("RelErr", _f0(fkey, "F_i0")) + '&"; "&' + _addr("Setup", "SetFN")))
    return rows


FLAG_EXPECTATIONS = [
    ("Raw rows in the reference dataset", '=COUNTA(RawData[RowKey])', 85),
    ("Z rows (residual indication)", '=COUNTIF(RawData[Kind],"ZERO")', 6),
    ("Points computed in RelErr", '=COUNTIFS(RelErr[n],">0")', 20),
    ("Chk1 rows that are not OK (mixed standard at a point)", '=COUNTIFS(RawData[Chk1_StdSame],"<>OK",RawData[Chk1_StdSame],"<>-")', 0),
    ("Chk2 rows that are not OK (below the lower limit)", '=COUNTIFS(RawData[Chk2_LowerLimit],"<>OK",RawData[Chk2_LowerLimit],"<>-")', 0),
    ("Chk3 rows flagged OUT OF STD RANGE (expected: 500-1500 N, both directions)", '=COUNTIF(RawData[Chk3_StdRange],"OUT OF STD RANGE")', 40),
    ("Chk3 rows that are OK", '=COUNTIF(RawData[Chk3_StdRange],"OK")', 39),
    ("Chk4 rows reporting CERT NO MISSING (no certificate number exists)", '=COUNTIF(RawData[Chk4_StdCal],"CERT NO MISSING")', 79),
    ("Chk5 rows that are not OK (temperature)", '=COUNTIFS(RawData[Chk5_Temp],"<>OK",RawData[Chk5_Temp],"<>-")', 0),
    ("Chk6 rows where the reading differs from the nominal", '=COUNTIF(RawData[Chk6_Method],"READING <> NOMINAL (ISO 6.4.4 method b)")', 0),
    ("Chk7 duplicate rows", '=COUNTIF(RawData[Chk7_Duplicate],"DUPLICATE ROW")', 0),
    ("Points whose class is not 0.5", '=COUNTIFS(RelErr[Class_point],"<>0.5",RelErr[Class_point],"<>")', 0),
    ("Directions whose 20-100 % coverage check is OK", '=COUNTIF(Coverage[Result],"OK")', 2),
    ("Crossover pairs found (one standard per point here)", '=COUNT(RelErr[XO_Partner])', 0),
    ("Rows where k fell back because s = 0", '=COUNTIF(UncBudget[k_note],"s = 0*")', 0),
    ("Setup Paste Check", "=Setup!$E$21", "OK"),
]


def build_verify(ws, fp_entries):
    put(ws, 1, 1, "Verify — ISO/IEC 17025 clause 7.11.2 validation evidence for the formulas in this workbook",
        font=TITLE)
    put(ws, 2, 1, "RESULT", font=BOLD)
    put(ws, 2, 2, '=IF(AND(COUNTIF(VerifyTrace[OK],"FAIL")=0,COUNTIF(VerifyFlags[OK],"FAIL")=0,'
                  'COUNTIF(VerifyFP[OK],"FAIL")=0),"PASS","FAIL")', font=Font(bold=True, size=20))
    ws.conditional_formatting.add("B2", FormulaRule(formula=['$B$2="PASS"'], fill=GOOD))
    ws.conditional_formatting.add("B2", FormulaRule(formula=['$B$2<>"PASS"'], fill=BAD))
    put(ws, 3, 1, "Failures", font=BOLD)
    put(ws, 3, 2, '=COUNTIF(VerifyTrace[OK],"FAIL")&" value(s), "&COUNTIF(VerifyFlags[OK],"FAIL")'
                  '&" flag expectation(s), "&COUNTIF(VerifyFP[OK],"FAIL")&" formula fingerprint(s)"')

    row = 5
    put(ws, row, 1, "1. Locked reference dataset", font=BOLD)
    notes = [
        f"Job {JOB_NO}, both directions, calibrated {CAL_DATE}. Every reading in Raw is a real recorded value "
        f"from that job; UUC_Reading equals Nominal on every row, as recorded.",
        "Z rows (the residual indication after unloading) are SYNTHETIC. The job recorded no post-unload "
        "reading, so f0 could not be exercised from real data. They are a test fixture, not lab data.",
        "Check 3 fires on the 500, 750, 1000, 1250 and 1500 N rows in both directions: the job used the "
        "2-20 kN standard below its calibrated range because the old workbook allowed only one standard per "
        "sheet. That is expected here and is the demonstration, not a bug.",
        "Check 4 reports CERT NO MISSING on every measured row: no certificate number exists for these "
        "standards yet (ISO 7500-1 §8.1 d requires one on the report).",
        "ISO clause and formula numbers quoted in this workbook come from the approved design; they were not "
        "re-checked against the text of the standard.",
    ]
    for note in notes:
        row += 1
        put(ws, row, 1, "-")
        put(ws, row, 2, note, wrap=True)
        ws.row_dimensions[row].height = 30

    row += 2
    put(ws, row, 1, "Validation stamp for job copies — paste into a job file as VALUES, not formulas", font=BOLD)
    for label in ("This formula set passed validation on (date)", "Approved by", "Formula fingerprint",
                  "Generated by", "Workbook file"):
        row += 1
        put(ws, row, 1, label)
        value = "scripts/build_force_workbook_v2.py" if label == "Generated by" else ""
        put(ws, row, 2, value, fill=NOTE_FILL)

    row += 2
    put(ws, row, 1, "2. Flag expectations — what the six checks must report on this dataset", font=BOLD)
    header_row = row + 1
    calc = {"OK": f'=IF({this("VerifyFlags","Actual")}={this("VerifyFlags","Expected")},"OK","FAIL")'}
    add_table(ws, "VerifyFlags", header_row, 1, ["Expectation", "Actual", "Expected", "OK"],
              len(FLAG_EXPECTATIONS), calc=calc)
    for i, (label, formula, expected) in enumerate(FLAG_EXPECTATIONS):
        r = header_row + 1 + i
        put(ws, r, 1, label)
        put(ws, r, 2, xl(formula))
        put(ws, r, 3, expected)
        put(ws, r, 4, xl(calc["OK"]), fill=GREY)
    ws.conditional_formatting.add(f"D{header_row + 1}:D{header_row + len(FLAG_EXPECTATIONS)}",
                                  FormulaRule(formula=[f'$D{header_row + 1}="FAIL"'], fill=BAD))
    row = header_row + len(FLAG_EXPECTATIONS) + 2

    put(ws, row, 1, "3. Formula fingerprints — one representative cell per calculation (clause 7.5.2)", font=BOLD)
    put(ws, row, 4, "The expected text is Excel's own rendering: the generator writes Table[[#This Row],[Col]] "
                    "and _xlfn. prefixes, Excel displays [@Col] without them.", wrap=True)
    header_row = row + 1
    calc = {"OK": f'=IF(EXACT({this("VerifyFP","Live FORMULATEXT")},{this("VerifyFP","Expected formula text")}),"OK","FAIL")'}
    add_table(ws, "VerifyFP", header_row, 1,
              ["Calculation", "Cell", "Expected formula text", "Live FORMULATEXT", "OK"], len(fp_entries), calc=calc)
    for i, (label, sheet, address, expected_text) in enumerate(fp_entries):
        r = header_row + 1 + i
        put(ws, r, 1, label)
        put(ws, r, 2, f"{sheet}!{address}")
        put(ws, r, 3, expected_text)
        quoted = f"'{sheet}'!{address}" if " " in sheet else f"{sheet}!{address}"
        put(ws, r, 4, xl(f"=FORMULATEXT({quoted})"), fill=GREY)
        put(ws, r, 5, xl(calc["OK"]), fill=GREY)
    ws.conditional_formatting.add(f"E{header_row + 1}:E{header_row + len(fp_entries)}",
                                  FormulaRule(formula=[f'$E{header_row + 1}="FAIL"'], fill=BAD))
    row = header_row + len(fp_entries) + 2

    put(ws, row, 1, "4. Calculation trace and expected-vs-computed", font=BOLD)
    put(ws, row, 6, "Every substituted expression is built from the same cells the real formula reads, so the "
                    "trace cannot drift away from the calculation it documents.", wrap=True)
    header_row = row + 1
    rows = trace_rows()
    calc = {
        "Deviation": ('=IF({mode}="NUM",IF(OR({c}="",{e}=""),"",ABS({c}-{e})),'
                      'IF({mode}="INT",ABS(INT({c})-INT({e})),""))').format(
            mode=this("VerifyTrace", "Mode"), c=this("VerifyTrace", "Computed"), e=this("VerifyTrace", "Expected")),
        "OK": ('=IF({mode}="TRACE","-",IF({mode}="STR",IF(EXACT({c}&"",{e}&""),"OK","FAIL"),'
               'IF({d}="","FAIL",IF({d}<={t},"OK","FAIL"))))').format(
            mode=this("VerifyTrace", "Mode"), c=this("VerifyTrace", "Computed"), e=this("VerifyTrace", "Expected"),
            d=this("VerifyTrace", "Deviation"), t=this("VerifyTrace", "Tolerance")),
    }
    add_table(ws, "VerifyTrace", header_row, 1, TRACE_HEADERS, len(rows), calc=calc)
    for i, item in enumerate(rows):
        r = header_row + 1 + i
        put(ws, r, 1, item["direction"])
        put(ws, r, 2, item["point"])
        put(ws, r, 3, item["nominal"])
        put(ws, r, 4, item["quantity"])
        put(ws, r, 5, item["iso"])
        put(ws, r, 6, item["symbolic"])
        put(ws, r, 7, xl(item["substituted"]))
        put(ws, r, 8, xl(item["computed"]), fmt="0.000000")
        put(ws, r, 9, item["expected"] if item["expected"] is not None else "")
        put(ws, r, 10, xl(calc["Deviation"]), fill=GREY, fmt="0.00E+00")
        put(ws, r, 11, item["tol"] if item["tol"] is not None else "", fmt="0.00E+00")
        put(ws, r, 12, item["mode"])
        put(ws, r, 13, xl(calc["OK"]), fill=GREY)
        put(ws, r, 14, xl(item["source"]) if item["source"] else "")
    ws.conditional_formatting.add(f"M{header_row + 1}:M{header_row + len(rows)}",
                                  FormulaRule(formula=[f'$M{header_row + 1}="FAIL"'], fill=BAD))
    ws.freeze_panes = f"A{header_row + 1}"
    widths(ws, {"A": 13, "B": 6, "C": 9, "D": 16, "E": 30, "F": 52, "G": 78, "H": 14, "I": 14, "J": 11,
                "K": 11, "L": 7, "M": 7, "N": 44})
    return len(rows)


def build_report(ws):
    put(ws, 1, 1, "Report — deliberately empty. Print layout, named-range packaging and the dynamic list of "
                  "reference standards are Phase 42B.", font=BOLD)


def build_signs(ws):
    put(ws, 1, 1, "Signs — reserved for the signature images (Phase 42B).", font=BOLD)


def fingerprint_entries(raw_calc, rel_calc, unc_calc, blocks):
    """One representative cell per calculation, with the formula text as Excel will render it."""
    raw_row, rel_row, unc_row = 6, 6, 6
    f0_row = blocks["f0_header"] + 1
    cov_row = blocks["cov_header"] + 1

    def col_letter(headers, name, ):
        return get_column_letter(headers.index(name) + 1)

    entries = []
    for name in ("Std_Force", "UnitFactor", "q_i", "q_mean_pt", "q_dev2", "Chk3_StdRange"):
        entries.append((f"Raw: {name}", "Raw", f"{col_letter(RAW_HEADERS, name)}{raw_row}",
                        excel_display(xl(raw_calc[name]), "RawData")))
    for name in ("q", "b", "v", "a", "Class_point"):
        entries.append((f"RelErr: {name}", "RelErr", f"{col_letter(REL_HEADERS, name)}{rel_row}",
                        excel_display(xl(rel_calc[name]), "RelErr")))
    f0_headers = ["Key", "Direction", "Series", "F_i0", "f0_pct", "f0_abs", "Class_f0", "Worst_in_direction"]
    entries.append(("RelErr: f0", "RelErr", f"{col_letter(f0_headers, 'f0_pct')}{f0_row}",
                    excel_display(xl(blocks["f0_calc"]["f0_pct"]), "F0Block")))
    cov_headers = ["Direction", "Min_Nominal", "Max_Nominal", "Low_Target", "High_Target", "Points_in_band", "Result"]
    entries.append(("RelErr: coverage 20-100 %", "RelErr", f"{col_letter(cov_headers, 'Result')}{cov_row}",
                    excel_display(xl(blocks["cov_calc"]["Result"]), "Coverage")))
    for name in ("s", "u_rep", "u_res", "u_std", "u_c", "v_eff", "k", "U", "U_prime", "CMC", "U_report"):
        entries.append((f"UncBudget: {name}", "UncBudget", f"{col_letter(UNC_HEADERS, name)}{unc_row}",
                        excel_display(xl(unc_calc[name]), "UncBudget")))
    return entries


def write_workbook(path):
    wb = openpyxl.Workbook()
    wb.remove(wb.active)
    sheets = {name: wb.create_sheet(name) for name in SHEETS}
    names = {}
    build_setup(sheets["Setup"], names)
    build_std_info(sheets["Std Info"], names)
    build_config(sheets["Config"], names)
    data = raw_rows()
    raw_calc = build_raw(sheets["Raw"], names, data)
    rel_calc, rel_end = build_relerr(sheets["RelErr"], names)
    blocks = build_relerr_blocks(sheets["RelErr"], rel_end)
    unc_calc = build_uncbudget(sheets["UncBudget"], names)
    build_report(sheets["Report"])
    build_signs(sheets["Signs"])
    n_trace = build_verify(sheets["Verify"], fingerprint_entries(raw_calc, rel_calc, unc_calc, blocks))
    for name, ref in names.items():
        wb.defined_names.add(DefinedName(name, attr_text=ref))
    wb.calculation.fullCalcOnLoad = True
    os.makedirs(os.path.dirname(path), exist_ok=True)
    wb.save(path)
    return dict(rows=len(data), trace=n_trace)


def main():
    parser = argparse.ArgumentParser(description="Build the Force workbook V2 (.xlsx)")
    parser.add_argument("--out", default=None, help="output path (default: Excel Master/force_workbook_v2.xlsx)")
    parser.add_argument("--test-only", action="store_true", help="run the independent recomputation and stop")
    args = parser.parse_args()

    failures = selftest()
    if failures:
        print("\nSTOP: the golden table and this script's independent computation disagree. "
              "Both numbers are printed above; the workbook was not written.")
        return 1
    if args.test_only:
        return 0
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    out = args.out or os.path.join(root, "Excel Master", "force_workbook_v2.xlsx")
    info = write_workbook(out)
    print(f"wrote {out} ({os.path.getsize(out):,} bytes): {info['rows']} Raw rows, {info['trace']} trace rows")
    return 0


if __name__ == "__main__":
    sys.exit(main())
