/**
 * Email (Phase 74; sender settings Phase 98A2).
 *
 * The browser never sends email. It asks a Cloud Function, which sends through
 * the shared `sendEmail()` in functions/src/sendEmail.ts.
 *
 * Phase 98A2: the sender e-mail and system name live in `system/emailSettings`.
 * The browser reads them; only the updateEmailSettings function writes them.
 *
 * SettingsPage loads this module with a dynamic import, so the page does not
 * pull in ./firebase at load time.
 */

import { db, doc, getDoc, functions, httpsCallable } from './firebase';

// Twin: SendTestEmailResult in functions/src/sendTestEmail.ts.
interface SendTestEmailResponse {
  ok: true;
  to: string;
  messageId: string;
  serverTime: string;
}

/**
 * Send one test email from the system Gmail account to the caller's own login
 * email. Admin only (checked by the function). Errors propagate unchanged —
 * the function's messages are written for a person to read.
 */
export async function sendTestEmail(): Promise<{ to: string; messageId: string; serverTime: string }> {
  // Created here, not at module load (same reason as jobNumberService.ts).
  const call = httpsCallable<Record<string, never>, SendTestEmailResponse>(functions, 'sendTestEmail');
  const { data } = await call({});
  return data;
}

// Twin: UpdateEmailSettingsResult in functions/src/updateEmailSettings.ts:28
export interface UpdateEmailSettingsResult {
  ok: true;
  /** True when a test e-mail was sent from the new sender before saving. */
  tested: boolean;
  /** Where the test e-mail went (the caller's login email), or null when no test was sent. */
  to: string | null;
}

export interface EmailSettingsInput {
  senderEmail: string;
  systemName: string;
}

/**
 * Save the sender e-mail and system name. Admin only; a new sender is saved
 * only after a test e-mail from it goes through (all checked by the function).
 * Errors propagate unchanged.
 */
export async function updateEmailSettings(input: EmailSettingsInput): Promise<UpdateEmailSettingsResult> {
  // Created here, not at module load (same as sendTestEmail).
  const call = httpsCallable<EmailSettingsInput, UpdateEmailSettingsResult>(functions, 'updateEmailSettings');
  const { data } = await call(input);
  return data;
}

/**
 * The current sender e-mail and system name, or null when the document is
 * missing or either field is not a non-empty string. No other checks here:
 * the function is the authority on what is valid.
 */
export async function getEmailSettings(): Promise<EmailSettingsInput | null> {
  // Same document as EMAIL_SETTINGS_DOC in functions/src/emailSettingsRules.ts.
  const snap = await getDoc(doc(db, 'system', 'emailSettings'));
  if (!snap.exists()) return null;
  const data = snap.data() as Record<string, unknown> | undefined;
  const senderEmail = data?.senderEmail;
  const systemName = data?.systemName;
  if (typeof senderEmail !== 'string' || senderEmail === '') return null;
  if (typeof systemName !== 'string' || systemName === '') return null;
  return { senderEmail, systemName };
}

/**
 * A callable error as a sentence for a person: the function's own message
 * without the " [403]"-style HTTP status the Functions SDK appends; `fallback`
 * when the message is empty or only the bare code (network failure:
 * "internal [0]"). Same clean-up as SettingsPage's handleSendTestEmail.
 */
export function callableErrorMessage(err: unknown, fallback: string): string {
  const e = err as { code?: unknown; message?: unknown } | null;
  const message = typeof e?.message === 'string' ? e.message.replace(/\s*\[\d+\]\s*$/, '').trim() : '';
  const bareCode = typeof e?.code === 'string' ? e.code.replace(/^functions\//, '') : '';
  return !message || message === bareCode ? fallback : message;
}
