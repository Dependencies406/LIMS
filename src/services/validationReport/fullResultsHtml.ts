/**
 * fullResultsHtml.ts
 *
 * Phase 80A - the full-results HTML file of a Template Validation Record
 * (ADR-018 D11; owner rulings R44, R48, R49). One self-contained page an
 * assessor opens without logging in: every comparison line, the case's inputs
 * and expected values, the template snapshot that was validated and the
 * signature image. No script, no external URL, no generation time.
 *
 * The file is the record's fingerprint (R49): built from the same record it
 * comes out the same byte for byte, on any machine and in any time zone, and
 * its SHA-256 (uppercase, as PowerShell's Get-FileHash prints it) is what the
 * PDF and the screen show (Phase 80B).
 */

import type { ValidationDossier } from '../../types/validationDossier';
import type { ReferenceCaseSource } from '../referenceCaseComparison';
import { bilingual, bilingualOnce, REPORT_LABELS, REPORT_TITLE, type ReportLabelKey } from './reportLabels';
import {
  buildValidationReportContent,
  itemText,
  REPORT_GROUPS,
  scientificNumber,
  scientificParts,
  type ReportCase,
  type ReportCheck,
  type ReportDefectClass,
  type ReportGroup,
  type ReportLine,
  type ReportLineKind,
  type ReportOutcome,
  type ScientificNumber,
  type ValidationReportContent,
} from './reportContent';

/** The one escape every text and attribute value goes through. A CR is written as a reference so the file holds '\n' line ends only. */
function esc(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\r/g, '&#13;');
}

/** R60: "8.93 × 10<sup>−11</sup>"; the mantissa alone when there is no power. Escaped. */
export function scientificHtml(n: ScientificNumber): string {
  const { base, exponent } = scientificParts(n);
  return exponent === null ? esc(base) : `${esc(base)}<sup>${esc(exponent)}</sup>`;
}

/** A label, bilingual and escaped. */
function label(key: ReportLabelKey): string {
  return esc(bilingual(REPORT_LABELS[key]));
}

const KIND_LABEL: Record<ReportLineKind, ReportLabelKey> = {
  column: 'kindColumn',
  summary: 'kindSummary',
  text: 'kindText',
};
/** Phase 80E (R59): a stored line is compared as a number, a reported line as the text shown in the record. */
const HOW_LABEL: Record<ReportCheck, ReportLabelKey> = { stored: 'howNumbers', reported: 'howText' };
/** R59: the name of each group (REPORT_GROUPS order). */
const GROUP_LABEL: Record<ReportGroup, ReportLabelKey> = {
  calibrationResults: 'groupCalibrationResults',
  uncertaintyBudget: 'groupUncertaintyBudget',
  helperValues: 'groupHelperValues',
  notSplit: 'groupNotSplit',
  summaryFields: 'groupSummaryFields',
  reportTexts: 'groupReportTexts',
};
const OUTCOME_LABEL: Record<ReportOutcome, ReportLabelKey> = { pass: 'pass', fail: 'fail' };
const DEFECT_LABEL: Record<ReportDefectClass, ReportLabelKey> = {
  calculation: 'defectCalculation',
  'reported-text': 'defectReportedText',
};
const SOURCE_LABEL: Record<ReferenceCaseSource, ReportLabelKey> = {
  'legacy-workbook': 'sourceLegacyWorkbook',
  'hand-calculation': 'sourceHandCalc',
  'published-example': 'sourcePublished',
  'pt-ilc': 'sourcePtIlc',
};

function lookup<K extends string>(map: Record<K, ReportLabelKey>, value: K, what: string): string {
  const key = map[value];
  if (key === undefined) throw new Error(`Full-results file: unknown ${what} '${String(value)}'.`);
  return label(key);
}

/** Numbers as String(n), strings verbatim, no value as the label. Escaped. */
function valueText(value: number | string | null): string {
  if (value === null) return label('noValue');
  return esc(typeof value === 'number' ? String(value) : value);
}

