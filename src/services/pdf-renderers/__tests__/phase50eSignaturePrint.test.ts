/**
 * phase50eSignaturePrint.test.ts
 *
 * Phase 50E Task 3's not-yet-signed rule, through a full one-page record
 * render and through pdfDataResolver.validateTemplate:
 *
 *   - a record signature nobody has signed yet prints NOTHING — no "-", not
 *     even with Continue (showMissingDataAsNA), for the image or the text —
 *     and is never listed as missing data;
 *   - an ordinary missing key still prints "-" with Continue and is still
 *     listed, so the rule is specific to the two signature keys;
 *   - a record signed before this phase (no signerPosition) prints its name
 *     and date with the position blank;
 *   - a signed record prints the frozen position as stored.
 *
 * Fake jsPDF and the full-render pattern from phase50eSignatureProbe.test.ts.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = {
    texts: [] as string[],
    images: [] as string[],
  };
  function makePdf() {
    let fontSize = 10;
    return {
      setFontSize: vi.fn((s: number) => { fontSize = s; }),
      getFontSize: () => fontSize,
      setFont: vi.fn(),
      setTextColor: vi.fn(),
      setDrawColor: vi.fn(),
      setLineWidth: vi.fn(),
      setFillColor: vi.fn(),
      text: vi.fn((s: unknown) => {
        if (typeof s === 'string') state.texts.push(s);
      }),
      addImage: vi.fn((data: string) => { state.images.push(data); }),
      addPage: vi.fn(),
      rect: vi.fn(),
      line: vi.fn(),
      addFileToVFS: vi.fn(),
      addFont: vi.fn(),
      output: vi.fn(() => ({ arraybuffer: new ArrayBuffer(0) })),
      getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
      internal: { pageSize: { width: 595, height: 842 } },
    } as any;
  }
  return { state, makePdf };
});

vi.mock('jspdf', () => ({
  default: vi.fn().mockImplementation(() => hoisted.makePdf()),
}));
vi.mock('../../companyInfoService', () => ({
  getCompanyInfo: vi.fn().mockResolvedValue({ companyName: 'Test Co' }),
  formatCompanyAddress: vi.fn(() => ''),
}));
vi.mock('../../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../../userService', () => ({
  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
}));
vi.mock('../../documentIndexService', () => ({
  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
}));

import { pdfTemplateRenderer } from '../../pdfTemplateRenderer';
import { pdfDataResolver, isRecordSignatureKey } from '../../pdfDataResolver';
import type { PdfElement, PdfPage, PdfTemplate } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, DigitalSignature, RecorderTemplate } from '../../../types';

const SIGNATURE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

class FakeImage {
  naturalWidth = 240;
  naturalHeight = 80;
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  private innerSrc = '';
  set src(value: string) {
    this.innerSrc = value;
    setTimeout(() => this.onload?.(), 0);
  }
  get src(): string {
    return this.innerSrc;
  }
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })) as any);
  vi.stubGlobal('Image', FakeImage as any);
  hoisted.state.texts = [];
  hoisted.state.images = [];
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

const SIMPLE_TEMPLATE = { id: 'force', name: 'Force', sections: [] } as unknown as RecorderTemplate;

const text = (id: string, key: string, y: number): PdfElement =>
  ({ id, type: 'text', x: 20, y, width: 300, height: 20, fontSize: 10, dataSource: { type: 'text', key } } as PdfElement);
const image = (id: string, key: string, y: number): PdfElement =>
  ({ id, type: 'image', x: 20, y, width: 120, height: 40, maintainAspect: true, dataSource: { type: 'image', key } } as PdfElement);

function template(elements: PdfElement[]): PdfTemplate {
  const page = { id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage;
  return { name: 'Phase 50E', description: '', pageSize: 'A4', elements: [], pages: [page] } as unknown as PdfTemplate;
}

function record(signatures: { reviewerSignature?: DigitalSignature; approverSignature?: DigitalSignature } = {}): CalibrationRecord {
  return {
    id: 'rec-50e',
    status: 'committed',
    rows: [],
    summary: {},
    conversionSnapshots: {},
    columnUnits: {},
    ...signatures,
  } as unknown as CalibrationRecord;
}

function context(rec: CalibrationRecord) {
  return {
    record: rec,
    recordTemplate: SIMPLE_TEMPLATE,
    conversionRules: [],
    company: { name: 'Test Co', address: '', phone: '', email: '', website: '', fax: '', logo: '', taxId: '', registrationNumber: '', businessLicense: '' },
    footer: { text: '', page_number: 1, total_pages: 1 },
  };
}

/** The whole reviewer block: image, name, position, signed date. */
function reviewerBlock(): PdfElement[] {
  return [
    image('r-sig', 'record.reviewerSignature', 700),
    text('r-name', 'record.reviewerSignature.signerName', 740),
    text('r-pos', 'record.reviewerSignature.signerPosition', 755),
    text('r-date', 'record.reviewerSignature.signedDate', 770),
  ];
}

