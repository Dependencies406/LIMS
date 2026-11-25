/**
 * Sign in with a code sent by email (Phase 75).
 *
 * The code is created, emailed and checked by the Cloud Functions in
 * functions/src/loginCode.ts. Errors propagate unchanged: the functions'
 * messages are written for a person to read.
 */

import { functions, httpsCallable } from './firebase';

// Twin: RequestLoginCodeResult in functions/src/loginCode.ts.
interface RequestLoginCodeResponse {
  ok: true;
}

// Twin: VerifyLoginCodeResult in functions/src/loginCode.ts.
interface VerifyLoginCodeResponse {
  token: string;
}

/** Ask for a code. The answer is the same whether or not the email has an account. */
export async function requestLoginCode(email: string): Promise<RequestLoginCodeResponse> {
  // Created here, not at module load (same reason as jobNumberService.ts).
  const call = httpsCallable<{ email: string }, RequestLoginCodeResponse>(functions, 'requestLoginCode');
  const { data } = await call({ email });
  return data;
}

/** Check a code. Resolves with a custom token for signing in; rejects if the code is not accepted. */
export async function verifyLoginCode(email: string, code: string): Promise<VerifyLoginCodeResponse> {
  const call = httpsCallable<{ email: string; code: string }, VerifyLoginCodeResponse>(functions, 'verifyLoginCode');
  const { data } = await call({ email, code });
  return data;
}
