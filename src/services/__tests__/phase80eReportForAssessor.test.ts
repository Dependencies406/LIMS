/**
 * phase80eReportForAssessor.test.ts
 *
 * Phase 80E - the Verification Report PDF and the full-results HTML an assessor
 * can read (owner rulings R57-R68). Every Phase 80E test is in this file.
 *
 * Task 1 (the gate): 1a the raised Thai tone marks (R68), 1b numbers in × 10ⁿ
 * form (R60), 1c the content facts on the 80A fixtures. Built with the REAL
 * jsPDF and jspdf-autotable; thaiPdfFontService is replaced only so it registers
 * the real public/fonts/Sarabun-Regular.ttf and Sarabun-Bold.ttf read from disk
 * (as phase80bVerificationReportPdfReal.test.ts). The fixtures are COPIED from
 * phase80aReportContentHtml.test.ts. No test writes a file.
 */

import { describe, expect, it, vi } from 'vitest';

vi.mock('../thaiPdfFontService', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const dir = path.resolve(process.cwd(), 'public', 'fonts');
  const normal = fs.readFileSync(path.join(dir, 'Sarabun-Regular.ttf')).toString('base64');
  const bold = fs.readFileSync(path.join(dir, 'Sarabun-Bold.ttf')).toString('base64');
  return {
    THAI_FONT: 'Sarabun',
    registerThaiFont: async (pdf: {
      addFileToVFS: (name: string, data: string) => void;
      addFont: (file: string, family: string, style: string) => void;
    }) => {
      pdf.addFileToVFS('Sarabun-Regular.ttf', normal);
      pdf.addFont('Sarabun-Regular.ttf', 'Sarabun', 'normal');
      pdf.addFileToVFS('Sarabun-Bold.ttf', bold);
      pdf.addFont('Sarabun-Bold.ttf', 'Sarabun', 'bold');
      return 'Sarabun';
    },
  };
});
vi.mock('../companyInfoService', () => ({ getCompanyInfo: async () => null }));

import jsPDF from 'jspdf';
import { buildDossierEvidence } from '../validationDossierBuild';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { FORCE_ISO_7500_REV3_CASE_1 } from '../referenceCases/forceIso7500Rev3Case1';
import type { ReferenceCase, ReferenceCaseRun } from '../referenceCaseComparison';
import type { ColumnPartOfWork, RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { ValidationDossier } from '../../types/validationDossier';
import { registerThaiFont } from '../thaiPdfFontService';
import { installRaisedToneMarks, raiseToneMarks, RAISED_TONE_MARKS, UPPER_VOWELS } from '../validationReport/pdfThai';
import {
  buildValidationReportContent,
  REPORT_GROUPS,
  scientificNumber,
  scientificParts,
  type ReportGroup,
} from '../validationReport/reportContent';
import { scientificHtml, buildFullResultsFile } from '../validationReport/fullResultsHtml';
import { bilingual, REPORT_LABELS, REPORT_TITLE, type ReportLabelKey } from '../validationReport/reportLabels';
import {
  buildVerificationReportPdf,
  conclusionSentence,
  createPdfWriter,
  identityLine,
  wrapRichText,
} from '../validationReport/verificationReportPdf';

// -- Fixtures, COPIED from phase80aReportContentHtml.test.ts :28-88 -----------------------------

function versionDoc(version: number, template: RecorderTemplate = FORCE_REV3_TEMPLATE): RecorderTemplateVersion {
  const snapshot: RecorderTemplate = { ...template, version };
  return {
    id: `${snapshot.id}_v${version}`,
    templateId: snapshot.id,
    version,
    snapshot,
    publishedAt: new Date('2026-11-11T00:00:00.000Z'),
    publishedBy: 'uid-admin',
  };
}

const evidence = buildDossierEvidence(versionDoc(2), [FORCE_ISO_7500_REV3_CASE_1]);

function draftRecord(source = evidence): ValidationDossier {
  return {
    id: 'force-iso-7500-1-rev3_v2',
    templateId: 'force-iso-7500-1-rev3',
    templateName: FORCE_REV3_TEMPLATE.name,
    version: 2,
    correctionNo: 1,
    supersedes: null,
    correctionReason: null,
    status: 'draft',
    snapshotJson: source.snapshotJson,
    cases: source.cases.map((c) => ({ ...c, counts: structuredClone(c.counts) })),
    deviations: [],
    createdAt: new Date('2026-11-11T03:00:00.000Z'),
    createdBy: 'uid-admin',
    updatedAt: new Date('2026-11-11T04:15:30.000Z'),
    updatedBy: 'uid-admin',
    signature: null,
  };
}

const PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

function signedRecord(): ValidationDossier {
  return {
    ...draftRecord(),
    status: 'signed',
    updatedAt: new Date('2026-11-12T02:00:00.000Z'),
    signature: {
      signatureData: PNG_DATA_URL,
      signerName: 'Somchai Signer',
      signerPosition: 'Quality Manager',
      signedDate: new Date('2026-11-12T02:00:00.000Z'),
      signedByUid: 'uid-signer',
    },
  };
}

/** The record with its single case's run replaced by `edit(run)`. */
function withRun(edit: (run: ReferenceCaseRun) => void, record: ValidationDossier = draftRecord()): ValidationDossier {
  const run = JSON.parse(record.cases[0].runJson) as ReferenceCaseRun;
  edit(run);
  return { ...record, cases: [{ ...record.cases[0], runJson: JSON.stringify(run), counts: structuredClone(run.counts) }] };
}

// -- Helpers: what the PDF really draws ---------------------------------------------------------

interface ParsedFont {
  cmap: { unicode: { codeMap: Record<number, number> } };
  post: { glyphNameIndex: number[]; names: string[] };
  glyf: { glyphFor: (id: number) => { yMin: number; yMax: number } | null };
  hmtx: { forGlyph: (id: number) => { advance: number } };
  toUnicode: Record<number, number>;
}
interface FontEntry {
  id: string;
  metadata: ParsedFont;
}
const fontOf = (pdf: jsPDF, style: 'normal' | 'bold'): FontEntry =>
  (pdf as unknown as { getFont: (name: string, style: string) => FontEntry }).getFont('Sarabun', style);

/** The post table's own name of a glyph (written again here so the test does not trust pdfThai.ts). */
function glyphNameOf(font: ParsedFont, glyph: number): string {
  const index = font.post.glyphNameIndex[glyph];
  return index < 258 ? `(mac ${index})` : font.post.names[index - 258];
}

async function realPdf(): Promise<jsPDF> {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  expect(await registerThaiFont(pdf)).toBe('Sarabun');
  return pdf;
}

interface TextOp {
  font: string;
  size: number;
  x: number;
  y: number;
  /** Glyph ids of each Tj string of the op. */
  strings: number[][];
}

/** Every BT ... ET text object of a content stream: font, size, position and the glyph ids drawn. */
function textOps(stream: string): TextOp[] {
  const ops: TextOp[] = [];
  for (const block of stream.matchAll(/\bBT\b([\s\S]*?)\bET\b/g)) {
    const body = block[1];
    const tf = /\/(F\d+)\s+([\d.]+)\s+Tf/.exec(body);
    const td = /(-?[\d.]+)\s+(-?[\d.]+)\s+T[dm]\b/.exec(body);
    if (!tf || !td) continue;
    const strings = [...body.matchAll(/<([0-9a-fA-F]*)>\s*Tj/g)].map((m) => {
      const ids: number[] = [];
      for (let i = 0; i + 4 <= m[1].length; i += 4) ids.push(parseInt(m[1].slice(i, i + 4), 16));
      return ids;
    });
    ops.push({ font: tf[1], size: Number(tf[2]), x: Number(td[1]), y: Number(td[2]), strings });
  }
  return ops;
}

/** The content stream of page `n` of a pdf still in memory. */
const pageStream = (pdf: jsPDF, n = 1): string =>
  (pdf as unknown as { internal: { pages: string[][] } }).internal.pages[n].join('\n');

/** Every page content stream of a written PDF (the streams that hold text objects). */
function contentStreams(bytes: Uint8Array): string[] {
  const text = Buffer.from(bytes).toString('latin1');
  return [...text.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)]
    .map((m) => m[1])
    .filter((s) => /\bBT\s+\/F\d+\s+[\d.]+\s+Tf/.test(s) && !s.includes('begincmap'));
}

