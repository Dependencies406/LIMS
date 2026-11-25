/**
 * referenceCases/index.ts
 *
 * Phase 79A (owner ruling R12): the Reference Cases built into the application.
 * A built-in case is application code, not Firestore data: adding or changing
 * one means a new release. Each entry names the template it was written for
 * (owner ruling R13: the Force template published today is "Force ISO 7500-1 Rev.3").
 */

import type { ReferenceCase } from '../referenceCaseComparison';
import { FORCE_ISO_7500_REV3_CASE_1 } from './forceIso7500Rev3Case1';

export const BUILT_IN_REFERENCE_CASES: ReadonlyArray<{ referenceCase: ReferenceCase; templateName: string }> = [
  { referenceCase: FORCE_ISO_7500_REV3_CASE_1, templateName: 'Force ISO 7500-1 Rev.3' },
];
