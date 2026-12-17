/**
 * The rules for the sender e-mail settings (Phase 98A1).
 *
 * Pure functions: this file imports nothing, never Firebase or Nodemailer, so
 * the rules can be tested from src/ (functions/ has no test setup of its own;
 * see src/services/__tests__/phase98a1EmailSettingsRules.test.ts). They are
 * applied by ./sendEmail (loadEmailSettings), ./updateEmailSettings and
 * scripts/seedEmailSettings.ts.
 *
 * There is no built-in sender: if the document is missing or invalid, nothing
 * is sent (owner ruling E2, Phase 98A).
 */

/** The one Firestore document that holds the sender e-mail and the system name. */
export const EMAIL_SETTINGS_DOC = 'system/emailSettings';

export type EmailSettings = { senderEmail: string; systemName: string };

export const EMAIL_SETTINGS_MISSING_MESSAGE = 'The sender e-mail is not set. An admin must set it in Settings.';

/** Longest address allowed (RFC 5321 path limit less the angle brackets). */
const MAX_EMAIL_LENGTH = 254;
/** Longest system name allowed, counted in characters (code points). */
const MAX_SYSTEM_NAME_LENGTH = 60;

/**
 * One part of an address: no whitespace (incl. CR/LF), no control character,
 * and none of  @ , ; : < > " ( ) [ ] \  — so the value can never carry a second
 * address, a display name or an extra header line.
 */
const LOCAL_PART = /^[^\s\x00-\x1f\x7f@,;:<>"()[\]\\]+$/;
/** Domain: labels of a-z, 0-9 and '-', separated by single dots, ending in a tld of 2+ letters. */
const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;

/** Trimmed, lower-case address; null unless it is exactly one address of the form local@domain.tld. */
export function normalizeSenderEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length === 0 || email.length > MAX_EMAIL_LENGTH) return null;
  const at = email.indexOf('@');
  if (at <= 0 || at !== email.lastIndexOf('@')) return null;
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (!LOCAL_PART.test(local) || !DOMAIN.test(domain)) return null;
  return email;
}

/** Characters a system name may not contain: control characters (incl. CR/LF) and  " < > \ */
const FORBIDDEN_NAME_CHAR = /[\x00-\x1f\x7f-\x9f"<>\\]/;

/** Trimmed name; null if empty, longer than 60 characters, or holding a forbidden character. */
export function normalizeSystemName(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const name = value.trim();
  if (name.length === 0) return null;
  if (Array.from(name).length > MAX_SYSTEM_NAME_LENGTH) return null;
  if (FORBIDDEN_NAME_CHAR.test(name)) return null;
  return name;
}

function fieldOf(data: unknown, field: string): unknown {
  if (typeof data !== 'object' || data === null) return undefined;
  return (data as Record<string, unknown>)[field];
}

/** The stored document's data → settings. 'missing' = no document; 'invalid' = a field fails its rule. */
export function parseEmailSettings(
  data: unknown
): { ok: true; settings: EmailSettings } | { ok: false; reason: 'missing' | 'invalid' } {
  if (data === undefined || data === null) return { ok: false, reason: 'missing' };
  const senderEmail = normalizeSenderEmail(fieldOf(data, 'senderEmail'));
  const systemName = normalizeSystemName(fieldOf(data, 'systemName'));
  if (senderEmail === null || systemName === null) return { ok: false, reason: 'invalid' };
  return { ok: true, settings: { senderEmail, systemName } };
}

/** The From header: "<systemName>" <<senderEmail>>. Safe to quote: the name cannot hold " or \. */
export function formatFromHeader(s: EmailSettings): string {
  return `"${s.systemName}" <${s.senderEmail}>`;
}

/**
 * What updateEmailSettings should do with the caller's input.
 * The sender is checked first. A test e-mail is needed when there are no valid
 * settings yet or the sender changes; a name-only change needs none.
 */
export function planEmailSettingsUpdate(
  current: EmailSettings | null,
  input: unknown
):
  | { action: 'reject'; field: 'senderEmail' | 'systemName' }
  | { action: 'save'; settings: EmailSettings; testFirst: boolean } {
  const senderEmail = normalizeSenderEmail(fieldOf(input, 'senderEmail'));
  if (senderEmail === null) return { action: 'reject', field: 'senderEmail' };
  const systemName = normalizeSystemName(fieldOf(input, 'systemName'));
  if (systemName === null) return { action: 'reject', field: 'systemName' };
  const testFirst = current === null || senderEmail !== current.senderEmail.trim().toLowerCase();
  return { action: 'save', settings: { senderEmail, systemName }, testFirst };
}