/** glyph id -> the smallest code point that maps to it (private-use code points left out). */
function decoder(font: ParsedFont): (ids: number[]) => string {
  const byGlyph = new Map<number, number>();
  for (const [code, glyph] of Object.entries(font.cmap.unicode.codeMap)) {
    const cp = Number(code);
    if (cp >= 0xe000 && cp <= 0xf8ff) continue;
    if (!byGlyph.has(glyph) || cp < byGlyph.get(glyph)!) byGlyph.set(glyph, cp);
  }
  return (ids) => ids.map((id) => (byGlyph.has(id) ? String.fromCharCode(byGlyph.get(id)!) : `[${id}]`)).join('');
}

const cp = (...codes: number[]): string => String.fromCharCode(...codes);
const MINUS = cp(0x2212);
const TIMES = cp(0x00d7);
const PT_PER_MM = 72 / 25.4;

// ===============================================================================================

describe('Task 1a - raised tone marks (R68), GATE', () => {
  it('glyphs 736, 739, 742, 745, 747 are the .small tone marks, above every upper vowel, in both fonts', async () => {
    const pdf = await realPdf();
    for (const style of ['normal', 'bold'] as const) {
      const font = fontOf(pdf, style).metadata;
      const vowelTop = Math.max(...UPPER_VOWELS.map((v) => font.glyf.glyphFor(font.cmap.unicode.codeMap[v])!.yMax));
      for (const m of RAISED_TONE_MARKS) {
        const plain = font.cmap.unicode.codeMap[m.mark];
        const raised = font.glyf.glyphFor(m.glyph)!;
        const plainBox = font.glyf.glyphFor(plain)!;
        const line =
          `[phase80e] 1a ${style}: U+${m.mark.toString(16).toUpperCase()} plain ${plain} '${glyphNameOf(font, plain)}' ` +
          `y ${plainBox.yMin}..${plainBox.yMax} adv ${font.hmtx.forGlyph(plain).advance}; raised ${m.glyph} ` +
          `'${glyphNameOf(font, m.glyph)}' y ${raised.yMin}..${raised.yMax} adv ${font.hmtx.forGlyph(m.glyph).advance}; ` +
          `upper vowels reach y ${vowelTop}`;
        console.log(line);
        expect(glyphNameOf(font, m.glyph)).toBe(m.glyphName);
        expect(glyphNameOf(font, plain)).toBe(m.glyphName.replace('.small', ''));
        expect(raised.yMin).toBeGreaterThan(vowelTop);
        expect(font.hmtx.forGlyph(m.glyph).advance).toBe(font.hmtx.forGlyph(plain).advance);
        expect(font.hmtx.forGlyph(m.glyph).advance).toBe(0);
        // Not in the font's own cmap: only this phase's mapping reaches these glyphs.
        expect(font.cmap.unicode.codeMap[m.privateUse]).toBeUndefined();
      }
    }
  });

  it('the text function: a tone mark directly after an upper vowel only; nothing else changes', () => {
    const marks = [0x0e48, 0x0e49, 0x0e4a, 0x0e4b, 0x0e4c];
    for (const vowel of [0x0e31, 0x0e34, 0x0e35, 0x0e36, 0x0e37]) {
      marks.forEach((mark, i) => {
        expect(raiseToneMarks(cp(0x0e01, vowel, mark))).toBe(cp(0x0e01, vowel, 0xf70a + i));
      });
    }
    for (const mark of marks) expect(raiseToneMarks(cp(0x0e01, mark))).toBe(cp(0x0e01, mark)); // after a consonant
    expect(raiseToneMarks(cp(0x0e01, 0x0e47, 0x0e48))).toBe(cp(0x0e01, 0x0e47, 0x0e48)); // after maitaikhu
    expect(raiseToneMarks(cp(0x0e01, 0x0e38, 0x0e48))).toBe(cp(0x0e01, 0x0e38, 0x0e48)); // after a lower vowel
    expect(raiseToneMarks(cp(0x0e19, 0x0e49, 0x0e33))).toBe(cp(0x0e19, 0x0e49, 0x0e33)); // น้ำ
    expect(raiseToneMarks(cp(0x0e01, 0x0e34, 0x0e48, 0x0e48))).toBe(cp(0x0e01, 0x0e34, 0xf70a, 0x0e48)); // a second mark stays
    const plain = 'Force ISO 7500-1 Rev.3 — 8.93 × 10, ก่อน, ข้อมูล, (SHA-256): 2496A4E8';
    expect(raiseToneMarks(plain)).toBe(plain);
    expect(raiseToneMarks('ที่ ทั้ง กี่ ปี้')).toBe(
      `${cp(0x0e17, 0x0e35, 0xf70a)} ${cp(0x0e17, 0x0e31, 0xf70b, 0x0e07)} ${cp(0x0e01, 0x0e35, 0xf70a)} ${cp(0x0e1b, 0x0e35, 0xf70b)}`,
    );
  });

  it('the helvetica fallback and a pdf without the fonts: nothing installed, text unchanged', () => {
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const thai = installRaisedToneMarks(pdf, 'helvetica');
    expect(thai.installed).toBe(false);
    expect(thai.text('ที่ ทั้ง')).toBe('ที่ ทั้ง');
    const unknown = installRaisedToneMarks(pdf, 'Sarabun'); // not registered on this pdf: jsPDF answers with times
    expect(unknown.installed).toBe(false);
    expect(unknown.text('ที่')).toBe('ที่');
  });

  it('a real PDF draws 736 for the mai ek of ที่, 739 for the mai tho of ทั้ง and ปี้, 735 in ก่อน; widths unchanged', async () => {
    const pdf = await realPdf();
    const codeMap = fontOf(pdf, 'normal').metadata.cmap.unicode.codeMap;
    pdf.setFont('Sarabun', 'normal');
    pdf.setFontSize(9);
    const before = { tee: pdf.getTextWidth('ที่'), all: pdf.getTextWidth('ที่ ทั้ง กี่ ปี้') };

    const writer = createPdfWriter(pdf, 'Sarabun', 20);
    expect(writer.thai.installed).toBe(true);
    // THIS pdf's normal and bold fonts hold the five code points now ...
    for (const style of ['normal', 'bold'] as const) {
      for (const m of RAISED_TONE_MARKS) expect(fontOf(pdf, style).metadata.cmap.unicode.codeMap[m.privateUse]).toBe(m.glyph);
    }
    // ... another pdf's do not.
    const other = await realPdf();
    for (const style of ['normal', 'bold'] as const) {
      for (const m of RAISED_TONE_MARKS) expect(fontOf(other, style).metadata.cmap.unicode.codeMap[m.privateUse]).toBeUndefined();
    }

    pdf.setFont('Sarabun', 'normal');
    pdf.setFontSize(9);
    expect(pdf.getTextWidth(raiseToneMarks('ที่'))).toBe(before.tee);
    expect(pdf.getTextWidth('ที่')).toBe(before.tee);
    expect(pdf.getTextWidth(raiseToneMarks('ที่ ทั้ง กี่ ปี้'))).toBe(before.all);
    other.setFont('Sarabun', 'normal');
    other.setFontSize(9);
    expect(other.getTextWidth('ที่')).toBe(before.tee);
    console.log(`[phase80e] 1a width of "ที่" at 9 pt: ${before.tee} mm before, ${pdf.getTextWidth(raiseToneMarks('ที่'))} mm mapped`);

    writer.paragraph('ที่ ทั้ง กี่ ปี้');
    writer.paragraph('ก่อน');
    writer.table({ body: [['ที่ ทั้ง', 'ก่อน']], widths: [40, 40] });
    const ops = textOps(pageStream(pdf));
    const g = (ch: string): number => codeMap[ch.charCodeAt(0)];
    const tee = [g('ท'), g('ี'), 736];
    const tang = [g('ท'), g('ั'), 739, g('ง')];
    const kee = [g('ก'), g('ี'), 736];
    const pee = [g('ป'), g('ี'), 739];
    const space = [g(' ')];
    const korn = [g('ก'), 735, g('อ'), g('น')];
    expect(g('่')).toBe(735);
    const drawn = ops.flatMap((op) => op.strings);
    console.log(`[phase80e] 1a drawn glyph ids: ${drawn.map((ids) => ids.join(' ')).join(' | ')}`);
    expect(drawn[0]).toEqual([...tee, ...space, ...tang, ...space, ...kee, ...space, ...pee]);
    expect(drawn[1]).toEqual(korn);
    expect(drawn[2]).toEqual([...tee, ...space, ...tang]); // a table cell
    expect(drawn[3]).toEqual(korn);
    // The hex the content stream holds.
    expect(pageStream(pdf)).toContain('02e0');
    expect(pageStream(pdf)).toContain('02e3');

    // ToUnicode: the raised glyphs read back as the real tone marks.
    const out = Buffer.from(writer.output()).toString('latin1');
    expect(out).toContain('<02e0><0e48>');
    expect(out).toContain('<02e3><0e49>');
    expect(out).toContain('<02df><0e48>');
    expect(out).not.toMatch(/<02e[03]><f70[ab]>/);
  });
});

