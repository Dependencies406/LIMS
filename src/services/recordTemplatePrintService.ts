/**
 * Record Template Print Service
 *
 * Wires a CalibrationRecord to the Phase 6 pdfTemplateRenderer (renderer
 * logic itself is untouched — see ADR-004). Modeled directly on
 * documentsTemplatePrintService.ts: prepare a render context, then either
 * validate it or render it to a blob.
 *
 * ADR-005: always resolves the record's PINNED template version via
 * recorderTemplateService.getVersion(templateId, templateVersion) — never
 * the live (possibly since-edited) RecorderTemplate document. This is the
 * only place that resolution happens, so it can't be forgotten by a caller.
 *
 * Lifecycle gating (Phase 50C2, owner decisions P1/P2; was Phase 7's "a
 * draft is blocked entirely"): every status prints. A draft arrives here
 * already evaluated as commit would evaluate it
 * (calibrationRecordService.buildDraftPreview). Draft, committed and reviewed
 * records get "DRAFT" stamped on every page, superseded ones "SUPERSEDED"
 * (reusing documentPdfService's existing addWatermark helper), so a working
 * copy or a historical record is never mistaken for the current, approved
 * certificate. Only 'approved' prints clean. A voided record never prints or
 * previews at all (Phase 50F) — assertPrintable refuses it.
 *
 * Phase 54B (owner decision 2): the data record (`document: 'dataRecord'`) is
 * signed by the Reviewer, so it prints clean from Reviewed on: draft and
 * committed get "DRAFT", superseded "SUPERSEDED — SEE REVISION", reviewed and
 * approved nothing. The certificate's map is unchanged.
 */

import type { PdfTemplate } from '../modules/pdf-template-builder/types';
import type { CalibrationRecord, ConversionRule, RecorderTemplate } from '../types';
import { pdfTemplateRenderer } from './pdfTemplateRenderer';
import { pdfDataResolver, type MissingDataReport } from './pdfDataResolver';
import { recorderTemplateService } from './recorderTemplateService';
import { getCompanyInfo, formatCompanyAddress } from './companyInfoService';
import { resolveCompanyLogo } from './companyLogo';
import { addWatermark } from './documentPdfService';
import { unitConversionRuleService } from './unitConversionRuleService';

/** Thrown when a record cannot be printed at all (see assertPrintable). */
export class RecordNotPrintableError extends Error {}

/** Phase 50C2 (P2): one word for every status before Approved. Voided has none — it never prints (Phase 50F). */
const WATERMARK_BY_STATUS: Partial<Record<CalibrationRecord['status'], string>> = {
  draft: 'DRAFT',
  committed: 'DRAFT',
  reviewed: 'DRAFT',
  superseded: 'SUPERSEDED — SEE REVISION',
};

/** Phase 54B: the data record's map — clean once Reviewed. */
const DATA_RECORD_WATERMARK_BY_STATUS: Partial<Record<CalibrationRecord['status'], string>> = {
  draft: 'DRAFT',
  committed: 'DRAFT',
  superseded: 'SUPERSEDED — SEE REVISION',
};

/** Which PDF of a record is printed (Phase 54B). */
export type RecordPdfDocument = 'certificate' | 'dataRecord';

/**
 * The one place a record's status can refuse printing, called by
 * validateTemplate and generatePdfBlob before anything else is read. Since
 * Phase 50C2 (P1) a draft prints as a DRAFT-watermarked preview; since Phase
 * 50F a voided record is refused outright. Every other status prints.
 */
export function assertPrintable(record: CalibrationRecord): void {
  if (record.status === 'voided') {
    throw new RecordNotPrintableError('This record is voided. A voided record cannot be printed.');
  }
}