function rowText(row: number | null): string {
  return row === null ? '-' : String(row);
}

/** A group's name: "ไทย / English", or once when both are the same text ("Uncertainty budget"). Escaped. */
function groupLabel(group: ReportGroup): string {
  const key = GROUP_LABEL[group];
  if (key === undefined) throw new Error(`Full-results file: unknown part of work '${String(group)}'.`);
  return esc(bilingualOnce(REPORT_LABELS[key]));
}

/** R57: "{readable name} ({key})". Escaped. */
function itemCell(item: { name: string; key: string }): string {
  return esc(itemText(item));
}

/** A relative difference in × 10ⁿ form with <sup> (R60, R65); "-" when there is none. */
function differenceHtml(value: number | null): string {
  return value === null ? '-' : scientificHtml(scientificNumber(value, 'difference'));
}

const STYLE = [
  '@page { size: A4; margin: 12mm; }',
  ':root { color-scheme: light; }',
  'body { font-family: "Sarabun", "Leelawadee UI", Tahoma, sans-serif; font-size: 10.5pt; line-height: 1.45;',
  '  color: #111; background: #fff; margin: 0 auto; padding: 12px 16px; max-width: 190mm; }',
  'h1 { font-size: 15pt; margin: 0 0 2px; }',
  'h2 { font-size: 12.5pt; margin: 22px 0 6px; border-bottom: 1px solid #999; padding-bottom: 2px; }',
  'h3 { font-size: 11pt; margin: 14px 0 4px; }',
  'h4 { font-size: 10pt; margin: 10px 0 2px; }',
  'sup { font-size: 70%; line-height: 0; }',
  '.subtitle { margin: 0 0 10px; font-size: 11.5pt; }',
  '.banner { border: 2px solid #b00; color: #b00; font-weight: bold; padding: 6px 10px; margin: 0 0 10px; }',
  '.watermark { position: fixed; top: 45%; left: 0; right: 0; text-align: center; font-size: 46pt;',
  '  color: rgba(176, 0, 0, 0.10); transform: rotate(-30deg); pointer-events: none; z-index: 0; white-space: nowrap; }',
  'table { border-collapse: collapse; width: 100%; margin: 4px 0 8px; }',
  'th, td { border: 1px solid #bbb; padding: 2px 5px; text-align: left; vertical-align: top; overflow-wrap: anywhere; }',
  'th { background: #eee; font-weight: 600; }',
  'table.kv th { width: 34%; }',
  'td.num { text-align: right; font-variant-numeric: tabular-nums; }',
  'tr.fail td { background: #fde8e8; }',
  '.note { font-size: 9.5pt; color: #333; }',
  'details { margin: 6px 0; }',
  'summary { cursor: pointer; font-weight: 600; }',
  'pre { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 8.5pt; background: #f6f6f6; border: 1px solid #ddd; padding: 6px; }',
  'table.lines { font-size: 8.5pt; }',
  // Fixed column widths: with overflow-wrap:anywhere the auto layout squeezed the short columns to one letter.
  // Words wrap only at spaces here, so labels stay whole and each value stays on one line.
  'table.lines { table-layout: fixed; }',
  'table.lines th, table.lines td { overflow-wrap: break-word; }',
  // Phase 80E columns: Calibration point | Item | How compared | Expected | Application | Relative difference | Outcome | Note.
  'table.lines:not(.failed) tr:first-child th:nth-child(1) { width: 7%; }',
  'table.lines:not(.failed) tr:first-child th:nth-child(2) { width: 16%; }',
  'table.lines:not(.failed) tr:first-child th:nth-child(3) { width: 14%; }',
  'table.lines:not(.failed) tr:first-child th:nth-child(4) { width: 16%; }',
  'table.lines:not(.failed) tr:first-child th:nth-child(5) { width: 16%; }',
  'table.lines:not(.failed) tr:first-child th:nth-child(6) { width: 10%; }',
  'table.lines:not(.failed) tr:first-child th:nth-child(7) { width: 8%; }',
  'table.lines:not(.failed) tr:first-child th:nth-child(8) { width: 13%; }',
  'table.lines.failed tr:first-child th:nth-child(1) { width: 7%; }',
  'table.lines.failed tr:first-child th:nth-child(2) { width: 6%; }',
  'table.lines.failed tr:first-child th:nth-child(3) { width: 14%; }',
  'table.lines.failed tr:first-child th:nth-child(4) { width: 12%; }',
  'table.lines.failed tr:first-child th:nth-child(5) { width: 15%; }',
  'table.lines.failed tr:first-child th:nth-child(6) { width: 15%; }',
  'table.lines.failed tr:first-child th:nth-child(7) { width: 9%; }',
  'table.lines.failed tr:first-child th:nth-child(8) { width: 8%; }',
  'table.lines.failed tr:first-child th:nth-child(9) { width: 14%; }',
  'ol.notes > li { margin-bottom: 8px; }',
  'img.signature { max-width: 60mm; max-height: 30mm; border: 1px solid #ddd; }',
  '@media print {',
  '  body { padding: 0; max-width: none; }',
  '  details::details-content { content-visibility: visible; display: block; }',
  '  h2, h3 { break-after: avoid; }',
  '  tr { break-inside: avoid; }',
  '}',
];

