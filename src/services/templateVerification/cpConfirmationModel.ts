/**
 * cpConfirmationModel.ts
 *
 * Phase 80I3 Task 1 (owner rulings V6, V20, V41, V51, V52, V89, V90): the pure
 * model of the approver's formula confirmation against the lab's Calibration
 * Procedure (CP).
 *
 *   - V6: the approver confirms formula by formula that each formula of the
 *     template's calculation inventory is correct per the CP.
 *   - V20: the template decimals of each formula are confirmed in the same
 *     step, so every row carries its numberFormat (decimalsText).
 *   - V41: every confirmation names a CP clause (1-300 characters).
 *   - V51: a custom function needs a description of what it does; a column or
 *     a summary has none (null).
 *   - V52 (blind): confirmationView reads ONLY the inventory and the
 *     confirmations it is given. It takes no record, plan, entry or app value,
 *     so nothing the app calculated can reach the screen through it.
 *   - V89: a formula may be confirmed while the record is a draft or prepared.
 *   - V90: the CP clause box is pre-filled with the clause of the record's most
 *     recent confirmation (prefillClause); each formula is confirmed by its own
 *     press.
 *
 * confirmBlockers mirrors confirmFormula's checks
 * (templateVerificationService.ts:1207-1254) so that an empty list means they
 * pass; toConfirmationInput builds exactly what confirmFormula accepts
 * (description only for a function, reason only from an item's second
 * confirmation, a blank note as null).
 *
 * Pure: types only from other modules; no Firebase, no React, no clock.
 */

import type { NumberFormat } from '../../types';
import type { CpConfirmation, TemplateVerificationStatus } from '../../types/templateVerification';
import type { FormulaConfirmationInput } from '../templateVerificationService';
import type { CalculationInventory, InventoryItemKind } from './calculationInventory';

export const APPROVE_PERMISSION = 'templateVerification.approve';

/**
 * The most characters (after trimming) of a CP clause, a description, a note
 * and a reason: equal to MAX_VERIFICATION_TEXT_LENGTH
 * (templateVerificationService.ts:139). Kept here so the screen does not read
 * a constant from the service module.
 */
export const CP_TEXT_MAX_LENGTH = 300;

const tooLong = (what: string, length: number): string =>
  `The ${what} is ${length} characters, over the ${CP_TEXT_MAX_LENGTH} allowed.`;

/** The sentences confirmBlockers writes. */
export const CP_CONFIRMATION_TEXT = {
  noPermission: `You do not hold the permission '${APPROVE_PERMISSION}'.`,
  notOpen: 'Formulas can be confirmed only while the record is a draft or prepared.',
  conformsNotChosen: 'Choose whether the formula conforms to the CP.',
  clauseBlank: 'Type the CP clause the formula was checked against.',
  clauseTooLong: (length: number): string => tooLong('CP clause', length),
  descriptionBlank: 'Type what the function does (its description).',
  descriptionTooLong: (length: number): string => tooLong('description', length),
  noteTooLong: (length: number): string => tooLong('note', length),
  reasonBlank: 'Type why this confirmation replaces the earlier one.',
  reasonTooLong: (length: number): string => tooLong('reason', length),
} as const;

/** One formula of the inventory with its confirmations. */
export interface CpRow {
  key: string;
  kind: InventoryItemKind;
  label: string;
  /** The inventory's readable form (for a function: its body). */
  readable: string;
  /** Function only; [] otherwise. */
  params: string[];
  numberFormat: NumberFormat | null;
  /** The item's confirmation with the highest n, or null. */
  latest: CpConfirmation | null;
  /** The item's other confirmations, n ascending. */
  history: CpConfirmation[];
}

export interface CpConfirmationView {
  rows: CpRow[];
  totals: { items: number; confirmed: number; notConforming: number };
  /** itemKeys of confirmations that match no inventory item, sorted, without duplicates. */
  unknownKeys: string[];
}

