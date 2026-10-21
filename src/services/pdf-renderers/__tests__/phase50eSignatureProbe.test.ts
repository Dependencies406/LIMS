/**
 * phase50eSignatureProbe.test.ts
 *
 * Phase 50E Task 1b (gate). The renderer has accepted a `DigitalSignature`
 * object in an image element since Phase 50A, but nothing ever tested it — so
 * nothing proved a record's reviewer/approver signature actually reaches the
 * page. This probe proves both halves of a signature block that Phase 50E
 * builds on, through a FULL one-page record render:
 *
 *   - an image element with data key `record.approverSignature` draws the
 *     signature's own `signatureData` PNG (jsPDF.addImage called with it);
 *   - a text element with key `record.approverSignature.signedDate` prints
 *     DD/MM/YYYY.
 *
 * Fake jsPDF and the full-render pattern copied from
 * phase50d2bCertificateTextRender.test.ts. `Image` is stubbed because the
 * renderer measures a signature's natural size through it (a browser-only API,
 * absent in the test environment) before scaling it into the element box.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const hoisted = vi.hoisted(() => {
  const state = {
    texts: [] as string[],
    images: [] as Array<{ data: string; x: number; y: number; w: number; h: number }>,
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
      addImage: vi.fn((data: string, _fmt: string, x: number, y: number, w: number, h: number) => {
        state.images.push({ data, x, y, w, h });
      }),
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
import type { PdfElement, PdfPage, PdfTemplate } from '../../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecorderTemplate } from '../../../types';

/** A real 1x1 PNG, the shape SignatureCanvas stores: a data URL. */
const SIGNATURE_PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==';

/** The browser API the renderer measures a signature image with. */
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

// -- Fixtures ---------------------------------------------------------------

const SIMPLE_TEMPLATE = { id: 'force', name: 'Force', sections: [] } as unknown as RecorderTemplate;

function page(elements: PdfElement[]): PdfPage {
  return { id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements } as PdfPage;
}
function template(elements: PdfElement[]): PdfTemplate {
  return { name: 'Phase 50E probe', description: '', pageSize: 'A4', elements: [], pages: [page(elements)] } as unknown as PdfTemplate;
}

function signedRecord(): CalibrationRecord {
  return {
    id: 'rec-50e',
    status: 'approved',
    rows: [],
    summary: {},
    conversionSnapshots: {},
    columnUnits: {},
    approverSignature: {
      signatureData: SIGNATURE_PNG,
      signerName: 'Ann Approver',
      signedDate: new Date(2026, 9, 15),
    },
  } as unknown as CalibrationRecord;
}

/** Shaped like recordTemplatePrintService.prepareRecordDataContext builds it. */
function context(record: CalibrationRecord) {
  return {
    record,
    recordTemplate: SIMPLE_TEMPLATE,
    conversionRules: [],
    company: { name: 'Test Co', address: '', phone: '', email: '', website: '', fax: '', logo: '', taxId: '', registrationNumber: '', businessLicense: '' },
    footer: { text: '', page_number: 1, total_pages: 1 },
  };
}

// -- The probe --------------------------------------------------------------

describe('Phase 50E Task 1b — a record signature prints through a full render', () => {
  it('an image element keyed record.approverSignature draws that signature PNG', async () => {
    const element = {
      id: 'sig', type: 'image', x: 50, y: 700, width: 120, height: 40, maintainAspect: true,
      dataSource: { type: 'image', key: 'record.approverSignature' },
    } as unknown as PdfElement;

    await pdfTemplateRenderer.renderTemplateWithContext(template([element]), context(signedRecord()) as any, {});

    expect(hoisted.state.images).toHaveLength(1);
    expect(hoisted.state.images[0].data).toBe(SIGNATURE_PNG);
    // Scaled into the 120x40 box keeping the stubbed 240x80 aspect ratio.
    expect(hoisted.state.images[0].w).toBeCloseTo(120, 6);
    expect(hoisted.state.images[0].h).toBeCloseTo(40, 6);
  });

  it('a text element keyed record.approverSignature.signedDate prints DD/MM/YYYY', async () => {
    const element = {
      id: 'sig-date', type: 'text', x: 50, y: 750, width: 120, fontSize: 10,
      dataSource: { type: 'date', key: 'record.approverSignature.signedDate' },
    } as unknown as PdfElement;

    await pdfTemplateRenderer.renderTemplateWithContext(template([element]), context(signedRecord()) as any, {});

    expect(hoisted.state.texts).toEqual(['15/10/2026']);
  });

  it('the signer name prints as stored, with no title or prefix added', async () => {
    const element = {
      id: 'sig-name', type: 'text', x: 50, y: 760, width: 200, fontSize: 10,
      dataSource: { type: 'text', key: 'record.approverSignature.signerName' },
    } as unknown as PdfElement;

    await pdfTemplateRenderer.renderTemplateWithContext(template([element]), context(signedRecord()) as any, {});

    expect(hoisted.state.texts).toEqual(['Ann Approver']);
  });
});
