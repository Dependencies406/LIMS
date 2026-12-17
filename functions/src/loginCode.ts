/**
 * Sign in with a code sent by email (Phase 75).
 *
 * requestLoginCode emails a 6-digit code. verifyLoginCode checks it and returns
 * a Firebase custom token for the SAME uid, so every rule keyed on
 * request.auth.uid behaves as it does after a password sign-in.
 *
 * The caller is signed out, so there is no request.auth to check. The limits in
 * ./loginCodeRules are the guard.
 *
 * Firestore: loginCodes/{emailKey}, written only here with the Admin SDK.
 * firestore.rules has no rule for it, so its catch-all denies every client.
 *
 * Never log the code, its hash or its salt. An email is logged only as its emailKey.
 *
 * Called from src/services/loginCodeService.ts.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { UserRecord } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import type { CollectionReference, DocumentData, DocumentReference, Firestore } from 'firebase-admin/firestore';
import { gmailAppPassword, loadEmailSettings, sendEmail } from './sendEmail';
import {
  CODE_TTL_MS,
  MAX_WRONG_TRIES,
  canSendNow,
  checkCodeAttempt,
  emailKey,
  hashCode,
  newCode,
  newSalt,
  normalizeEmail,
} from './loginCodeRules';
import type { CodeAttempt } from './loginCodeRules';

// Twin: requestLoginCode in src/services/loginCodeService.ts.
export interface RequestLoginCodeResult {
  ok: true;
}

// Twin: verifyLoginCode in src/services/loginCodeService.ts.
export interface VerifyLoginCodeResult {
  token: string;
}

/** The one answer to every failed code check, so a failure reveals nothing about the account. */
const WRONG_CODE_MESSAGE = 'The code is wrong or has expired. Ask for a new code.';

const CLEAR_CODE_FIELDS = {
  codeHash: FieldValue.delete(),
  salt: FieldValue.delete(),
  expiresAt: FieldValue.delete(),
  triesLeft: FieldValue.delete(),
};

function loginCodes(): { db: Firestore; collection: CollectionReference<DocumentData> } {
  if (!getApps().length) initializeApp();
  const db = getFirestore();
  return { db, collection: db.collection('loginCodes') };
}

function errorCodeOf(e: unknown): string | undefined {
  const code = (e as { code?: unknown } | null)?.code;
  return code === undefined || code === null ? undefined : String(code);
}

/** Auth not disabled, users/{uid} exists, and only an explicit isActive: false means inactive. */
async function isUsableAccount(db: Firestore, user: UserRecord): Promise<boolean> {
  if (user.disabled) return false;
  const userSnap = await db.doc(`users/${user.uid}`).get();
  return userSnap.exists && userSnap.get('isActive') !== false;
}

/** The uid to sign in as, or null when this email counts as having no account. */
async function findAccountUid(db: Firestore, email: string): Promise<string | null> {
  let user: UserRecord;
  try {
    user = await getAuth().getUserByEmail(email);
  } catch (e) {
    const code = errorCodeOf(e);
    if (code === 'auth/user-not-found' || code === 'auth/invalid-email') return null;
    throw e;
  }
  return (await isUsableAccount(db, user)) ? user.uid : null;
}

/** After a right code: the account must still be usable and still own the email the code went to. */
async function accountStillUsable(db: Firestore, uid: string, email: string): Promise<boolean> {
  try {
    const user = await getAuth().getUser(uid);
    return normalizeEmail(user.email) === email && (await isUsableAccount(db, user));
  } catch (e) {
    logger.error('Login account re-check failed', { code: errorCodeOf(e) });
    return false;
  }
}

function loginCodeEmailText(code: string, nowMs: number, systemName: string): string {
  const minutes = CODE_TTL_MS / 60000;
  const bangkokTime = new Date(nowMs).toLocaleString('en-GB', { timeZone: 'Asia/Bangkok' });
  return [
    `Your ${systemName} sign-in code is: ${code}`,
    '',
    `It is valid for ${minutes} minutes.`,
    'If you did not ask for this, ignore this email.',
    `รหัสนี้ใช้ได้ภายใน ${minutes} นาที หากคุณไม่ได้ขอรหัสนี้ โปรดละเว้นอีเมลฉบับนี้`,
    '',
    `Server time (Asia/Bangkok): ${bangkokTime}`,
  ].join('\n');
}

/** The email never left, so remove its code, unless a newer request has already replaced it. */
async function clearUnsentCode(
  db: Firestore,
  ref: DocumentReference<DocumentData>,
  salt: string,
  key: string
): Promise<void> {
  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      if (snap.get('salt') === salt) tx.update(ref, CLEAR_CODE_FIELDS);
    });
  } catch (e) {
    logger.error('Unsent login code could not be cleared', { emailKey: key, code: errorCodeOf(e) });
  }
}

