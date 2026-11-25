/**
 * preparerModel.ts
 *
 * Phase 80I2B Tasks 1c and 2a (owner rulings V78, V80, V81): the pure model of
 * the preparer's signature on a template verification draft.
 *
 *   - `preparedSignatureRoom`: the largest signatureData (characters of a data
 *     URL) the record can take, measured exactly as signPrepared measures it
 *     (templateVerificationService.ts, refuseOverSize of { ...record, status
 *     'prepared', preparedSignature, updatedAt, updatedBy }); the reasoning of
 *     signatureDataRoom (validationDossierBuild.ts).
 *   - `signBlockers`: why Sign as preparer is disabled, one sentence per
 *     reason, mirroring signPrepared's checks so that an empty list means they
 *     pass.
 *
 * BLIND (V52): the plan is read ONLY for each step's stepNo and whether it is a
 * number step (isNumericStep); no app value, read or aggregate is returned.
 *
 * Pure: no Firebase, no React, no clock, no Math.random.
 */

import { documentBytes, MAX_DOSSIER_DOCUMENT_BYTES } from '../validationDossierBuild';
import { isNumericStep } from './verificationEvidence';
import { latestEntries } from './verificationRecord';
import type { SamplePlan } from './samplePlan';
import type { HandEntry, TemplateVerification, VerificationSignature } from '../../types/templateVerification';

export const PREPARE_PERMISSION = 'templateVerification.prepare';

/**
 * The most characters (after trimming) of the calculator used and the Platform
 * Validation Report: the service's MAX_VERIFICATION_TEXT_LENGTH (the same 300,
 * asserted by phase80i2bPreparerSection.test.tsx). Kept here so the screen does
 * not read a constant from the service module.
 */
export const PREPARER_TEXT_MAX_LENGTH = 300;

/** The sentences signBlockers writes (docs/PHASE_80I2B_RESULT.md section 6). */
export const PREPARER_TEXT = {
  notSignedIn: 'You are not signed in.',
  noPermission: `You do not hold the permission '${PREPARE_PERMISSION}'.`,
  notSignable: 'Only a draft whose sample is confirmed can be signed by the preparer.',
  /** TemplateValidationPage.tsx:86 POSITION_BLANK (V81), the same words. */
  positionBlank: 'Your Position is blank in User Management. Ask an admin to fill it in, then sign.',
  entriesNotLoaded: 'The hand values are not loaded yet.',
  calculatorNotFilled: 'The calculator used is not filled in. Fill it in and save it, then sign.',
  /** TemplateValidationPage.tsx:89 PLATFORM_REPORT_NOT_FILLED, the same words. */
  platformReportNotFilled: 'The Platform Validation Report is not filled in. Fill it in and save it, then sign.',
  correctionWithoutReason: 'This is a correction without a reason.',
  tooLarge: 'This verification record is too large to hold any signature.',
  busy: 'Wait for the current work to finish.',
} as const;

export const missingStepsText = (count: number, next: number): string =>
  `${count} step(s) have no hand value yet; the next is step ${next}.`;
export const withoutPhotoText = (stepNos: readonly number[]): string =>
  `These number steps have no calculator photo: ${stepNos.join(', ')}.`;
export const unsavedText = (what: string): string => `Save or discard the change to ${what} first.`;

/** The names of the two texts, as unsavedTexts gives them. */
export const CALCULATOR_TEXT_NAME = 'the calculator used';
export const PLATFORM_REPORT_TEXT_NAME = 'the Platform Validation Report';

/** The signature without its drawing, as the modal gives it (name, date, Position). */
export type PreparedSignatureParts = Omit<VerificationSignature, 'signatureData' | 'signedByUid'>;

// signPrepared measures with updatedAt = now. Any Date of the years 0-9999 is the same 24 characters of JSON,
// so a fixed one measures the same (as signatureDataRoom does).
const MEASURED_UPDATED_AT = new Date('2026-01-01T00:00:00.000Z');

