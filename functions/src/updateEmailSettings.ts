/**
 * updateEmailSettings Cloud Function (Phase 98A1)
 *
 * Saves the sender e-mail and the system name in `system/emailSettings`.
 * The browser cannot write that document (firestore.rules); this function and
 * scripts/seedEmailSettings.ts are the only writers (both use the Admin SDK).
 *
 * - Admin only: the same guard as ./sendTestEmail.
 * - A new sender is saved only after a test e-mail FROM it reaches the caller
 *   (owner ruling E1, Phase 98A). If that send fails, nothing is written.
 *   A change of the system name alone needs no test send.
 * - The recipient of the test is always the caller's own login email.
 *
 * The Gmail App Password is never read here; ./sendEmail uses it and never
 * logs or returns it.
 *
 * Called from src/services/emailService.ts (98A2).
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import { getApps, initializeApp } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { gmailAppPassword, sendEmail } from './sendEmail';
import { EMAIL_SETTINGS_DOC, parseEmailSettings, planEmailSettingsUpdate } from './emailSettingsRules';

// Twin: added to src/services/emailService.ts in 98A2.
export interface UpdateEmailSettingsResult {
  ok: true;
  /** True when a test e-mail was sent from the new sender before saving. */
  tested: boolean;
  /** Where the test e-mail went (the caller's login email), or null when no test was sent. */
  to: string | null;
}

const REJECT_MESSAGES = {
  senderEmail: 'The sender e-mail is not a valid address.',
  systemName: 'The system name is empty, too long, or has a character that is not allowed.',
} as const;

export const updateEmailSettings = onCall(
  {
    region: 'asia-southeast1',
    invoker: 'public', // Allow browser CORS preflight; auth is still enforced inside via request.auth
    secrets: [gmailAppPassword],
  },
  async (request): Promise<UpdateEmailSettingsResult> => {
    // ── 1. Auth guard ─────────────────────────────────────────────
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'You must be logged in to update the e-mail settings.');
    }
    const uid = request.auth.uid;

    // ── 2. Admin guard ────────────────────────────────────────────
    if (!getApps().length) initializeApp();
    const db = getFirestore();
    const userSnap = await db.doc(`users/${uid}`).get();
    const role = userSnap.exists ? userSnap.get('role') : undefined;
    if (String(role).toLowerCase() !== 'admin') {
      throw new HttpsError('permission-denied', 'Only an admin can update the e-mail settings.');
    }

    // ── 3. Recipient of the test = caller's own login email ──────
    const to = request.auth.token.email;
    if (typeof to !== 'string' || to.trim() === '') {
      throw new HttpsError('failed-precondition', 'Your account has no email address.');
    }

    // ── 4. Current settings (missing or invalid counts as none) ──
    const ref = db.doc(EMAIL_SETTINGS_DOC);
    const currentSnap = await ref.get();
    const parsed = parseEmailSettings(currentSnap.exists ? currentSnap.data() : undefined);
    const current = parsed.ok ? parsed.settings : null;

    // ── 5. Check the input ───────────────────────────────────────
    const plan = planEmailSettingsUpdate(current, request.data);
    if (plan.action === 'reject') {
      throw new HttpsError('invalid-argument', REJECT_MESSAGES[plan.field]);
    }
    const { settings, testFirst } = plan;

    // ── 6. New sender: a test e-mail from it must go out first ───
    if (testFirst) {
      const now = new Date();
      const serverTime = now.toISOString();
      const bangkokTime = now.toLocaleString('en-GB', { timeZone: 'Asia/Bangkok' });
      const text = [
        `This is a test email from ${settings.systemName}.`,
        `The new sender e-mail ${settings.senderEmail} works. The setting is saved once this email has been sent.`,
        `นี่คืออีเมลทดสอบจากระบบ ${settings.systemName}`,
        `อีเมลผู้ส่งใหม่ ${settings.senderEmail} ใช้งานได้ ระบบจะบันทึกการตั้งค่าหลังส่งอีเมลฉบับนี้สำเร็จ`,
        '',
        `Sent to: ${to}`,
        `Server time (UTC): ${serverTime}`,
        `Server time (Asia/Bangkok): ${bangkokTime}`,
      ].join('\n');

      try {
        await sendEmail({ to, subject: `${settings.systemName} sender e-mail test`, text }, settings);
      } catch (e) {
        const err = e as { code?: string; responseCode?: number; command?: string };
        // No message body, no password, no raw error message.
        logger.error('Sender e-mail test failed; settings not saved', {
          uid,
          code: err.code,
          responseCode: err.responseCode,
          command: err.command,
        });
        throw new HttpsError(
          'failed-precondition',
          `Test e-mail from ${settings.senderEmail} failed (${err.code ?? 'unknown'}). Nothing was saved. ` +
            'Check that the Gmail App Password set by the installer belongs to this address.'
        );
      }
    }

    // ── 7. Save (set, not merge: only these fields remain) ───────
    const previousLastTestedAt = currentSnap.exists ? currentSnap.get('lastTestedAt') : undefined;
    await ref.set({
      senderEmail: settings.senderEmail,
      systemName: settings.systemName,
      updatedAt: FieldValue.serverTimestamp(),
      updatedBy: uid,
      ...(testFirst
        ? { lastTestedAt: FieldValue.serverTimestamp() }
        : previousLastTestedAt !== undefined
          ? { lastTestedAt: previousLastTestedAt }
          : {}),
    });

    return { ok: true, tested: testFirst, to: testFirst ? to : null };
  }
);
