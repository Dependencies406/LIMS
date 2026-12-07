/**
 * extensometerIso9513CertificateTemplate.ts
 *
 * Phase 88D: "Extensometer ISO 9513" — the Phase 88C template
 * (extensometerIso9513Template.ts, as Phase 88D2 left it: 26 record inputs,
 * including the 88C2 layout fields) plus six certificate sentences as report
 * text blocks, each filled once per range (direction): DIRN, GLT, ENV, CLS,
 * COND, REM. Nothing else is added: no column, no summary field, no humidity
 * (owner decisions 2026-12-01, from the Excel Report sheet of
 * Extensometer_BST.xlsm).
 * Phase 88E (ruling E4) appends a seventh block, TYPE: "Contact" /
 * "Non-contact" from the NC checkbox, for ISO 9513 12.1 c).
 *
 * Same id and name, so the owner deletes the 88C draft and imports this one
 * with scripts/importRecorderTemplate.ts (export EXTENSOMETER_CERT_TEMPLATE);
 * phase88dExtensometerTexts.test.ts proves nothing of the 88C template moved.
 *
 * Planner rulings after the 88D gate stop (PHASE_88D_RESULT.md §6):
 *   - S1 A: COND has no calibration factor. CALF was a text record input (a
 *     text input has no REC_ name, so no report text could read it); Phase
 *     88D2 removed CALF from the template.
 *   - S2 A: the mean temperature is ROUND(ROUND(AVERAGE(...), 9), 1) (the up2
 *     trick of the base template). AVERAGE(21.7, 22.4, 22.0, 22.3, 22.4, 22.1)
 *     is 22.149999999999995 in binary, so the Crosshead form prints 22.1.
 *
 * No block reads DIR_UNIT (blank for this template) or an RSTD_ name. String
 * "+" does not work in a placeholder, so every sentence is placeholders and
 * `"…" if … else ""` parts.
 *
 * Copied from crossheadE2658CertificateTemplate.ts (67F), not imported.
 *
 * Every character outside ASCII is written with String.fromCharCode, so no
 * editor or tool can change it silently.
 */

import type { RecorderTemplate, ReportBlock } from '../../../types';
import { EXTENSOMETER_TEMPLATE } from './extensometerIso9513Template';

const ch = (code: number) => String.fromCharCode(code);
const PLUS_MINUS = ch(0x00b1); // ±
const DEGREE = ch(0x00b0); // °

/** "Increasing" / "Decreasing" of the range being evaluated (its own R<n>DEC tick). */
const DIRECTION_WORD =
  '("Decreasing" if REC_R1DEC == 1 else "Increasing") if DIR_IS_R1 == 1 else ' +
  '(("Decreasing" if REC_R2DEC == 1 else "Increasing") if DIR_IS_R2 == 1 else ' +
  '("Decreasing" if REC_R3DEC == 1 else "Increasing"))';

/** The range's six environment rounds: Range 1 = 1-6, Range 2 = 7-12, Range 3 = 13-18. */
const rounds = (first: number) => [0, 1, 2, 3, 4, 5].map((i) => `ENV_TEMP_R${first + i}`).join(', ');

/** Only the evaluated range's branch is computed, so an unticked range's absent rounds are never read. */
const byRange = (part: (first: number) => string) =>
  `${part(1)} if DIR_IS_R1 == 1 else (${part(7)} if DIR_IS_R2 == 1 else ${part(13)})`;

/** m: the mean to 0.1 °C, via ROUND(…, 9) first (ruling S2 A). */
const mean = (first: number) => `ROUND(ROUND(AVERAGE(${rounds(first)}), 9), 1)`;

/** ±: the larger of (max − m) and (m − min), to 0.1 °C (the Crosshead rule). */
const spread = (first: number) =>
  `ROUND(MAX(MAX(${rounds(first)}) - ${mean(first)}, ${mean(first)} - MIN(${rounds(first)})), 1)`;

/** id, label, text — in certificate order. */
const TEXTS: Array<[string, string, string]> = [
  ['DIRN', 'Direction', `{DIR_NAME}: {${DIRECTION_WORD}}`],
  [
    'GLT',
    'Gauge-length type',
    // SPEC wins over GLVAR; Le = the range's "Le used".
    '{"Specimen-defined" if REC_SPEC == 1 else ("Variable" if REC_GLVAR == 1 else "Fixed")}' +
      '{"" if REC_SPEC == 1 else " (Le = "}{"" if REC_SPEC == 1 else NUMTEXT(DIR_IN_LEU)}{"" if REC_SPEC == 1 else " mm)"}',
  ],
  [
    'ENV',
    'Environmental condition',
    `{DIR_NAME}: Temperature {FIXED(${byRange(mean)}, 1)} ${PLUS_MINUS} {FIXED(${byRange(spread)}, 1)} ${DEGREE}C`,
  ],
  [
    'CLS',
    'Classification',
    // One line per range, no system class (X11).
    `{DIR_NAME} ({${DIRECTION_WORD}}, {NUMTEXT(col_min(M_NOM))} to {NUMTEXT(col_max(M_NOM))} mm): ` +
      '{"does not meet any class" if SUMMARY_CLS == "Out of class" else "meets class "}' +
      '{"" if SUMMARY_CLS == "Out of class" else SUMMARY_CLS} of ISO 9513:2012',
  ],
  ['COND', 'Condition of equipment', '{"As-left" if REC_ASLEFT == 1 else "As-found"}; Normal'],
  ['REM', 'Remark', '{"Remark: " if REMARK != "" else ""}{REMARK}'],
  ['TYPE', 'Extensometer type', '{"Non-contact" if REC_NC == 1 else "Contact"}'],
];

export const EXTENSOMETER_CERT_REPORT_BLOCKS: ReportBlock[] = TEXTS.map(([id, label, text], order) => ({
  id,
  label,
  order,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
}));

export const EXTENSOMETER_CERT_TEMPLATE: RecorderTemplate = {
  ...EXTENSOMETER_TEMPLATE,
  reportBlocks: EXTENSOMETER_CERT_REPORT_BLOCKS,
};
