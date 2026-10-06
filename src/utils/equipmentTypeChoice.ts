/**
 * Public service-request form (Phase 47B): the equipment type is picked from
 * the lab's list, or typed after choosing "Other (type it)". The form stores
 * only the name (`eq.name`); these helpers derive the control's state from it.
 * No Firebase, no React.
 */

/** The select's value for "Other (type it)". Never stored in `eq.name`. */
export const OTHER = '__other__';

export interface TypeChoice {
  /** The select's value: '' (nothing chosen), a listed name, or OTHER. */
  selected: string;
  /** The "Other" text box; '' unless `selected` is OTHER. */
  otherText: string;
}

/**
 * The control's state for a stored name. A name that is not in the list —
 * e.g. from "Add to request" or a request typed before the list loaded —
 * shows as Other with the name in the text box. Matching ignores surrounding
 * spaces.
 */
export function typeChoice(name: string, names: readonly string[]): TypeChoice {
  const trimmed = (name ?? '').trim();
  if (trimmed === '') return { selected: '', otherText: '' };
  if (names.includes(trimmed)) return { selected: trimmed, otherText: '' };
  return { selected: OTHER, otherText: name };
}