describe('Task 1b - numbers in × 10ⁿ form (R60), GATE', () => {
  it('the formatter', () => {
    const show = (value: number, kind: 'difference' | 'criterion'): string => {
      const { base, exponent } = scientificParts(scientificNumber(value, kind));
      return exponent === null ? base : `${base}^${exponent}`;
    };
    expect(scientificNumber(8.928331263018902e-11, 'difference')).toEqual({ mantissa: '8.93', exponent: -11 });
    expect(show(8.928331263018902e-11, 'difference')).toBe(`8.93 ${TIMES} 10^${MINUS}11`);
    expect(show(1e-9, 'criterion')).toBe(`1 ${TIMES} 10^${MINUS}9`);
    expect(show(1e-12, 'criterion')).toBe(`1 ${TIMES} 10^${MINUS}12`);
    expect(show(1.5e-9, 'criterion')).toBe(`1.5 ${TIMES} 10^${MINUS}9`);
    expect(show(2.3456e-9, 'criterion')).toBe(`2.35 ${TIMES} 10^${MINUS}9`);
    expect(show(1e-9, 'difference')).toBe(`1.00 ${TIMES} 10^${MINUS}9`);
    expect(show(0, 'difference')).toBe('0');
    expect(show(0, 'criterion')).toBe('0');
    expect(show(5, 'difference')).toBe('5.00');
    expect(show(5, 'criterion')).toBe('5');
    expect(show(0.000123456, 'difference')).toBe(`1.23 ${TIMES} 10^${MINUS}4`);
    expect(show(9.996e-11, 'difference')).toBe(`1.00 ${TIMES} 10^${MINUS}10`);
    expect(show(12345, 'difference')).toBe(`1.23 ${TIMES} 10^4`);
    for (const value of [8.928331263018902e-11, 1e-9, 1e-12, 0.000123456]) {
      for (const kind of ['difference', 'criterion'] as const) {
        const text = show(value, kind);
        expect(text).not.toContain(cp(0x207b));
        expect(text).not.toMatch(/e-|e\+/);
        expect(text).not.toContain('-');
      }
    }
    expect(() => scientificNumber(Number.NaN, 'difference')).toThrow();
  });

  it('the HTML writes the power with <sup>', () => {
    expect(scientificHtml(scientificNumber(8.928331263018902e-11, 'difference'))).toBe(`8.93 ${TIMES} 10<sup>${MINUS}11</sup>`);
    expect(scientificHtml(scientificNumber(1e-9, 'criterion'))).toBe(`1 ${TIMES} 10<sup>${MINUS}9</sup>`);
    expect(scientificHtml(scientificNumber(0, 'difference'))).toBe('0');
  });

  it('a paragraph: "× 10" at the body size, "−11" at about 70 % with a higher baseline', async () => {
    const pdf = await realPdf();
    const writer = createPdfWriter(pdf, 'Sarabun', 20);
    const decode = decoder(fontOf(pdf, 'normal').metadata);
    writer.paragraph(['ผลต่างสัมพัทธ์ / Relative difference: ', scientificNumber(8.928331263018902e-11, 'difference'), ' end']);
    const ops = textOps(pageStream(pdf)).map((op) => ({ ...op, text: op.strings.map(decode).join('|') }));
    console.log(`[phase80e] 1b paragraph ops: ${ops.map((op) => `"${op.text}" ${op.size} pt at y ${op.y}`).join('; ')}`);
    const base = ops.findIndex((op) => op.text.endsWith(`8.93 ${TIMES} 10`));
    expect(base).toBeGreaterThanOrEqual(0);
    const power = ops[base + 1];
    expect(ops[base].size).toBe(9);
    expect(power.text).toBe(`${MINUS}11`);
    expect(power.size).toBe(6.3);
    expect(power.y - ops[base].y).toBeCloseTo(0.35 * 9, 1); // PDF y grows upwards: raised
    expect(power.x).toBeGreaterThan(ops[base].x);
    expect(ops[base + 2].text).toBe(' end');
    expect(ops[base + 2].size).toBe(9);
    expect(ops[base + 2].y).toBe(ops[base].y);
    expect(ops.some((op) => op.text.includes('e-11') || op.text.includes(cp(0x207b)))).toBe(false);
  });

  it('a table cell: drawn by the hook at the cell text position; the row height comes from the lines', async () => {
    const pdf = await realPdf();
    const writer = createPdfWriter(pdf, 'Sarabun', 20);
    const decode = decoder(fontOf(pdf, 'normal').metadata);
    const relative = scientificNumber(1e-9, 'criterion');
    const absolute = scientificNumber(1e-12, 'criterion');
    const criteria = ['Numbers: pass when not more than ', relative, ' of the value, or not more than ', absolute, '.'];
    writer.table({
      head: [['Item', 'Value']],
      body: [
        ['M_U', { content: [scientificNumber(8.928331263018902e-11, 'difference')] }],
        ['line one\nline two\nline three', { content: criteria }],
      ],
      widths: [30, 40],
    });
    const table = (pdf as unknown as { lastAutoTable: { body: Array<{ height: number }> } }).lastAutoTable;
    const ops = textOps(pageStream(pdf)).map((op) => ({ ...op, text: op.strings.map(decode).join('|') }));
    console.log(`[phase80e] 1b cell ops: ${ops.map((op) => `"${op.text}" ${op.size} pt at x ${op.x} y ${op.y}`).join('; ')}`);
    // Row 1: "M_U" (autoTable) and the number (the hook) share the first baseline.
    const item = ops.find((op) => op.text === 'M_U')!;
    const base = ops.findIndex((op) => op.text === `8.93 ${TIMES} 10`);
    expect(base).toBeGreaterThanOrEqual(0);
    expect(ops[base].size).toBe(8);
    expect(ops[base].y).toBeCloseTo(item.y, 2);
    expect(ops[base + 1].text).toBe(`${MINUS}11`);
    expect(ops[base + 1].size).toBe(5.6);
    expect(ops[base + 1].y - ops[base].y).toBeCloseTo(0.35 * 8, 1);
    // autoTable's own text of the rich cell is never drawn.
    expect(ops.some((op) => op.text.includes(`10${MINUS}11`))).toBe(false);
    // Row 2: the criteria wrap to the same count of lines as the plain three-line cell, and the row is that tall.
    pdf.setFont('Sarabun', 'normal');
    const lines = wrapRichText(pdf, criteria, 40 - 2 * 1.2 - 0.8, 8);
    console.log(`[phase80e] 1b criteria in a 40 mm cell: ${lines.length} lines: ${lines.map((runs) => runs.map((r) => (r.sup ? `^${r.text}` : r.text)).join('')).join(' / ')}`);
    expect(lines.length).toBeGreaterThanOrEqual(3);
    const lineMm = (8 / PT_PER_MM) * 1.3;
    expect(table.body[0].height).toBeCloseTo(lineMm + 2 * 1.2, 6);
    expect(table.body[1].height).toBeCloseTo(lines.length * lineMm + 2 * 1.2, 6);
    const powers = ops.filter((op) => op.text === `${MINUS}9` || op.text === `${MINUS}12`);
    expect(powers.map((op) => op.size)).toEqual([5.6, 5.6]);
    // The criteria's lines step by the table's line height, as autoTable's own lines do.
    const crit = ops.filter((op) => op.size === 8 && op.x > item.x + 25 && op.y < ops[base].y);
    const ys = [...new Set(crit.map((op) => op.y))].sort((a, b) => b - a);
    expect(ys.length).toBe(lines.length);
    for (let i = 1; i < ys.length; i += 1) expect(ys[i - 1] - ys[i]).toBeCloseTo(8 * 1.3, 1);
  });
});

