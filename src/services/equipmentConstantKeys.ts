/**
 * equipmentConstantKeys.ts
 *
 * Key semantics for equipment constants (k1, k2, k3, …), kept dependency-free
 * so both the Firestore service and the register export can share ONE rule.
 *
 * The numbered shape follows ADR-021 D1 exactly: `k` followed by a positive
 * integer counting from 1 with no leading zero. `k0` and `k01` are therefore
 * NOT numbered keys — admitting `k01` would collide with `k1` and silently
 * move a value from one formula name to another.
 *
 * Anything that is not a numbered key is still a key. It is never discarded
 * here: a caller that drops what it cannot classify is exactly how a constant
 * disappears from an export without anyone noticing.
 */

/** `k` + positive integer, no leading zero (ADR-021 D1). */
const NUMBERED_KEY = /^k([1-9]\d*)$/i;

/** Column label used for a constant whose stored key is blank. */
export const BLANK_KEY_LABEL = '(no key)';

/**
 * Canonical form of a stored key: trimmed, and lowercased when it is a
 * numbered key so `K4` and `k4` are one constant rather than two columns.
 * A blank key becomes {@link BLANK_KEY_LABEL} rather than vanishing.
 */
export function canonicalConstantKey(raw: string): string {
  const key = (raw ?? '').trim();
  if (!key) return BLANK_KEY_LABEL;
  const m = key.match(NUMBERED_KEY);
  return m ? `k${m[1]}` : key;
}

/** The number in a numbered key, or null for any other key shape. */
export function constantKeyNumber(raw: string): number | null {
  const m = (raw ?? '').trim().match(NUMBERED_KEY);
  return m ? parseInt(m[1], 10) : null;
}

/**
 * Numbered keys first in numeric order (k2 before k10), then every other key
 * alphabetically. Stable and total, so it can order columns and list rows
 * alike.
 */
export function compareConstantKeys(a: string, b: string): number {
  const na = constantKeyNumber(a);
  const nb = constantKeyNumber(b);
  if (na !== null && nb !== null) return na - nb;
  if (na !== null) return -1;
  if (nb !== null) return 1;
  return canonicalConstantKey(a).localeCompare(canonicalConstantKey(b));
}

/**
 * The ordered set of canonical keys present in `keys`.
 *
 * Every distinct key that goes in comes out — there is no pattern a key must
 * match to survive. That is the property the register export depends on: a
 * constant the laboratory adds later gets a column by construction.
 */
export function orderConstantKeys(keys: Iterable<string>): string[] {
  const unique = new Set<string>();
  for (const k of keys) unique.add(canonicalConstantKey(k));
  return Array.from(unique).sort(compareConstantKeys);
}
