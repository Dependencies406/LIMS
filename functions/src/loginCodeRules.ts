/**
 * The rules for signing in with a code sent by email (Phase 75).
 *
 * Pure functions: this file imports only node 'crypto', never Firebase, so the
 * rules can be tested from src/ (functions/ has no test setup of its own; see
 * src/services/__tests__/phase75LoginCodeRules.test.ts). The Cloud Functions
 * that apply them are in ./loginCode.
 */

import { createHash, randomBytes, randomInt, timingSafeEqual } from 'crypto';

/** A code is valid for 10 minutes. */
export const CODE_TTL_MS = 10 * 60 * 1000;
/** The 5th wrong try kills the code. */
export const MAX_WRONG_TRIES = 5;
/** At most one new code every 60 s, per email. */
export const RESEND_WAIT_MS = 60 * 1000;
/** At most 5 codes per email in any rolling hour. */
export const MAX_CODES_PER_HOUR = 5;

const ONE_HOUR_MS = 60 * 60 * 1000;

function cleanEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

/** Trimmed, lower-case email; null unless it has exactly one '@' with text on both sides. */
export function normalizeEmail(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const email = cleanEmail(raw);
  const at = email.indexOf('@');
  if (at <= 0 || at === email.length - 1 || at !== email.lastIndexOf('@')) return null;
  return email;
}

/** The Firestore doc id for an email, so the address itself is not stored or logged. */
export function emailKey(email: string): string {
  return createHash('sha256').update(cleanEmail(email)).digest('hex');
}

/** A random 6-digit code. Leading zeros are kept, e.g. "004217". */
export function newCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function newSalt(): string {
  return randomBytes(16).toString('hex');
}

export function hashCode(code: string, saltHex: string): string {
  return createHash('sha256').update(saltHex + code).digest('hex');
}

/** Constant-time check of a typed code. False for anything that is not exactly 6 digits. */
export function codeMatches(code: unknown, saltHex: string, hashHex: string): boolean {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return false;
  const typed = Buffer.from(hashCode(code, saltHex), 'hex');
  const stored = Buffer.from(hashHex, 'hex');
  return typed.length === stored.length && timingSafeEqual(typed, stored);
}

export type CanSendResult =
  | { ok: true; pruned: number[] }
  | { ok: false; waitSeconds: number; pruned: number[] };

/**
 * May a new code be sent now? `sendTimesMs` is what is stored for this email;
 * `pruned` is that list without the sends older than 60 minutes.
 */
export function canSendNow(sendTimesMs: number[], nowMs: number): CanSendResult {
  const pruned = sendTimesMs.filter(
    (t) => typeof t === 'number' && Number.isFinite(t) && nowMs - t <= ONE_HOUR_MS
  );

  let waitMs = 0;
  if (pruned.length > 0) {
    waitMs = Math.max(...pruned) + RESEND_WAIT_MS - nowMs;
  }
  if (pruned.length >= MAX_CODES_PER_HOUR) {
    // A slot opens once enough of the oldest sends are more than 60 minutes old.
    const oldestFirst = [...pruned].sort((a, b) => a - b);
    const mustExpire = oldestFirst[pruned.length - MAX_CODES_PER_HOUR];
    waitMs = Math.max(waitMs, mustExpire + ONE_HOUR_MS + 1 - nowMs);
  }

  return waitMs > 0 ? { ok: false, waitSeconds: Math.ceil(waitMs / 1000), pruned } : { ok: true, pruned };
}

/** loginCodes/{emailKey} as read from Firestore. Every field is checked before it is used. */
export interface StoredLoginCode {
  uid?: unknown;
  codeHash?: unknown;
  salt?: unknown;
  expiresAt?: unknown;
  triesLeft?: unknown;
}

export type CodeAttempt =
  /** Right code: clear the code fields (single use). */
  | { outcome: 'accepted'; uid: string }
  /** Wrong code: store `triesLeft`; at 0, clear the code fields. */
  | { outcome: 'wrong'; triesLeft: number }
  /** No live code to compare with (no account, none stored, expired, no tries left): write nothing. */
  | { outcome: 'refused' };

/** Judge one typed code against what is stored. The caller applies the result in a transaction. */
export function checkCodeAttempt(stored: StoredLoginCode, code: unknown, nowMs: number): CodeAttempt {
  const { uid, codeHash, salt, expiresAt, triesLeft } = stored;
  if (
    typeof uid !== 'string' ||
    uid === '' ||
    typeof codeHash !== 'string' ||
    typeof salt !== 'string' ||
    typeof expiresAt !== 'number' ||
    typeof triesLeft !== 'number' ||
    nowMs >= expiresAt ||
    triesLeft <= 0
  ) {
    return { outcome: 'refused' };
  }
  if (codeMatches(code, salt, codeHash)) {
    return { outcome: 'accepted', uid };
  }
  return { outcome: 'wrong', triesLeft: triesLeft - 1 };
}