/**
 * Parts given to the M columns of a copy of the fixture (1c), for the test only:
 * the UncBudget columns (Rev.2's u-columns and Rev.3's twelve) as the uncertainty
 * budget, the reference forces and the helper columns as helper values, the rest
 * as calibration results.
 */
const UNCERTAINTY = [
  'UREP', 'AZ', 'AF', 'URES', 'DT', 'UCAL', 'UTEMP', 'UDRIFT', 'ULIN', 'USTD', 'UC', 'NU', 'K', 'U', 'CMC', 'REPU',
  'SQ', 'HREP', 'ERES', 'MRES', 'UCERT', 'PCAL', 'TDRIFT', 'STEMP', 'DSTD', 'VDRIFT', 'LIN', 'YLIN',
];
const HELPERS = ['F1', 'F2', 'F3', 'F3R', 'B20', 'NA', 'PTNZ', 'CLSN'];
function partOf(columnId: string): ColumnPartOfWork {
  if (UNCERTAINTY.includes(columnId)) return 'uncertaintyBudget';
  if (HELPERS.includes(columnId)) return 'helperValues';
  return 'calibrationResults';
}
const PARTS_TEMPLATE: RecorderTemplate = {
  ...FORCE_REV3_TEMPLATE,
  sections: FORCE_REV3_TEMPLATE.sections.map((section) =>
    section.id === 'M' ? { ...section, columns: section.columns.map((column) => ({ ...column, partOfWork: partOf(column.id) })) } : section,
  ),
};
/** The M section of a parsed snapshot. */
const sectionM = (template: RecorderTemplate) => template.sections.find((section) => section.id === 'M')!;
/** The group a line of the run belongs to on versionDoc(2), where no column has a part of work. */
const v2Group = (kind: string): ReportGroup => (kind === 'column' ? 'notSplit' : kind === 'summary' ? 'summaryFields' : 'reportTexts');
const POINTS = ['0 kN', '2 kN', '5 kN', '10 kN', '15 kN', '20 kN', '25 kN', '30 kN', '40 kN', '50 kN'];