export const requestLoginCode = onCall(
  {
    region: 'asia-southeast1',
    invoker: 'public', // The caller is signed out; the send limits below are the guard
    secrets: [gmailAppPassword],
  },
  async (request): Promise<RequestLoginCodeResult> => {
    const email = normalizeEmail(request.data?.email);
    if (email === null) {
      throw new HttpsError('invalid-argument', 'Please enter a valid email address.');
    }

    const { db, collection } = loginCodes();
    const key = emailKey(email);
    const ref = collection.doc(key);

    // ── 1. Find the account (Auth calls cannot be part of a transaction) ──
    let uid: string | null;
    try {
      uid = await findAccountUid(db, email);
    } catch (e) {
      const code = errorCodeOf(e);
      logger.error('Login account lookup failed', { emailKey: key, code });
      throw new HttpsError('internal', `The code email could not be sent (${code ?? 'unknown'}).`);
    }

    // ── 2. Send limits, then store. The same path for every email, known or not ──
    const nowMs = Date.now();
    const pending = uid === null ? null : { uid, code: newCode(), salt: newSalt() };

    const limit = await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const stored = snap.get('sendTimes');
      const result = canSendNow(Array.isArray(stored) ? stored : [], nowMs);
      if (result.ok) {
        const sendTimes = [...result.pruned, nowMs];
        // set() replaces the whole doc, so any older code is gone.
        tx.set(
          ref,
          pending
            ? {
                uid: pending.uid,
                codeHash: hashCode(pending.code, pending.salt),
                salt: pending.salt,
                expiresAt: nowMs + CODE_TTL_MS,
                triesLeft: MAX_WRONG_TRIES,
                sendTimes,
              }
            : { uid: null, sendTimes }
        );
      }
      return result;
    });

    if (!limit.ok) {
      throw new HttpsError('resource-exhausted', `Please wait ${limit.waitSeconds} seconds before asking for a new code.`);
    }

    // ── 3. Email the code, only to an account that exists ─────────
    if (pending) {
      try {
        // A missing/invalid setting throws here and takes the same failure path as a failed send.
        const settings = await loadEmailSettings(db);
        await sendEmail(
          {
            to: email,
            subject: `${settings.systemName} sign-in code`,
            text: loginCodeEmailText(pending.code, nowMs, settings.systemName),
          },
          settings
        );
      } catch (e) {
        const err = e as { code?: string; responseCode?: number; command?: string };
        // No email body, no login code, no password, no raw error message.
        logger.error('Login code email failed', {
          emailKey: key,
          code: err.code,
          responseCode: err.responseCode,
          command: err.command,
        });
        await clearUnsentCode(db, ref, pending.salt, key);
        throw new HttpsError('internal', `The code email could not be sent (${err.code ?? 'unknown'}).`);
      }
    }

    return { ok: true };
  }
);

export const verifyLoginCode = onCall(
  {
    region: 'asia-southeast1',
    invoker: 'public', // The caller is signed out; the code check below is the guard
  },
  async (request): Promise<VerifyLoginCodeResult> => {
    const email = normalizeEmail(request.data?.email);
    if (email === null) {
      throw new HttpsError('permission-denied', WRONG_CODE_MESSAGE);
    }

    const { db, collection } = loginCodes();
    const ref = collection.doc(emailKey(email));

    // ── 1. Judge the code and record the result in one transaction ──
    const attempt = await db.runTransaction(async (tx): Promise<CodeAttempt> => {
      const snap = await tx.get(ref);
      const result = checkCodeAttempt(snap.data() ?? {}, request.data?.code, Date.now());
      if (result.outcome === 'accepted') {
        tx.update(ref, CLEAR_CODE_FIELDS);
      } else if (result.outcome === 'wrong') {
        tx.update(ref, result.triesLeft > 0 ? { triesLeft: result.triesLeft } : CLEAR_CODE_FIELDS);
      }
      return result;
    });

    // Thrown only now, after the commit, so a wrong try is always counted.
    if (attempt.outcome !== 'accepted') {
      throw new HttpsError('permission-denied', WRONG_CODE_MESSAGE);
    }

    // ── 2. The account may have changed since the code was sent ───
    if (!(await accountStillUsable(db, attempt.uid, email))) {
      throw new HttpsError('permission-denied', WRONG_CODE_MESSAGE);
    }

    // ── 3. Same uid as the password sign-in, no extra claims ──────
    try {
      const token = await getAuth().createCustomToken(attempt.uid);
      return { token };
    } catch (e) {
      const code = errorCodeOf(e);
      logger.error('Login token could not be created', { code });
      throw new HttpsError('internal', `Sign-in could not be completed (${code ?? 'unknown'}).`);
    }
  }
);
