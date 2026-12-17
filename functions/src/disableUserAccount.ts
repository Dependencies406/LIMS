/**
 * disableUserAccount Cloud Function (app fix 46, owner ruling 2026-12-16)
 *
 * Deleting a user profile in User Management also DISABLES that person's Firebase
 * Authentication account (it is not deleted). The browser cannot change an Auth
 * account, so the profile delete calls this first and goes on only when it succeeds.
 *
 * - Admin only (the same guard as ./updateEmailSettings; firestore.rules let only an
 *   Admin delete a users/{uid} document).
 * - Never the caller's own account.
 * - An account that no longer exists counts as done (nothing left to sign in with).
 *
 * Called from src/services/userService.ts deleteUserProfile. Takes effect only after a
 * functions deploy.
 */

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import * as logger from 'firebase-functions/logger';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

export interface DisableUserAccountResult {
  ok: true;
  /** False when the Auth account did not exist. */
  existed: boolean;
}

export const disableUserAccount = onCall(
  {
    region: 'asia-southeast1',
    invoker: 'public', // Allow browser CORS preflight; auth is still enforced inside via request.auth
  },
  async (request): Promise<DisableUserAccountResult> => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'You must be logged in to disable an account.');
    }
    const callerUid = request.auth.uid;
    if (!getApps().length) initializeApp();
    const db = getFirestore();
    const callerSnap = await db.doc(`users/${callerUid}`).get();
    const role = callerSnap.exists ? callerSnap.get('role') : undefined;
    if (String(role).toLowerCase() !== 'admin') {
      throw new HttpsError('permission-denied', 'Only an admin can disable an account.');
    }
    const data = (request.data ?? {}) as { uid?: unknown };
    const uid = typeof data.uid === 'string' ? data.uid.trim() : '';
    if (uid === '' || uid.includes('/')) {
      throw new HttpsError('invalid-argument', 'The user id is missing or not valid.');
    }
    if (uid === callerUid) {
      throw new HttpsError('failed-precondition', 'You cannot disable your own account.');
    }
    try {
      await getAuth().updateUser(uid, { disabled: true });
      await getAuth().revokeRefreshTokens(uid);
    } catch (error) {
      if ((error as { code?: string })?.code === 'auth/user-not-found') {
        logger.info('disableUserAccount', { uid, outcome: 'no-auth-account' });
        return { ok: true, existed: false };
      }
      logger.error('disableUserAccount failed', { uid, error: String(error) });
      throw new HttpsError('internal', 'The sign-in account could not be disabled.');
    }
    logger.info('disableUserAccount', { uid, by: callerUid, outcome: 'disabled' });
    return { ok: true, existed: true };
  }
);