describe('Task 1c - content facts on the 80A fixtures, GATE', () => {
  const content = buildValidationReportContent(draftRecord());
  const c = content.cases[0];
  const run = JSON.parse(draftRecord().cases[0].runJson) as ReferenceCaseRun;
  const reference = FORCE_ISO_7500_REV3_CASE_1 as ReferenceCase;

  it('every key resolves to its readable name in the snapshot', () => {
    const t = FORCE_REV3_TEMPLATE;
    const columnLabel = new Map(t.sections.flatMap((s) => s.columns.map((col) => [`${s.id}_${col.id}`, col.label] as const)));
    const summaryLabel = new Map((t.summaryFields ?? []).map((f) => [f.id, f.label] as const));
    const textLabel = new Map((t.reportBlocks ?? []).filter((b) => b.kind === 'text').map((b) => [b.id, b.label] as const));
    const labelOf = (kind: string, key: string): string | undefined =>
      kind === 'column' ? columnLabel.get(key) : kind === 'summary' ? summaryLabel.get(key) : textLabel.get(key);
    const keys = new Set<string>();
    for (const line of c.lines) {
      expect(line.name, `${line.kind} ${line.key}`).toBe(labelOf(line.kind, line.key));
      keys.add(`${line.kind}:${line.key}`);
    }
    for (const entry of c.notChecked) expect(entry.name).toBe(labelOf(entry.kind, entry.key));
    for (const note of c.caseNotes) for (const place of note.appliesTo) expect(place.name).toBe(labelOf(place.kind, place.key));
    expect(c.worst).toMatchObject({ key: 'M_U', name: 'U expanded (%)', point: '40 kN', row: 9, direction: 'C' });
    const byKind = (kind: string) => [...keys].filter((k) => k.startsWith(`${kind}:`)).length;
    console.log(
      `[phase80e] 1c ${keys.size} distinct line keys (column ${byKind('column')}, summary ${byKind('summary')}, text ${byKind('text')}), ` +
        `${c.notChecked.length} not-checked entries, ${c.caseNotes.length} case notes: every one has a readable name`,
    );
    console.log(`[phase80e] 1c e.g. ${c.lines.slice(0, 3).map((l) => `${l.name} (${l.key})`).join(', ')}; worst: ${c.worst!.name} (${c.worst!.key}) at ${c.worst!.point}`);
  });

  it('an unknown key makes the content builder throw, naming the key', () => {
    const textIndex = run.lines.findIndex((l) => l.kind === 'text');
    const summaryIndex = run.lines.findIndex((l) => l.kind === 'summary');
    expect(() => buildValidationReportContent(withRun((r) => void (r.lines[0].key = 'M_NOPE')))).toThrow(
      new RegExp(`line 1 \\(${run.lines[0].direction} M_NOPE\\): the key 'M_NOPE' has no readable name in the template snapshot`),
    );
    expect(() => buildValidationReportContent(withRun((r) => void (r.lines[summaryIndex].key = 'NOPE')))).toThrow(/'NOPE' has no readable name/);
    expect(() => buildValidationReportContent(withRun((r) => void (r.lines[textIndex].key = 'NOTEXT')))).toThrow(/'NOTEXT' has no readable name/);
    expect(() => buildValidationReportContent(withRun((r) => void (r.notChecked[0].key = 'M_GONE')))).toThrow(/not-checked entry 1 .*'M_GONE'/);
    expect(() => buildValidationReportContent(withRun((r) => void (r.worstRelativeDifference!.key = 'M_WORSE')))).toThrow(/worst .*'M_WORSE'/);
    // A blank label is no readable name either.
    const blank = JSON.parse(draftRecord().snapshotJson) as RecorderTemplate;
    sectionM(blank).columns.find((col) => col.id === 'U')!.label = ' ';
    expect(() => buildValidationReportContent({ ...draftRecord(), snapshotJson: JSON.stringify(blank) })).toThrow(/'M_U' has no readable name/);
  });

  it('calibration points: the first column by order of the first section by order (PT), then the report unit', () => {
    const sections = [...FORCE_REV3_TEMPLATE.sections].sort((a, b) => a.order - b.order);
    const columns = [...sections[0].columns].sort((a, b) => a.order - b.order);
    expect(sections[0].id).toBe('M');
    expect(columns[0]).toMatchObject({ id: 'PT', label: 'Cal. point', order: 0 });
    // The case's rows hold M_STD before M_PT: the point is chosen by the template's order, not the row's.
    expect(Object.keys(reference.inputs.directions.T.rows[0])[0]).toBe('M_STD');
    const pointsOf = (dir: string, row: number) => [...new Set(c.lines.filter((l) => l.direction === dir && l.row === row).map((l) => l.point))];
    expect(pointsOf('C', 9)).toEqual(['40 kN']);
    expect(pointsOf('T', 1)).toEqual(['0 kN']);
    // The points written again here from the case's own inputs: M_PT, a space, reportUnit.
    for (const dir of ['T', 'C']) {
      const input = reference.inputs.directions[dir];
      expect(input.rows.map((row) => `${String(row.M_PT)} ${input.reportUnit}`)).toEqual(POINTS);
    }
    expect(c.points).toEqual([
      { directionId: 'T', points: POINTS },
      { directionId: 'C', points: POINTS },
    ]);
    for (const line of c.lines) {
      expect(line.point).toBe(line.kind === 'column' ? POINTS[line.row! - 1] : null);
    }
    for (const entry of c.notChecked) {
      expect(entry.points).toEqual(entry.rows === null ? null : entry.rows.map((row) => POINTS[row - 1]));
    }
    console.log(`[phase80e] 1c C row 9 -> "${pointsOf('C', 9)[0]}", T row 1 -> "${pointsOf('T', 1)[0]}"; points per direction: ${POINTS.join(', ')}`);

    // A blank point prints the row.
    const blank = JSON.parse(draftRecord().cases[0].referenceCaseJson) as ReferenceCase;
    (blank.inputs.directions.T.rows[2] as Record<string, unknown>).M_PT = '  ';
    const record = draftRecord();
    const edited = buildValidationReportContent({
      ...record,
      cases: [{ ...record.cases[0], referenceCaseJson: JSON.stringify(blank) }],
    });
    expect([...new Set(edited.cases[0].lines.filter((l) => l.direction === 'T' && l.row === 3).map((l) => l.point))]).toEqual([
      'แถว 3 / Row 3',
    ]);
  });

  it('groups on versionDoc(2): every column line not split; summary and text lines in their own groups', () => {
    for (const line of c.lines) expect(line.group).toBe(v2Group(line.kind));
    // The rows section 5 must have: every group and check the run's lines hold, in REPORT_GROUPS order, stored first.
    const present = [...new Set(run.lines.map((l) => `${v2Group(l.kind)}/${l.check}`))].sort((a, b) => {
      const [ga, ca] = a.split('/');
      const [gb, cb] = b.split('/');
      const byGroup = REPORT_GROUPS.indexOf(ga as ReportGroup) - REPORT_GROUPS.indexOf(gb as ReportGroup);
      return byGroup !== 0 ? byGroup : (ca === 'stored' ? 0 : 1) - (cb === 'stored' ? 0 : 1);
    });
    expect(c.groups.map((g) => `${g.group}/${g.check}`)).toEqual(present);
    expect(present).toEqual(['notSplit/stored', 'notSplit/reported', 'summaryFields/stored', 'reportTexts/reported']);
    for (const g of c.groups) {
      console.log(
        `[phase80e] 1c group ${g.group}/${g.check}: ${g.perDirection.map((d) => `${d.directionId} ${d.pass}/${d.total}`).join(', ')}, ` +
          `largest ${String(g.largestRelativeDifference)}`,
      );
    }
  });

  it('group counts add up to the run counts exactly, per check and per direction', () => {
    const sum = { stored: { pass: 0, fail: 0 }, reported: { pass: 0, fail: 0 } };
    const perDirection = new Map<string, number>();
    for (const g of c.groups) {
      for (const d of g.perDirection) {
        sum[g.check].pass += d.pass;
        sum[g.check].fail += d.total - d.pass;
        perDirection.set(d.directionId, (perDirection.get(d.directionId) ?? 0) + d.total);
      }
    }
    expect(sum).toEqual(run.counts);
    const runPerDirection = new Map<string, number>();
    for (const line of run.lines) runPerDirection.set(line.direction, (runPerDirection.get(line.direction) ?? 0) + 1);
    expect(Object.fromEntries(perDirection)).toEqual(Object.fromEntries(runPerDirection));
    expect(run.lines.length).toBe(1116);
    expect(content.conclusion).toEqual({ passed: 1116, total: 1116, failed: 0 });
    console.log(
      `[phase80e] 1c group sums: stored ${sum.stored.pass} pass / ${sum.stored.fail} fail, reported ${sum.reported.pass} pass / ` +
        `${sum.reported.fail} fail = run.counts ${JSON.stringify(run.counts)}; per direction ${JSON.stringify(Object.fromEntries(perDirection))}`,
    );
  });

  it('largest relative difference per group (recomputed here) is the engine worst, ===', () => {
    const expectedOf = (dir: string) => reference.expected[dir];
    const largest = new Map<string, number>();
    let exactCount = 0;
    run.lines.forEach((line) => {
      if (line.check !== 'stored') return;
      const ev =
        line.kind === 'column' ? expectedOf(line.direction).rows[line.row!][line.key] : expectedOf(line.direction).summary[line.key];
      if (ev.exact === true) {
        exactCount += 1;
        return;
      }
      if (typeof line.actual !== 'number' || typeof line.expected !== 'number' || line.expected === 0) return;
      const group = line.kind === 'column' ? 'notSplit' : 'summaryFields';
      const relative = Math.abs(line.actual - line.expected) / Math.abs(line.expected);
      if (!largest.has(group) || relative > largest.get(group)!) largest.set(group, relative);
    });
    expect(exactCount).toBe(c.lines.filter((l) => l.exact).length);
    const fromContent = new Map(
      c.groups.filter((g) => g.largestRelativeDifference !== null).map((g) => [g.group, g.largestRelativeDifference!] as const),
    );
    expect(Object.fromEntries(fromContent)).toEqual(Object.fromEntries(largest));
    const overall = Math.max(...largest.values());
    console.log(
      `[phase80e] 1c largest per group: ${[...largest].map(([g, v]) => `${g} ${v}`).join(', ')}; overall ${overall}; ` +
        `run.worstRelativeDifference.value ${run.worstRelativeDifference!.value}; === ${overall === run.worstRelativeDifference!.value}; exact lines ${exactCount}`,
    );
    expect(overall === run.worstRelativeDifference!.value).toBe(true);
    expect(overall).toBe(8.928331263018902e-11);
    // The line that holds it is the run's worst.
    const holder = c.lines.find((l) => l.relativeDifference === overall)!;
    expect(holder).toMatchObject({ direction: 'C', row: 9, key: 'M_U', point: '40 kN', exact: false });
    // A largest difference that is not the stored worst is refused.
    expect(() => buildValidationReportContent(withRun((r) => void (r.worstRelativeDifference!.value = 1e-10)))).toThrow(
      /largest relative difference of the lines \(8\.928331263018902e-11\) is not the run's stored worst \(1e-10\)/,
    );
  });

  it('a copy of versionDoc(2) whose M columns have parts: the three part groups, no "not split" group', () => {
    const parts = buildDossierEvidence(versionDoc(2, PARTS_TEMPLATE), [FORCE_ISO_7500_REV3_CASE_1]);
    const partsContent = buildValidationReportContent(draftRecord(parts));
    const pc = partsContent.cases[0];
    const groups = [...new Set(pc.groups.map((g) => g.group))];
    expect(groups).toEqual(['calibrationResults', 'uncertaintyBudget', 'helperValues', 'summaryFields', 'reportTexts']);
    expect(groups).not.toContain('notSplit');
    expect(groups.every((g) => REPORT_GROUPS.includes(g))).toBe(true);
    for (const line of pc.lines.filter((l) => l.kind === 'column')) {
      expect(line.group).toBe(partOf(line.key.replace(/^M_/, '')));
    }
    // Same lines and counts as without parts; the worst (M_U) is now in the uncertainty budget.
    expect(pc.lines.map((l) => `${l.direction}|${l.key}|${l.row}|${l.check}|${l.outcome}`)).toEqual(
      c.lines.map((l) => `${l.direction}|${l.key}|${l.row}|${l.check}|${l.outcome}`),
    );
    const budget = pc.groups.find((g) => g.group === 'uncertaintyBudget' && g.check === 'stored')!;
    expect(budget.largestRelativeDifference).toBe(8.928331263018902e-11);
    let total = 0;
    for (const g of pc.groups) {
      total += g.perDirection.reduce((n, d) => n + d.total, 0);
      console.log(
        `[phase80e] 1c parts copy ${g.group}/${g.check}: ${g.perDirection.map((d) => `${d.directionId} ${d.pass}/${d.total}`).join(', ')}, ` +
          `largest ${String(g.largestRelativeDifference)}`,
      );
    }
    expect(total).toBe(1116);
    // An unknown part of work is refused.
    const bad = JSON.parse(parts.snapshotJson) as RecorderTemplate;
    (sectionM(bad).columns.find((col) => col.id === 'U') as { partOfWork: string }).partOfWork = 'budget';
    expect(() => buildValidationReportContent({ ...draftRecord(parts), snapshotJson: JSON.stringify(bad) })).toThrow(
      /the column 'M_U' has the part of work 'budget'/,
    );
  });

  it('record: issue wording, Platform Validation Report, correctionNo checked', () => {
    expect(content.record.issue).toEqual({ th: 'ฉบับแรก', en: 'First issue' });
    expect(content.record.platformValidationReport).toBeNull();
    const c2 = buildValidationReportContent({ ...draftRecord(), correctionNo: 2, platformValidationReport: 'PVR-2026-01 rev. B' });
    expect(c2.record.issue).toEqual({ th: 'แก้ไขครั้งที่ 1', en: 'Correction 1' });
    expect(c2.record.platformValidationReport).toBe('PVR-2026-01 rev. B');
    expect(buildValidationReportContent({ ...draftRecord(), platformValidationReport: '   ' }).record.platformValidationReport).toBeNull();
    expect(() => buildValidationReportContent({ ...draftRecord(), correctionNo: 0 })).toThrow(/correctionNo 0 is not a whole number of at least 1/);
    expect(c.criteria).toEqual({ relative: { mantissa: '1', exponent: -9 }, absolute: { mantissa: '1', exponent: -12 } });
    expect(c.directions).toEqual([
      { id: 'T', label: 'Tension' },
      { id: 'C', label: 'Compression' },
    ]);
  });
});

