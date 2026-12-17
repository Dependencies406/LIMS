/**
 * templateVerification.ts
 *
 * Phase 80H - the stored shape of a template verification by the new process
 * (owner rulings V43, V46-V55; ADR-018 D11 storage pattern). No screen uses it
 * yet (80I), no report (80J). Evidence photos (80H2, V57-V60) are in Firebase
 * Storage under templateVerifications/{id}/evidence/{entryId}/{sha256} (V62); the entry names
 * its photo (HandEntry.evidence).
 * Phase 80J2: cpCode (V116), the CP code and issue the approver saves.
 *
 * One verification per published Recorder Template version, in the collection
 * `templateVerifications`: `${templateId}_v${version}` first (correctionNo 1),
 * then `${templateId}_v${version}_c${n}` (n = 2, 3, ...) for a correction of the
 * newest APPROVED record of that version, whose `supersedes` names it. One open
 * (draft or prepared) record per version at a time.
 *
 * Everything computed is kept as JSON TEXT (snapshotJson, rangesJson,
 * generatedReportJson, acceptanceCriterionJson, setsJson, planJson,
 * conclusionJson), so Firestore cannot change it: no nested arrays to refuse,
 * no number or key to convert. Dates are Firestore Timestamps in the stored
 * documents and Date here; a missing or unreadable date is an error.
 *
 * Hand values (`entries`) and formula confirmations (`cpConfirmations`) are
 * subcollection documents, added one at a time and never changed: the latest
 * entry of a step (highest n) is its value, the latest confirmation of an item
 * is its confirmation.
 */

import type { DigitalSignature } from './index';

export type TemplateVerificationStatus = 'draft' | 'prepared' | 'approved';

/** The sign-off's DigitalSignature, plus who signed (the rules compare it with the caller). */
export interface VerificationSignature extends DigitalSignature {
  signedByUid: string;
}

/** One changed leaf of the locked sets against the generated ones. */
export interface SetEdit {
  setId: string;
  /** Inside the set, e.g. `directions.T.rows.0.M_U1`. */
  path: string;
  /** JSON of the generated value. */
  originalJson: string;
  /** JSON of the value as edited. */
  valueJson: string;
  editedBy: string;
  /** Client time: an array cannot hold serverTimestamp(). */
  editedAt: Date;
}

/** App fix 42: one return of a prepared record to draft, with its reason. */
export interface ReturnToDraftEntry {
  reason: string;
  byUid: string;
  /** ISO time of the return (written by the client). */
  at: string;
  /** Who had signed as preparer before the return. */
  preparerUid: string;
}

export interface TemplateVerification {
  id: string;
  templateId: string;
  templateName: string;
  version: number;
  correctionNo: number;
  supersedes: string | null;
  correctionReason: string | null;
  status: TemplateVerificationStatus;
  /** JSON.stringify(RecorderTemplateVersion.snapshot) (owner ruling 80H gate 1b: every calculation runs on JSON.parse of it). */
  snapshotJson: string;
  /** The TemplateRanges used (V50: the record keeps its own copy). */
  rangesJson: string;
  seed: number;
  /** CoverageReport as generated. */
  generatedReportJson: string;
  /** ACCEPTANCE_CRITERION, written at creation, never changed (V46). */
  acceptanceCriterionJson: string;
  /** MockInputSet[]: the generated sets, then the edited ones. */
  setsJson: string;
  setEdits: SetEdit[];
  setsLockedAt: Date | null;
  setsLockedBy: string | null;
  /** SamplePlan, built at lock from the locked sets. */
  planJson: string | null;
  sampleConfirmedAt: Date | null;
  sampleConfirmedBy: string | null;
  calculatorUsed: string | null;
  platformValidationReport: string | null;
  /** V116: the CP code and issue, saved by the approver while draft or prepared; frozen at approval. Records
   * stored before 80J2 have none (read as null). */
  cpCode: string | null;
  preparedSignature: VerificationSignature | null;
  approvedSignature: VerificationSignature | null;
  /** VerificationConclusion, written at approval. */
  conclusionJson: string | null;
  /**
   * App fix 42 (owner, 2026-12-16): each time a prepared record was sent back to draft (its preparer's
   * signature removed) so that a wrong hand value can be corrected. Absent on records never sent back.
   */
  returnsToDraft?: ReturnToDraftEntry[];
  createdAt: Date;
  createdBy: string;
  updatedAt: Date;
  updatedBy: string;
}

/**
 * V46 (owner, 2026-11-18): numbers agree when |app - hand| / |hand| <= 1e-8;
 * a hand value of 0 agrees when |app| <= 1e-8; text must be identical; the
 * calculator used shows at least 10 digits.
 */
export const ACCEPTANCE_CRITERION = {
  relativeLimit: 1e-8,
  zeroHandAbsoluteLimit: 1e-8,
  text: 'identical',
  calculatorMinDigits: 10,
} as const;

/** The calculator photo of one hand value (Phase 80H2, V57-V59), as the entry names it. */
export interface VerificationEvidence {
  /** templateVerifications/{id}/evidence/{entryId}/{sha256} in Firebase Storage (V62). */
  path: string;
  /** `${entryId}.png` or `${entryId}.jpg`. */
  fileName: string;
  contentType: 'image/png' | 'image/jpeg';
  bytes: number;
  /** 64 uppercase hex of the stored bytes. */
  sha256: string;
}

/** templateVerifications/{id}/entries/{entryId}, entryId = `s${stepNo}_${n}`. */
export interface HandEntry {
  id: string;
  stepNo: number;
  n: number;
  kind: 'entry' | 'correction';
  /** Exactly as typed: no surrounding spaces, 1-64 characters. */
  valueText: string;
  /** `s${stepNo}_${n-1}` for a correction. */
  correctsEntryId: string | null;
  /** Required for a correction. */
  reason: string | null;
  enteredBy: string;
  /** serverTimestamp. */
  enteredAt: Date;
  /** The calculator photo; null = no photo (allowed only for a text step, V58). */
  evidence: VerificationEvidence | null;
}

/** templateVerifications/{id}/cpConfirmations/{id}, id = `${itemKey}_${n}`. */
export interface CpConfirmation {
  id: string;
  itemKey: string;
  n: number;
  /** The formula (and its template decimals) is correct per the CP. */
  conforms: boolean;
  /** Required (V41). */
  cpClause: string;
  /** The inventory item's numberFormat, copied by the service ('null' if none). */
  numberFormatJson: string;
  /** Required for a function (V51), null otherwise. */
  description: string | null;
  note: string | null;
  /** Required when n >= 2 (replaces the earlier confirmation of the item). */
  reason: string | null;
  confirmedBy: string;
  /** serverTimestamp. */
  confirmedAt: Date;
}

export interface VerificationConclusion {
  stepsTotal: number;
  /** stepNos whose latest value disagrees. */
  stepsDisagree: number[];
  itemsTotal: number;
  /** itemKeys whose latest confirmation has conforms false. */
  itemsNotConforming: string[];
  /** Both lists empty (V54: "all steps agree" / "do not agree"). */
  allAgree: boolean;
}