function kvTable(rows: Array<[string, string]>): string[] {
  return [
    '<table class="kv">',
    ...rows.map(([name, value]) => `<tr><th>${name}</th><td>${value}</td></tr>`),
    '</table>',
  ];
}

function recordBlock(content: ValidationReportContent): string[] {
  const r = content.record;
  const rows: Array<[string, string]> = [
    [label('recordId'), esc(r.id)],
    [label('template'), esc(r.templateName)],
    [label('templateId'), esc(r.templateId)],
    [label('version'), esc(String(r.version))],
    [label('correctionNo'), esc(String(r.correctionNo))],
    [label('supersedes'), r.supersedes === null ? label('none') : esc(r.supersedes)],
  ];
  if (r.correctionNo >= 2) {
    rows.push([label('correctionReason'), r.correctionReason === null ? label('none') : esc(r.correctionReason)]);
  }
  rows.push(
    [label('status'), r.status === 'signed' ? label('statusSigned') : label('statusDraft')],
    [label('createdAt'), esc(r.createdAt)],
    [label('createdBy'), esc(r.createdBy)],
    [label('updatedAt'), esc(r.updatedAt)],
    [label('updatedBy'), esc(r.updatedBy)],
  );
  return kvTable(rows);
}

function directionName(content: ValidationReportContent, id: string): string {
  const found = content.directions.find((d) => d.id === id);
  return found && found.label !== id ? `${esc(found.label)} (${esc(id)})` : esc(id);
}

function noteCell(line: ReportLine): string {
  const parts: string[] = [];
  if (line.deviation !== null) parts.push(`<div lang="en">${esc(line.deviation)}</div>`);
  if (line.outcome === 'fail') {
    const defect = line.defectClass === null ? '' : `${lookup(DEFECT_LABEL, line.defectClass, 'defect class')}: `;
    parts.push(`<div>${defect}${line.detail === null ? '' : esc(line.detail)}</div>`);
  }
  return parts.join('');
}

/** R57, R65: the point instead of the row ("-" for summary and text lines), the key as "{name} ({key})". */
function lineCells(line: ReportLine): string {
  return [
    `<td class="num">${line.point === null ? '-' : esc(line.point)}</td>`,
    `<td>${itemCell(line)}</td>`,
    `<td>${lookup(HOW_LABEL, line.check, 'check')}</td>`,
    `<td>${valueText(line.expected)}</td>`,
    `<td>${valueText(line.actual)}</td>`,
    `<td class="num">${differenceHtml(line.relativeDifference)}</td>`,
    `<td>${lookup(OUTCOME_LABEL, line.outcome, 'outcome')}</td>`,
    `<td>${noteCell(line)}</td>`,
  ].join('');
}

