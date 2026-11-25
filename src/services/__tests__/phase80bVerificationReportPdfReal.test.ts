/**
 * phase80bVerificationReportPdfReal.test.ts
 *
 * Phase 80B Task 1d - the Verification Report PDF built with the REAL jsPDF and
 * jspdf-autotable (no jsPDF mock). thaiPdfFontService is replaced only so it
 * registers the real public/fonts/Sarabun-Regular.ttf and Sarabun-Bold.ttf, read
 * from disk (the app fetches the same files over HTTP), so the Thai glyphs are
 * really embedded. Also: how a long Thai text without spaces is wrapped.
 * The fixtures are COPIED from phase80aReportContentHtml.test.ts.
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
import type { RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { ValidationDossier } from '../../types/validationDossier';
import { buildFullResultsFile } from '../validationReport/fullResultsHtml';
import { registerThaiFont } from '../thaiPdfFontService';
import { buildVerificationReportPdf, wrapPdfText } from '../validationReport/verificationReportPdf';

// -- Fixtures, COPIED from phase80aReportContentHtml.test.ts :28-81 -------------------------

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

// -- Helpers ------------------------------------------------------------------------------------

const COMPANY = { name: 'บริษัท ทดสอบการสอบเทียบ จำกัด', address: '1 ถนนทดสอบ, บางรัก, กรุงเทพมหานคร, 10500', logoDataUrl: null };

async function pdfOf(record: ValidationDossier): Promise<{ bytes: Uint8Array; pages: number }> {
  const file = await buildFullResultsFile(record);
  const bytes = await buildVerificationReportPdf({
    content: file.content,
    fullResults: { fileName: file.fileName, sha256: file.sha256 },
    company: COMPANY,
    generatedAt: new Date('2026-11-12T05:00:00.000Z'),
  });
  const text = Buffer.from(bytes).toString('latin1');
  const pages = (text.match(/\/Type \/Page(?!s)/g) ?? []).length;
  // Only when asked (PHASE80B_PDF_OUT = a folder): keep the PDF to look at by eye.
  const out = process.env.PHASE80B_PDF_OUT;
  if (out) {
    const fs = await import('node:fs');
    const path = await import('node:path');
    fs.writeFileSync(path.join(out, `${record.id}_${record.status}.pdf`), bytes);
  }
  return { bytes, pages };
}

/** Thai following vowels and marks, and leading vowels (as the code under test, written again here). */
const attaches = (ch: string): boolean => {
  const c = ch.codePointAt(0) ?? 0;
  return (c >= 0x0e30 && c <= 0x0e3a) || (c >= 0x0e45 && c <= 0x0e4e);
};
const leading = (ch: string): boolean => {
  const c = ch.codePointAt(0) ?? 0;
  return c >= 0x0e40 && c <= 0x0e44;
};

describe('Task 1d - the real jsPDF with the real Sarabun font', () => {
  it('draft and signed PDFs: %PDF-, Sarabun embedded; sizes and page counts reported', async () => {
    const draft = await pdfOf(draftRecord());
    const signed = await pdfOf(signedRecord());
    for (const [name, out] of [
      ['draft', draft],
      ['signed', signed],
    ] as const) {
      const head = Buffer.from(out.bytes.slice(0, 5)).toString('latin1');
      console.log(`[phase80b] real ${name} PDF: ${out.bytes.length} bytes, ${out.pages} pages, starts '${head}'`);
      expect(head).toBe('%PDF-');
      expect(out.pages).toBeGreaterThan(0);
      expect(Buffer.from(out.bytes).toString('latin1')).toContain('Sarabun');
    }
    // The draft carries the watermark through a transparency state; the signed one has none.
    expect(Buffer.from(draft.bytes).toString('latin1')).toMatch(/\/ca 0\.18/);
    expect(Buffer.from(signed.bytes).toString('latin1')).not.toMatch(/\/ca 0\.18/);
  });

  it('a long Thai text without spaces wraps inside the width, between clusters, losing nothing', async () => {
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const font = await registerThaiFont(pdf);
    expect(font).toBe('Sarabun');
    pdf.setFont(font, 'normal');
    pdf.setFontSize(9);
    const word = 'การตรวจสอบความใช้ได้ของเทมเพลตเครื่องทดสอบแรงดึงและแรงอัดที่ผ่านการสอบเทียบแล้ว';
    const text = word.repeat(4);
    const width = 100;
    const lines = wrapPdfText(pdf, text, width);
    console.log(`[phase80b] ${text.length} Thai characters, no space, at 9 pt in ${width} mm: ${lines.length} lines`);
    lines.forEach((line, i) => console.log(`[phase80b]   line ${i + 1}: ${pdf.getTextWidth(line).toFixed(2)} mm "${line}"`));
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toBe(text);
    for (const line of lines) {
      expect(pdf.getTextWidth(line)).toBeLessThanOrEqual(width);
      expect(attaches([...line][0])).toBe(false);
      expect(leading([...line].at(-1)!)).toBe(false);
    }
    // Spaces are break points first: at 150 mm one word fits a line, two do not.
    expect(pdf.getTextWidth(word)).toBeLessThan(150);
    expect(wrapPdfText(pdf, `${word} ${word}`, 150)).toEqual([word, word]);
  });

  it('a correction with a long Thai reason and deviation without spaces builds', async () => {
    const reason = 'แก้ไขเพราะข้อเบี่ยงเบนในฉบับก่อนหน้าระบุไม่ครบถ้วนตามที่ผู้ตรวจประเมินได้แจ้งไว้'.repeat(5);
    const out = await pdfOf({
      ...signedRecord(),
      status: 'draft',
      signature: null,
      id: 'force-iso-7500-1-rev3_v2_c2',
      correctionNo: 2,
      supersedes: 'force-iso-7500-1-rev3_v2',
      correctionReason: reason,
      deviations: [{ id: 'D1', text: reason, appliesTo: 'force-iso-7500-1-rev3-case-1' }],
    });
    console.log(`[phase80b] real correction PDF (long Thai reason + deviation): ${out.bytes.length} bytes, ${out.pages} pages`);
    expect(Buffer.from(out.bytes.slice(0, 5)).toString('latin1')).toBe('%PDF-');
  });
});
