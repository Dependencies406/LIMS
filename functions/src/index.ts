/**
 * LIMS Firebase Cloud Functions — entry point
 * All exported functions are automatically discovered by the Firebase CLI.
 */

import { getApps, initializeApp } from 'firebase-admin/app';

// Initialize admin SDK once
if (!getApps().length) {
  initializeApp();
}

// Re-export all functions
export { pingFunctions } from './ping';
export { allocateCertificateNumber } from './allocateCertificateNumber';
export { lookupCustomerByPortalCode } from './customerPortal';
export { allocateJobNumber } from './allocateJobNumber';
export { listEquipmentTypeNames } from './equipmentTypes';
export { sendTestEmail } from './sendTestEmail';
export { requestLoginCode, verifyLoginCode } from './loginCode';
export { updateEmailSettings } from './updateEmailSettings';
export { disableUserAccount } from './disableUserAccount';
