/**
 * forceIso7500CertificateTemplate.ts
 *
 * Phase 50H1: "Force ISO 7500-1 Rev.2" — the 49I Force template
 * (forceIso7500Template.ts, unchanged) plus the certificate sentences of the
 * Excel Report sheet as 13 report text blocks, and three helper columns those
 * sentences read. The owner imports it with scripts/importRecorderTemplate.ts
 * (export FORCE_CERT_TEMPLATE); phase50h1ForceCertificateText.test.ts proves
 * every filled sentence on the 49I golden data.
 *
 * Every character outside ASCII is written with String.fromCharCode, so no
 * editor or tool can change it silently.
 */

import type { RecordColumn, RecorderTemplate, ReportBlock } from '../../../types';
import { FORCE_COLUMNS, FORCE_TEMPLATE } from './forceIso7500Template';

const ch = (code: number) => String.fromCharCode(code);
const SUB_N = ch(0x2099); // ₙ
const SUB_0 = ch(0x2080); // ₀
const MACRON = ch(0x0304); // combining macron: q̄ = "q" + MACRON
const PRIME = ch(0x2032); // ′
const TIMES = ch(0x00d7); // ×
const PLUS_MINUS = ch(0x00b1); // ±
const ARROW = ch(0x2192); // →
const DEGREE = ch(0x00b0); // °
const EM_DASH = ch(0x2014); // —
const EN_DASH = ch(0x2013); // –

// ── Section M: three helper columns at the end ──────────────────────────────

const HELPER_COLUMNS: Array<[string, string, string]> = [
  // 50D3B §4, unchanged: a point below 20 % of F_N, and a point outside the CMC.
  ['B20', 'Below 20 %', '1 if M_PT > 0 and M_PT < 0.2 * SUMMARY_FN else 0'],
  ['NA', 'Not accredited', '1 if M_PT > 0 and M_CMC == "-" else 0'],
  // So col_min(M_PTNZ) is the smallest non-zero point (the zero row reads F_N).
  ['PTNZ', 'Point (non-zero)', 'M_PT if M_PT > 0 else SUMMARY_FN'],
];

export const FORCE_CERT_COLUMNS: RecordColumn[] = [
  ...FORCE_COLUMNS,
  ...HELPER_COLUMNS.map(([id, label, expression], i) => ({
    id,
    label,
    order: FORCE_COLUMNS.length + i,
    type: 'formula' as const,
    expression,
  })),
];

// ── The sentences ───────────────────────────────────────────────────────────

/** This direction's environment rounds, as the DT column picks them: Run 3′ only when ticked. */
const R = (n: number) => `ENV_TEMP_R${n}`;
const rounds = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => R(from + i)).join(', ');
const byDirection = (part: (from: number, to: number) => string) =>
  `(${part(1, 8)} if REC_REV == 1 else ${part(1, 6)}) if DIR_IS_T == 1 else ` +
  `(${part(9, 16)} if REC_REV == 1 else ${part(9, 14)})`;

/** m: the mean of the rounds to 0.1 °C. v: the larger distance from m to the highest or lowest round, to 0.1 °C. */
const mean = (from: number, to: number) => `ROUND(AVERAGE(${rounds(from, to)}), 1)`;
const halfSpread = (from: number, to: number) =>
  `ROUND(MAX(MAX(${rounds(from, to)}) - ${mean(from, to)}, ${mean(from, to)} - MIN(${rounds(from, to)})), 1)`;

/** A class number exists (99 = no class). */
const HAS_CLASS = 'SUMMARY_CLSN < 99';
const HAS_F0_CLASS = 'SUMMARY_F0CLSN < 99';
/** ISO 7500-1 Table 2: the largest permissible f0 for the class from f0 (as f0cls). */
const F0_LIMIT =
  '0.05 if SUMMARY_F0CLSN == 0.5 else (0.1 if SUMMARY_F0CLSN == 1 else (0.2 if SUMMARY_F0CLSN == 2 else 0.3))';

/** 50D3B §4, byte for byte (the test compares it with the RESULT file). */
const S1 =
  `Points within 20${EN_DASH}100 % of the calibrated range are assessed for classification in accordance with ISO 7500-1; results below 20 % are reported as supplementary information.`;
const C20 = 'col_sum(M_B20) >= 1 and col_sum(M_B20) < 5';
const CX = 'CROSSOVER_POINT(M_PT, M_STD) != ""';
const NA = 'col_sum(M_NA) > 0';
const REM_TEXT =
  `{"Remark: " if (${C20}) or (${CX}) or (${NA}) or REMARK != "" else ""}` +
  `{" ${S1}" if ${C20} else ""}` +
  `{" In accordance with ISO 7500-1 multi-range verification, the two " if ${CX} else ""}` +
  `{CROSSOVER_POINT(M_PT, M_STD)}` +
  `{" " if ${CX} else ""}` +
  `{DIR_UNIT if ${CX} else ""}` +
  `{" calibration points define the crossover between the low-capacity and high-capacity load cells." if ${CX} else ""}` +
  `{" Measurement results at the " if ${NA} else ""}` +
  `{POINTS_WHERE(M_PT, M_NA)}` +
  `{" " if ${NA} else ""}` +
  `{DIR_UNIT if ${NA} else ""}` +
  `{" point" if ${NA} else ""}` +
  `{"s" if col_sum(M_NA) > 1 else ""}` +
  `{" lie outside the laboratory's scope of accreditation and are therefore reported as non-accredited results." if ${NA} else ""}` +
  `{" " if REMARK != "" else ""}{REMARK}`;

