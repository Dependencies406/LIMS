/**
 * verificationReportDownload.ts
 *
 * Phase 80J2 Task 5 (owner rulings V106-V108, V111, V118, V119): loads what the
 * Verification Report of a template verification record needs, fresh at the
 * click, and saves the report (80J1: buildVerificationReportContent and
 * buildVerificationReportHtml) as `<record id>_verification-report.html`.
 *
 *   - The record is read again (listForTemplate), never the one the page holds;
 *     its entries and confirmations are read by its id.
 *   - supersededBy (V107): the APPROVED record of the template whose
 *     `supersedes` is this record (TemplateVerificationPage.tsx supersededBy).
 *   - The company name, address and logo come from company settings. A logo
 *     that cannot be downloaded leaves the report without it (logoMissing, V119);
 *     any other failure goes up unchanged and no file is saved.
 *   - The CP code printed is the stored one (V111, V116); null prints pending.
 *
 * The file is saved by the browser (a Blob and a temporary <a download>); the
 * report is never shown on the page (V52). The only clock read is the default
 * `printedAt` of downloadVerificationReport.
 */

import { templateVerificationService } from './templateVerificationService';
import { formatCompanyAddress, getCompanyInfo } from './companyInfoService';
import { resolveCompanyLogo } from './companyLogo';
import {
  buildVerificationReportContent,
  verificationReportFileName,
  type VerificationReportInput,
} from './templateVerification/verificationReportContent';
import { buildVerificationReportHtml } from './templateVerification/verificationReportHtml';
import type { TemplateVerification } from '../types/templateVerification';

/** Everything the report of `record` needs, read fresh; logoMissing = a logo is set but could not be downloaded. */
export async function loadVerificationReportInput(
  record: TemplateVerification,
  userName: (uid: string | null) => string,
  printedAt: Date,
): Promise<{ input: VerificationReportInput; logoMissing: boolean }> {
  const listed = await templateVerificationService.listForTemplate(record.templateId);
  const fresh = listed.find((r) => r.id === record.id);
  if (fresh === undefined) throw new Error(`Verification ${record.id} no longer exists; reload the page.`);
  const correcting = listed.find((r) => r.status === 'approved' && r.supersedes === fresh.id);
  const supersededBy = correcting ? { id: correcting.id, correctionNo: correcting.correctionNo } : null;

  const [entries, confirmations, companyInfo] = await Promise.all([
    templateVerificationService.getEntries(fresh.id),
    templateVerificationService.getConfirmations(fresh.id),
    getCompanyInfo(),
  ]);
  const logo = await resolveCompanyLogo(companyInfo);
  const company = {
    name: companyInfo?.companyName ?? '',
    address: companyInfo ? formatCompanyAddress(companyInfo.address) : '',
    logoDataUrl: logo || null,
  };
  const logoMissing = Boolean(companyInfo?.logoUrl) && logo === '';

  return {
    input: {
      record: fresh,
      entries,
      confirmations,
      userName,
      company,
      cpCode: fresh.cpCode ?? null,
      supersededBy,
      printedAt,
    },
    logoMissing,
  };
}

/** Saves `html` as a file named `fileName` through the browser's download. */
export function saveHtmlFile(html: string, fileName: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    URL.revokeObjectURL(url);
  }
}

/** Loads, builds and saves the report of `record`; printedAt is the click time. */
export async function downloadVerificationReport(
  record: TemplateVerification,
  userName: (uid: string | null) => string,
  printedAt: Date = new Date(),
): Promise<{ fileName: string; logoMissing: boolean }> {
  const { input, logoMissing } = await loadVerificationReportInput(record, userName, printedAt);
  const html = buildVerificationReportHtml(buildVerificationReportContent(input));
  const fileName = verificationReportFileName(input.record);
  saveHtmlFile(html, fileName);
  return { fileName, logoMissing };
}
