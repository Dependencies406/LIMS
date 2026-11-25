/**
 * sendEmail — the ONE shared sender (Phase 74).
 *
 * Every email the app sends goes through this function. Callers pass only
 * who / subject / body; they never see how the mail leaves the server. The
 * provider (today: the system Gmail account over SMTP, via Nodemailer) can be
 * changed here later without touching any caller.
 *
 * Secret: the Gmail App Password is the Firebase secret `GMAIL_APP_PASSWORD`.
 * Any Cloud Function that calls sendEmail MUST list `gmailAppPassword` in its
 * `secrets` option, or `gmailAppPassword.value()` is empty at run time and
 * Gmail refuses the login.
 *
 * The password value is never logged, returned, or put in an error message.
 */

import { defineSecret } from 'firebase-functions/params';
import * as nodemailer from 'nodemailer';

export const gmailAppPassword = defineSecret('GMAIL_APP_PASSWORD');

/** The system Gmail account. The only place this address appears in functions/. */
export const EMAIL_SENDER = 'scs.lims1@gmail.com';

export interface SendEmailInput {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface SendEmailResult {
  messageId: string;
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  const transport = nodemailer.createTransport({
    service: 'gmail',
    auth: { user: EMAIL_SENDER, pass: gmailAppPassword.value() },
  });

  const info = await transport.sendMail({
    from: `"SCS LIMS" <${EMAIL_SENDER}>`,
    to: input.to,
    subject: input.subject,
    text: input.text,
    ...(input.html !== undefined ? { html: input.html } : {}),
  });

  return { messageId: info.messageId };
}
