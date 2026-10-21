/**
 * forceIso7500Rev3Template.ts
 *
 * Phase 54C2: "Force ISO 7500-1 Rev.3" — Rev.2 (forceIso7500CertificateTemplate.ts,
 * unchanged) plus what the data-record PDF (54C3) needs:
 *   - the builder decimals the owner set on the live Rev.2 (F1, F2, F3, F3R = 2;
 *     QM, B, V = 3; A = 4; K, REPU = 2, fixed), so the certificate keeps its numbers;
 *   - 12 columns of the Excel UncBudget sheet that Rev.2 lacks (G, H, L, M, O, P,
 *     R, S, U, V, X, Y), at the END of section M, after PTNZ;
 *   - 19 report text blocks holding the per-direction header values of the data
 *     record (values only, no labels).
 * The owner imports it with scripts/importRecorderTemplate.ts (export
 * FORCE_REV3_TEMPLATE); phase54c2ForceRev3Template.test.ts proves every column on
 * the 49I golden data and every filled block.
 *
 * Owner decisions 2026-10-21: the name; the 12 columns after PTNZ; the 19 blocks,
 * including four deliberate differences from the Excel:
 *   - UncBudget E4 prints a fixed "N" though the values are in kN → DUNIT = the
 *     reporting unit;
 *   - RawData H13 prints r converted, 5 decimals ("0.00001") → DRES = r as
 *     recorded, "0.01 N";
 *   - RelErr B44/E44/H44 print 5 decimals ("0.02000") → DZ = as typed, "0.02";
 *   - RelErr D49–D51 print "2.0" → "2", as on the certificate.
 * The standard's mV/V at residual zero is not recorded in LIMS (the data record
 * prints "-"), so nothing is added for it.
 *
 * Every character outside ASCII is written with String.fromCharCode, so no
 * editor or tool can change it silently.
 */

import type { RecordColumn, RecorderTemplate, ReportBlock } from '../../../types';
import { FORCE_CERT_COLUMNS, FORCE_CERT_REPORT_BLOCKS, FORCE_CERT_TEMPLATE } from './forceIso7500CertificateTemplate';

const PRIME = String.fromCharCode(0x2032); // ′

// ── Section M: Rev.2's columns with the owner's decimals ────────────────────

/** Owner decision 2026-10-21: the decimals set in the builder on the live Rev.2. Nothing else was changed. */
const DECIMALS: Record<string, number> = { F1: 2, F2: 2, F3: 2, F3R: 2, QM: 3, B: 3, V: 3, A: 4, K: 2, REPU: 2 };

/** `"-" if M_PT == 0 else ` — the zero row shows a dash, as in the Excel (forceIso7500Template.ts). */
const X = '"-" if M_PT == 0 else ';

/** id, label, expression — Excel UncBudget G, H, L, M, O, P, R, S, U, V, X, Y. */
const UNC_BUDGET_COLUMNS: Array<[string, string, string]> = [
  ['SQ', 'Eval., s(q) (%)', `${X}STDEV(M_Q1, M_Q2, M_Q3)`],
  ['HREP', 'Dist. factor u_rep', `${X}SQRT(3)`],
  ['ERES', 'Eval. (aF, aZ) (%)', `${X}RSS(M_AZ, M_AF)`],
  ['MRES', 'Dist. factor u_res', `${X}SQRT(3)`],
  // O–Y: no dash; the Excel computes them on the zero row too, as Rev.2's UCAL..USTD.
  ['UCERT', 'Cal. uncert. of std (%)', 'STD_K4'],
  ['PCAL', 'Dist. factor u_cal', '2'],
  ['TDRIFT', 'Temp. drift x dT (%)', 'M_DT * STD_K1'],
  ['STEMP', 'Dist. factor u_temp', 'SQRT(3)'],
  ['DSTD', 'Drift of std (%)', 'STD_K2'],
  ['VDRIFT', 'Dist. factor u_drift', 'SQRT(3)'],
  ['LIN', 'Lin. approx. (%)', 'STD_K3'],
  ['YLIN', 'Dist. factor u_lin', 'SQRT(3)'],
];

