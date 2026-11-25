/**
 * verificationEvidence.ts
 *
 * Phase 80H2 (owner rulings V57-V60): the calculator photo that proves a hand
 * value of a template verification. Pure: no Firebase, no React, no clock, no
 * Math.random.
 *
 * One photo per hand value (an entry or a correction, V57, V59), stored in
 * Firebase Storage exactly as given (PNG or JPEG, at most 10 MiB, no
 * compression) at `templateVerifications/{verificationId}/evidence/{entryId}/{sha256}`
 * (V62: the SHA-256 in the path, so two photos of one entry never share a path).
 * The entry document names the photo and holds the SHA-256 of its bytes
 * (VerificationEvidence). A step whose app value is a number needs a photo
 * before the preparer signs (V58); a text step may have one.
 */

import type { SampleStep } from './samplePlan';

/** The most bytes a calculator photo may have (10 MiB). */
export const MAX_EVIDENCE_BYTES = 10 * 1024 * 1024;

/** The content types a calculator photo may have: exactly these, as the browser gives them. */
export const EVIDENCE_CONTENT_TYPES = ['image/png', 'image/jpeg'] as const;

export type EvidenceContentType = (typeof EVIDENCE_CONTENT_TYPES)[number];

/**
 * SHA-256 of `bytes` as 64 uppercase hex characters (as PowerShell's
 * Get-FileHash prints it). The same algorithm as the 80E report code; written
 * here, not imported (80E is parked).
 */
export async function sha256HexOf(bytes: Uint8Array): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (subtle === undefined) throw new Error('SHA-256 cannot be computed: globalThis.crypto.subtle is not available.');
  const digest = new Uint8Array(await subtle.digest('SHA-256', bytes));
  let hex = '';
  for (const byte of digest) hex += byte.toString(16).padStart(2, '0');
  return hex.toUpperCase();
}

/**
 * A step whose app value is a finite number: compareHandValue compares its
 * hand value as a number (V46), and it needs a calculator photo (V58). A text
 * or a yes/no app value is not numeric.
 */
export function isNumericStep(step: Pick<SampleStep, 'appValue'>): boolean {
  return typeof step.appValue === 'number' && Number.isFinite(step.appValue);
}

/** The Storage path of the photo of one entry: its entry folder and the SHA-256 of its bytes (V62). */
export function evidencePathOf(verificationId: string, entryId: string, sha256: string): string {
  if (typeof sha256 !== 'string' || !/^[0-9A-F]{64}$/.test(sha256)) {
    throw new Error(`A calculator photo path needs the SHA-256 as 64 uppercase hex characters, not ${JSON.stringify(sha256)}.`);
  }
  return `templateVerifications/${verificationId}/evidence/${entryId}/${sha256}`;
}

/** The Storage folder of the photos of one entry (V62). */
export function evidenceEntryFolderOf(verificationId: string, entryId: string): string {
  return `templateVerifications/${verificationId}/evidence/${entryId}`;
}

/** The Storage folder of every photo of a verification. */
export function evidenceFolderOf(verificationId: string): string {
  return `templateVerifications/${verificationId}/evidence`;
}

/** The file name the photo is given (download, report): the entry id with the extension of its type. */
export function evidenceFileNameOf(entryId: string, contentType: EvidenceContentType): string {
  if (contentType === 'image/png') return `${entryId}.png`;
  if (contentType === 'image/jpeg') return `${entryId}.jpg`;
  throw new Error(`A calculator photo cannot be of type ${JSON.stringify(contentType)}; it is image/png or image/jpeg.`);
}

export const isEvidenceContentType = (value: unknown): value is EvidenceContentType =>
  typeof value === 'string' && (EVIDENCE_CONTENT_TYPES as readonly string[]).includes(value);

/** Why the file cannot be stored as a calculator photo, or null when it can. */
export function evidenceIssue(file: { type: string; size: number }): string | null {
  if (!isEvidenceContentType(file.type)) {
    return `the calculator photo is of type ${JSON.stringify(file.type)}; it must be image/png or image/jpeg`;
  }
  if (!Number.isInteger(file.size) || file.size < 1) {
    return `the calculator photo is ${String(file.size)} bytes; it is empty`;
  }
  if (file.size > MAX_EVIDENCE_BYTES) {
    return `the calculator photo is ${file.size} bytes, over the ${MAX_EVIDENCE_BYTES} allowed`;
  }
  return null;
}
