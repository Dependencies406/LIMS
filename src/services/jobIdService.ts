import { db, doc, getDoc, setDoc } from './firebase';
import type { JobIdSettings } from '../types';

/**
 * Job numbers are issued by the `allocateJobNumber` Cloud Function (Phase 46C,
 * see ./jobNumberService). This file only READS `system/jobIdSettings` — to
 * preview the next number and to show the settings — except for
 * `saveJobIdSettings`, the admin's Settings screen. Only admins may write
 * `system/*`, so any other write from here failed for everyone else.
 */
const JOB_ID_SETTINGS_DOC = 'system/jobIdSettings';

// Default settings
export const DEFAULT_JOB_ID_SETTINGS: JobIdSettings = {
  organizationPrefix: 'CPN',
  jobTypePrefix: 'CAL',
  currentYear: new Date().getFullYear(),
  currentSequence: 1,
  yearlyReset: true
};

/**
 * The settings as they apply today: with yearly reset on, a new year starts
 * again at 1. In memory only — the server saves the rollover when it issues
 * the first number of the year.
 */
const withYearRollover = (settings: JobIdSettings): JobIdSettings => {
  const currentYear = new Date().getFullYear();
  if (settings.yearlyReset && settings.currentYear !== currentYear) {
    return { ...settings, currentYear, currentSequence: 1 };
  }
  return settings;
};

/**
 * Load job ID settings from Firestore. Read-only: the defaults are returned
 * (not saved) when the document is missing.
 */
export const loadJobIdSettings = async (): Promise<JobIdSettings> => {
  try {
    const docSnap = await getDoc(doc(db, JOB_ID_SETTINGS_DOC));
    if (!docSnap.exists()) return DEFAULT_JOB_ID_SETTINGS;
    return withYearRollover(docSnap.data() as JobIdSettings);
  } catch (error) {
    console.error('Error loading job ID settings:', error);
    return DEFAULT_JOB_ID_SETTINGS;
  }
};

/**
 * Save job ID settings to Firestore
 */
export const saveJobIdSettings = async (settings: JobIdSettings): Promise<void> => {
  try {
    const docRef = doc(db, JOB_ID_SETTINGS_DOC);
    await setDoc(docRef, settings);
  } catch (error) {
    console.error('Error saving job ID settings:', error);
    throw error;
  }
};

/**
 * Preview the number the next new job is likely to get. Read-only: it never
 * writes, and it does not reserve anything.
 *
 * The New Job form shows this. The real number is issued by the server when
 * the job is saved (./jobNumberService); it is this one unless someone else
 * took it first. `currentSequence` is the NEXT number to use.
 *
 * Returns '' when the settings document is missing or cannot be read — never
 * a made-up number.
 */
export const getNextJobId = async (): Promise<string> => {
  try {
    const docSnap = await getDoc(doc(db, JOB_ID_SETTINGS_DOC));
    if (!docSnap.exists()) return '';
    return formatJobId(withYearRollover(docSnap.data() as JobIdSettings));
  } catch (error) {
    console.error('Error getting job ID:', error);
    return '';
  }
};

/**
 * ⚠️ TWIN IMPLEMENTATION — DO NOT EDIT ONE WITHOUT THE OTHER ⚠️
 * Twin: `formatJobNumber` in `functions/src/jobNumberMath.ts`, which formats
 * the numbers the server issues. src/services/__tests__/jobNumberMath.test.ts
 * checks that the two agree.
 *
 * Format job ID from settings
 * Format: [ORG]-[TYPE]-[YY][XXX]
 * Example: CPN-CAL-25001
 */
export const formatJobId = (settings: JobIdSettings): string => {
  const year = settings.currentYear.toString().slice(-2); // Last 2 digits
  const sequence = settings.currentSequence.toString().padStart(3, '0'); // 3 digits with leading zeros
  
  return `${settings.organizationPrefix}-${settings.jobTypePrefix}-${year}${sequence}`;
};

/**
 * Preview job ID without saving
 */
export const previewJobId = (settings: JobIdSettings): string => {
  return formatJobId(settings);
};

/**
 * Validate job ID settings
 */
export const validateJobIdSettings = (settings: Partial<JobIdSettings>): string[] => {
  const errors: string[] = [];
  
  if (settings.organizationPrefix !== undefined) {
    if (!settings.organizationPrefix || settings.organizationPrefix.length === 0) {
      errors.push('Organization prefix cannot be empty');
    }
    if (settings.organizationPrefix.length > 10) {
      errors.push('Organization prefix must be 10 characters or less');
    }
    if (!/^[A-Z0-9]+$/.test(settings.organizationPrefix)) {
      errors.push('Organization prefix must contain only uppercase letters and numbers');
    }
  }
  
  if (settings.jobTypePrefix !== undefined) {
    if (!settings.jobTypePrefix || settings.jobTypePrefix.length === 0) {
      errors.push('Job type prefix cannot be empty');
    }
    if (settings.jobTypePrefix.length > 10) {
      errors.push('Job type prefix must be 10 characters or less');
    }
    if (!/^[A-Z0-9]+$/.test(settings.jobTypePrefix)) {
      errors.push('Job type prefix must contain only uppercase letters and numbers');
    }
  }
  
  if (settings.currentSequence !== undefined) {
    if (settings.currentSequence < 1) {
      errors.push('Sequence must be at least 1');
    }
    if (settings.currentSequence > 999) {
      errors.push('Sequence cannot exceed 999');
    }
  }
  
  if (settings.currentYear !== undefined) {
    const currentYear = new Date().getFullYear();
    if (settings.currentYear < 2000 || settings.currentYear > currentYear + 10) {
      errors.push(`Year must be between 2000 and ${currentYear + 10}`);
    }
  }
  
  return errors;
};

