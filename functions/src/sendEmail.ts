/**
 * sendEmail — the ONE shared sender (Phase 74).
 *
 * Every email the app sends goes through this function. Callers pass only
 * who / subject / body, plus the e-mail settings they loaded; they never see
 * how the mail leaves the server. The provider (today: Gmail over SMTP, via
 * Nodemailer) can be changed here later without touching any caller.
 *
 * Sender (Phase 98A1): the sender address and the system name (the From name)
 * are not in code. They live in Firestore `system/emailSettings`, read by
 * loadEmailSettings() below. If that document is missing or invalid, nothing
 * is sent — there is no built-in sender (owner ruling E2, Phase 98A).
 *
 * Secret: the Gmail App Password is the Firebase secret `GMAIL_APP_PASSWORD`.
 * It must belong to the sender address in the settings. Any Cloud Function
 * that calls sendEmail MUST list `gmailAppPassword` in its `secrets` option,
 * or `gmailAppPassword.value()` is empty at run time and Gmail refuses the login.
 *
 * The password value is never logged, returned, or put in an error message.
 */

import { defineSecret } from 'firebase-functions/params';
import type { Firestore } from 'firebase-admin/firestore';
import * as nodemailer from 'nodemailer';
import {
  EMAIL_SETTINGS_DOC,
  EMAIL_SETTINGS_MISSING_MESSAGE,
  formatFromHeader,
  parseEmailSettings,
} from './emailSettingsRules';
import type { EmailSettings } from './emailSettingsRules';

export const gmailAppPassword = defineSecret('GMAIL_APP_PASSWORD');

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface SendEmailResult {
  messageId: string;
}

/**
 * Reads `system/emailSettings` with the Admin SDK. Throws an Error whose
 * `code` is 'email-settings-missing' (no document) or 'email-settings-invalid'
 * (a field fails its rule), with EMAIL_SETTINGS_MISSING_MESSAGE as its message.
 */
export async function loadEmailSettings(db: Firestore): Promise<EmailSettings> {
  const snap = await db.doc(EMAIL_SETTINGS_DOC).get();
  const parsed = parseEmailSettings(snap.exists ? snap.data() : undefined);
  if (!parsed.ok) {
    const err = new Error(EMAIL_SETTINGS_MISSING_MESSAGE) as Error & { code: string };
    err.code = parsed.reason === 'missing' ? 'email-settings-missing' : 'email-settings-invalid';
    throw err;
  }
  return parsed.settings;
}

export async function sendEmail(input: SendEmailInput, settings: EmailSettings): Promise<SendEmailResult> {
  const transport = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: settings.senderEmail, pass: gmailAppPassword.value() },
  });

  const info = await transport.sendMail({
    from: formatFromHeader(settings),
    to: input.to,
    subject: input.subject,
    text: input.text,
    ...(input.html !== undefined ? { html: input.html } : {}),
  });

  return { messageId: info.messageId };
}
