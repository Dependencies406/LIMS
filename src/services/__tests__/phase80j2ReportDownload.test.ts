/** @vitest-environment jsdom */
/**
 * phase80j2ReportDownload.test.ts
 *
 * Phase 80J2 Task 7c (owner rulings V107, V111, V118, V119) -
 * verificationReportDownload.ts with templateVerificationService,
 * companyInfoService and companyLogo mocked: the record is read fresh, its
 * entries and confirmations by its id, the company from company settings, the
 * superseded line from an APPROVED correction; a logo that cannot be
 * downloaded leaves the report without it (logoMissing); any other failure
 * throws and saves no file. D5 runs the real 80J1 builders on a small record
 * (built as phase80j1VerificationReport.test.ts builds its records, copied).
 */

import { beforeAll, beforeEach, afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../templateVerificationService', () => ({
  templateVerificationService: {
    listForTemplate: vi.fn(),
    getEntries: vi.fn(),
    getConfirmations: vi.fn(),
  },
}));
vi.mock('../companyInfoService', () => ({
  getCompanyInfo: vi.fn(),
  formatCompanyAddress: vi.fn(),
}));
vi.mock('../companyLogo', () => ({
  resolveCompanyLogo: vi.fn(),
}));

import { templateVerificationService } from '../templateVerificationService';
import { formatCompanyAddress, getCompanyInfo } from '../companyInfoService';
import { resolveCompanyLogo } from '../companyLogo';
import { downloadVerificationReport, loadVerificationReportInput } from '../verificationReportDownload';
import { buildVerificationReportContent } from '../templateVerification/verificationReportContent';
import { buildVerificationReportHtml } from '../templateVerification/verificationReportHtml';
import { buildDraftContent, planFromSets } from '../templateVerification/verificationRecord';
import type { CoverageReport } from '../templateVerification/mockupGenerator';
import type { MockInputSet } from '../templateVerification/mockupInputSet';
import type { CompanyInfo, RecorderTemplate } from '../../types';
import type { CpConfirmation, HandEntry, TemplateVerification } from '../../types/templateVerification';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import { E2658_RANGES } from './fixtures/templateVerificationRanges';

const SVC = templateVerificationService as unknown as {
  listForTemplate: ReturnType<typeof vi.fn>;
  getEntries: ReturnType<typeof vi.fn>;
  getConfirmations: ReturnType<typeof vi.fn>;
};
const getCompany = getCompanyInfo as unknown as ReturnType<typeof vi.fn>;
const formatAddress = formatCompanyAddress as unknown as ReturnType<typeof vi.fn>;
const resolveLogo = resolveCompanyLogo as unknown as ReturnType<typeof vi.fn>;

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const PRINTED = new Date('2026-11-23T06:30:00Z');
const at = (minute: number): Date => new Date(Date.UTC(2026, 10, 23, 2, minute));
const userName = (id: string | null): string => (id === null ? '—' : `name of ${id}`);

/** A record with only the fields loadVerificationReportInput reads (the builders are not run in D1-D4). */
function fakeRecord(over: Partial<TemplateVerification> = {}): TemplateVerification {
  return {
    id: 'tpl_v1',
    templateId: 'tpl',
    version: 1,
    correctionNo: 1,
    supersedes: null,
    status: 'approved',
    cpCode: null,
    ...over,
  } as TemplateVerification;
}

const ENTRIES = [{ id: 's1_1' }] as unknown as HandEntry[];
const CONFIRMATIONS = [{ id: 'M_A_1' }] as unknown as CpConfirmation[];
const COMPANY = {
  id: 'companyInfo',
  companyName: 'Test Lab Co., Ltd.',
  logoUrl: 'https://storage.example/logo.png',
  address: { street: '1 Test Road', city: 'Bangkok', state: '', postalCode: '10110', country: 'Thailand' },
} as unknown as CompanyInfo;

let created: Blob[];
let clicked: Array<{ download: string; href: string; inDocument: boolean }>;
let revoked: string[];