export const FORCE_REV3_COLUMNS: RecordColumn[] = [
  ...FORCE_CERT_COLUMNS.map((column) =>
    DECIMALS[column.id] === undefined
      ? column
      : { ...column, numberFormat: { notation: 'fixed' as const, decimals: DECIMALS[column.id] } },
  ),
  // No numberFormat: 54C3 sets data-record decimals on the PDF element.
  ...UNC_BUDGET_COLUMNS.map(([id, label, expression], i) => ({
    id,
    label,
    order: FORCE_CERT_COLUMNS.length + i,
    type: 'formula' as const,
    expression,
  })),
];

// ── The data record's header values ─────────────────────────────────────────

/**
 * A round of this direction: Tension R1..R8, Compression R9..R16 (Run 1 start/end,
 * Run 2, Run 3, Run 3′). The other direction's round is never read.
 */
const round = (tension: number) => `ENV_TEMP_R${tension} if DIR_IS_T == 1 else ENV_TEMP_R${tension + 8}`;
/** Run 3′: "-" when REV is not ticked, without reading its rounds (they may not be recorded). */
const run3Prime = (tension: number) => `{"-" if REC_REV == 0 else NUMTEXT(${round(tension)})}`;

/** id, label, text — values only, no labels. */
const TEXTS: Array<[string, string, string]> = [
  ['DFN', 'Data record: F_N', '{NUMTEXT(SUMMARY_FN)}'],
  ['DUNIT', 'Data record: unit', '{DIR_UNIT}'],
  ['DRES', 'Data record: r', '{NUMTEXT(UUC_RES)} {UUC_UNIT}'],
  ['DDT', 'Data record: dT max', '{FIXED(col_max(M_DT), 1)}'],
  ['DTS1', 'Data record: start temp. Run 1', `{NUMTEXT(${round(1)})}`],
  ['DTS2', 'Data record: start temp. Run 2', `{NUMTEXT(${round(3)})}`],
  ['DTS3', 'Data record: start temp. Run 3', `{NUMTEXT(${round(5)})}`],
  ['DTS4', `Data record: start temp. Run 3${PRIME}`, run3Prime(7)],
  ['DTE1', 'Data record: end temp. Run 1', `{NUMTEXT(${round(2)})}`],
  ['DTE2', 'Data record: end temp. Run 2', `{NUMTEXT(${round(4)})}`],
  ['DTE3', 'Data record: end temp. Run 3', `{NUMTEXT(${round(6)})}`],
  ['DTE4', `Data record: end temp. Run 3${PRIME}`, run3Prime(8)],
  ['DZ1', 'Data record: residual zero Run 1', '{NUMTEXT(DIR_IN_Z1)}'],
  ['DZ2', 'Data record: residual zero Run 2', '{NUMTEXT(DIR_IN_Z2)}'],
  ['DZ3', 'Data record: residual zero Run 3', '{NUMTEXT(DIR_IN_Z3)}'],
  ['DF0', 'Data record: f0', '{FIXED(SUMMARY_F0, 3)}'],
  ['DF0CLS', 'Data record: class f0', '{NUMTEXT(SUMMARY_F0CLSN) if SUMMARY_F0CLSN < 99 else "N/A"}'],
  ['DWORST', 'Data record: worst class', '{NUMTEXT(SUMMARY_WORSTN) if SUMMARY_WORSTN < 99 else "N/A"}'],
  ['DOVERALL', 'Data record: overall class', '{SUMMARY_CLS}'],
];

export const FORCE_REV3_REPORT_BLOCKS: ReportBlock[] = [
  ...FORCE_CERT_REPORT_BLOCKS,
  ...TEXTS.map(([id, label, text], i) => ({
    id,
    label,
    order: FORCE_CERT_REPORT_BLOCKS.length + i,
    kind: 'text' as const,
    columns: [],
    defaultRowCount: 0,
    text,
  })),
];

export const FORCE_REV3_TEMPLATE: RecorderTemplate = {
  ...FORCE_CERT_TEMPLATE,
  id: 'force-iso-7500-1-rev3',
  name: 'Force ISO 7500-1 Rev.3',
  sections: [{ ...FORCE_CERT_TEMPLATE.sections[0], columns: FORCE_REV3_COLUMNS }],
  reportBlocks: FORCE_REV3_REPORT_BLOCKS,
};
