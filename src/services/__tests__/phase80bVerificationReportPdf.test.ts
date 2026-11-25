/**
 * phase80bVerificationReportPdf.test.ts
 *
 * Phase 80B Task 1 (the gate) - the Verification Report PDF's content, drawn
 * through a fake jsPDF and a fake autoTable that collect every text() string,
 * every table head / body cell and every addImage call, per page (the pattern
 * of phase52aCompanyLogo.test.ts). The fake measures every text as almost no
 * width, so nothing is wrapped and every stored text can be found whole.
 * The fixtures are COPIED from phase80aReportContentHtml.test.ts.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

interface FakeText {
  text: string;
  options?: { angle?: number; align?: string };
}
interface FakeTable {
  head: string[][];
  body: string[][];
}
interface FakePage {
  texts: FakeText[];
  tables: FakeTable[];
  images: unknown[][];
}
interface FakeDoc {
  pages: FakePage[];
  current: () => number;
  lastAutoTable?: { finalY: number };
}

const hoisted = vi.hoisted(() => ({
  docs: [] as FakeDoc[],
  /** Every text() string in call order, all pages. */
  flow: [] as string[],
}));

// Plain functions, not vi.fn() (as phase52aCompanyLogo.test.ts).
vi.mock('jspdf', () => {
  const noop = () => {};
  const blankPage = (): FakePage => ({ texts: [], tables: [], images: [] });
  function FakeJsPDF() {
    const pages: FakePage[] = [blankPage()];
    let current = 0;
    const doc = {
      pages,
      current: () => current,
      lastAutoTable: undefined as { finalY: number } | undefined,
      setFontSize: noop,
      setFont: noop,
      setTextColor: noop,
      setDrawColor: noop,
      setLineWidth: noop,
      setFillColor: noop,
      line: noop,
      rect: noop,
      addFileToVFS: noop,
      addFont: noop,
      text: (value: unknown, _x: number, _y: number, options?: FakeText['options']) => {
        for (const s of Array.isArray(value) ? value : [value]) {
          pages[current].texts.push({ text: String(s), options });
          hoisted.flow.push(String(s));
        }
      },
      addImage: (...args: unknown[]) => {
        pages[current].images.push(args);
      },
      addPage: () => {
        pages.push(blankPage());
        current = pages.length - 1;
      },
      setPage: (n: number) => {
        current = n - 1;
      },
      getNumberOfPages: () => pages.length,
      getTextWidth: (s: string) => String(s).length * 0.01,
      output: () => new ArrayBuffer(8),
    };
    hoisted.docs.push(doc);
    return doc;
  }
  return { default: FakeJsPDF };
});

vi.mock('jspdf-autotable', () => ({
  default: (doc: FakeDoc, options: { startY: number; head?: unknown[][]; body?: unknown[][] }) => {
    const cellText = (cell: unknown): string =>
      typeof cell === 'object' && cell !== null ? String((cell as { content: unknown }).content) : String(cell);
    const head = (options.head ?? []).map((row) => row.map(cellText));
    const body = (options.body ?? []).map((row) => row.map(cellText));
    doc.pages[doc.current()].tables.push({ head, body });
    doc.lastAutoTable = { finalY: options.startY + (head.length + body.length) * 6 };
  },
}));

vi.mock('../thaiPdfFontService', () => ({ THAI_FONT: 'Sarabun', registerThaiFont: async () => 'Sarabun' }));
vi.mock('../companyInfoService', () => ({ getCompanyInfo: async () => null }));

