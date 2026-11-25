/**
 * sendTestEmail Cloud Function (Phase 74)
 *
 * Proves the email setup works: an admin presses "Send Test Email" in Settings
 * and receives one email from the system Gmail account, sent through the shared
 * `sendEmail()` (./sendEmail).
 *
 * - Admin only: `users/{uid}.role`, compared case-insensitively — the same test
 *   as `isAdmin` in src/contexts/AuthContext.tsx, so whoever can open Settings
 *   can use it.
 * - The recipient is always the caller's own login email
 *   (`request.auth.token.email`). The function takes no input fields; the
 *   client cannot choose who receives the mail.
 * - Writes nothing to Firestore.
 *
 * Called from `src/services/emailService.ts`.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { gmailAppPassword, sendEmail } from './sendEmail';

export interface SendTestEmailResult {
  ok: true;
  /** Where the email was sent: the caller's login email. */
  to: string;
  messageId: string;
  /** Server clock when the email was built, ISO 8601. */
  serverTime: string;
}

export const sendTestEmail = onCall(
  {
    region: 'asia-southeast1',
    invoker: 'public', // Allow browser CORS preflight; auth is still enforced inside via request.auth
    secrets: [gmailAppPassword],
  },
  async (request): Promise<SendTestEmailResult> => {
    // ── 1. Auth guard ─────────────────────────────────────────────
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'You must be logged in to send a test email.');
    }
    const uid = request.auth.uid;

    // ── 2. Admin guard ────────────────────────────────────────────
    if (!getApps().length) initializeApp();
    const db = getFirestore();
    const userSnap = await db.doc(`users/${uid}`).get();
    const role = userSnap.exists ? userSnap.get('role') : undefined;
    if (String(role).toLowerCase() !== 'admin') {
      throw new HttpsError('permission-denied', 'Only an admin can send a test email.');
    }

    // ── 3. Recipient = caller's own login email ──────────────────
    const to = request.auth.token.email;
    if (typeof to !== 'string' || to.trim() === '') {
      throw new HttpsError('failed-precondition', 'Your account has no email address.');
    }

    // ── Send ─────────────────────────────────────────────────────
    const now = new Date();
    const serverTime = now.toISOString();
    const bangkokTime = now.toLocaleString('en-GB', { timeZone: 'Asia/Bangkok' });
    const text = [
      'This is a test email from SCS LIMS.',
      'If you can read this, the email setup works.',
      'นี่คืออีเมลทดสอบจากระบบ SCS LIMS',
      '',
      `Sent to: ${to}`,
      `Server time (UTC): ${serverTime}`,
      `Server time (Asia/Bangkok): ${bangkokTime}`,
    ].join('\n');

    let messageId: string;
    try {
      ({ messageId } = await sendEmail({ to, subject: 'LIMS test email', text }));
    } catch (e) {
      const err = e as { code?: string; responseCode?: number; command?: string };
      // No message body, no password, no raw error message.
      logger.error('Test email failed', {
        uid,
        code: err.code,
        responseCode: err.responseCode,
        command: err.command,
      });
      throw new HttpsError('internal', `Email could not be sent (${err.code ?? 'unknown'}).`);
    }

    return { ok: true, to, messageId, serverTime };
  }
);
