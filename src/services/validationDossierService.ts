/**
 * validationDossierService.ts
 *
 * Phase 79A (ADR-018 D11 as amended 2026-11-11; owner rulings R11, R14, R15,
 * R16): the Firestore side of a Validation Dossier. No screen uses it yet (79B).
 *
 * WHERE THINGS ARE.
 *   recorderTemplateValidations/{id}  one dossier per validated Recorder
 *     Template version: `${templateId}_v${version}` (correctionNo 1), then
 *     `${templateId}_v${version}_c${n}` (n = 2, 3, ...) for a correction of a
 *     signed dossier, whose `supersedes` names the dossier it corrects.
 *   recorderTemplateValidations/{id}/traces/{caseId}__{directionId}  the
 *     Calculation Trace of one direction of one case, one line per formula,
 *     as JSON text (validationDossierBuild.ts, dossierTrace.ts).
 *
 * WHAT MAY CHANGE (R15). A draft may be rebuilt, given deviations, signed or
 * deleted. A signed dossier is never changed or deleted; a correction is a new
 * dossier. Every function refuses here first; firestore.rules is the last line,
 * not the only one. Phase 79C (R22, R23): signDossier also refuses a draft that
 * changed since the signer opened it, a failed case no deviation names, and a
 * legacy-workbook case stored without the R6 statement. Phase 79D (R36-R38):
 * only the newest signed record of a version is corrected, one correction draft
 * at a time; a correction carries a written reason (`correctionReason`) and
 * starts with the corrected record's deviations. Phase 80D (R64, R71): a record
 * names the Platform Validation Report it relies on (`platformValidationReport`),
 * set on the draft and required for signing; a new correction starts without it.
 *
 * SIZE (R16). No document is written over MAX_DOSSIER_DOCUMENT_BYTES (900,000),
 * measured by documentBytes on the dossier as this file returns it (dates as
 * JSON text, which is longer than a stored Timestamp). The refusal names the
 * document and its size, and nothing is written.
 *
 * TRANSACTIONS. Every write is one runTransaction, all reads first (Firestore
 * refuses a transaction read after a write). A transaction cannot run a query,
 * so two answers come from queries outside it: the next correction number (the
 * transaction then refuses if that id already exists) and the trace documents
 * found under a dossier (deleted together with the ones the dossier lists).
 *
 * Dates are Firestore Timestamps in the stored documents (createdAt and
 * updatedAt from serverTimestamp(); a signature's signedDate as given) and Date
 * here. A missing or unreadable date is an error, never replaced by "now".
 */

