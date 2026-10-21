/** @vitest-environment jsdom */
/**
 * phase50fVoidedNoPrint.test.ts
 *
 * Phase 50F: a voided record never prints or previews. The service gate
 * (assertPrintable) refuses it before the pinned template is resolved, so
 * neither validateTemplate nor generatePdfBlob reads anything for it. Every
 * other status is unchanged: draft/committed/reviewed print with "DRAFT" on
 * every page, approved prints clean, superseded keeps its stamp.
 *
 * A new file on purpose: recordTemplatePrintService.test.ts is not rewritten
 * for this phase. Same mock set as that file.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { CalibrationRecord, RecorderTemplate } from '../../types';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

const mocks = vi.hoisted(() => ({
  getVersion: vi.fn(),
  renderTemplateWithContext: vi.fn(),
  validateTemplate: vi.fn(),
  getCompanyInfo: vi.fn(),
  addWatermark: vi.fn(),
  getAllConversionRules: vi.fn(),
}));

vi.mock('../recorderTemplateService', () => ({
  recorderTemplateService: {
    getVersion: (...args: unknown[]) => mocks.getVersion(...args),
  },
}));

vi.mock('../pdfTemplateRenderer', () => ({
  pdfTemplateRenderer: {
    renderTemplateWithContext: (...args: unknown[]) => mocks.renderTemplateWithContext(...args),
  },
}));

vi.mock('../pdfDataResolver', () => ({
  pdfDataResolver: {
    validateTemplate: (...args: unknown[]) => mocks.validateTemplate(...args),
  },
}));

vi.mock('../companyInfoService', () => ({
  getCompanyInfo: (...args: unknown[]) => mocks.getCompanyInfo(...args),
  formatCompanyAddress: () => '',
}));

vi.mock('../documentPdfService', () => ({
  addWatermark: (...args: unknown[]) => mocks.addWatermark(...args),
}));

vi.mock('../unitConversionRuleService', () => ({
  unitConversionRuleService: {
    getAll: (...args: unknown[]) => mocks.getAllConversionRules(...args),
  },
}));

import { recordTemplatePrintService, assertPrintable, RecordNotPrintableError } from '../recordTemplatePrintService';

const VOIDED_MESSAGE = 'This record is voided. A voided record cannot be printed.';

function baseRecord(overrides: Partial<CalibrationRecord> = {}): CalibrationRecord {
  return {
    id: 'rec1',
    recordNumber: 'UTM-001',
    jobId: 'job1',
    itemId: 'item1',
    equipmentTypeId: 'eqtype1',
    templateId: 'tpl1',
    templateVersion: 2,
    contextSnapshot: {} as any,
    environment: [],
    rows: [],
    summary: {},
    status: 'approved',
    createdAt: new Date(),
    createdBy: 'u1',
    ...overrides,
  } as CalibrationRecord;
}

function pinnedSnapshot(): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Pinned v2',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['UTM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [],
    summaryFields: [],
    customFunctions: [],
    status: 'active',
    version: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  } as RecorderTemplate;
}

const fakePdfTemplate: PdfTemplate = { name: 't', description: '', pageSize: 'A4', elements: [] };
const PAGE_COUNT = 3;

beforeEach(() => {
  mocks.getVersion.mockReset().mockResolvedValue({
    id: 'v2', templateId: 'tpl1', version: 2, snapshot: pinnedSnapshot(), publishedAt: new Date(), publishedBy: 'u1',
  });
  mocks.renderTemplateWithContext.mockReset().mockResolvedValue({
    pdf: {
      output: vi.fn(() => new Blob(['pdf'])),
      getNumberOfPages: vi.fn(() => PAGE_COUNT),
      setPage: vi.fn(),
    },
    missingData: [],
  });
  mocks.validateTemplate.mockReset().mockReturnValue([]);
  mocks.getCompanyInfo.mockReset().mockResolvedValue(null);
  mocks.addWatermark.mockReset();
  mocks.getAllConversionRules.mockReset().mockResolvedValue([]);
});

describe('Phase 50F: the six statuses through generatePdfBlob', () => {
  it.each([
    ['draft', 'DRAFT'],
    ['committed', 'DRAFT'],
    ['reviewed', 'DRAFT'],
    ['superseded', 'SUPERSEDED — SEE REVISION'],
  ] as const)('%s prints, stamped "%s" on every page', async (status, expectedText) => {
    const { blob } = await recordTemplatePrintService.generatePdfBlob(fakePdfTemplate, baseRecord({ status }));
    expect(blob).toBeInstanceOf(Blob);
    expect(mocks.addWatermark).toHaveBeenCalledTimes(PAGE_COUNT);
    for (const call of mocks.addWatermark.mock.calls) {
      expect(call[1]).toBe(expectedText);
    }
  });

  it('approved prints clean: no watermark at all', async () => {
    const { blob } = await recordTemplatePrintService.generatePdfBlob(fakePdfTemplate, baseRecord({ status: 'approved' }));
    expect(blob).toBeInstanceOf(Blob);
    expect(mocks.renderTemplateWithContext).toHaveBeenCalledTimes(1);
    expect(mocks.addWatermark).not.toHaveBeenCalled();
  });

  it('voided: generatePdfBlob rejects with RecordNotPrintableError and reads nothing', async () => {
    const attempt = recordTemplatePrintService.generatePdfBlob(fakePdfTemplate, baseRecord({ status: 'voided' }));
    await expect(attempt).rejects.toBeInstanceOf(RecordNotPrintableError);
    await expect(attempt).rejects.toThrow(VOIDED_MESSAGE);
    expect(mocks.getVersion).not.toHaveBeenCalled();
    expect(mocks.validateTemplate).not.toHaveBeenCalled();
    expect(mocks.renderTemplateWithContext).not.toHaveBeenCalled();
    expect(mocks.addWatermark).not.toHaveBeenCalled();
  });

  it('voided: validateTemplate rejects the same way, before the missing-data check', async () => {
    const attempt = recordTemplatePrintService.validateTemplate(fakePdfTemplate, baseRecord({ status: 'voided' }));
    await expect(attempt).rejects.toBeInstanceOf(RecordNotPrintableError);
    await expect(attempt).rejects.toThrow(VOIDED_MESSAGE);
    expect(mocks.getVersion).not.toHaveBeenCalled();
    expect(mocks.validateTemplate).not.toHaveBeenCalled();
    expect(mocks.renderTemplateWithContext).not.toHaveBeenCalled();
  });
});

describe('Phase 50F: assertPrintable', () => {
  it('throws for voided, with the exact message', () => {
    expect(() => assertPrintable(baseRecord({ status: 'voided' }))).toThrow(RecordNotPrintableError);
    expect(() => assertPrintable(baseRecord({ status: 'voided' }))).toThrow(VOIDED_MESSAGE);
  });

  it.each(['draft', 'committed', 'reviewed', 'approved', 'superseded'] as const)('does not throw for %s', (status) => {
    expect(() => assertPrintable(baseRecord({ status }))).not.toThrow();
  });
});
