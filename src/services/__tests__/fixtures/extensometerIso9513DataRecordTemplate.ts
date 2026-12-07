/**
 * extensometerIso9513DataRecordTemplate.ts
 *
 * Phase 88F: "Extensometer ISO 9513" for the data record PDF - the Phase 88D /
 * 88E certificate template (extensometerIso9513CertificateTemplate.ts, its
 * seven blocks DIRN, GLT, ENV, CLS, COND, REM, TYPE unchanged) plus 33 report
 * text blocks the data record prints, each filled once per range (direction):
 *   - per gauge-length set m = 1, 2, 3 (24 blocks): Le, mean L'e, qLe of each
 *     reading 1-3, qLe mean, worst |qLe|, class - the Excel RelErr gauge-length
 *     table (owner ruling F1);
 *   - RUSED, the r used for the range (um);
 *   - TS1, TE1, TS2, TE2, TS3, TE3, the start / end temperature of each run;
 *   - IND and GLMETH, the indicator type and the gauge-length method (owner
 *     ruling B, 2026-12-06, after the 88F gate: a checkbox nobody touched is
 *     ABSENT from the record's inputs, on the Draft preview and still after
 *     commit, so the record input itself would print nothing; REC_ANALOG /
 *     REC_INDIR read an absent box as 0, as TYPE reads REC_NC).
 * Nothing else is added: no column, no summary field, no record input.
 *
 * Owner rulings 2026-12-06 (88F planner chat):
 *   F1 the gauge length printed in full, as the Excel RelErr sheet: Le, mean
 *      L'e, qLe of each reading 1-3, qLe mean, worst |qLe|, class; the class is
 *      from the qLe MEAN (CG<m>, as RelErr!M28);
 *   F2 li / lt printed in mm as typed (the PDF script, not a block);
 *   F3 the per-range check table of the Excel is not printed;
 *   F4 the footer text is empty (the PDF script);
 *   F5 the blocks go in this NEW layered fixture; the owner imports this export.
 *   B  (2026-12-06, after the gate) IND and GLMETH added: 33 new blocks, 40 in all.
 *
 * Same id and name, so the owner deletes the draft and imports this one with
 * scripts/importRecorderTemplate.ts (export EXTENSOMETER_DATA_RECORD_TEMPLATE);
 * phase88fExtensometerDataRecordBlocks.test.ts proves nothing of the
 * certificate template moved.
 *
 * A gauge-length set with Le 0 is "not used" (88C ruling P1): all eight of its
 * blocks print "-". Only the chosen branch of `a if c else b` is computed, so
 * an unused set is never divided by its 0. String "+" does not work in a
 * placeholder, so every text is one placeholder.
 *
 * Copied from extensometerIso9513CertificateTemplate.ts (88D / 88E), not
 * imported from any other fixture but that one.
 *
 * Every character outside ASCII is written with String.fromCharCode, so no
 * editor or tool can change it silently.
 */

import type { RecorderTemplate, ReportBlock } from '../../../types';
import { EXTENSOMETER_CERT_REPORT_BLOCKS, EXTENSOMETER_CERT_TEMPLATE } from './extensometerIso9513CertificateTemplate';

const ch = (code: number) => String.fromCharCode(code);
const MICRO = ch(0x00b5); // micro sign

const SETS = [1, 2, 3];
const READINGS = ['A', 'B', 'C'];

/** qLe of one reading of set m (%): (L'e - Le) / Le * 100. */
const q = (m: number, x: string) => `(DIR_IN_G${m}${x} - DIR_IN_LE${m}) / DIR_IN_LE${m} * 100`;

/** "-" when set m is not used (Le 0), else `expression`. */
const used = (m: number, expression: string) => `{"-" if DIR_IN_LE${m} == 0 else ${expression}}`;

/** The class of set m from its code CG<m> (qLe mean), "Exempt" when the gauge length is specimen-defined. */
const className = (m: number) =>
  `("Exempt" if REC_SPEC == 1 else ("0.2" if col_max(M_CG${m}) == 1 else ("0.5" if col_max(M_CG${m}) == 2 else ` +
  `("1" if col_max(M_CG${m}) == 3 else ("2" if col_max(M_CG${m}) == 4 else "Out of class")))))`;

/** The eight blocks of gauge-length set m, in print order. */
const gaugeLengthSet = (m: number): Array<[string, string, string]> => [
  [`GLE${m}`, `Gauge-length set ${m}: Le`, used(m, `NUMTEXT(DIR_IN_LE${m})`)],
  [
    `GLM${m}`,
    `Gauge-length set ${m}: mean L'e`,
    used(m, `FIXED(AVERAGE(DIR_IN_G${m}A, DIR_IN_G${m}B, DIR_IN_G${m}C), 5)`),
  ],
  ...READINGS.map((x, i): [string, string, string] => [
    `GQ${m}${x}`,
    `Gauge-length set ${m}: qLe ${i + 1}`,
    used(m, `FIXED(${q(m, x)}, 3)`),
  ]),
  [`GQM${m}`, `Gauge-length set ${m}: qLe mean`, used(m, `FIXED(col_max(M_QL${m}), 3)`)],
  [
    `GQX${m}`,
    `Gauge-length set ${m}: worst |qLe|`,
    used(m, `FIXED(MAX(${READINGS.map((x) => `ABS(${q(m, x)})`).join(', ')}), 3)`),
  ],
  [`GCL${m}`, `Gauge-length set ${m}: class`, used(m, className(m))],
];

/** Run n: start = round 2n-1 of the range (M_T<2n-1>), end = round 2n (M_T<2n>). */
const runTemperatures = (n: number): Array<[string, string, string]> => [
  [`TS${n}`, `Run ${n} start temperature`, `{FIXED(col_max(M_T${2 * n - 1}), 1)}`],
  [`TE${n}`, `Run ${n} end temperature`, `{FIXED(col_max(M_T${2 * n}), 1)}`],
];

/** id, label, text - in the order of PHASE_88F_PROMPT Task 1a, then ruling B's two. */
const TEXTS: Array<[string, string, string]> = [
  ...SETS.flatMap(gaugeLengthSet),
  ['RUSED', `r used (${MICRO}m)`, '{NUMTEXT(col_max(M_R))}'],
  ...[1, 2, 3].flatMap(runTemperatures),
  ['IND', 'Indicator type', '{"Analog" if REC_ANALOG == 1 else "Digital"}'],
  ['GLMETH', 'Gauge-length method', '{"Indirect" if REC_INDIR == 1 else "Direct"}'],
];

const FIRST_ORDER = EXTENSOMETER_CERT_REPORT_BLOCKS.length;

export const EXTENSOMETER_DATA_RECORD_REPORT_BLOCKS: ReportBlock[] = TEXTS.map(([id, label, text], i) => ({
  id,
  label,
  order: FIRST_ORDER + i,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
}));

export const EXTENSOMETER_DATA_RECORD_TEMPLATE: RecorderTemplate = {
  ...EXTENSOMETER_CERT_TEMPLATE,
  reportBlocks: [...EXTENSOMETER_CERT_REPORT_BLOCKS, ...EXTENSOMETER_DATA_RECORD_REPORT_BLOCKS],
};