import { buildDossierEvidence, LEGACY_WORKBOOK_STATEMENT } from '../validationDossierBuild';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { FORCE_ISO_7500_REV3_CASE_1 } from '../referenceCases/forceIso7500Rev3Case1';
import type { ReferenceCaseRun } from '../referenceCaseComparison';
import type { RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { ValidationDossier } from '../../types/validationDossier';
import {
  bilingual,
  LEGACY_WORKBOOK_STATEMENT_TH,
  REPORT_LABELS,
  REPORT_TITLE,
  type ReportLabelKey,
} from '../validationReport/reportLabels';
import type { ValidationReportContent } from '../validationReport/reportContent';
import { buildFullResultsFile } from '../validationReport/fullResultsHtml';
import { PDF_LABELS, pdfPageLabel } from '../validationReport/pdfLabels';
import {
  buildVerificationReportPdf,
  verificationReportFileName,
  type VerificationReportCompany,
} from '../validationReport/verificationReportPdf';

// -- Fixtures, COPIED from phase80aReportContentHtml.test.ts :28-88 -------------------------

/** A RecorderTemplateVersion doc of the Rev.3 template whose snapshot says `version` (copied from phase79aDossierStorage.test.ts). */
function versionDoc(version: number): RecorderTemplateVersion {
  const snapshot: RecorderTemplate = { ...FORCE_REV3_TEMPLATE, version };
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

/** The draft record of version 2 of the Rev.3 template, case no. 1, fixed fields. */
function draftRecord(): ValidationDossier {
  return {
    id: 'force-iso-7500-1-rev3_v2',
    templateId: 'force-iso-7500-1-rev3',
    templateName: FORCE_REV3_TEMPLATE.name,
    version: 2,
    correctionNo: 1,
    supersedes: null,
    correctionReason: null,
    status: 'draft',
    snapshotJson: evidence.snapshotJson,
    cases: evidence.cases.map((c) => ({ ...c, counts: structuredClone(c.counts) })),
    deviations: [],
    createdAt: new Date('2026-11-11T03:00:00.000Z'),
    createdBy: 'uid-admin',
    updatedAt: new Date('2026-11-11T04:15:30.000Z'),
    updatedBy: 'uid-admin',
    signature: null,
  };
}

/** A 1x1 PNG. */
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

// -- Helpers ----------------------------------------------------------------------------------

const DRAFT_SHA256 = 'BB0F0F9428046395E212F1DBBC94C56931F5FCC28030D040C369675604CBBB42';
const SIGNED_SHA256 = '6AA31E579A104D146D724157D89A02C9066B80817C4914BA24DEAE9A7B721D81';
const GENERATED_AT = new Date('2026-11-12T05:00:00.000Z');
const COMPANY: VerificationReportCompany = {
  name: 'Test Calibration Laboratory Co., Ltd.',
  address: '1 Test Road, Bang Rak, Bangkok, 10500',
  logoDataUrl: null,
};

const L = (key: ReportLabelKey): string => bilingual(REPORT_LABELS[key]);

interface Built {
  content: ValidationReportContent;
  fileName: string;
  sha256: string;
  bytes: Uint8Array;
  doc: FakeDoc;
  flow: string[];
}

async function build(record: ValidationDossier, company: VerificationReportCompany = COMPANY): Promise<Built> {
  const file = await buildFullResultsFile(record);
  hoisted.docs.length = 0;
  hoisted.flow.length = 0;
  const bytes = await buildVerificationReportPdf({
    content: file.content,
    fullResults: { fileName: file.fileName, sha256: file.sha256 },
    company,
    generatedAt: GENERATED_AT,
  });
  expect(hoisted.docs).toHaveLength(1);
  return { content: file.content, fileName: file.fileName, sha256: file.sha256, bytes, doc: hoisted.docs[0], flow: [...hoisted.flow] };
}

const texts = (b: Built): string[] => b.doc.pages.flatMap((p) => p.texts.map((t) => t.text));
const tables = (b: Built): FakeTable[] => b.doc.pages.flatMap((p) => p.tables);
const bodyRows = (b: Built): string[][] => tables(b).flatMap((t) => t.body);
const cells = (b: Built): string[] => tables(b).flatMap((t) => [...t.head.flat(), ...t.body.flat()]);
const strings = (b: Built): string[] => [...texts(b), ...cells(b)];
const images = (b: Built): unknown[][] => b.doc.pages.flatMap((p) => p.images);
/** The text drawn right after `label` (content order). */
const after = (b: Built, label: string): string | undefined => b.flow[b.flow.indexOf(label) + 1];
const tableWithHead = (b: Built, head: string[]): FakeTable => {
  const found = tables(b).find((t) => JSON.stringify(t.head[0]) === JSON.stringify(head));
  if (!found) throw new Error(`No table with head ${head.join(' | ')}`);
  return found;
};

/**
 * The autoTable body rows the content gives (Phase 80E sections):
 *   1. record (8 + 1 if supersedes + 1 if correctionNo >= 2; the 8 include PDF generated)
 *   + per case: 3. 6 (case, source, note, directions, points, criteria) + 5. one per group
 *     + 6. failed lines + 7. every case-note place
 *   + 8. record deviations + 9. 3 if signed (name, Position, date).
 */
function expectedBodyRows(content: ValidationReportContent): number {
  const r = content.record;
  let rows = 8 + (r.supersedes !== null ? 1 : 0) + (r.correctionNo >= 2 ? 1 : 0);
  for (const c of content.cases) {
    rows += 6 + c.groups.length + c.failedLines.length;
    rows += c.caseNotes.reduce((n, note) => n + note.appliesTo.length, 0);
  }
  return rows + r.deviations.length + (content.signature === null ? 0 : 3);
}

beforeEach(() => {
  hoisted.docs.length = 0;
  hoisted.flow.length = 0;
});

// -- a. The fixture fingerprints (STOP if they differ) ------------------------------------------

describe('Task 1c.a - the 80A fixtures give the 80E fingerprints', () => {
  it('draft BB0F0F94...BB42, signed 6AA31E57...1D81', async () => {
    expect((await buildFullResultsFile(draftRecord())).sha256).toBe(DRAFT_SHA256);
    expect((await buildFullResultsFile(signedRecord())).sha256).toBe(SIGNED_SHA256);
  });
});

// -- b. The draft PDF ---------------------------------------------------------------------------

describe('Task 1c.b - the draft PDF', () => {
  it('title, record, file name, SHA-256, Get-FileHash sentence, generation time', async () => {
    const b = await build(draftRecord());
    expect(b.sha256).toBe(DRAFT_SHA256);
    expect(texts(b)).toContain(bilingual(REPORT_TITLE));
    const rows = bodyRows(b);
    for (const row of [
      [L('recordId'), 'force-iso-7500-1-rev3_v2'],
      [L('template'), FORCE_REV3_TEMPLATE.name],
      [L('templateId'), 'force-iso-7500-1-rev3'],
      [L('version'), '2'],
      [L('status'), L('statusDraft')],
      [L('createdAt'), '2026-11-11 10:00:00 (UTC+07:00)'],
      [L('updatedAt'), '2026-11-11 11:15:30 (UTC+07:00)'],
      [bilingual(PDF_LABELS.pdfGenerated), '2026-11-12 12:00:00 (UTC+07:00)'],
    ]) {
      expect(rows, row[0]).toContainEqual(row);
    }
    // supersedes is null and correctionNo is 1: neither row is printed.
    expect(rows.some((r) => r[0] === L('supersedes'))).toBe(false);
    expect(rows.some((r) => r[0] === L('correctionReason'))).toBe(false);
    // R58: the correction no. is in the bold identity line, not a row.
    expect(rows.some((r) => r[0] === L('correctionNo'))).toBe(false);
    expect(texts(b)).toContain('Force ISO 7500-1 Rev.3 — เวอร์ชัน 2, ฉบับแรก / version 2, first issue (force-iso-7500-1-rev3_v2)');
    // Section 10 (R62): the file name in the text, then the SHA-256 as one text() call with all 64 characters
    // exactly, then the Get-FileHash sentence; Thai then English.
    const file = 'force-iso-7500-1-rev3_v2_full-results.html';
    const thBefore = `ไฟล์ ${file} เก็บผลการเปรียบเทียบครบทุกรายการ เปิดด้วยเว็บเบราว์เซอร์ได้โดยไม่ต้องเข้าสู่ระบบ ลายนิ้วมือของไฟล์ (SHA-256):`;
    const enBefore = `The file ${file} holds every comparison result. It opens in a web browser without signing in. File fingerprint (SHA-256):`;
    const thAfter = `ถ้าไฟล์ถูกแก้แม้เพียงตัวอักษรเดียว ลายนิ้วมือจะเปลี่ยน วิธีตรวจ: บน Windows เปิด PowerShell แล้วพิมพ์ Get-FileHash ${file} ค่าที่ได้ต้องตรงกับค่าข้างต้นและค่าที่แสดงในแอปพลิเคชัน`;
    const enAfter = `If the file is changed by even one character, the fingerprint changes. To check: on Windows, open PowerShell and type Get-FileHash ${file}; the value must equal the value above and the value shown in the application.`;
    expect(after(b, thBefore)).toBe(enBefore);
    expect(after(b, enBefore)).toBe(DRAFT_SHA256);
    expect(texts(b).filter((t) => t === DRAFT_SHA256)).toHaveLength(1);
    expect(after(b, DRAFT_SHA256)).toBe(thAfter);
    expect(after(b, thAfter)).toBe(enAfter);
  });

  it('the case: scope, results by part of work, no failed line, no not-checked table, R6 in English and Thai, 16 notes', async () => {
    const b = await build(draftRecord());
    const c = b.content.cases[0];
    const rows = bodyRows(b);
    expect(rows).toContainEqual([L('referenceCase'), `${c.caseTitle} (force-iso-7500-1-rev3-case-1)`]);
    expect(rows).toContainEqual([L('source'), L('sourceLegacyWorkbook')]);
    expect(rows).toContainEqual([L('sourceNote'), c.sourceNote]);
    // R60: the tolerance in × 10ⁿ form inside the approved criteria text (the fake shows the power inline).
    expect(rows).toContainEqual([
      bilingual(PDF_LABELS.acceptanceCriteria),
      'ค่าตัวเลข: ผ่านเมื่อต่างจากค่าอ้างอิงไม่เกิน 1 × 10−9 ของค่านั้น หรือไม่เกิน 1 × 10−12; ค่าที่ต้องตรงทุกหลัก (เช่น class, CMC): ต้องเท่ากัน; ข้อความที่แสดงในบันทึก: ต้องตรงทุกตัวอักษร\n' +
        'Numbers: pass when the difference from the reference value is not more than 1 × 10−9 of the value, or not more than 1 × 10−12; values compared exactly (e.g. class, CMC): must be equal; text shown in the record: must match character for character.',
    ]);
    // R63: the conclusion right under section 2's heading.
    expect(after(b, `2. ${bilingual(PDF_LABELS.sectionConclusion)}`)).toBe(
      'ผลการตรวจ: ผ่าน — แอปพลิเคชันให้ผลตรงกับค่าอ้างอิงทุกรายการที่ตรวจ (1116 จาก 1116 รายการ) / Result: PASS — the application matched the reference values in every item checked (1116 of 1116).',
    );

    // R59: section 5, "pass / total" per direction; the numbers' largest is the run's worst, 8.93 × 10⁻¹¹.
    const parts = tableWithHead(b, [
      bilingual(PDF_LABELS.colPartOfWork),
      L('colHowCompared'),
      'Tension (T)',
      'Compression (C)',
      L('worst'),
    ]);
    expect(parts.body).toEqual([
      [L('groupNotSplit'), L('howNumbers'), '400 / 400', '400 / 400', '8.93 × 10−11'],
      [L('groupNotSplit'), L('howText'), '120 / 120', '120 / 120', '-'],
      [L('groupSummaryFields'), L('howNumbers'), '6 / 6', '6 / 6', '0'],
      [L('groupReportTexts'), L('howText'), '32 / 32', '32 / 32', '-'],
    ]);

    expect(after(b, `6. ${bilingual(PDF_LABELS.sectionFailedItems)}`)).toBe(L('none'));
    expect(tables(b).some((t) => t.head[0]?.[0] === L('colItem') && t.head[0]?.includes(L('colExpected')))).toBe(false);

    // R61: no not-checked table and no mention of it.
    for (const s of strings(b)) {
      expect(s).not.toContain(REPORT_LABELS.notChecked.th);
      expect(s).not.toContain(REPORT_LABELS.notChecked.en);
    }

    expect(after(b, L('sourceStatement'))).toBe(LEGACY_WORKBOOK_STATEMENT);
    expect(after(b, LEGACY_WORKBOOK_STATEMENT)).toBe(LEGACY_WORKBOOK_STATEMENT_TH);

    expect(c.caseNotes).toHaveLength(16);
    const notes = tableWithHead(b, [L('colNote'), L('appliesTo')]);
    expect(notes.head[1]).toEqual([L('colItem'), L('direction'), L('colPoint')]);
    c.caseNotes.forEach((note, i) => expect(cells(b)).toContain(`${i + 1}. ${note.text}`));
    expect(notes.body).toHaveLength(32);
  });

  it('deviations none, where the evidence is, not signed; watermark, header and footer on EVERY page', async () => {
    const b = await build(draftRecord());
    expect(after(b, `8. ${L('deviations')}`)).toBe(L('none'));
    expect(texts(b)).toContain(L('whereEvidence'));
    expect(after(b, `9. ${L('signature')}`)).toBe(L('notSigned'));
    const total = b.doc.pages.length;
    console.log(`[phase80b] draft PDF (fake jsPDF): ${total} pages`);
    expect(total).toBeGreaterThan(1);
    b.doc.pages.forEach((page, i) => {
      const on = page.texts.map((t) => t.text);
      expect(on, `page ${i + 1} footer`).toContain(pdfPageLabel(i + 1, total));
      expect(on, `page ${i + 1} name`).toContain(COMPANY.name);
      expect(on, `page ${i + 1} address`).toContain(COMPANY.address);
      const watermark = page.texts.filter((t) => t.text === L('draftBanner'));
      expect(watermark, `page ${i + 1} watermark`).toHaveLength(1);
      expect(watermark[0].options?.angle).toBe(45);
    });
    expect(pdfPageLabel(2, 5)).toBe('หน้า 2 / 5 · Page 2 of 5');
    expect(b.bytes).toBeInstanceOf(Uint8Array);
    expect(verificationReportFileName('force-iso-7500-1-rev3_v2')).toBe('force-iso-7500-1-rev3_v2_verification-report.pdf');
  });

  it('an empty company name prints nothing in its place (no invented name)', async () => {
    const b = await build(draftRecord(), { name: '', address: '', logoDataUrl: null });
    const firstPage = b.doc.pages[0].texts.map((t) => t.text);
    expect(firstPage).not.toContain('');
    expect(firstPage).not.toContain('Laboratory');
    expect(images(b)).toHaveLength(0);
  });
});

// -- c. The signed PDF ----------------------------------------------------------------------------

describe('Task 1c.c - the signed PDF', () => {
  it('signer, Position, date and the PNG image; no watermark, no "not signed"', async () => {
    const b = await build(signedRecord());
    expect(b.sha256).toBe(SIGNED_SHA256);
    const rows = bodyRows(b);
    expect(rows).toContainEqual([L('status'), L('statusSigned')]);
    expect(rows).toContainEqual([L('signerName'), 'Somchai Signer']);
    expect(rows).toContainEqual([L('signerPosition'), 'Quality Manager']);
    expect(rows).toContainEqual([L('signedDate'), '2026-11-12 09:00:00 (UTC+07:00)']);
    const signature = images(b).filter((args) => args[0] === PNG_DATA_URL);
    expect(signature).toHaveLength(1);
    expect(signature[0][1]).toBe('PNG');
    expect(strings(b)).not.toContain(L('draftBanner'));
    expect(strings(b)).not.toContain(L('notSigned'));
    expect(texts(b)).toContain(SIGNED_SHA256);
  });

  it('a signature that is not a PNG/JPEG prints the "not shown" sentence and no image', async () => {
    const record = signedRecord();
    record.signature = { ...record.signature!, signatureData: 'not an image' };
    const b = await build(record);
    expect(images(b)).toHaveLength(0);
    expect(texts(b)).toContain(L('signatureNotShown'));
  });
});

// -- d. No uid ------------------------------------------------------------------------------------

describe('Task 1c.d - no uid anywhere (R51)', () => {
  it('neither uid-admin nor uid-signer in any string of the draft, the signed or a correction PDF', async () => {
    const correction: ValidationDossier = {
      ...signedRecord(),
      id: 'force-iso-7500-1-rev3_v2_c2',
      correctionNo: 2,
      supersedes: 'force-iso-7500-1-rev3_v2',
      correctionReason: 'reason',
    };
    for (const record of [draftRecord(), signedRecord(), correction]) {
      const b = await build(record);
      for (const s of strings(b)) {
        expect(s).not.toContain('uid-admin');
        expect(s).not.toContain('uid-signer');
      }
    }
  });
});

// -- e. The 1116 lines are not printed -------------------------------------------------------------

describe('Task 1c.e - the 1116 lines are not printed (R41)', () => {
  it('draft: 50 body rows = 8 + (6 + 4 + 0 + 32); signed: 53', async () => {
    const b = await build(draftRecord());
    expect(expectedBodyRows(b.content)).toBe(50);
    expect(bodyRows(b)).toHaveLength(50);
    const s = await build(signedRecord());
    expect(expectedBodyRows(s.content)).toBe(53);
    expect(bodyRows(s)).toHaveLength(53);
    expect(bodyRows(s).length).toBeLessThan(1116 / 10);
  });
});

// -- f. A correction and a failed line ---------------------------------------------------------------

describe('Task 1c.f - a correction record and a record with one failed line', () => {
  it('correction no. 2 prints what it supersedes and the Thai reason', async () => {
    const reason = 'แก้ไขข้อเบี่ยงเบนที่ระบุไม่ครบในฉบับก่อนหน้า ตามคำขอของผู้ตรวจประเมิน';
    const b = await build({
      ...draftRecord(),
      id: 'force-iso-7500-1-rev3_v2_c2',
      correctionNo: 2,
      supersedes: 'force-iso-7500-1-rev3_v2',
      correctionReason: reason,
    });
    const rows = bodyRows(b);
    expect(rows).toContainEqual([L('recordId'), 'force-iso-7500-1-rev3_v2_c2']);
    // R58, owner ruling 2A: correction no. 2 is "correction 1" in the identity line.
    expect(texts(b)).toContain('Force ISO 7500-1 Rev.3 — เวอร์ชัน 2, แก้ไขครั้งที่ 1 / version 2, correction 1 (force-iso-7500-1-rev3_v2_c2)');
    expect(rows).toContainEqual([L('supersedes'), 'force-iso-7500-1-rev3_v2']);
    expect(rows).toContainEqual([L('correctionReason'), reason]);
    expect(texts(b).some((t) => t.startsWith('ไฟล์ force-iso-7500-1-rev3_v2_c2_full-results.html '))).toBe(true);
    expect(bodyRows(b)).toHaveLength(expectedBodyRows(b.content));
    expect(expectedBodyRows(b.content)).toBe(52);
  });

  it('one failed stored line (built as the 80A test :176-) is in the failed table; result = fail', async () => {
    let failedIndex = -1;
    const adjusted = withRun((run) => {
      failedIndex = run.lines.findIndex((l) => l.check === 'stored' && l.kind === 'column' && l.direction === 'C');
      run.lines[failedIndex] = { ...run.lines[failedIndex], outcome: 'fail', defectClass: 'calculation', detail: 'test detail' };
      run.passed = false;
      run.counts.stored.pass -= 1;
      run.counts.stored.fail += 1;
    });
    const record: ValidationDossier = { ...adjusted, cases: [{ ...adjusted.cases[0], passed: false }] };
    const b = await build(record);
    const line = b.content.cases[0].lines[failedIndex];
    const failed = tableWithHead(b, [
      L('colItem'),
      L('direction'),
      L('colPoint'),
      L('colExpected'),
      L('colActual'),
      L('colRelativeDifference'),
      L('colNote'),
    ]);
    // C M_F1 at 0 kN: expected 0, so no relative difference ("-").
    expect(failed.body).toEqual([
      [
        'Ref. force Run 1 (M_F1)',
        'Compression (C)',
        '0 kN',
        String(line.expected),
        String(line.actual),
        '-',
        [...(line.deviation === null ? [] : [line.deviation]), `${L('defectCalculation')}: test detail`].join('\n'),
      ],
    ]);
    expect(after(b, `2. ${bilingual(PDF_LABELS.sectionConclusion)}`)).toBe(
      'ผลการตรวจ: ไม่ผ่าน — 1 รายการไม่ตรงกับค่าอ้างอิง ดูหัวข้อ 6 / Result: FAIL — 1 items did not match the reference values; see section 6.',
    );
    const parts = tableWithHead(b, [
      bilingual(PDF_LABELS.colPartOfWork),
      L('colHowCompared'),
      'Tension (T)',
      'Compression (C)',
      L('worst'),
    ]);
    expect(parts.body[0].slice(0, 4)).toEqual([L('groupNotSplit'), L('howNumbers'), '400 / 400', '399 / 400']);
    expect(bodyRows(b)).toHaveLength(expectedBodyRows(b.content));
  });

  it('a failed printed-text line (80A test :385-) shows "no value" for the missing actual', async () => {
    const run = JSON.parse(draftRecord().cases[0].runJson) as ReferenceCaseRun;
    const index = run.lines.findIndex((l) => l.kind === 'text' && l.direction === 'T');
    const record = withRun((r) => {
      r.lines[index] = { ...r.lines[index], actual: null, outcome: 'fail', defectClass: 'reported-text', detail: 'got <nothing>' };
      r.counts.reported.pass -= 1;
      r.counts.reported.fail += 1;
      r.passed = false;
    });
    record.cases[0] = { ...record.cases[0], passed: false };
    const b = await build(record);
    const failedRow = bodyRows(b).find((row) => row[6]?.endsWith(`${L('defectReportedText')}: got <nothing>`));
    expect(failedRow).toBeDefined();
    expect(failedRow![1]).toBe('Tension (T)');
    expect(failedRow![2]).toBe('-');
    expect(failedRow![4]).toBe(L('noValue'));
  });
});