async function render(tpl: PdfTemplate, ctx: unknown, options: Record<string, unknown> = {}) {
  await pdfTemplateRenderer.renderTemplateWithContext(tpl, ctx as any, options as any);
  return hoisted.state.texts;
}

// ── isRecordSignatureKey ────────────────────────────────────────────────────

describe('isRecordSignatureKey — the one helper both paths use', () => {
  it('is true for either signature and any field of it, false for anything else', () => {
    expect(isRecordSignatureKey('record.reviewerSignature')).toBe(true);
    expect(isRecordSignatureKey('record.approverSignature.signerPosition')).toBe(true);
    expect(isRecordSignatureKey('record.reviewerSignature.signedDate')).toBe(true);
    expect(isRecordSignatureKey('record.certificateNumber')).toBe(false);
    expect(isRecordSignatureKey('workAuthorization.staffSignature')).toBe(false);
    expect(isRecordSignatureKey(undefined)).toBe(false);
    expect(isRecordSignatureKey('')).toBe(false);
  });
});

// ── Not signed yet ──────────────────────────────────────────────────────────

describe('a reviewer who has not signed yet', () => {
  it('prints nothing at all — no image, no name, no position, no date', async () => {
    const texts = await render(template(reviewerBlock()), context(record()));
    expect(texts).toEqual([]);
    expect(hoisted.state.images).toEqual([]);
  });

  it('prints nothing with Continue either — never the "-" missing-data label', async () => {
    const texts = await render(template(reviewerBlock()), context(record()), { showMissingDataAsNA: true });
    expect(texts).toEqual([]);
    expect(hoisted.state.images).toEqual([]);
  });

  it('is not listed by validateTemplate', () => {
    expect(pdfDataResolver.validateTemplate(template(reviewerBlock()), context(record()) as any)).toEqual([]);
  });

  it('an ordinary missing key alongside it still prints "-" with Continue and is still listed', async () => {
    const tpl = template([...reviewerBlock(), text('other', 'record.certificateNumber', 790)]);
    const texts = await render(tpl, context(record()), { showMissingDataAsNA: true });
    expect(texts).toEqual(['-']);

    const missing = pdfDataResolver.validateTemplate(tpl, context(record()) as any);
    expect(missing.map((m) => m.dataSource)).toEqual(['record.certificateNumber']);
  });
});

// ── Signed ──────────────────────────────────────────────────────────────────

describe('a signed record', () => {
  const signature = (extra: Partial<DigitalSignature> = {}): DigitalSignature => ({
    signatureData: SIGNATURE_PNG,
    signerName: 'Rita Reviewer',
    signedDate: new Date(2026, 9, 15),
    ...extra,
  });

  it('prints the signature, the name, the frozen position and the date', async () => {
    const texts = await render(
      template(reviewerBlock()),
      context(record({ reviewerSignature: signature({ signerPosition: 'Senior Metrologist' }) })),
    );
    expect(texts).toEqual(['Rita Reviewer', 'Senior Metrologist', '15/10/2026']);
    expect(hoisted.state.images).toEqual([SIGNATURE_PNG]);
  });

  it('signed before this phase (no signerPosition): name and date print, the position stays blank', async () => {
    const texts = await render(template(reviewerBlock()), context(record({ reviewerSignature: signature() })));
    expect(texts).toEqual(['Rita Reviewer', '15/10/2026']);
    expect(hoisted.state.images).toEqual([SIGNATURE_PNG]);
  });

  it('an old signature is not listed as missing data, and prints no "-" with Continue', async () => {
    const ctx = context(record({ reviewerSignature: signature() }));
    expect(pdfDataResolver.validateTemplate(template(reviewerBlock()), ctx as any)).toEqual([]);
    const texts = await render(template(reviewerBlock()), ctx, { showMissingDataAsNA: true });
    expect(texts).toEqual(['Rita Reviewer', '15/10/2026']);
  });

  it('reviewed but not approved: the reviewer block prints, the approver block does not', async () => {
    const tpl = template([
      ...reviewerBlock(),
      text('a-name', 'record.approverSignature.signerName', 800),
      text('a-pos', 'record.approverSignature.signerPosition', 815),
    ]);
    const texts = await render(
      tpl,
      context(record({ reviewerSignature: signature({ signerPosition: 'Senior Metrologist' }) })),
      { showMissingDataAsNA: true },
    );
    expect(texts).toEqual(['Rita Reviewer', 'Senior Metrologist', '15/10/2026']);
  });
});