describe('Task 1a/1b - the whole report PDF goes through the mapping', () => {
  it('no plain tone mark glyph follows an upper vowel glyph anywhere in the draft or signed PDF', async () => {
    const probe = await realPdf();
    const ids = (style: 'normal' | 'bold', codes: number[]) => codes.map((code) => fontOf(probe, style).metadata.cmap.unicode.codeMap[code]);
    const upper = new Set([...ids('normal', [...UPPER_VOWELS]), ...ids('bold', [...UPPER_VOWELS])]);
    const plainMarks = new Set([...ids('normal', RAISED_TONE_MARKS.map((m) => m.mark)), ...ids('bold', RAISED_TONE_MARKS.map((m) => m.mark))]);
    const raised = new Set(RAISED_TONE_MARKS.map((m) => m.glyph));
    for (const record of [draftRecord(), signedRecord()]) {
      const file = await buildFullResultsFile(record);
      const bytes = await buildVerificationReportPdf({
        content: file.content,
        fullResults: { fileName: file.fileName, sha256: file.sha256 },
        company: { name: 'บริษัท ทดสอบการสอบเทียบ จำกัด', address: '1 ถนนทดสอบ, บางรัก, กรุงเทพมหานคร, 10500', logoDataUrl: null },
        generatedAt: new Date('2026-11-12T05:00:00.000Z'),
      });
      let overlapped = 0;
      let raisedDrawn = 0;
      let strings = 0;
      for (const stream of contentStreams(bytes)) {
        for (const op of textOps(stream)) {
          for (const s of op.strings) {
            strings += 1;
            for (let i = 0; i < s.length; i += 1) {
              if (raised.has(s[i])) raisedDrawn += 1;
              if (i > 0 && upper.has(s[i - 1]) && plainMarks.has(s[i])) overlapped += 1;
            }
          }
        }
      }
      console.log(`[phase80e] whole ${record.status} PDF: ${strings} strings drawn, ${raisedDrawn} raised tone marks, ${overlapped} plain marks after an upper vowel`);
      expect(strings).toBeGreaterThan(50);
      expect(raisedDrawn).toBeGreaterThan(0);
      expect(overlapped).toBe(0);
    }
  });
});

