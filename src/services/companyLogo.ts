/**
 * Company logo for template PDFs (Phase 52A).
 *
 * Company settings stores the logo in Storage and keeps only its `logoUrl`.
 * Older company documents may still carry a `logoBase64` from before that.
 *
 * Owner decisions (2026-10-19):
 *  - `logoUrl` set and downloaded  -> the downloaded image as a data URL
 *  - `logoUrl` set, download fails -> '' (never the old `logoBase64`), so the
 *    empty `company.logo` is listed as missing and the missing-data dialog opens
 *  - no `logoUrl`                  -> `logoBase64`, or '' if that is empty too
 *
 * No caching: every print downloads the logo again.
 */

import type { CompanyInfo } from '../types';

/**
 * Downloads an image and returns it as a data URL. Based on
 * equipmentExportService's loadLogoBase64 (not exported), plus two checks it
 * lacks: an HTTP error (403/404) or a non-image body counts as a failure
 * instead of being returned as a data URL of the error page.
 */
async function downloadImageAsDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const blob = await res.blob();
  if (!blob.type.startsWith('image/')) {
    throw new Error(`not an image (${blob.type || 'no type'})`);
  }
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
      } else {
        reject(new Error('could not read the image'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('could not read the image'));
    reader.readAsDataURL(blob);
  });
}

/** The value for `company.logo` in every template-PDF context. Never throws. */
export async function resolveCompanyLogo(
  company: Pick<CompanyInfo, 'logoUrl' | 'logoBase64'> | null | undefined,
): Promise<string> {
  const logoUrl = company?.logoUrl;
  if (logoUrl) {
    try {
      return await downloadImageAsDataUrl(logoUrl);
    } catch (error) {
      console.warn('[PDF] Company logo could not be downloaded; company.logo is left empty.', error);
      return '';
    }
  }
  return company?.logoBase64 || '';
}