/** id, label, text — in certificate order. */
const TEXTS: Array<[string, string, string]> = [
  [
    'MODE',
    'Mode of calibration',
    // Both ticked: one phrase, on the Tension sentence (the front page skips the empty one).
    '{("Tension and Compression" if DIR_IS_C == 0 else "") if REC_TENS == 1 and REC_COMP == 1 else DIR_NAME}',
  ],
  ['RANGE', 'Calibration range', '{DIR_NAME}: {NUMTEXT(col_min(M_PTNZ))}-{NUMTEXT(SUMMARY_FN)} {DIR_UNIT}'],
  [
    'ENV',
    'Environmental condition',
    `{DIR_NAME}: Temperature {FIXED(${byDirection(mean)}, 1)} ${PLUS_MINUS} {FIXED(${byDirection(halfSpread)}, 1)} ${DEGREE}C`,
  ],
  ['RES', 'Machine resolution', 'Machine Resolution, r:   {NUMTEXT(UUC_RES)} {UUC_UNIT}'],
  [
    'LLV',
    'Lower limit of verification',
    `{"The Lower Limit of Verification = r ${TIMES} " if ${HAS_CLASS} else "-"}` +
      `{NUMTEXT(llv(SUMMARY_CLSN)) if ${HAS_CLASS} else ""}` +
      `{" = " if ${HAS_CLASS} else ""}` +
      `{NUMTEXT(SUMMARY_LLV) if ${HAS_CLASS} else ""}` +
      `{" " if ${HAS_CLASS} else ""}` +
      `{DIR_UNIT if ${HAS_CLASS} else ""}` +
      `{" for class " if ${HAS_CLASS} else ""}` +
      `{NUMTEXT(SUMMARY_CLSN) if ${HAS_CLASS} else ""}`,
  ],
  ['FN', 'Maximum force note', `F${SUB_N} = maximum force of the calibrated range = {NUMTEXT(SUMMARY_FN)} {DIR_UNIT}.`],
  [
    'RESID',
    'Residual force',
    // Z1–Z3 in the reporting unit, as SUMMARY_F0 reads them; printed at the decimals of r
    // converted to the reporting unit, as the Lower Limit is (50H1 correction).
    'Residual force after unloading (mean of machine readings) = ' +
      '{FIXED(AVERAGE(DIR_IN_Z1, DIR_IN_Z2, DIR_IN_Z3), DECIMALS(UUC_RES * UUC_TO_N / REPORT_TO_N))} {DIR_UNIT}',
  ],
  [
    'F0',
    'Relative zero error',
    `Relative zero error, f${SUB_0} = {FIXED(SUMMARY_F0, 4)} %` +
      `{" (maximum permissible for class " if ${HAS_F0_CLASS} else ""}` +
      `{NUMTEXT(SUMMARY_F0CLSN) if ${HAS_F0_CLASS} else ""}` +
      `{" = ${PLUS_MINUS}" if ${HAS_F0_CLASS} else ""}` +
      `{NUMTEXT(${F0_LIMIT}) if ${HAS_F0_CLASS} else ""}` +
      `{" %)" if ${HAS_F0_CLASS} else ""}` +
      `  ${ARROW}  Class {NUMTEXT(SUMMARY_F0CLSN) if ${HAS_F0_CLASS} else "N/A"}`,
  ],
  [
    'REV',
    'Reversibility',
    `Reversibility error, v:  {"determined from the decreasing-force series (Run 3${PRIME}); values listed in the table above." ` +
      `if REC_REV == 1 else "not determined ${EM_DASH} no decreasing-force series was performed."}`,
  ],
  [
    'WORST',
    'Worst-case point class',
    `Worst-case point class (q${MACRON}, b, v, a) = {NUMTEXT(SUMMARY_WORSTN) if SUMMARY_WORSTN < 99 else "N/A"}`,
  ],
  ['F0CLS', 'Zero error class', `Zero error class (f${SUB_0}) = {NUMTEXT(SUMMARY_F0CLSN) if ${HAS_F0_CLASS} else "N/A"}`],
  ['OVERALL', 'Overall class', 'Overall class of the calibrated range ({DIR_NAME}) = {SUMMARY_CLS}'],
  ['REM', 'Remark', REM_TEXT],
];

export const FORCE_CERT_REPORT_BLOCKS: ReportBlock[] = TEXTS.map(([id, label, text], order) => ({
  id,
  label,
  order,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
}));

export const FORCE_CERT_TEMPLATE: RecorderTemplate = {
  ...FORCE_TEMPLATE,
  id: 'force-iso-7500-1-rev2',
  name: 'Force ISO 7500-1 Rev.2',
  sections: [{ ...FORCE_TEMPLATE.sections[0], columns: FORCE_CERT_COLUMNS }],
  reportBlocks: FORCE_CERT_REPORT_BLOCKS,
};