// ===============================================================================================
// Task 3 / Task 4 - what the assessor reads. The 80A / 80B tests changed under R67 hold the rest
// (the record rows, the criteria text, the section 5 table, the failed table, the notes table, section 10).

/** Every text the written PDF draws in Sarabun, op by op in page order, the raised marks read back as tone marks. */
async function drawnTexts(bytes: Uint8Array): Promise<Array<{ size: number; bold: boolean; text: string }>> {
  const probe = await realPdf();
  const normal = fontOf(probe, 'normal');
  const bold = fontOf(probe, 'bold');
  const markOf = new Map(RAISED_TONE_MARKS.map((m) => [m.glyph, m.mark]));
  const reader = (font: ParsedFont) => {
    const plain = decoder(font);
    return (ids: number[]) => ids.map((id) => (markOf.has(id) ? cp(markOf.get(id)!) : plain([id]))).join('');
  };
  const readNormal = reader(normal.metadata);
  const readBold = reader(bold.metadata);
  const out: Array<{ size: number; bold: boolean; text: string }> = [];
  for (const stream of contentStreams(bytes)) {
    for (const op of textOps(stream)) {
      if (op.font !== normal.id && op.font !== bold.id) continue;
      const isBold = op.font === bold.id;
      out.push({ size: op.size, bold: isBold, text: op.strings.map(isBold ? readBold : readNormal).join('') });
    }
  }
  return out;
}

async function reportPdf(record: ValidationDossier): Promise<Uint8Array> {
  const file = await buildFullResultsFile(record);
  return buildVerificationReportPdf({
    content: file.content,
    fullResults: { fileName: file.fileName, sha256: file.sha256 },
    company: { name: 'Test Calibration Laboratory Co., Ltd.', address: '1 Test Road, Bang Rak, Bangkok, 10500', logoDataUrl: null },
    generatedAt: new Date('2026-11-12T05:00:00.000Z'),
  });
}

const EM_DASH = cp(0x2014);

/** R58: the ten headings, numbered; 7-9 are the existing labels. */
const SECTION_HEADINGS = [
  'ข้อมูลระบุ / Identification',
  'ผลสรุป / Conclusion',
  'ขอบเขตการตรวจ / Scope of the check',
  'รายงาน Platform Validation ที่อ้างอิง / Platform Validation Report relied on',
  'ผลแยกตามส่วนของงาน / Results by part of work',
  'รายการที่ไม่ผ่าน / Failed items',
  'จุดที่ LIMS ต่างจากแหล่งที่มาโดยเจตนา / Where LIMS deliberately differs from the source',
  'ข้อเบี่ยงเบน / Deviations',
  'การลงนาม / Signature',
  'ไฟล์แนบ / Attached file',
].map((heading, i) => `${i + 1}. ${heading}`);

