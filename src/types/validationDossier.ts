/**
 * validationDossier.ts
 *
 * Phase 79A - the stored shape of a Validation Dossier (ADR-018 D11, amended
 * 2026-11-11; owner rulings R11, R14, R15, R16).
 *
 * One dossier per validated Recorder Template version, in the collection
 * `recorderTemplateValidations`: `${templateId}_v${version}` first
 * (correctionNo 1), then `${templateId}_v${version}_c${n}` (n = 2, 3, ...) for
 * a correction of a signed dossier, whose `supersedes` names the dossier it
 * corrects. A draft may be changed or deleted by an admin; a signed dossier is
 * never changed or deleted (R15). Each case's trace is stored one line per
 * formula, one document per case per direction, in the dossier's `traces`
 * subcollection (R16).
 *
 * Everything the comparison produced is kept as JSON TEXT (snapshotJson,
 * referenceCaseJson, runJson, traceJson), so Firestore cannot change it:
 * no nested arrays to refuse, no number or key to convert. Dates are Firestore
 * Timestamps in the stored document and Date here.
 */

import type { DigitalSignature } from './index';
import type { ReferenceCaseRun, ReferenceCaseSource } from '../services/referenceCaseComparison';

export type DossierStatus = 'draft' | 'signed';

export interface DossierDeviation {
  id: string;
  text: string;
  appliesTo: string | null;    // free text, e.g. "T row 3 M_F1"; null = the whole dossier
}

/** R14: the record sign-off's DigitalSignature (signer position frozen), plus who signed. */
export interface DossierSignature extends DigitalSignature {
  signedByUid: string;
}

export interface DossierCaseEvidence {
  caseId: string;
  caseTitle: string;
  source: ReferenceCaseSource;
  /**
   * Phase 79C, owner ruling R23: what the case shows and does not show, stored with the
   * evidence so the signed dossier says it. LEGACY_WORKBOOK_STATEMENT (validationDossierBuild.ts)
   * for a 'legacy-workbook' case, null for any other source. A draft stored before 79C has no
   * such field and reads as null; signDossier refuses it for a legacy-workbook case.
   */
  sourceStatement: string | null;
  passed: boolean;
  counts: ReferenceCaseRun['counts'];
  referenceCaseJson: string;   // JSON.stringify(ReferenceCase) - stored as text so Firestore cannot alter it
  runJson: string;             // JSON.stringify(ReferenceCaseRun)
  traceDocIds: string[];       // ids in the traces subcollection, `${caseId}__${directionId}`
}

export interface ValidationDossier {
  id: string;
  templateId: string;
  templateName: string;
  version: number;
  correctionNo: number;        // 1 for `${templateId}_v${version}`, n for `_c${n}`
  supersedes: string | null;   // null when correctionNo is 1
  /**
   * R37: why the signed record named by `supersedes` is corrected; null when correctionNo is 1.
   * Phase 79D. Optional in the type only so object literals written before 79D still compile;
   * validationDossierService always reads it (null when the stored document has none) and writes it.
   */
  correctionReason?: string | null;
  /**
   * R64: the file name of the Tier 1 Platform Validation Report this record relies on (ADR-018 D1);
   * free text (R70); null = not filled in. Phase 80D. Editable while draft, frozen when signed;
   * signDossier refuses a record whose field is null or blank. A new correction starts null (R71).
   * Optional in the type only so object literals written before 80D still compile;
   * validationDossierService always reads it (null when the stored document has none) and writes it.
   */
  platformValidationReport?: string | null;
  status: DossierStatus;
  snapshotJson: string;        // JSON.stringify of the RecorderTemplateVersion.snapshot that was run
  cases: DossierCaseEvidence[];
  deviations: DossierDeviation[];
  createdAt: Date;
  createdBy: string;           // uid
  updatedAt: Date;
  updatedBy: string;           // uid
  signature: DossierSignature | null;
}

export interface DossierDirectionTrace {
  id: string;
  caseId: string;
  directionId: string;
  directionLabel: string;
  traceJson: string;           // JSON.stringify of { rows, summary } in the one-line-per-formula form
}