const LINE_HEADERS: ReportLabelKey[] = [
  'colPoint',
  'colItem',
  'colHowCompared',
  'colExpected',
  'colActual',
  'colRelativeDifference',
  'colOutcome',
  'colNote',
];

function caseBlock(content: ValidationReportContent, c: ReportCase): string[] {
  const out: string[] = [];
  out.push('<section class="case">');
  out.push(`<h2>${label('referenceCase')}: ${esc(c.caseId)}</h2>`);
  out.push(`<p lang="en">${esc(c.caseTitle)}</p>`);
  out.push(
    ...kvTable([
      [label('source'), lookup(SOURCE_LABEL, c.source, 'case source')],
      [label('sourceNote'), `<span lang="en">${esc(c.sourceNote)}</span>`],
      [label('tolerance'), `${esc(String(c.tolerance.relative))} / ${esc(String(c.tolerance.absolute))}`],
      [label('result'), c.passed ? label('pass') : label('fail')],
    ]),
  );

  if (c.sourceStatement !== null) {
    out.push(`<h3>${label('sourceStatement')}</h3>`);
    out.push(`<p lang="en">${esc(c.sourceStatement)}</p>`);
    if (c.sourceStatementTh !== null) out.push(`<p lang="th">${esc(c.sourceStatementTh)}</p>`);
  }

  // Counts per direction.
  out.push('<table class="counts">');
  out.push(
    `<tr><th rowspan="2">${label('direction')}</th><th colspan="2">${label('storedCheck')}</th>` +
      `<th colspan="2">${label('reportedCheck')}</th><th rowspan="2">${label('total')}</th></tr>`,
  );
  out.push(`<tr><th>${label('pass')}</th><th>${label('fail')}</th><th>${label('pass')}</th><th>${label('fail')}</th></tr>`);
  for (const d of c.perDirection) {
    out.push(
      `<tr><td>${directionName(content, d.directionId)}</td><td class="num">${d.storedPass}</td>` +
        `<td class="num">${d.storedFail}</td><td class="num">${d.reportedPass}</td>` +
        `<td class="num">${d.reportedFail}</td><td class="num">${d.total}</td></tr>`,
    );
  }
  out.push(
    `<tr><th>${label('total')}</th><td class="num">${c.counts.stored.pass}</td><td class="num">${c.counts.stored.fail}</td>` +
      `<td class="num">${c.counts.reported.pass}</td><td class="num">${c.counts.reported.fail}</td>` +
      `<td class="num">${c.lines.length}</td></tr>`,
  );
  out.push('</table>');

  // Largest relative difference.
  out.push(`<h3>${label('worst')}</h3>`);
  if (c.worst === null) {
    out.push(`<p>${label('none')}</p>`);
  } else {
    out.push(
      '<table class="worst">',
      `<tr><th>${label('direction')}</th><th>${label('colPoint')}</th><th>${label('colItem')}</th><th>${label('worst')}</th></tr>`,
      `<tr><td>${directionName(content, c.worst.direction)}</td><td class="num">${c.worst.point === null ? '-' : esc(c.worst.point)}</td>` +
        `<td>${itemCell(c.worst)}</td><td class="num">${differenceHtml(c.worst.value)}</td></tr>`,
      '</table>',
    );
  }

  // Failed lines.
  out.push(`<h3>${label('failedLines')}</h3>`);
  if (c.failedLines.length === 0) {
    out.push(`<p>${label('none')}</p>`);
  } else {
    out.push('<table class="lines failed">');
    out.push(`<tr><th>${label('direction')}</th>${LINE_HEADERS.map((k) => `<th>${label(k)}</th>`).join('')}</tr>`);
    for (const line of c.failedLines) {
      out.push(`<tr class="fail"><td>${directionName(content, line.direction)}</td>${lineCells(line)}</tr>`);
    }
    out.push('</table>');
  }

  // Not checked.
  out.push(`<h3>${label('notChecked')}</h3>`);
  if (c.notChecked.length === 0) {
    out.push(`<p>${label('none')}</p>`);
  } else {
    out.push('<table class="not-checked">');
    out.push(
      `<tr><th>${label('direction')}</th><th>${label('colKind')}</th><th>${label('colItem')}</th><th>${label('calibrationPoints')}</th></tr>`,
    );
    for (const entry of c.notChecked) {
      const points = entry.points === null ? '-' : entry.points.join(', ');
      out.push(
        `<tr class="not-checked-row"><td>${directionName(content, entry.direction)}</td>` +
          `<td>${lookup(KIND_LABEL, entry.kind, 'line kind')}</td><td>${itemCell(entry)}</td><td>${esc(points)}</td></tr>`,
      );
    }
    out.push('</table>');
  }

  // Where LIMS deliberately differs from the source (English, as stored).
  out.push(`<h3>${label('caseNotes')}</h3>`);
  if (c.caseNotes.length === 0) {
    out.push(`<p>${label('none')}</p>`);
  } else {
    out.push('<ol class="notes">');
    for (const note of c.caseNotes) {
      out.push('<li>');
      out.push(`<p lang="en">${esc(note.text)}</p>`);
      out.push(`<p class="note">${label('appliesTo')}:</p>`);
      out.push('<table class="places">');
      out.push(
        `<tr><th>${label('direction')}</th><th>${label('colKind')}</th><th>${label('colItem')}</th><th>${label('colPoint')}</th></tr>`,
      );
      for (const place of note.appliesTo) {
        out.push(
          `<tr><td>${directionName(content, place.direction)}</td><td>${lookup(KIND_LABEL, place.kind, 'line kind')}</td>` +
            `<td>${itemCell(place)}</td><td class="num">${place.point === null ? '-' : esc(place.point)}</td></tr>`,
        );
      }
      out.push('</table>');
      out.push('</li>');
    }
    out.push('</ol>');
  }

  // Every line, per direction; inside it per part of work (R59, R65), each part's lines by calibration point in row
  // order (a row's lines, and the summary and text lines, in run order). The data-line text is the 80A one.
  out.push(`<h3>${label('allLines')}</h3>`);
  const used = content.directions.filter((d) => c.lines.some((line) => line.direction === d.id));
  for (const d of used) {
    const lines = c.lines.filter((line) => line.direction === d.id);
    out.push('<details>');
    out.push(`<summary>${directionName(content, d.id)}: ${lines.length}</summary>`);
    for (const group of REPORT_GROUPS) {
      const ordered = lines
        .map((line, index) => ({ line, index }))
        .filter(({ line }) => line.group === group)
        .sort((a, b) => (a.line.row ?? 0) - (b.line.row ?? 0) || a.index - b.index)
        .map(({ line }) => line);
      if (ordered.length === 0) continue;
      out.push(`<h4>${groupLabel(group)}</h4>`);
      out.push('<table class="lines">');
      out.push(`<tr>${LINE_HEADERS.map((k) => `<th>${label(k)}</th>`).join('')}</tr>`);
      for (const line of ordered) {
        const dataLine = `${line.direction}|${line.kind}|${line.key}|${rowText(line.row)}|${line.check}`;
        const cls = line.outcome === 'fail' ? ' class="fail"' : '';
        out.push(`<tr data-line="${esc(dataLine)}"${cls}>${lineCells(line)}</tr>`);
      }
      out.push('</table>');
    }
    out.push('</details>');
  }

  // The case's inputs and expected values, as stored.
  out.push('<details>');
  out.push(`<summary>${label('caseInputs')}</summary>`);
  out.push(`<pre>${esc(c.referenceCaseJson)}</pre>`);
  out.push('</details>');
  out.push('</section>');
  return out;
}