/** The rows, in inventory order, with each item's latest confirmation and the earlier ones. */
export function confirmationView(inventory: CalculationInventory, confirmations: CpConfirmation[]): CpConfirmationView {
  const byKey = new Map<string, CpConfirmation[]>();
  for (const confirmation of confirmations) {
    const list = byKey.get(confirmation.itemKey) ?? [];
    list.push(confirmation);
    byKey.set(confirmation.itemKey, list);
  }
  const items = [...inventory.items].sort((a, b) => a.order - b.order);
  const known = new Set(items.map((item) => item.key));
  const rows: CpRow[] = items.map((item) => {
    const ofItem = [...(byKey.get(item.key) ?? [])].sort((a, b) => a.n - b.n);
    const latest = ofItem.length > 0 ? ofItem[ofItem.length - 1] : null;
    return {
      key: item.key,
      kind: item.kind,
      label: item.label,
      readable: item.readable,
      params: [...item.params],
      numberFormat: item.numberFormat ? { ...item.numberFormat } : null,
      latest,
      history: ofItem.slice(0, -1),
    };
  });
  const unknownKeys = [...new Set(confirmations.map((c) => c.itemKey).filter((key) => !known.has(key)))].sort();
  return {
    rows,
    totals: {
      items: inventory.items.length,
      confirmed: rows.filter((row) => row.latest !== null).length,
      notConforming: rows.filter((row) => row.latest !== null && row.latest.conforms === false).length,
    },
    unknownKeys,
  };
}

/** The template decimals of a formula, in words (V20). */
export function decimalsText(numberFormat: NumberFormat | null): string {
  if (numberFormat === null) return 'None set on the template';
  const notation = numberFormat.notation === 'scientific' ? 'Scientific' : 'Fixed';
  const d = numberFormat.decimals;
  return `${notation}, ${d} decimal${d === 1 ? '' : 's'}`;
}

/** V90: the CP clause of the most recent confirmation (on equal times the later one in the array); "" when none. */
export function prefillClause(confirmations: CpConfirmation[]): string {
  let newest: CpConfirmation | null = null;
  for (const confirmation of confirmations) {
    if (newest === null || confirmation.confirmedAt.getTime() >= newest.confirmedAt.getTime()) newest = confirmation;
  }
  return newest === null ? '' : newest.cpClause;
}

/** What the approver has typed and chosen for one formula. */
export interface CpForm {
  conforms: boolean | null;
  cpClause: string;
  description: string;
  note: string;
  reason: string;
}

/** Every reason the press of Confirm formula is refused, in a fixed order; [] = confirmFormula's checks pass. */
export function confirmBlockers(row: CpRow, form: CpForm, canApprove: boolean, status: TemplateVerificationStatus): string[] {
  const reasons: string[] = [];
  if (!canApprove) reasons.push(CP_CONFIRMATION_TEXT.noPermission);
  if (status !== 'draft' && status !== 'prepared') reasons.push(CP_CONFIRMATION_TEXT.notOpen);
  if (form.conforms === null) reasons.push(CP_CONFIRMATION_TEXT.conformsNotChosen);
  const clause = form.cpClause.trim().length;
  if (clause === 0) reasons.push(CP_CONFIRMATION_TEXT.clauseBlank);
  else if (clause > CP_TEXT_MAX_LENGTH) reasons.push(CP_CONFIRMATION_TEXT.clauseTooLong(clause));
  if (row.kind === 'function') {
    const description = form.description.trim().length;
    if (description === 0) reasons.push(CP_CONFIRMATION_TEXT.descriptionBlank);
    else if (description > CP_TEXT_MAX_LENGTH) reasons.push(CP_CONFIRMATION_TEXT.descriptionTooLong(description));
  }
  const note = form.note.trim().length;
  if (note > CP_TEXT_MAX_LENGTH) reasons.push(CP_CONFIRMATION_TEXT.noteTooLong(note));
  if (row.latest !== null) {
    const reason = form.reason.trim().length;
    if (reason === 0) reasons.push(CP_CONFIRMATION_TEXT.reasonBlank);
    else if (reason > CP_TEXT_MAX_LENGTH) reasons.push(CP_CONFIRMATION_TEXT.reasonTooLong(reason));
  }
  return reasons;
}

/** What confirmFormula is given for the form; throws when confirmBlockers (with permission, on a draft) refuses. */
export function toConfirmationInput(row: CpRow, form: CpForm): FormulaConfirmationInput {
  const blockers = confirmBlockers(row, form, true, 'draft');
  if (blockers.length > 0 || form.conforms === null) {
    throw new Error(`The confirmation of formula '${row.key}' cannot be sent: ${blockers.join(' ')}`);
  }
  const note = form.note.trim();
  return {
    conforms: form.conforms,
    cpClause: form.cpClause.trim(),
    description: row.kind === 'function' ? form.description.trim() : null,
    note: note === '' ? null : note,
    reason: row.latest === null ? null : form.reason.trim(),
  };
}