/** Resolves the record's PINNED template snapshot — never the live template document (ADR-005). */
export async function resolvePinnedTemplate(record: CalibrationRecord): Promise<RecorderTemplate> {
  const version = await recorderTemplateService.getVersion(record.templateId, record.templateVersion);
  if (!version) {
    throw new RecordNotPrintableError(
      `The template version pinned to this record (v${record.templateVersion}) no longer exists — it cannot be printed.`,
    );
  }
  return version.snapshot;
}

export class RecordTemplatePrintService {
  async prepareRecordDataContext(
    record: CalibrationRecord,
    recordTemplate: RecorderTemplate,
  ): Promise<{
    record: CalibrationRecord;
    recordTemplate: RecorderTemplate;
    /**
     * ADR-015 D2 — the shared conversion-rule library, read here so
     * `renderRecordTable`/`measureRecordTableHeights` never touch Firestore
     * themselves (same reason `company` is resolved once up front). This is
     * the LIVE rule library: Task 5's commit-time snapshot (which would let
     * an already-printed certificate stay stable even after a rule is later
     * edited) is separate work not yet wired in here — printing today always
     * reflects whatever the rule library currently says.
     */
    conversionRules: ConversionRule[];
    company?: {
      name: string; address: string; phone: string; email: string;
      website: string; fax: string; logo: string; taxId: string;
      registrationNumber: string; businessLicense: string;
    };
    footer: { text: string; page_number: number; total_pages: number };
  }> {
    const companyInfo = await getCompanyInfo();
    const companyAddress = companyInfo?.address ? formatCompanyAddress(companyInfo.address) : '';
    const conversionRules = await unitConversionRuleService.getAll();
    return {
      record,
      recordTemplate,
      conversionRules,
      company: {
        name: companyInfo?.companyName || '',
        address: companyAddress,
        phone: companyInfo?.contactInfo?.phone || '',
        email: companyInfo?.contactInfo?.email || '',
        website: companyInfo?.contactInfo?.website || '',
        fax: companyInfo?.contactInfo?.fax || '',
        logo: await resolveCompanyLogo(companyInfo),
        taxId: companyInfo?.additionalInfo?.taxId || '',
        registrationNumber: companyInfo?.additionalInfo?.registrationNumber || '',
        businessLicense: companyInfo?.additionalInfo?.businessLicense || '',
      },
      footer: { text: '', page_number: 1, total_pages: 1 },
    };
  }

  /** Resolves the pinned template itself and validates against it. Throws RecordNotPrintableError for a missing pinned version. */
  async validateTemplate(template: PdfTemplate, record: CalibrationRecord): Promise<MissingDataReport[]> {
    assertPrintable(record);
    const recordTemplate = await resolvePinnedTemplate(record);
    const context = await this.prepareRecordDataContext(record, recordTemplate);
    return pdfDataResolver.validateTemplate(template, context as any);
  }

  async generatePdfBlob(
    template: PdfTemplate,
    record: CalibrationRecord,
    options: { continueWithNA?: boolean; document?: RecordPdfDocument } = {},
  ): Promise<{ blob: Blob; missingData: MissingDataReport[] }> {
    assertPrintable(record);
    const recordTemplate = await resolvePinnedTemplate(record);
    const context = await this.prepareRecordDataContext(record, recordTemplate);
    const result = await pdfTemplateRenderer.renderTemplateWithContext(template, context as any, {
      showMissingDataAsNA: options.continueWithNA ?? false,
      missingDataLabel: 'N/A',
    });

    const watermarks = options.document === 'dataRecord' ? DATA_RECORD_WATERMARK_BY_STATUS : WATERMARK_BY_STATUS;
    const watermarkText = watermarks[record.status];
    if (watermarkText) {
      const pageCount = result.pdf.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        result.pdf.setPage(i);
        addWatermark(result.pdf, watermarkText, '#dc2626', 45);
      }
    }

    return {
      blob: result.pdf.output('blob'),
      missingData: result.missingData,
    };
  }
}

export const recordTemplatePrintService = new RecordTemplatePrintService();