function deviationsBlock(content: ValidationReportContent): string[] {
  const out = [`<h2>${label('deviations')}</h2>`];
  if (content.record.deviations.length === 0) {
    out.push(`<p>${label('none')}</p>`);
    return out;
  }
  out.push('<ol class="deviations">');
  for (const d of content.record.deviations) {
    const where = d.appliesTo === null ? label('wholeRecord') : esc(d.appliesTo);
    out.push(`<li><p lang="en">${esc(d.text)}</p><p class="note">${label('appliesTo')}: ${where}</p></li>`);
  }
  out.push('</ol>');
  return out;
}

function signatureBlock(content: ValidationReportContent): string[] {
  const out = [`<h2>${label('signature')}</h2>`];
  const s = content.signature;
  if (s === null) {
    out.push(`<p>${label('notSigned')}</p>`);
    return out;
  }
  out.push(
    ...kvTable([
      [label('signerName'), esc(s.signerName)],
      [label('signerPosition'), esc(s.signerPosition)],
      [label('signedDate'), esc(s.signedDate)],
    ]),
  );
  if (s.signatureImage !== null) {
    out.push(`<p><img class="signature" src="${esc(s.signatureImage)}" alt="${label('signature')}"></p>`);
  } else {
    out.push(`<p>${label('signatureNotShown')}</p>`);
  }
  return out;
}

