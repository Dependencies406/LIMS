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
 *
 * Phase 87A (owner rulings V204-V207): the calculator photo of each step's
 * LATEST entry (latestEntries; photos of earlier, corrected entries are never
 * downloaded) is downloaded from Storage, its SHA-256 compared with the stored
 * `evidence.sha256`, and passed to the report as a data URL (photoDataUrls).
 * If any photo cannot be downloaded, does not match, or is not png / jpeg, ONE
 * error naming every failed step is thrown and no file is saved. Firebase is
 * imported (dynamically) only when there is a photo to download.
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
import { latestEntries } from './templateVerification/verificationRecord';
import { sha256HexOf } from './templateVerification/verificationEvidence';
import type { HandEntry, TemplateVerification, VerificationEvidence } from '../types/templateVerification';

/** Base64 of `bytes`, built in chunks so a 10 MiB photo does not overflow the call stack. */
export function bytesToBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000;
  const parts: string[] = [];
  for (let i = 0; i < bytes.length; i += CHUNK) {
    parts.push(String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + CHUNK))));
  }
  return btoa(parts.join(''));
}

/** The latest entry of every step that has a photo, in ascending stepNo. */
function latestWithPhoto(entries: readonly HandEntry[]): Array<HandEntry & { evidence: VerificationEvidence }> {
  return [...latestEntries(entries).values()]
    .filter((entry): entry is HandEntry & { evidence: VerificationEvidence } => entry.evidence !== null && entry.evidence !== undefined)
    .sort((a, b) => a.stepNo - b.stepNo);
}

/**
 * The calculator photo of each step's latest entry as a data URL, by entry id. Every photo is
 * downloaded with `readBytes` and its SHA-256 compared with the stored one; any failure -> one
 * Error naming every failed step, in ascending stepNo.
 */
export async function loadReportPhotos(
  entries: readonly HandEntry[],
  readBytes: (path: string) => Promise<Uint8Array>,
): Promise<Record<string, string>> {
  const withPhoto = latestWithPhoto(entries);
  const checked = await Promise.all(
    withPhoto.map(async (entry): Promise<{ failure: string } | { id: string; dataUrl: string }> => {
      const { path, fileName, contentType, sha256 } = entry.evidence;
      const subject = `step ${entry.stepNo} (${fileName})`;
      let bytes: Uint8Array;
      try {
        bytes = await readBytes(path);
      } catch (error) {
        return { failure: `${subject}: could not be downloaded (${error instanceof Error ? error.message : String(error)})` };
      }
      const actual = await sha256HexOf(bytes);
      if (actual !== sha256) {
        return { failure: `${subject}: SHA-256 does not match (stored ${sha256.slice(0, 12)}…, file ${actual.slice(0, 12)}…)` };
      }
      if (contentType !== 'image/png' && contentType !== 'image/jpeg') {
        return { failure: `${subject}: content type ${String(contentType)} is not png or jpeg` };
      }
      return { id: entry.id, dataUrl: `data:${contentType};base64,${bytesToBase64(bytes)}` };
    }),
  );
  const failures = checked.flatMap((result) => ('failure' in result ? [result.failure] : []));
  if (failures.length > 0) {
    throw new Error(`Calculator photos failed the check, so no report was made: ${failures.join('; ')}`);
  }
  const photos: Record<string, string> = {};
  for (const result of checked) if ('id' in result) photos[result.id] = result.dataUrl;
  return photos;
}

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

  let photoDataUrls: Record<string, string> = {};
  if (latestWithPhoto(entries).length > 0) {
    const { getBytes } = await import('firebase/storage');
    const { storage, storageRef } = await import('./firebase');
    const readBytes = async (path: string): Promise<Uint8Array> => new Uint8Array(await getBytes(storageRef(storage, path)));
    photoDataUrls = await loadReportPhotos(entries, readBytes);
  }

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
      photoDataUrls,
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
