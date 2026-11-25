/**
 * evidenceCleanup.ts
 *
 * Phase 80I2B Task 1a (owner ruling V79 a): which calculator photos of an OPEN
 * verification draft may be deleted because no stored hand value names them
 * (a submission whose photo was uploaded but whose entry was never written).
 *
 * A photo is named by its entry exactly when storage.rules (:139-141) refuses
 * its delete in a draft: the entry `entries/{entryId}` exists, its evidence is
 * not null, and its evidence.sha256 is the SHA-256 in the photo's path. Such a
 * photo is NEVER removable. A photo stored less than 10 minutes ago is kept too:
 * a submission may be uploading it and about to write its entry.
 *
 * Pure: no Firebase, no React, no clock (the caller gives `now`), no Math.random.
 */

/** A photo younger than this is kept: its submission may still write the entry that names it. */
export const RECENT_EVIDENCE_MS = 10 * 60 * 1000;

/** The entry-id pattern of storage.rules create (:127). */
export const EVIDENCE_ENTRY_ID_PATTERN = /^s[1-9][0-9]*_[1-9][0-9]*$/;
/** The SHA-256 pattern of storage.rules create (:133). */
export const EVIDENCE_SHA256_PATTERN = /^[0-9A-F]{64}$/;

export interface EvidenceFile {
  path: string;
  timeCreated: Date;
}

/** The entry read for one entry folder: null = no entry document. */
export type EvidenceEntryState = { evidence: { sha256: string } | null } | null;

export interface EvidenceClassification {
  /** No stored entry names it and it is 10 minutes old or older: may be deleted. */
  remove: string[];
  /** Its entry names it (same SHA-256): never deleted. */
  named: string[];
  /** Not named, but stored less than 10 minutes before `now`: kept. */
  recent: string[];
  /** Not a photo path of this record, or its entry was not read: kept. */
  unrecognised: string[];
}

/** The entry id and SHA-256 of a photo path of `verificationId`, or null when the path is not exactly one. */
function partsOf(verificationId: string, path: string): { entryId: string; sha256: string } | null {
  const prefix = `templateVerifications/${verificationId}/evidence/`;
  if (!path.startsWith(prefix)) return null;
  const rest = path.slice(prefix.length).split('/');
  if (rest.length !== 2) return null;
  const [entryId, sha256] = rest;
  if (!EVIDENCE_ENTRY_ID_PATTERN.test(entryId) || !EVIDENCE_SHA256_PATTERN.test(sha256)) return null;
  return { entryId, sha256 };
}

const byPath = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Puts each file in exactly one list, by these rules in this order:
 *   unrecognised - the path is not `templateVerifications/{verificationId}/evidence/{entryId}/{sha256}` with
 *                  the storage.rules patterns, or its entryId is not a key of `entries` (not read);
 *   named        - the entry exists, its evidence is not null and its sha256 is the file's;
 *   recent       - timeCreated is less than 10 minutes before `now` (or not a valid date);
 *   remove       - every other file.
 * Each list sorted by path. The inputs are not changed.
 */
export function classifyEvidenceFiles(
  verificationId: string,
  files: ReadonlyArray<EvidenceFile>,
  entries: ReadonlyMap<string, EvidenceEntryState>,
  now: Date,
): EvidenceClassification {
  const result: EvidenceClassification = { remove: [], named: [], recent: [], unrecognised: [] };
  for (const file of files) {
    const parts = partsOf(verificationId, file.path);
    if (parts === null || !entries.has(parts.entryId)) {
      result.unrecognised.push(file.path);
      continue;
    }
    const entry = entries.get(parts.entryId) ?? null;
    if (entry !== null && entry.evidence !== null && entry.evidence.sha256 === parts.sha256) {
      result.named.push(file.path);
      continue;
    }
    const created = file.timeCreated instanceof Date ? file.timeCreated.getTime() : Number.NaN;
    // A date that cannot be read is treated as recent: kept, never removed.
    if (!Number.isFinite(created) || now.getTime() - created < RECENT_EVIDENCE_MS) {
      result.recent.push(file.path);
      continue;
    }
    result.remove.push(file.path);
  }
  result.remove.sort(byPath);
  result.named.sort(byPath);
  result.recent.sort(byPath);
  result.unrecognised.sort(byPath);
  return result;
}
