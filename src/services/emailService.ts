/**
 * Email (Phase 74).
 *
 * The browser never sends email. It asks a Cloud Function, which sends through
 * the shared `sendEmail()` in functions/src/sendEmail.ts.
 *
 * SettingsPage loads this module with a dynamic import, so the page does not
 * pull in ./firebase at load time.
 */

import { functions, httpsCallable } from './firebase';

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