describe('Task 3 - the Verification Report PDF an assessor reads (R58-R64)', () => {
  it('the identity line: first issue; correction no. n reads "correction n - 1" (owner ruling 2A)', () => {
    const recordOf = (correctionNo: number, id: string) =>
      buildValidationReportContent({
        ...draftRecord(),
        id,
        correctionNo,
        supersedes: correctionNo === 1 ? null : 'force-iso-7500-1-rev3_v2',
        correctionReason: correctionNo === 1 ? null : 'reason',
      }).record;
    expect(identityLine(recordOf(1, 'force-iso-7500-1-rev3_v2'))).toBe(
      `Force ISO 7500-1 Rev.3 ${EM_DASH} เวอร์ชัน 2, ฉบับแรก / version 2, first issue (force-iso-7500-1-rev3_v2)`,
    );
    expect(identityLine(recordOf(3, 'force-iso-7500-1-rev3_v2_c3'))).toBe(
      `Force ISO 7500-1 Rev.3 ${EM_DASH} เวอร์ชัน 2, แก้ไขครั้งที่ 2 / version 2, correction 2 (force-iso-7500-1-rev3_v2_c3)`,
    );
  });

  it('the conclusion (R63): the pass form with the counts; the fail form with the number of failed lines', () => {
    expect(conclusionSentence({ passed: 1116, total: 1116, failed: 0 })).toBe(
      `ผลการตรวจ: ผ่าน ${EM_DASH} แอปพลิเคชันให้ผลตรงกับค่าอ้างอิงทุกรายการที่ตรวจ (1116 จาก 1116 รายการ) / ` +
        `Result: PASS ${EM_DASH} the application matched the reference values in every item checked (1116 of 1116).`,
    );
    expect(conclusionSentence({ passed: 1113, total: 1116, failed: 3 })).toBe(
      `ผลการตรวจ: ไม่ผ่าน ${EM_DASH} 3 รายการไม่ตรงกับค่าอ้างอิง ดูหัวข้อ 6 / ` +
        `Result: FAIL ${EM_DASH} 3 items did not match the reference values; see section 6.`,
    );
  });

  it('the real PDFs: title, identity line, sections 1-10 in order, section 4 per record (R64, R72); no uid labels, no raw tolerance', async () => {
    const REPORT = 'PVR-2026-01 rev. B (Platform Validation Report, LIMS 2026)';
    const records: Array<[string, ValidationDossier, string]> = [
      ['draft', draftRecord(), 'ยังไม่ได้กรอก / Not filled in yet'],
      ['signed', signedRecord(), 'ไม่ได้ระบุ (ลงนามก่อนมีช่องนี้) / Not stated (signed before this field existed)'],
      ['draft with a value', { ...draftRecord(), platformValidationReport: REPORT }, REPORT],
    ];
    for (const [name, record, platform] of records) {
      const drawn = await drawnTexts(await reportPdf(record));
      const texts = drawn.map((t) => t.text);
      const headings = drawn.filter((t) => t.bold && t.size === 11 && /^\d+\. /.test(t.text)).map((t) => t.text);
      expect(headings, name).toEqual(SECTION_HEADINGS);
      // A long line wraps at a space: the lines of one size, joined by a space, are the whole text.
      const joined = (size: number) => drawn.filter((t) => t.bold && t.size === size).map((t) => t.text).join(' ');
      expect(joined(14), name).toBe(bilingual(REPORT_TITLE));
      expect(joined(10.5), name).toBe(identityLine(buildValidationReportContent(record).record));
      expect(texts[texts.indexOf(SECTION_HEADINGS[3]) + 1], name).toBe(platform);
      for (const text of texts) {
        for (const key of ['createdBy', 'updatedBy', 'notChecked', 'tolerance'] as ReportLabelKey[]) {
          expect(text, `${name}: ${key}`).not.toContain(REPORT_LABELS[key].en);
        }
        expect(text, name).not.toContain('1e-9');
        expect(text, name).not.toContain('1e-12');
      }
      console.log(`[phase80e] 3 ${name} PDF: ${drawn.length} texts drawn; ${headings.length} numbered headings in order; section 4 "${platform}"`);
    }
  });
});

describe('Task 4 - the full-results HTML: names, points, grouped by part of work (R57, R59)', () => {
  it('per direction an <h4> per group in section 5 order, each group by calibration point in row order, the new columns', async () => {
    const file = await buildFullResultsFile(draftRecord());
    const html = new TextDecoder('utf-8', { fatal: true }).decode(file.bytes);
    const blocks = [...html.matchAll(/<details>\n<summary>([^<]*)<\/summary>\n([\s\S]*?)<\/details>/g)].filter((m) =>
      m[2].includes('data-line="'),
    );
    expect(blocks.map((m) => m[1])).toEqual(['Tension (T): 558', 'Compression (C): 558']);
    const header = (['colPoint', 'colItem', 'colHowCompared', 'colExpected', 'colActual', 'colRelativeDifference', 'colOutcome', 'colNote'] as ReportLabelKey[])
      .map((key) => `<th>${bilingual(REPORT_LABELS[key])}</th>`)
      .join('');
    let lines = 0;
    for (const [, , body] of blocks) {
      const groups = [...body.matchAll(/<h4>([^<]*)<\/h4>\n<table class="lines">\n([\s\S]*?)<\/table>/g)];
      expect(groups.map((g) => g[1])).toEqual([
        'ยังไม่แบ่งส่วน / Not split into parts',
        'ค่าสรุป / Summary fields',
        'ข้อความรายงาน / Report texts',
      ]);
      for (const [, , table] of groups) {
        expect(table.startsWith(`<tr>${header}</tr>\n`)).toBe(true);
        const rows = [...table.matchAll(/data-line="[^|"]*\|[^|"]*\|[^|"]*\|([^|"]*)\|/g)].map((m) => (m[1] === '-' ? 0 : Number(m[1])));
        expect(rows).toEqual([...rows].sort((a, b) => a - b));
        lines += rows.length;
      }
    }
    expect(lines).toBe(1116);
    // The worst line: its point, "{name} ({key})", the difference in × 10ⁿ form.
    expect(html).toMatch(
      new RegExp(
        `<tr data-line="C\\|column\\|M_U\\|9\\|stored"><td class="num">40 kN</td><td>U expanded \\(%\\) \\(M_U\\)</td>` +
          `(<td>[^<]*</td>){3}<td class="num">8\\.93 ${TIMES} 10<sup>${MINUS}11</sup></td><td>ผ่าน / Pass</td>`,
      ),
    );
    console.log(`[phase80e] 4 HTML: ${blocks.length} directions, 3 groups each, ${lines} lines in row order`);
  });
});