/**
 * The largest signatureData length, in characters, whose prepared record stays
 * at or under MAX_DOSSIER_DOCUMENT_BYTES: the record measured with
 * documentBytes as signPrepared measures it, with the signature as
 * checkedSignature stores it (signatureData '', signerName, signedDate, the
 * Position when given, signedByUid uid). A data URL is ASCII and JSON escapes
 * none of it, so one character is one byte. 0 when even an empty drawing does
 * not fit.
 */
export function preparedSignatureRoom(record: TemplateVerification, uid: string, signature: PreparedSignatureParts): number {
  const { signerName, signedDate, signerPosition } = signature;
  const signed: VerificationSignature = {
    signatureData: '',
    signerName,
    signedDate,
    ...(signerPosition !== undefined ? { signerPosition } : {}),
    signedByUid: uid,
  };
  const bytes = documentBytes({
    ...record,
    status: 'prepared',
    preparedSignature: signed,
    updatedAt: MEASURED_UPDATED_AT,
    updatedBy: uid,
  });
  return Math.max(0, MAX_DOSSIER_DOCUMENT_BYTES - bytes);
}

const blank = (text: string | null): boolean => text === null || text.trim() === '';

/** The plan's steps as signBlockers may see them: the step number and whether it is a number step. */
function stepsOf(planJson: string): Array<{ stepNo: number; numeric: boolean }> {
  const plan = JSON.parse(planJson) as SamplePlan;
  return plan.steps.map((step) => ({ stepNo: step.stepNo, numeric: isNumericStep(step) })).sort((a, b) => a.stepNo - b.stepNo);
}

export interface SignBlockerArgs {
  record: TemplateVerification;
  /** The record's hand values; null while they are not loaded. */
  entries: HandEntry[] | null;
  uid: string;
  canPrepare: boolean;
  signerPosition: string;
  /** The texts with an unsaved change: CALCULATOR_TEXT_NAME and / or PLATFORM_REPORT_TEXT_NAME. */
  unsavedTexts: string[];
  /** preparedSignatureRoom for the signer. */
  room: number;
  busy: boolean;
}

/** Why the preparer cannot sign now, one sentence per reason; empty when signPrepared's checks pass. */
export function signBlockers(args: SignBlockerArgs): string[] {
  const { record, entries, uid, canPrepare, signerPosition, unsavedTexts, room, busy } = args;
  const reasons: string[] = [];
  if (!uid) reasons.push(PREPARER_TEXT.notSignedIn);
  if (!canPrepare) reasons.push(PREPARER_TEXT.noPermission);
  const signable = record.status === 'draft' && record.planJson !== null && record.sampleConfirmedAt !== null;
  if (!signable) reasons.push(PREPARER_TEXT.notSignable);
  if (signerPosition.trim() === '') reasons.push(PREPARER_TEXT.positionBlank);
  if (entries === null) {
    reasons.push(PREPARER_TEXT.entriesNotLoaded);
  } else if (signable && record.planJson !== null) {
    const steps = stepsOf(record.planJson);
    const latest = latestEntries(entries);
    const missing = steps.filter((step) => !latest.has(step.stepNo)).map((step) => step.stepNo);
    if (missing.length > 0) reasons.push(missingStepsText(missing.length, missing[0]));
    const withoutPhoto = steps
      .filter((step) => step.numeric && latest.has(step.stepNo) && latest.get(step.stepNo)!.evidence === null)
      .map((step) => step.stepNo);
    if (withoutPhoto.length > 0) reasons.push(withoutPhotoText(withoutPhoto));
  }
  if (blank(record.calculatorUsed)) reasons.push(PREPARER_TEXT.calculatorNotFilled);
  if (blank(record.platformValidationReport)) reasons.push(PREPARER_TEXT.platformReportNotFilled);
  for (const what of unsavedTexts) reasons.push(unsavedText(what));
  if (record.correctionNo >= 2 && blank(record.correctionReason)) reasons.push(PREPARER_TEXT.correctionWithoutReason);
  if (uid && room === 0) reasons.push(PREPARER_TEXT.tooLarge);
  if (busy) reasons.push(PREPARER_TEXT.busy);
  return reasons;
}
