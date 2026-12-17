/**
 * cpCodeModel.ts
 *
 * Phase 80J2 (owner rulings V111, V116, V117): the pure model of the CP code
 * and issue (e.g. "SCS-CP-01 Issue 3") the approver types in the CP
 * confirmation section. It is saved by templateVerificationService.setCpCode
 * while the record is a draft or prepared, approve needs it, and it is frozen
 * at approval.
 *
 * cpCodeBlockers mirrors setCpCode's checks (status, blank, length) so that an
 * empty list means they pass, and adds one of its own: a code equal to the one
 * already saved is not sent again.
 *
 * Pure: no Firebase, no React, no clock.
 */

import type { TemplateVerificationStatus } from '../../types/templateVerification';
import { CP_TEXT_MAX_LENGTH } from './cpConfirmationModel';

/** Every sentence and label of the CP code box. */
export const CP_CODE_TEXT = {
  label: 'CP code and issue',
  hint: 'For example: LAB-CP-01 Issue 3',
  line: (code: string | null): string => `CP code and issue: ${code ?? 'not saved yet'}`,
  blank: 'Type the CP code and issue.',
  tooLong: (n: number): string => `The CP code is ${n} characters, over the ${CP_TEXT_MAX_LENGTH} allowed.`,
  unchanged: 'This CP code is already saved.',
  closed: 'The CP code can be changed only while the record is a draft or prepared.',
  saved: 'CP code saved.',
} as const;

/** Every reason "Save CP code" is disabled, in this order: closed, blank, too long, unchanged. */
export function cpCodeBlockers(text: string, saved: string | null, status: TemplateVerificationStatus): string[] {
  const reasons: string[] = [];
  if (status !== 'draft' && status !== 'prepared') reasons.push(CP_CODE_TEXT.closed);
  const trimmed = text.trim();
  if (trimmed === '') reasons.push(CP_CODE_TEXT.blank);
  if (trimmed.length > CP_TEXT_MAX_LENGTH) reasons.push(CP_CODE_TEXT.tooLong(trimmed.length));
  if (trimmed !== '' && trimmed === saved) reasons.push(CP_CODE_TEXT.unchanged);
  return reasons;
}
