/** @vitest-environment jsdom */
/**
 * Phase 52A — template PDFs print the logo shown in Company settings.
 *
 *  - resolveCompanyLogo: logoUrl downloaded -> data URL; download fails -> ''
 *    (never logoBase64); no logoUrl -> logoBase64; neither -> ''.
 *  - All four template-PDF paths (certificate, Job, Staff, Document index)
 *    hand the downloaded logoUrl image to the renderer.
 *  - A certificate whose logo download fails lists company.logo as missing,
 *    so the missing-data dialog opens (useTemplatePdfWorkflow), and Continue
 *    draws the grey "-".
 *
 * The download is mocked (fetch is stubbed); nothing goes to the network.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { CalibrationRecord, Job, RecorderTemplate, User } from '../../types';
import type { PdfTemplate, ImageElement } from '../../modules/pdf-template-builder/types';

const hoisted = vi.hoisted(() => ({
  getCompanyInfo: vi.fn(),
  getVersion: vi.fn(),
  addImageCalls: [] as unknown[][],
  textCalls: [] as string[],
}));

// Plain functions, not vi.fn(): afterEach's vi.restoreAllMocks() would wipe
// vi.fn() implementations.
vi.mock('jspdf', () => {
  const noop = () => {};
  function FakeJsPDF() {
    return {
      setFontSize: noop,
      setFont: noop,
      setTextColor: noop,
      setDrawColor: noop,
      setLineWidth: noop,
      setFillColor: noop,
      text: (line: unknown) => {
        if (typeof line === 'string') hoisted.textCalls.push(line);
      },
      addImage: (...args: unknown[]) => {
        hoisted.addImageCalls.push(args);
      },
      addPage: noop,
      rect: noop,
      line: noop,
      addFileToVFS: noop,
      addFont: noop,
      setPage: noop,
      getNumberOfPages: () => 1,
      output: () => new Blob(['pdf'], { type: 'application/pdf' }),
      getTextWidth: (s: string) => Math.max(4, String(s).length * 4.5),
      internal: { pageSize: { width: 595, height: 842 } },
    };
  }
  return { default: FakeJsPDF };
});

vi.mock('../firebase', () => ({ db: {}, storage: {} }));
vi.mock('../companyInfoService', () => ({
  getCompanyInfo: (...args: unknown[]) => hoisted.getCompanyInfo(...args),
  formatCompanyAddress: () => '',
}));
vi.mock('../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../userService', () => ({
  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
}));
vi.mock('../documentIndexService', () => ({
  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
}));
vi.mock('../recorderTemplateService', () => ({
  recorderTemplateService: { getVersion: (...args: unknown[]) => hoisted.getVersion(...args) },
}));
vi.mock('../unitConversionRuleService', () => ({
  unitConversionRuleService: { getAll: vi.fn().mockResolvedValue([]) },
}));
vi.mock('../documentPdfService', () => ({ addWatermark: vi.fn() }));
vi.mock('../pdfTemplateService', () => ({ pdfTemplateService: {} }));

import { resolveCompanyLogo } from '../companyLogo';
import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import { recordTemplatePrintService } from '../recordTemplatePrintService';
import { documentsTemplatePrintService } from '../documentsTemplatePrintService';
import { staffPdfService } from '../staffPdfService';

const LOGO_URL = 'https://firebasestorage.googleapis.com/v0/b/test/o/company%2Flogo%2Flogo_new.png?alt=media';
/** The 8-byte PNG signature, served as the "new" logo. */
const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const NEW_LOGO_DATA_URL = 'data:image/png;base64,iVBORw0KGgo=';
const OLD_LOGO_BASE64 = 'data:image/png;base64,T0xETE9HTw==';

type LogoResponse = 'image' | 'network-error' | 'http-404' | 'not-an-image';
let logoResponse: LogoResponse = 'image';
let fetchMock: ReturnType<typeof vi.fn>;

function stubFetch() {
  fetchMock = vi.fn(async (url: unknown) => {
    if (url === LOGO_URL) {
      if (logoResponse === 'network-error') throw new TypeError('Failed to fetch');
      if (logoResponse === 'http-404') {
        return { ok: false, status: 404, blob: async () => new Blob(['{"error":"not found"}'], { type: 'application/json' }) };
      }
      if (logoResponse === 'not-an-image') {
        return { ok: true, status: 200, blob: async () => new Blob(['<html></html>'], { type: 'text/html' }) };
      }
      return { ok: true, status: 200, blob: async () => new Blob([PNG_BYTES], { type: 'image/png' }) };
    }
    // Fonts and anything else the renderer loads.
    return { ok: true, status: 200, arrayBuffer: async () => new ArrayBuffer(8) };
  });
  vi.stubGlobal('fetch', fetchMock as any);
}

function company(overrides: Record<string, unknown> = {}) {
  return {
    companyName: 'SCS Instruments',
    address: undefined,
    contactInfo: {},
    additionalInfo: {},
    ...overrides,
  };
}

const LOGO_ELEMENT: ImageElement = {
  id: 'logo',
  type: 'image',
  x: 20,
  y: 20,
  width: 150,
  height: 50,
  dataSource: { type: 'image', key: 'company.logo' },
} as ImageElement;

const LOGO_TEMPLATE: PdfTemplate = {
  name: 'Logo only',
  description: '',
  pageSize: 'A4',
  elements: [LOGO_ELEMENT],
} as PdfTemplate;

const RECORD = {
  id: 'rec1',
  recordNumber: 'FRC-001',
  jobId: 'job1',
  itemId: 'item1',
  equipmentTypeId: 'eqtype1',
  templateId: 'tpl1',
  templateVersion: 1,
  contextSnapshot: {},
  environment: [],
  rows: [],
  summary: {},
  status: 'approved',
  createdAt: new Date(),
  createdBy: 'u1',
} as unknown as CalibrationRecord;