beforeEach(() => {
  vi.clearAllMocks();
  SVC.getEntries.mockResolvedValue(ENTRIES);
  SVC.getConfirmations.mockResolvedValue(CONFIRMATIONS);
  getCompany.mockResolvedValue(COMPANY);
  formatAddress.mockReturnValue('1 Test Road, Bangkok, 10110, Thailand');
  resolveLogo.mockResolvedValue(PNG);

  created = [];
  clicked = [];
  revoked = [];
  (URL as unknown as { createObjectURL: (b: Blob) => string }).createObjectURL = vi.fn((blob: Blob) => {
    created.push(blob);
    return `blob:report-${created.length}`;
  });
  (URL as unknown as { revokeObjectURL: (u: string) => void }).revokeObjectURL = vi.fn((url: string) => {
    revoked.push(url);
  });
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
    clicked.push({ download: this.download, href: this.getAttribute('href') ?? '', inDocument: document.body.contains(this) });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

const noFileSaved = (): void => {
  expect(created).toHaveLength(0);
  expect(clicked).toHaveLength(0);
};

function blobText(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

// -- D1 ---------------------------------------------------------------------------------

describe('D1 - the fresh record and what is read by its id', () => {
  it('the listed record is used, not the one passed (cpCode null passed, SCS-CP-01 listed)', async () => {
    const passed = fakeRecord({ cpCode: null, status: 'prepared' });
    const listed = fakeRecord({ cpCode: 'SCS-CP-01', status: 'approved' });
    SVC.listForTemplate.mockResolvedValue([listed]);
    const { input, logoMissing } = await loadVerificationReportInput(passed, userName, PRINTED);

    expect(SVC.listForTemplate).toHaveBeenCalledWith('tpl');
    expect(input.record).toBe(listed);
    expect(input.cpCode).toBe('SCS-CP-01');
    expect(SVC.getEntries).toHaveBeenCalledWith('tpl_v1');
    expect(SVC.getConfirmations).toHaveBeenCalledWith('tpl_v1');
    expect(input.entries).toBe(ENTRIES);
    expect(input.confirmations).toBe(CONFIRMATIONS);
    expect(formatAddress).toHaveBeenCalledWith(COMPANY.address);
    expect(resolveLogo).toHaveBeenCalledWith(COMPANY);
    expect(input.company).toEqual({ name: 'Test Lab Co., Ltd.', address: '1 Test Road, Bangkok, 10110, Thailand', logoDataUrl: PNG });
    expect(input.printedAt).toBe(PRINTED);
    expect(input.userName).toBe(userName);
    expect(input.supersededBy).toBeNull();
    expect(logoMissing).toBe(false);
  });

  it('a listed record with no cpCode field gives cpCode null', async () => {
    const listed = fakeRecord();
    delete (listed as Partial<TemplateVerification>).cpCode;
    SVC.listForTemplate.mockResolvedValue([listed]);
    expect((await loadVerificationReportInput(fakeRecord(), userName, PRINTED)).input.cpCode).toBeNull();
  });
});

// -- D2 ---------------------------------------------------------------------------------

describe('D2 - supersededBy (V107)', () => {
  it('an APPROVED record whose supersedes is the id', async () => {
    const original = fakeRecord();
    const correction = fakeRecord({ id: 'tpl_v1_c2', correctionNo: 2, supersedes: 'tpl_v1', status: 'approved' });
    SVC.listForTemplate.mockResolvedValue([original, correction]);
    const { input } = await loadVerificationReportInput(original, userName, PRINTED);
    expect(input.supersededBy).toEqual({ id: 'tpl_v1_c2', correctionNo: 2 });
  });

  it('a DRAFT (or prepared) correction gives null', async () => {
    const original = fakeRecord();
    for (const status of ['draft', 'prepared'] as const) {
      const correction = fakeRecord({ id: 'tpl_v1_c2', correctionNo: 2, supersedes: 'tpl_v1', status });
      SVC.listForTemplate.mockResolvedValue([original, correction]);
      expect((await loadVerificationReportInput(original, userName, PRINTED)).input.supersededBy).toBeNull();
    }
  });

  it('an approved record correcting another record gives null', async () => {
    const original = fakeRecord();
    const other = fakeRecord({ id: 'tpl_v2_c2', version: 2, correctionNo: 2, supersedes: 'tpl_v2', status: 'approved' });
    SVC.listForTemplate.mockResolvedValue([original, other]);
    expect((await loadVerificationReportInput(original, userName, PRINTED)).input.supersededBy).toBeNull();
  });
});

// -- D3 ---------------------------------------------------------------------------------

describe('D3 - the company logo (V119)', () => {
  it('logoUrl set and the download fails (\'\'): logoDataUrl null, logoMissing true', async () => {
    SVC.listForTemplate.mockResolvedValue([fakeRecord()]);
    resolveLogo.mockResolvedValue('');
    const { input, logoMissing } = await loadVerificationReportInput(fakeRecord(), userName, PRINTED);
    expect(input.company.logoDataUrl).toBeNull();
    expect(logoMissing).toBe(true);
  });

  it('no logoUrl: logoMissing false (with or without a logo)', async () => {
    SVC.listForTemplate.mockResolvedValue([fakeRecord()]);
    getCompany.mockResolvedValue({ ...COMPANY, logoUrl: '' });
    resolveLogo.mockResolvedValue('');
    let loaded = await loadVerificationReportInput(fakeRecord(), userName, PRINTED);
    expect(loaded.input.company.logoDataUrl).toBeNull();
    expect(loaded.logoMissing).toBe(false);
    resolveLogo.mockResolvedValue(PNG);
    loaded = await loadVerificationReportInput(fakeRecord(), userName, PRINTED);
    expect(loaded.input.company.logoDataUrl).toBe(PNG);
    expect(loaded.logoMissing).toBe(false);
  });

  it("no company document: '', '', null; logoMissing false", async () => {
    SVC.listForTemplate.mockResolvedValue([fakeRecord()]);
    getCompany.mockResolvedValue(null);
    resolveLogo.mockResolvedValue('');
    const { input, logoMissing } = await loadVerificationReportInput(fakeRecord(), userName, PRINTED);
    expect(input.company).toEqual({ name: '', address: '', logoDataUrl: null });
    expect(formatAddress).not.toHaveBeenCalled();
    expect(resolveLogo).toHaveBeenCalledWith(null);
    expect(logoMissing).toBe(false);
  });
});

// -- D4 ---------------------------------------------------------------------------------

describe('D4 - any other failure throws and saves no file', () => {
  it('the record is gone from the list', async () => {
    SVC.listForTemplate.mockResolvedValue([fakeRecord({ id: 'tpl_v1_c2' })]);
    await expect(downloadVerificationReport(fakeRecord(), userName, PRINTED)).rejects.toThrow(
      'Verification tpl_v1 no longer exists; reload the page.',
    );
    noFileSaved();
  });

  it('listForTemplate fails', async () => {
    SVC.listForTemplate.mockRejectedValue(new Error('list failed'));
    await expect(downloadVerificationReport(fakeRecord(), userName, PRINTED)).rejects.toThrow('list failed');
    noFileSaved();
  });

  it('getEntries fails', async () => {
    SVC.listForTemplate.mockResolvedValue([fakeRecord()]);
    SVC.getEntries.mockRejectedValue(new Error('entries cannot be read'));
    await expect(downloadVerificationReport(fakeRecord(), userName, PRINTED)).rejects.toThrow('entries cannot be read');
    noFileSaved();
  });

  it('getCompanyInfo fails', async () => {
    SVC.listForTemplate.mockResolvedValue([fakeRecord()]);
    getCompany.mockRejectedValue(new Error('Missing or insufficient permissions.'));
    await expect(downloadVerificationReport(fakeRecord(), userName, PRINTED)).rejects.toThrow('Missing or insufficient permissions.');
    noFileSaved();
  });
});

// -- D5 ---------------------------------------------------------------------------------

describe('D5 - downloadVerificationReport with the real 80J1 builders', () => {
  let small: TemplateVerification;

  // Built as phase80j1VerificationReport.test.ts:175-210 builds its records (copied), E2658 only, with a CP code.
  beforeAll(() => {
    const content = buildDraftContent(CROSSHEAD_SPEED_CERT_TEMPLATE, E2658_RANGES);
    const stored = JSON.parse(content.snapshotJson) as RecorderTemplate;
    const sets = JSON.parse(content.setsJson) as MockInputSet[];
    const plan = planFromSets(stored, sets, JSON.parse(content.generatedReportJson) as CoverageReport);
    small = {
      id: `${stored.id}_v${stored.version}`,
      templateId: stored.id,
      templateName: stored.name,
      version: stored.version,
      correctionNo: 1,
      supersedes: null,
      correctionReason: null,
      status: 'draft',
      ...content,
      setEdits: [],
      setsLockedAt: at(1),
      setsLockedBy: 'u-lock',
      planJson: JSON.stringify(plan),
      sampleConfirmedAt: at(2),
      sampleConfirmedBy: 'u-prep',
      calculatorUsed: 'Casio fx-991EX',
      platformValidationReport: 'PVR-2026-01, 2026-11-20',
      cpCode: 'SCS-CP-01 Issue 3',
      preparedSignature: null,
      approvedSignature: null,
      conclusionJson: null,
      createdAt: at(0),
      createdBy: 'u-prep',
      updatedAt: at(0),
      updatedBy: 'u-prep',
    };
  }, 300_000);

  it('saves one text/html;charset=utf-8 Blob as `${id}_verification-report.html`, equal to the builders\' HTML', async () => {
    SVC.listForTemplate.mockResolvedValue([small]);
    SVC.getEntries.mockResolvedValue([]);
    SVC.getConfirmations.mockResolvedValue([]);
    const result = await downloadVerificationReport(small, userName, PRINTED);

    expect(result).toEqual({ fileName: `${small.id}_verification-report.html`, logoMissing: false });
    expect(created).toHaveLength(1);
    expect(created[0].type).toBe('text/html;charset=utf-8');
    expect(clicked).toEqual([{ download: `${small.id}_verification-report.html`, href: 'blob:report-1', inDocument: true }]);
    expect(revoked).toEqual(['blob:report-1']);
    expect(document.querySelectorAll('a')).toHaveLength(0);

    const { input } = await loadVerificationReportInput(small, userName, PRINTED);
    const expected = buildVerificationReportHtml(buildVerificationReportContent(input));
    const text = await blobText(created[0]);
    expect(text).toBe(expected);
    expect(text).toContain('SCS-CP-01 Issue 3');
  }, 120_000);
});