import {
  db,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from './firebase';
import type { DigitalSignature } from '../types';
import type {
  DossierCaseEvidence,
  DossierDeviation,
  DossierDirectionTrace,
  DossierSignature,
  ValidationDossier,
} from '../types/validationDossier';
import type { ReferenceCase } from './referenceCaseComparison';
import { recorderTemplateService } from './recorderTemplateService';
import {
  buildDossierEvidence,
  documentBytes,
  failedCasesWithoutDeviation,
  legacyCasesWithoutStatement,
  MAX_DOSSIER_DOCUMENT_BYTES,
  type DossierEvidence,
} from './validationDossierBuild';

export const VALIDATION_DOSSIERS_COLLECTION = 'recorderTemplateValidations';
export const DOSSIER_TRACES_SUBCOLLECTION = 'traces';

type StoredData = Record<string, any>;

const dossierRef = (id: string) => doc(db, VALIDATION_DOSSIERS_COLLECTION, id);
const traceRef = (dossierId: string, traceId: string) =>
  doc(db, VALIDATION_DOSSIERS_COLLECTION, dossierId, DOSSIER_TRACES_SUBCOLLECTION, traceId);

// -- Reading ------------------------------------------------------------------------

function toDate(value: unknown, field: string, id: string): Date {
  if (value instanceof Date) return value;
  if (value && typeof (value as { toDate?: unknown }).toDate === 'function') {
    return (value as { toDate: () => Date }).toDate();
  }
  throw new Error(`Validation record '${id}': ${field} is not a date.`);
}

function documentToDossier(data: StoredData, id: string): ValidationDossier {
  return {
    id,
    templateId: data.templateId,
    templateName: data.templateName,
    version: data.version,
    correctionNo: data.correctionNo,
    supersedes: data.supersedes ?? null,
    // Phase 79D (R37): a record stored before 79D has no such field (the live signed `_v2`).
    correctionReason: data.correctionReason ?? null,
    // Phase 80D (R64, R72): a record stored before 80D has no such field (the live signed `_v2`).
    platformValidationReport: data.platformValidationReport ?? null,
    status: data.status,
    snapshotJson: data.snapshotJson,
    cases: (data.cases ?? []).map(
      (c: StoredData): DossierCaseEvidence => ({
        caseId: c.caseId,
        caseTitle: c.caseTitle,
        source: c.source,
        // Phase 79C (R23): a draft stored before 79C has no such field (the live `_v2` draft).
        sourceStatement: c.sourceStatement ?? null,
        passed: c.passed,
        counts: {
          stored: { pass: c.counts.stored.pass, fail: c.counts.stored.fail },
          reported: { pass: c.counts.reported.pass, fail: c.counts.reported.fail },
        },
        referenceCaseJson: c.referenceCaseJson,
        runJson: c.runJson,
        traceDocIds: [...(c.traceDocIds ?? [])],
      }),
    ),
    deviations: (data.deviations ?? []).map(
      (d: StoredData): DossierDeviation => ({ id: d.id, text: d.text, appliesTo: d.appliesTo ?? null }),
    ),
    createdAt: toDate(data.createdAt, 'createdAt', id),
    createdBy: data.createdBy,
    updatedAt: toDate(data.updatedAt, 'updatedAt', id),
    updatedBy: data.updatedBy,
    signature: data.signature
      ? { ...data.signature, signedDate: toDate(data.signature.signedDate, 'signature.signedDate', id) }
      : null,
  };
}

function documentToTrace(data: StoredData, id: string): DossierDirectionTrace {
  return {
    id,
    caseId: data.caseId,
    directionId: data.directionId,
    directionLabel: data.directionLabel,
    traceJson: data.traceJson,
  };
}

// -- Writing ------------------------------------------------------------------------

/** The stored form of the parts a draft write sets. Every value defined (Firestore refuses undefined). */
function evidenceFields(dossier: ValidationDossier): StoredData {
  return {
    templateId: dossier.templateId,
    templateName: dossier.templateName,
    version: dossier.version,
    correctionNo: dossier.correctionNo,
    supersedes: dossier.supersedes,
    correctionReason: dossier.correctionReason ?? null,
    platformValidationReport: dossier.platformValidationReport ?? null,
    status: dossier.status,
    snapshotJson: dossier.snapshotJson,
    cases: dossier.cases.map((c) => ({
      caseId: c.caseId,
      caseTitle: c.caseTitle,
      source: c.source,
      sourceStatement: c.sourceStatement,
      passed: c.passed,
      counts: {
        stored: { pass: c.counts.stored.pass, fail: c.counts.stored.fail },
        reported: { pass: c.counts.reported.pass, fail: c.counts.reported.fail },
      },
      referenceCaseJson: c.referenceCaseJson,
      runJson: c.runJson,
      traceDocIds: [...c.traceDocIds],
    })),
    deviations: deviationsToDocument(dossier.deviations),
    createdBy: dossier.createdBy,
    updatedBy: dossier.updatedBy,
    signature: null,
  };
}

function deviationsToDocument(deviations: DossierDeviation[]): StoredData[] {
  return deviations.map((d) => ({ id: d.id, text: d.text, appliesTo: d.appliesTo ?? null }));
}

/** Own fields of the signature whose value is defined (an absent signerPosition stays absent). */
function signatureToDocument(signature: DossierSignature): StoredData {
  const stored: StoredData = {};
  for (const [key, value] of Object.entries(signature)) {
    if (value !== undefined) stored[key] = value;
  }
  stored.signedDate = Timestamp.fromDate(signature.signedDate);
  return stored;
}

function refuseOverSize(dossierId: string, document: string, bytes: number): void {
  if (bytes > MAX_DOSSIER_DOCUMENT_BYTES) {
    throw new Error(
      `Validation record '${dossierId}': ${document} would be ${bytes} bytes, over the ${MAX_DOSSIER_DOCUMENT_BYTES} ` +
        'a validation record document may hold (R16). Nothing was written.',
    );
  }
}

const SIGNED =
  'is signed. A signed validation record is never changed or deleted (R15); start a correction instead.';

/** The current dossier read inside a transaction; refuses when it is missing or signed. */
function draftOf(snapshot: { exists(): boolean; data(): StoredData | undefined }, id: string): ValidationDossier {
  if (!snapshot.exists()) throw new Error(`Validation record '${id}' does not exist.`);
  const dossier = documentToDossier(snapshot.data() as StoredData, id);
  if (dossier.status !== 'draft') throw new Error(`Validation record '${id}' ${SIGNED}`);
  return dossier;
}

/** Ids of the documents under `dossierId`/traces. A query: not part of any transaction. */
async function traceIdsUnder(dossierId: string): Promise<string[]> {
  const snapshot = await getDocs(
    query(collection(db, VALIDATION_DOSSIERS_COLLECTION, dossierId, DOSSIER_TRACES_SUBCOLLECTION)),
  );
  return snapshot.docs.map((d) => d.id);
}

interface DraftTarget {
  id: string;
  templateId: string;
  templateName: string;
  version: number;
  correctionNo: number;
  supersedes: string | null;
  /**
   * 'first'      - `${templateId}_v${version}`: create it, or replace it while it is a draft.
   * 'correction' - a new `_c${n}`: it must not exist yet, and `supersedes` must be signed.
   * 'rerun'      - an existing correction draft, rebuilt in place.
   */
  mode: 'first' | 'correction' | 'rerun';
  /**
   * Phase 79D (R37): the reason of a NEW correction (mode 'correction'), already trimmed.
   * Not used by 'first' (always null) or 'rerun' (keeps the stored reason).
   */
  correctionReason?: string;
}

/**
 * Writes `evidence` as the draft `target.id` and its trace documents in one
 * transaction: a replaced draft keeps createdAt, createdBy, deviations and the
 * correction reason, and loses the trace documents that are not rewritten.
 * Phase 79D (R38): a new correction starts with the deviations of the record it
 * corrects, as read inside this transaction.
 */
async function writeDraft(target: DraftTarget, evidence: DossierEvidence, uid: string): Promise<void> {
  for (const trace of evidence.traces) {
    refuseOverSize(target.id, `trace document '${trace.id}'`, evidence.sizes.traces[trace.id]);
  }

  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(dossierRef(target.id));
    const superseded =
      target.mode === 'correction' && target.supersedes !== null ? await transaction.get(dossierRef(target.supersedes)) : null;

    let kept: ValidationDossier | null = null;
    let copiedDeviations: DossierDeviation[] = [];
    if (target.mode === 'correction') {
      if (current.exists()) {
        throw new Error(`Validation record '${target.id}' already exists: another correction was started at the same time. Start it again.`);
      }
      const corrected = superseded?.exists() ? documentToDossier(superseded.data() as StoredData, target.supersedes as string) : null;
      if (!corrected || corrected.status !== 'signed') {
        throw new Error(`Validation record '${target.supersedes}' is not a signed validation record, so it cannot be corrected.`);
      }
      if (corrected.templateId !== target.templateId || corrected.version !== target.version) {
        throw new Error(`Validation record '${target.supersedes}' is not of template '${target.templateId}' v${target.version}.`);
      }
      // R38: the correction starts with the corrected record's deviations, as read in this transaction.
      copiedDeviations = corrected.deviations.map((d) => ({ id: d.id, text: d.text, appliesTo: d.appliesTo ?? null }));
    } else if (current.exists()) {
      kept = draftOf(current, target.id);
      if (
        kept.templateId !== target.templateId ||
        kept.version !== target.version ||
        kept.correctionNo !== target.correctionNo ||
        kept.supersedes !== target.supersedes
      ) {
        throw new Error(`Validation record '${target.id}' changed while it was being rebuilt. Rebuild it again.`);
      }
    } else if (target.mode === 'rerun') {
      throw new Error(`Validation record '${target.id}' does not exist.`);
    }

    const now = new Date();
    const dossier: ValidationDossier = {
      id: target.id,
      templateId: target.templateId,
      templateName: target.templateName,
      version: target.version,
      correctionNo: target.correctionNo,
      supersedes: target.supersedes,
      // R37: a new correction stores its reason; a rebuilt draft keeps the stored one; a first record has none.
      correctionReason:
        target.mode === 'first' ? null : target.mode === 'correction' ? (target.correctionReason ?? null) : (kept?.correctionReason ?? null),
      // 80D (R64, R71): a new correction starts blank (never copied from the corrected record); a
      // replaced draft (Run again, or a rerun of a correction) keeps the stored value; a new first draft has none.
      platformValidationReport: target.mode === 'correction' ? null : (kept?.platformValidationReport ?? null),
      status: 'draft',
      snapshotJson: evidence.snapshotJson,
      cases: evidence.cases,
      deviations: kept ? kept.deviations : copiedDeviations,
      createdAt: kept ? kept.createdAt : now,
      createdBy: kept ? kept.createdBy : uid,
      updatedAt: now,
      updatedBy: uid,
      signature: null,
    };
    refuseOverSize(target.id, 'the validation record document', documentBytes(dossier));

    const staleTraceIds = kept
      ? [...new Set([...(await traceIdsUnder(target.id)), ...kept.cases.flatMap((c) => c.traceDocIds)])]
      : [];
    const rewritten = new Set(evidence.traces.map((trace) => trace.id));

    transaction.set(dossierRef(target.id), {
      ...evidenceFields(dossier),
      // A replaced draft keeps the stored Timestamp itself (the rules compare it).
      createdAt: kept ? (current.data() as StoredData).createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    for (const trace of evidence.traces) {
      transaction.set(traceRef(target.id, trace.id), {
        caseId: trace.caseId,
        directionId: trace.directionId,
        directionLabel: trace.directionLabel,
        traceJson: trace.traceJson,
      });
    }
    for (const traceId of staleTraceIds) {
      if (!rewritten.has(traceId)) transaction.delete(traceRef(target.id, traceId));
    }
  });
}

async function versionEvidence(templateId: string, version: number, cases: ReferenceCase[]) {
  const versionDoc = await recorderTemplateService.getVersion(templateId, version);
  if (!versionDoc) {
    throw new Error(`Template '${templateId}' has no published version ${version}, so there is nothing to validate.`);
  }
  if (versionDoc.templateId !== templateId || versionDoc.version !== version) {
    throw new Error(
      `Template version document '${versionDoc.id}' holds template '${versionDoc.templateId}' v${versionDoc.version}, ` +
        `not '${templateId}' v${version}.`,
    );
  }
  return { templateName: versionDoc.snapshot.name, evidence: buildDossierEvidence(versionDoc, cases) };
}

async function readDossier(id: string): Promise<ValidationDossier> {
  const dossier = await getDossier(id);
  if (!dossier) throw new Error(`Validation record '${id}' does not exist.`);
  return dossier;
}

// -- The service --------------------------------------------------------------------

/**
 * Builds the dossier `${templateId}_v${version}` from that published version
 * (recorderTemplateService.getVersion) and `cases`, and writes it as a draft:
 * created, or replacing the draft already there. Refuses when the version does
 * not exist, when buildDossierEvidence refuses, when a document would be over
 * 900,000 bytes, or when that dossier is signed.
 */
async function saveDraft(templateId: string, version: number, cases: ReferenceCase[], uid: string): Promise<ValidationDossier> {
  const { templateName, evidence } = await versionEvidence(templateId, version, cases);
  const id = `${templateId}_v${version}`;
  await writeDraft({ id, templateId, templateName, version, correctionNo: 1, supersedes: null, mode: 'first' }, evidence, uid);
  return readDossier(id);
}

/**
 * Starts the correction of a SIGNED dossier: a new draft
 * `${templateId}_v${version}_c${n}`, n = 1 + the highest correctionNo among
 * the dossiers of that template and version, with supersedes = the signed
 * dossier. Built from the published version as saveDraft builds.
 *
 * Phase 79D (owner rulings R36-R38). Refuses, writing nothing, in this order:
 * a draft; a missing or blank `reason` (R37); an open correction draft of the
 * same template version (R36); a signed record that is not the newest signed
 * record of its version (R36), so the history is one line
 * `_v2` -> `_v2_c2` -> `_v2_c3`. The reason is stored trimmed; the new draft
 * starts with the corrected record's deviations (R38, copied in writeDraft).
 * `reason` is optional in the type only so the call keeps its shape; without
 * it the call is refused.
 */
async function startCorrection(
  signedDossierId: string,
  cases: ReferenceCase[],
  uid: string,
  reason?: string,
): Promise<ValidationDossier> {
  const corrected = await readDossier(signedDossierId);
  if (corrected.status !== 'signed') {
    throw new Error(`Validation record '${signedDossierId}' is a draft. Only a signed validation record is corrected; change the draft itself.`);
  }
  const correctionReason = typeof reason === 'string' ? reason.trim() : '';
  if (correctionReason === '') {
    throw new Error(
      `Validation record '${signedDossierId}' cannot be corrected without a reason: a correction needs a written reason ` +
        'why the signed validation record is corrected (R37). Nothing was written.',
    );
  }
  const { templateId, version } = corrected;
  // R36 is checked on a query, outside the transaction (a transaction cannot query), as the
  // correction number always was. Two admins starting at the same moment compute the same
  // `_c${n}`; writeDraft's "already exists" refusal, inside its transaction, stops the second.
  const sameVersion = (await listDossiers(templateId)).filter((d) => d.version === version);
  const openDraft = sameVersion.find((d) => d.correctionNo >= 2 && d.status === 'draft');
  if (openDraft) {
    throw new Error(
      `Validation record '${signedDossierId}' cannot be corrected: the correction draft '${openDraft.id}' of ` +
        `template '${templateId}' v${version} is open. Continue that draft or delete it first; only one correction ` +
        'draft of a version is open at a time (R36). Nothing was written.',
    );
  }
  const newestSigned = sameVersion
    .filter((d) => d.status === 'signed')
    .reduce<ValidationDossier | null>((top, d) => (!top || d.correctionNo > top.correctionNo ? d : top), null);
  if (newestSigned && newestSigned.id !== signedDossierId) {
    throw new Error(
      `Validation record '${signedDossierId}' cannot be corrected: it is not the newest signed validation record of ` +
        `template '${templateId}' v${version}. Only '${newestSigned.id}' may be corrected (R36). Nothing was written.`,
    );
  }
  const { templateName, evidence } = await versionEvidence(templateId, version, cases);
  const correctionNo = 1 + Math.max(corrected.correctionNo, ...sameVersion.map((d) => d.correctionNo));
  const id = `${templateId}_v${version}_c${correctionNo}`;
  await writeDraft(
    { id, templateId, templateName, version, correctionNo, supersedes: signedDossierId, mode: 'correction', correctionReason },
    evidence,
    uid,
  );
  return readDossier(id);
}

/**
 * Rebuilds a correction draft (`_c${n}`) in place from its version and
 * `cases`, as saveDraft does for `_v${version}`; correctionNo, supersedes,
 * createdAt, createdBy, deviations and the correction reason (79D) are kept. Refuses a dossier that is not
 * a correction (rebuild that with saveDraft) or is signed.
 */
async function saveCorrectionDraft(dossierId: string, cases: ReferenceCase[], uid: string): Promise<ValidationDossier> {
  const current = await readDossier(dossierId);
  if (current.status !== 'draft') throw new Error(`Validation record '${dossierId}' ${SIGNED}`);
  if (current.correctionNo < 2) {
    throw new Error(`Validation record '${dossierId}' is not a correction. Rebuild it with saveDraft.`);
  }
  const { templateId, version, correctionNo, supersedes } = current;
  const { templateName, evidence } = await versionEvidence(templateId, version, cases);
  await writeDraft({ id: dossierId, templateId, templateName, version, correctionNo, supersedes, mode: 'rerun' }, evidence, uid);
  return readDossier(dossierId);
}

const quotedIds = (ids: string[]): string => ids.map((id) => `'${id}'`).join(', ');

/**
 * Phase 79C: the deviations as they are stored - `appliesTo` trimmed, an empty
 * one null (the whole dossier). Refuses a deviation with no text (QMS procedure
 * §5 step 5: a deviation records the reason a difference is acceptable) and two
 * deviations with the same id.
 */
function checkedDeviations(dossierId: string, deviations: DossierDeviation[]): DossierDeviation[] {
  const blank = deviations.filter((d) => typeof d.text !== 'string' || d.text.trim() === '').map((d) => d.id);
  if (blank.length > 0) {
    throw new Error(
      `Validation record '${dossierId}': a deviation must say what differs and why that is acceptable; these have no text: ` +
        `${quotedIds(blank)}. Nothing was written.`,
    );
  }
  const seen = new Set<string>();
  const shared = new Set<string>();
  for (const d of deviations) {
    if (seen.has(d.id)) shared.add(d.id);
    seen.add(d.id);
  }
  if (shared.size > 0) {
    throw new Error(
      `Validation record '${dossierId}': each deviation needs its own id; more than one has the id ${quotedIds([...shared])}. ` +
        'Nothing was written.',
    );
  }
  return deviations.map((d) => {
    const appliesTo = (d.appliesTo ?? '').trim();
    return { id: d.id, text: d.text, appliesTo: appliesTo === '' ? null : appliesTo };
  });
}

/**
 * Replaces the deviations of a draft. Phase 79C: refuses, writing nothing, a
 * deviation with no text and two deviations with the same id; stores
 * `appliesTo` trimmed, an empty one as null.
 */
async function setDeviations(dossierId: string, deviations: DossierDeviation[], uid: string): Promise<ValidationDossier> {
  const stored = checkedDeviations(dossierId, deviations);
  await runTransaction(db, async (transaction) => {
    const current = draftOf(await transaction.get(dossierRef(dossierId)), dossierId);
    refuseOverSize(
      dossierId,
      'the validation record document',
      documentBytes({ ...current, deviations: stored, updatedAt: new Date(), updatedBy: uid }),
    );
    transaction.update(dossierRef(dossierId), {
      deviations: deviationsToDocument(stored),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
  return readDossier(dossierId);
}

/**
 * Phase 79D (R37): changes the reason of a correction draft, stored trimmed.
 * Refuses, writing nothing, a blank reason, a missing or signed record (signing
 * freezes the reason with the rest), and a record that is not a correction
 * (correctionNo 1 has no reason).
 */
async function setCorrectionReason(dossierId: string, reason: string, uid: string): Promise<ValidationDossier> {
  const correctionReason = typeof reason === 'string' ? reason.trim() : '';
  if (correctionReason === '') {
    throw new Error(
      `Validation record '${dossierId}': a correction needs a written reason why the signed validation record is ` +
        'corrected (R37); the reason given is blank. Nothing was written.',
    );
  }
  await runTransaction(db, async (transaction) => {
    const current = draftOf(await transaction.get(dossierRef(dossierId)), dossierId);
    if (current.correctionNo < 2) {
      throw new Error(
        `Validation record '${dossierId}' is not a correction, so it has no reason for correction (R37). Nothing was written.`,
      );
    }
    refuseOverSize(
      dossierId,
      'the validation record document',
      documentBytes({ ...current, correctionReason, updatedAt: new Date(), updatedBy: uid }),
    );
    transaction.update(dossierRef(dossierId), {
      correctionReason,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
  return readDossier(dossierId);
}

/** Phase 80D (R64): the most characters a stored Platform Validation Report may hold (trimmed). */
export const MAX_PLATFORM_VALIDATION_REPORT_LENGTH = 300;

/**
 * Phase 80D (R64, R69, R70): sets the Platform Validation Report the draft relies on (ADR-018 D1),
 * stored trimmed. Free text: its form is not checked (R70). Refuses, writing nothing, a blank text,
 * one over 300 characters (JavaScript string length, after trimming), a missing or signed record
 * (signing freezes it with the rest), and a document over the size limit (R16). Any correctionNo.
 */
async function setPlatformValidationReport(dossierId: string, text: string, uid: string): Promise<ValidationDossier> {
  const platformValidationReport = typeof text === 'string' ? text.trim() : '';
  if (platformValidationReport === '') {
    throw new Error(
      `Validation record '${dossierId}': the Platform Validation Report cannot be blank (R64); give the file name of the ` +
        'Platform Validation Report this record relies on. Nothing was written.',
    );
  }
  if (platformValidationReport.length > MAX_PLATFORM_VALIDATION_REPORT_LENGTH) {
    throw new Error(
      `Validation record '${dossierId}': the Platform Validation Report is ${platformValidationReport.length} characters, ` +
        `over the ${MAX_PLATFORM_VALIDATION_REPORT_LENGTH} it may hold (R64). Nothing was written.`,
    );
  }
  await runTransaction(db, async (transaction) => {
    const current = draftOf(await transaction.get(dossierRef(dossierId)), dossierId);
    refuseOverSize(
      dossierId,
      'the validation record document',
      documentBytes({ ...current, platformValidationReport, updatedAt: new Date(), updatedBy: uid }),
    );
    transaction.update(dossierRef(dossierId), {
      platformValidationReport,
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
  return readDossier(dossierId);
}

/**
 * Signs a draft: status 'signed' and signature = { ...signature, signedByUid: uid }.
 * Touches no trace document. Every refusal writes nothing. Refuses, on the
 * stored draft read inside the transaction (Phase 79C):
 *   - when `viewedUpdatedAt` is given and the draft was written since (rebuilt,
 *     or its deviations changed): the signer would sign what they did not see.
 *     The screen passes the updatedAt of the dossier it shows; the parameter is
 *     optional for callers that show nothing (the 79A tests);
 *   - R64 (Phase 80D): a record whose Platform Validation Report is null or blank;
 *   - R22: a case that did not pass, named by no deviation's `appliesTo`;
 *   - R23: a legacy-workbook case stored without the R6 statement;
 *   - when the signed document would be over 900,000 bytes (an uploaded
 *     signature image can be).
 */
async function signDossier(
  dossierId: string,
  signature: DigitalSignature,
  uid: string,
  viewedUpdatedAt?: Date,
): Promise<ValidationDossier> {
  const signed: DossierSignature = { ...signature, signedByUid: uid };
  await runTransaction(db, async (transaction) => {
    const current = draftOf(await transaction.get(dossierRef(dossierId)), dossierId);
    if (viewedUpdatedAt !== undefined && current.updatedAt.getTime() !== viewedUpdatedAt.getTime()) {
      throw new Error(
        `Validation record '${dossierId}' changed since you opened it (you opened the version of ` +
          `${viewedUpdatedAt.toISOString()}; it was updated at ${current.updatedAt.toISOString()}). ` +
          'Reload the page and check it again before signing. Nothing was written.',
      );
    }
    // Phase 80D (R64): a record names the Platform Validation Report it relies on before it is signed.
    if ((current.platformValidationReport ?? '').trim() === '') {
      throw new Error(
        `Validation record '${dossierId}' cannot be signed: the Platform Validation Report it relies on is not filled in ` +
          '(R64). Fill in the Platform Validation Report and save it, then sign. Nothing was written.',
      );
    }
    const unexplained = failedCasesWithoutDeviation(current.cases, current.deviations);
    if (unexplained.length > 0) {
      throw new Error(
        `Validation record '${dossierId}' cannot be signed: these cases did not pass and no deviation names them in ` +
          `'Applies to': ${quotedIds(unexplained)}. Record why each difference is acceptable as a deviation ` +
          'first (R22). Nothing was written.',
      );
    }
    const unstated = legacyCasesWithoutStatement(current.cases);
    if (unstated.length > 0) {
      throw new Error(
        `Validation record '${dossierId}' cannot be signed: these legacy-workbook cases were stored without the R6 ` +
          `statement: ${quotedIds(unstated)}. Run the reference cases again before signing (R23). Nothing was written.`,
      );
    }
    refuseOverSize(
      dossierId,
      'the signed validation record document',
      documentBytes({ ...current, status: 'signed', signature: signed, updatedAt: new Date(), updatedBy: uid }),
    );
    transaction.update(dossierRef(dossierId), {
      status: 'signed',
      signature: signatureToDocument(signed),
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
  return readDossier(dossierId);
}

/** Deletes a draft and every trace document under it (the ones it lists and any other found there). */
async function deleteDraft(dossierId: string): Promise<void> {
  await runTransaction(db, async (transaction) => {
    const current = draftOf(await transaction.get(dossierRef(dossierId)), dossierId);
    const traceIds = new Set([...(await traceIdsUnder(dossierId)), ...current.cases.flatMap((c) => c.traceDocIds)]);
    for (const traceId of traceIds) transaction.delete(traceRef(dossierId, traceId));
    transaction.delete(dossierRef(dossierId));
  });
}

async function getDossier(id: string): Promise<ValidationDossier | null> {
  const snapshot = await getDoc(dossierRef(id));
  return snapshot.exists() ? documentToDossier(snapshot.data() as StoredData, id) : null;
}

/** Every dossier of a template, by version, then correctionNo. */
async function listDossiers(templateId: string): Promise<ValidationDossier[]> {
  const snapshot = await getDocs(query(collection(db, VALIDATION_DOSSIERS_COLLECTION), where('templateId', '==', templateId)));
  return snapshot.docs
    .map((d) => documentToDossier(d.data() as StoredData, d.id))
    .sort((a, b) => a.version - b.version || a.correctionNo - b.correctionNo);
}

/** The trace documents of a dossier, in the order its cases list them (any other after them, by id). */
async function getDossierTraces(id: string): Promise<DossierDirectionTrace[]> {
  const [dossier, snapshot] = await Promise.all([
    getDossier(id),
    getDocs(query(collection(db, VALIDATION_DOSSIERS_COLLECTION, id, DOSSIER_TRACES_SUBCOLLECTION))),
  ]);
  const order = dossier ? dossier.cases.flatMap((c) => c.traceDocIds) : [];
  const rank = (traceId: string) => (order.includes(traceId) ? order.indexOf(traceId) : order.length);
  return snapshot.docs
    .map((d) => documentToTrace(d.data() as StoredData, d.id))
    .sort((a, b) => rank(a.id) - rank(b.id) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

export const validationDossierService = {
  saveDraft,
  startCorrection,
  saveCorrectionDraft,
  setDeviations,
  setCorrectionReason,
  setPlatformValidationReport,
  signDossier,
  deleteDraft,
  getDossier,
  listDossiers,
  getDossierTraces,
};