const PINNED = {
  id: 'tpl1',
  name: 'Force',
  equipmentTypeId: 'eqtype1',
  roundCount: 1,
  defaultRowCount: 1,
  allowRowAdd: true,
  fields: [],
  version: 1,
} as unknown as RecorderTemplate;

const JOB = { id: 'j1', jobId: 'JOB-001', title: 'Job', status: 'pending', equipment: [] } as unknown as Job;
const STAFF = { uid: 'u1', email: 'a@b.c', firstName: 'A', lastName: 'B', role: 'staff' } as unknown as User;

beforeEach(() => {
  logoResponse = 'image';
  stubFetch();
  hoisted.getCompanyInfo.mockReset();
  hoisted.getVersion.mockReset().mockResolvedValue({ snapshot: PINNED });
  hoisted.addImageCalls = [];
  hoisted.textCalls = [];
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Phase 52A — resolveCompanyLogo', () => {
  it('1. logoUrl downloads -> that data URL (logoBase64 ignored)', async () => {
    const logo = await resolveCompanyLogo({ logoUrl: LOGO_URL, logoBase64: OLD_LOGO_BASE64 });
    expect(logo).toBe(NEW_LOGO_DATA_URL);
    expect(fetchMock).toHaveBeenCalledWith(LOGO_URL);
  });

  it.each<LogoResponse>(['network-error', 'http-404', 'not-an-image'])(
    '2. logoUrl fails (%s) -> \'\', never logoBase64, with a console warning',
    async (failure) => {
      logoResponse = failure;
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const logo = await resolveCompanyLogo({ logoUrl: LOGO_URL, logoBase64: OLD_LOGO_BASE64 });
      expect(logo).toBe('');
      expect(warn).toHaveBeenCalledOnce();
    },
  );

  it('3. no logoUrl -> logoBase64, with no download', async () => {
    expect(await resolveCompanyLogo({ logoBase64: OLD_LOGO_BASE64 })).toBe(OLD_LOGO_BASE64);
    expect(await resolveCompanyLogo({ logoUrl: '', logoBase64: OLD_LOGO_BASE64 })).toBe(OLD_LOGO_BASE64);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('4. neither -> \'\' (also for no company document at all)', async () => {
    expect(await resolveCompanyLogo({})).toBe('');
    expect(await resolveCompanyLogo({ logoUrl: '', logoBase64: '' })).toBe('');
    expect(await resolveCompanyLogo(null)).toBe('');
    expect(await resolveCompanyLogo(undefined)).toBe('');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('Phase 52A — 5. every template-PDF path hands the logoUrl image to the renderer', () => {
  beforeEach(() => {
    hoisted.getCompanyInfo.mockResolvedValue(company({ logoUrl: LOGO_URL, logoBase64: OLD_LOGO_BASE64 }));
  });

  function spyRenderer() {
    return vi.spyOn(pdfTemplateRenderer, 'renderTemplateWithContext').mockResolvedValue({
      pdf: { output: () => new Blob(['pdf']), getNumberOfPages: () => 1, setPage: vi.fn() },
      missingData: [],
    } as any);
  }

  it('certificates: recordTemplatePrintService', async () => {
    const render = spyRenderer();
    await recordTemplatePrintService.generatePdfBlob(LOGO_TEMPLATE, RECORD);
    expect((render.mock.calls[0][1] as any).company.logo).toBe(NEW_LOGO_DATA_URL);
  });

  it('Job PDFs: prepareJobDataForPdf (the job data renderTemplate and validation use)', async () => {
    const prepared = await pdfTemplateRenderer.prepareJobDataForPdf(JOB);
    expect(prepared.company.logo).toBe(NEW_LOGO_DATA_URL);
  });

  it('Job PDFs: a real renderTemplate draws the new logo', async () => {
    await pdfTemplateRenderer.renderTemplate(LOGO_TEMPLATE, JOB);
    expect(hoisted.addImageCalls).toHaveLength(1);
    expect(hoisted.addImageCalls[0][0]).toBe(NEW_LOGO_DATA_URL);
  });

  it('Staff: staffPdfService', async () => {
    const render = spyRenderer();
    await staffPdfService.generatePdfBlob(LOGO_TEMPLATE, STAFF, []);
    expect((render.mock.calls[0][1] as any).company.logo).toBe(NEW_LOGO_DATA_URL);
  });

  it('Document index: documentsTemplatePrintService', async () => {
    const render = spyRenderer();
    await documentsTemplatePrintService.generatePdfBlob(LOGO_TEMPLATE, { documentIndexItems: [] });
    expect((render.mock.calls[0][1] as any).company.logo).toBe(NEW_LOGO_DATA_URL);
  });
});

describe('Phase 52A — 6. a certificate whose logo download fails', () => {
  beforeEach(() => {
    logoResponse = 'http-404';
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    hoisted.getCompanyInfo.mockResolvedValue(company({ logoUrl: LOGO_URL, logoBase64: OLD_LOGO_BASE64 }));
  });

  it('lists company.logo as missing (the missing-data dialog opens)', async () => {
    const missing = await recordTemplatePrintService.validateTemplate(LOGO_TEMPLATE, RECORD);
    expect(missing.map((m) => m.dataSource)).toEqual(['company.logo']);
  });

  it('Continue draws the grey "-" and never the old logo', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await recordTemplatePrintService.generatePdfBlob(LOGO_TEMPLATE, RECORD, { continueWithNA: true });
    expect(hoisted.addImageCalls).toHaveLength(0);
    expect(hoisted.textCalls).toContain('-');
  });
});
