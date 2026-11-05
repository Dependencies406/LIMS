/**
 * crossheadE2309Rev2Template.ts
 *
 * Phase 65A: "Crosshead Displacement ASTM E2309 Rev.2" — the 64A/64A2
 * certificate template (crossheadE2309CertificateTemplate.ts, unchanged) plus
 * what the data-record PDF (Phase 65B) prints that it lacks (owner 2026-10-26):
 *   - two section-M columns at the END, after LLD: RESM, the machine resolution
 *     (Excel Relative Error col B), and SD, the S.D. of the three standard
 *     readings (Excel Uncertainty Budget col B). USD is NOT rewritten to read
 *     M_SD; no numberFormat (65B sets decimals on the PDF element);
 *   - six report text blocks, this direction's run temperatures (Excel Raw
 *     Data "Environment Condition"), values only, one decimal: Ascending reads
 *     rounds 1-6, Descending rounds 7-12 (never the other's).
 * Otherwise it is the 64A/64A2 template. A new name, as the import script
 * stops on any template of the same name. The owner imports it with
 * scripts/importRecorderTemplate.ts (export CROSSHEAD_REV2_TEMPLATE);
 * phase65aCrossheadRev2Template.test.ts proves nothing of the current template
 * moved, and every new column and block.
 */

import type { RecordColumn, RecorderTemplate, ReportBlock } from '../../../types';
import { CROSSHEAD_COLUMNS } from './crossheadE2309Template';
import { CROSSHEAD_CERT_REPORT_BLOCKS, CROSSHEAD_CERT_TEMPLATE } from './crossheadE2309CertificateTemplate';

// ── Section M (Columns tab): the 37 columns, then two ───────────────────────

/** id, label, expression — after LLD, in this order. */
const FORMULAS: Array<[string, string, string]> = [
  ['RESM', 'Machine resolution (mm)', 'UUC_RES'],
  ['SD', 'S.D. of standard readings (mm)', 'STDEV(M_B1, M_B2, M_B3)'],
];

export const CROSSHEAD_REV2_COLUMNS: RecordColumn[] = [
  ...CROSSHEAD_COLUMNS,
  ...FORMULAS.map(([id, label, expression], i) => ({
    id,
    label,
    order: CROSSHEAD_COLUMNS.length + i,
    type: 'formula' as const,
    expression,
  })),
];

// ── Report blocks: the six sentences, then the six run temperatures ────────

/** Ascending reads round n, Descending round n + 6, to one decimal as the Excel's "0.0" cells. */
const temperature = (n: number) => `{FIXED(ENV_TEMP_R${n} if DIR_IS_AS == 1 else ENV_TEMP_R${n + 6}, 1)}`;

/** id, label, text — round 1..6 of the direction = Run 1 start, Run 1 end, ... Run 3 end. */
const TEXTS: Array<[string, string, string]> = [
  ['DTS1', 'Data record: start temp. Run 1', temperature(1)],
  ['DTE1', 'Data record: end temp. Run 1', temperature(2)],
  ['DTS2', 'Data record: start temp. Run 2', temperature(3)],
  ['DTE2', 'Data record: end temp. Run 2', temperature(4)],
  ['DTS3', 'Data record: start temp. Run 3', temperature(5)],
  ['DTE3', 'Data record: end temp. Run 3', temperature(6)],
];

export const CROSSHEAD_REV2_REPORT_BLOCKS: ReportBlock[] = [
  ...CROSSHEAD_CERT_REPORT_BLOCKS,
  ...TEXTS.map(([id, label, text], i) => ({
    id,
    label,
    order: CROSSHEAD_CERT_REPORT_BLOCKS.length + i,
    kind: 'text' as const,
    columns: [],
    defaultRowCount: 0,
    text,
  })),
];

export const CROSSHEAD_REV2_TEMPLATE: RecorderTemplate = {
  ...CROSSHEAD_CERT_TEMPLATE,
  id: 'crosshead-astm-e2309-rev2',
  name: 'Crosshead Displacement ASTM E2309 Rev.2',
  sections: [{ ...CROSSHEAD_CERT_TEMPLATE.sections[0], columns: CROSSHEAD_REV2_COLUMNS }],
  reportBlocks: CROSSHEAD_REV2_REPORT_BLOCKS,
};