/** The full-results HTML document. Same content in, same text out; '\n' line ends; ends with '\n'. */
export function buildFullResultsHtml(content: ValidationReportContent): string {
  const draft = content.record.status !== 'signed';
  const out: string[] = [
    '<!DOCTYPE html>',
    '<html lang="th">',
    '<head>',
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(bilingual(REPORT_TITLE))}</title>`,
    '<style>',
    ...STYLE,
    '</style>',
    '</head>',
    draft ? '<body class="draft">' : '<body>',
  ];
  if (draft) {
    out.push(`<div class="watermark" aria-hidden="true">${label('draftBanner')}</div>`);
    out.push(`<p class="banner">${label('draftBanner')}</p>`);
  }
  out.push('<header>');
  out.push(`<h1>${esc(bilingual(REPORT_TITLE))}</h1>`);
  out.push(`<p class="subtitle">${label('subtitleFullResults')}</p>`);
  out.push('</header>');
  out.push(...recordBlock(content));
  out.push(`<p class="note">${label('fingerprintNote')}</p>`);
  out.push(`<p class="note">${label('noTraceInFile')}</p>`);
  for (const c of content.cases) out.push(...caseBlock(content, c));
  out.push(...deviationsBlock(content));
  out.push('<details>');
  out.push(`<summary>${label('snapshot')}</summary>`);
  out.push(`<pre>${esc(content.snapshotJson)}</pre>`);
  out.push('</details>');
  out.push(...signatureBlock(content));
  out.push('</body>');
  out.push('</html>');
  return `${out.join('\n')}\n`;
}

/** SHA-256 of `bytes` as 64 uppercase hex characters (as PowerShell's Get-FileHash prints it). */
export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle === undefined) throw new Error('SHA-256: globalThis.crypto.subtle is not available.');
  const digest = new Uint8Array(await subtle.digest('SHA-256', bytes));
  let hex = '';
  for (const byte of digest) hex += byte.toString(16).padStart(2, '0');
  return hex.toUpperCase();
}

export interface FullResultsFile {
  fileName: string;
  /** UTF-8, no BOM: exactly what Phase 80B downloads. */
  bytes: Uint8Array;
  /** sha256Hex(bytes): the record's one fingerprint (R49). */
  sha256: string;
  content: ValidationReportContent;
}

/** The record's full-results file: its name, its bytes and their SHA-256. */
export async function buildFullResultsFile(dossier: ValidationDossier): Promise<FullResultsFile> {
  const content = buildValidationReportContent(dossier);
  const bytes = new TextEncoder().encode(buildFullResultsHtml(content));
  const sha256 = await sha256Hex(bytes);
  return { fileName: `${dossier.id}_full-results.html`, bytes, sha256, content };
}
