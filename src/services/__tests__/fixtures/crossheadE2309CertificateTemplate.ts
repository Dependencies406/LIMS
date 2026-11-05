/**
 * crossheadE2309CertificateTemplate.ts
 *
 * Phase 64A: "Crosshead Displacement ASTM E2309" — the Phase 63 template
 * (crossheadE2309Template.ts, unchanged) plus the certificate sentences of
 * docs/CROSSHEAD_E2309_SPEC.md §6–§7 as six report text blocks. Same name, so
 * the owner deletes the old draft and imports this one with
 * scripts/importRecorderTemplate.ts (export CROSSHEAD_CERT_TEMPLATE);
 * phase64aCrossheadCertificateText.test.ts proves every filled sentence.
 *
 * mm only: no block reads DIR_UNIT (Crosshead has no reporting unit, so it
 * would read as awaiting input); "mm" is written literally. The Remark is the
 * technician's free remark only, nothing automatic (owner 2026-10-26).
 *
 * Every character outside ASCII is written with String.fromCharCode, so no
 * editor or tool can change it silently.
 */

import type { RecorderTemplate, ReportBlock } from '../../../types';
import { CROSSHEAD_TEMPLATE } from './crossheadE2309Template';

const ch = (code: number) => String.fromCharCode(code);
const TIMES = ch(0x00d7); // ×
const PLUS_MINUS = ch(0x00b1); // ±
const DEGREE = ch(0x00b0); // °

// ── The sentences ───────────────────────────────────────────────────────────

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

/** A class number exists (99 = worse than D, LL "-"). */
const HAS_CLASS = 'SUMMARY_CLSN < 99';

/** id, label, text — in certificate order. */
const TEXTS: Array<[string, string, string]> = [
  [
    'MODE',
    'Mode of calibration',
    // Both ticked: one phrase, on the Ascending sentence (the front page skips the empty one).
    '{("Ascending and Descending" if DIR_IS_DS == 0 else "") if REC_ASC == 1 and REC_DES == 1 else DIR_NAME}',
  ],
  ['RANGE', 'Calibration range', '{DIR_NAME}: {NUMTEXT(col_min(M_PT))}-{NUMTEXT(col_max(M_PT))} mm'],
  [
    'ENV',
    'Environmental condition',
    // m ± v as Force (spec §7, owner 2026-10-26); no humidity.
    `{DIR_NAME}: Temperature {FIXED(${byDirection(mean)}, 1)} ${PLUS_MINUS} {FIXED(${byDirection(halfSpread)}, 1)} ${DEGREE}C`,
  ],
  ['RES', 'Machine resolution', 'Machine Resolution: {NUMTEXT(UUC_RES)} {UUC_UNIT}'],
  [
    'LLV',
    'Lower limit of verification',
    `{"The Lower Limit of Verification = r ${TIMES} " if ${HAS_CLASS} else "-"}` +
      `{NUMTEXT(llm(SUMMARY_CLSN)) if ${HAS_CLASS} else ""}` +
      `{" = " if ${HAS_CLASS} else ""}` +
      `{NUMTEXT(SUMMARY_LL) if ${HAS_CLASS} else ""}` +
      `{" mm for class " if ${HAS_CLASS} else ""}` +
      `{SUMMARY_CLS if ${HAS_CLASS} else ""}`,
  ],
  ['REM', 'Remark', '{"Remark: " if REMARK != "" else ""}{REMARK}'],
];

export const CROSSHEAD_CERT_REPORT_BLOCKS: ReportBlock[] = TEXTS.map(([id, label, text], order) => ({
  id,
  label,
  order,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
}));

export const CROSSHEAD_CERT_TEMPLATE: RecorderTemplate = {
  ...CROSSHEAD_TEMPLATE,
  reportBlocks: CROSSHEAD_CERT_REPORT_BLOCKS,
};
