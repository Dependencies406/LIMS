/**
 * templateVerificationPhoto.ts
 *
 * Phase 80I2 Task 2: the link to a calculator photo of a hand value. A photo is
 * reached ONLY by its entry's `evidence.path` (80H2 correction, V62), never by a
 * listing of the folder. storage.rules lets any signed-in user read it.
 */

import { getDownloadURL, storage, storageRef } from './firebase';
import type { VerificationEvidence } from '../types/templateVerification';

export function verificationPhotoUrl(evidence: VerificationEvidence): Promise<string> {
  return getDownloadURL(storageRef(storage, evidence.path));
}
