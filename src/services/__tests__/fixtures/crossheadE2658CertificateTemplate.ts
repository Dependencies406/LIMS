/**
 * crossheadE2658CertificateTemplate.ts
 *
 * Phase 67F: "Crosshead Speed ASTM E2658" — the Phase 67E template
 * (crossheadE2658Template.ts, unchanged) plus:
 *   - five certificate sentences (docs/CROSSHEAD_E2658_SPEC.md §7) as report
 *     text blocks MODE, RANGE, ENV, RES, REM — the Displacement sentences
 *     without the Lower Limit of Verification (E2658 has none);
 *   - six report text blocks, this direction's run temperatures (Excel Raw
 *     Data "Environment Condition"), values only, one decimal: Ascending reads
 *     rounds 1-6, Descending rounds 7-12 (never the other's);
 *   - three section-M columns at the END, after T3, for what the data record
 *     prints (docs/reference/Example-Crosshead Speed.xlsb): RESM, the machine
 *     resolution (Relative Error col B), RESP, the resolution in % of the
 *     setting (Relative Error col G), and SD, the S.D. of the three actual
 *     speeds (Uncertainty Budget col B). USD is NOT rewritten to read M_SD; no
 *     numberFormat (67H sets decimals on the PDF).
 * Same id and name, so the owner deletes the 67E draft and imports this one
 * with scripts/importRecorderTemplate.ts (export CROSSHEAD_SPEED_CERT_TEMPLATE);
 * phase67fCrossheadSpeedTexts.test.ts proves nothing of the 67E template moved,
 * and every new column and block.
 *
 * mm/min only: no block reads DIR_UNIT (Speed has no reporting unit, so it
 * would read as awaiting input); "mm/min" is written literally, the resolution
 * unit is the Job item's {UUC_UNIT}. No block reads an RSTD_ name (the PDF
 * render does not see them, Phase 67B).
 *
 * Copied from crossheadE2309CertificateTemplate.ts and
 * crossheadE2309Rev2Template.ts, not imported: a later Displacement edit must
 * not change Speed.
 *
 * Every character outside ASCII is written with String.fromCharCode, so no
 * editor or tool can change it silently.
 */

import type { RecordColumn, RecorderTemplate, ReportBlock } from '../../../types';
import { CROSSHEAD_SPEED_COLUMNS, CROSSHEAD_SPEED_TEMPLATE } from './crossheadE2658Template';

const ch = (code: number) => String.fromCharCode(code);
const PLUS_MINUS = ch(0x00b1); // ±
const DEGREE = ch(0x00b0); // °

// ── Section M (Columns tab): the 46 columns, then three ─────────────────────

/** id, label, expression — after T3, in this order. */
const FORMULAS: Array<[string, string, string]> = [
  ['RESM', 'Machine resolution (mm/min)', 'UUC_RES'],
  ['RESP', 'Resolution (% of setting)', 'UUC_RES / M_S * 100'],
  ['SD', 'S.D. of actual speeds (mm/min)', 'STDEV(M_V1, M_V2, M_V3)'],
];

export const CROSSHEAD_SPEED_CERT_COLUMNS: RecordColumn[] = [
  ...CROSSHEAD_SPEED_COLUMNS,
  ...FORMULAS.map(([id, label, expression], i) => ({
    id,
    label,
    order: CROSSHEAD_SPEED_COLUMNS.length + i,
    type: 'formula' as const,
    expression,
  })),
];

// ── Report blocks: the five sentences, then the six run temperatures ───────

/** This direction's six environment rounds: Ascending reads rounds 1-6, Descending 7-12 (never the other's). */
const R = (n: number) => `ENV_TEMP_R${n}`;
const rounds = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => R(from + i)).join(', ');
const byDirection = (part: (from: number, to: number) => string) =>
  `${part(1, 6)} if DIR_IS_AS == 1 else ${part(7, 12)}`;

/** m: the mean of the rounds to 0.1 °C. v: the larger distance from m to the highest or lowest round, to 0.1 °C. */
const mean = (from: number, to: number) => `ROUND(AVERAGE(${rounds(from, to)}), 1)`;
const halfSpread = (from: number, to: number) =>
  `ROUND(MAX(MAX(${rounds(from, to)}) - ${mean(from, to)}, ${mean(from, to)} - MIN(${rounds(from, to)})), 1)`;

/** Ascending reads round n, Descending round n + 6, to one decimal as the Excel's "0.0" cells. */
const temperature = (n: number) => `{FIXED(ENV_TEMP_R${n} if DIR_IS_AS == 1 else ENV_TEMP_R${n + 6}, 1)}`;

/** id, label, text — in certificate order, then round 1..6 of the direction = Run 1 start, Run 1 end, ... Run 3 end. */
const TEXTS: Array<[string, string, string]> = [
  [
    'MODE',
    'Mode of calibration',
    // Both ticked: one phrase, on the Ascending sentence (the front page skips the empty one).
    '{("Ascending and Descending" if DIR_IS_DS == 0 else "") if REC_ASC == 1 and REC_DES == 1 else DIR_NAME}',
  ],
  ['RANGE', 'Calibration range', '{DIR_NAME}: {NUMTEXT(col_min(M_S))}-{NUMTEXT(col_max(M_S))} mm/min'],
  [
    'ENV',
    'Environmental condition',
    // m ± v as Displacement (spec §7); no humidity.
    `{DIR_NAME}: Temperature {FIXED(${byDirection(mean)}, 1)} ${PLUS_MINUS} {FIXED(${byDirection(halfSpread)}, 1)} ${DEGREE}C`,
  ],
  ['RES', 'Machine resolution', 'Machine Resolution: {NUMTEXT(UUC_RES)} {UUC_UNIT}'],
  ['REM', 'Remark', '{"Remark: " if REMARK != "" else ""}{REMARK}'],
  ['DTS1', 'Data record: start temp. Run 1', temperature(1)],
  ['DTE1', 'Data record: end temp. Run 1', temperature(2)],
  ['DTS2', 'Data record: start temp. Run 2', temperature(3)],
  ['DTE2', 'Data record: end temp. Run 2', temperature(4)],
  ['DTS3', 'Data record: start temp. Run 3', temperature(5)],
  ['DTE3', 'Data record: end temp. Run 3', temperature(6)],
];

export const CROSSHEAD_SPEED_CERT_REPORT_BLOCKS: ReportBlock[] = TEXTS.map(([id, label, text], order) => ({
  id,
  label,
  order,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
}));

export const CROSSHEAD_SPEED_CERT_TEMPLATE: RecorderTemplate = {
  ...CROSSHEAD_SPEED_TEMPLATE,
  sections: [{ ...CROSSHEAD_SPEED_TEMPLATE.sections[0], columns: CROSSHEAD_SPEED_CERT_COLUMNS }],
  reportBlocks: CROSSHEAD_SPEED_CERT_REPORT_BLOCKS,
};
