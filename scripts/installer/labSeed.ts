/**
 * Phase 98B2a - the lab data the installer writes into a new lab's Firebase
 * project, as PURE values: no firebase-admin, no I/O, no clock reads (the lab
 * year is an argument). The runner is ./seedLab.ts; the twin test is
 * src/services/__tests__/phase98b2aLabSeed.test.ts.
 *
 * Server-time fields (createdAt, updatedAt) hold the SERVER_TIME marker; the
 * runner replaces it with FieldValue.serverTimestamp() when it writes.
 *
 * Why the role permission lists are LITERAL copies and not imported from
 * src/services/roleService.ts: roleService imports ./firebase, which imports
 * src/config/firebase.ts, which reads `import.meta.env.VITE_FIREBASE_*`. Under
 * tsx (how ./seedLab.ts runs) `import.meta.env` is undefined, so that import
 * throws. The twin test compares these lists with DEFAULT_ROLE_PERMISSIONS, so
 * a change in the app that is not copied here fails the test (owner ruling R3).
 *
 * Never holds or accepts the Gmail App Password.
 */

import { normalizeSenderEmail, normalizeSystemName } from '../../functions/src/emailSettingsRules';

// ------------------------------------------------------------ server time
/** Stands for FieldValue.serverTimestamp(); never stored as such. */
export const SERVER_TIME = '__SERVER_TIME__' as const;
export type ServerTime = typeof SERVER_TIME;
/** The only fields compareDoc ignores. */
export const SERVER_TIME_FIELDS: readonly string[] = ['createdAt', 'updatedAt'];

export const INSTALLER_ACTOR = 'installer';

// ------------------------------------------------------------ a. roles
/**
 * DEFAULT_ROLE_PERMISSIONS.admin (src/services/roleService.ts:127-128),
 * copied literally, in the same order.
 */
const ADMIN_PERMISSIONS: readonly string[] = [
  'serviceRequests.view',
  'serviceRequests.convert',
  'serviceRequests.cancel',
  'serviceRequests.delete',
  'jobs.view',
  'jobs.create',
  'jobs.edit',
  'jobs.delete',
  'jobs.assign',
  'jobs.changeStatus',
  'jobs.export',
  'jobs.import',
  'jobs.generatePdf',
  'jobs.viewDeleted',
  'customers.view',
  'customers.create',
  'customers.edit',
  'customers.delete',
  'customers.export',
  'documentIndex.view',
  'documentIndex.manage',
  'spreadsheetTemplates.view',
  'spreadsheetTemplates.create',
  'spreadsheetTemplates.edit',
  'spreadsheetTemplates.delete',
  'spreadsheetTemplates.duplicate',
  'pdfTemplates.view',
  'pdfTemplates.create',
  'pdfTemplates.edit',
  'pdfTemplates.delete',
  'pdfTemplates.duplicate',
  'users.view',
  'users.create',
  'users.edit',
  'users.delete',
  'users.activate',
  'users.deactivate',
  'roles.view',
  'roles.create',
  'roles.edit',
  'roles.delete',
  'settings.view',
  'settings.jobIdConfig',
  'settings.customerIdConfig',
  'settings.companyInfo',
  'certificateNumbers.view',
  'certificateNumbers.edit',
  'equipmentTypes.view',
  'equipmentTypes.edit',
  'equipmentControl.deleteDocuments',
  'recorderTemplates.view',
  'recorderTemplates.edit',
  'recorderTemplates.publish',
  'templateVerification.prepare',
  'templateVerification.approve',
  'records.commit',
  'records.review',
  'records.approve',
  'records.revise',
  'staffPerformance.view',
  'staffPerformance.viewOwn',
  'staffPerformance.exportLogs',
  'staffTraining.view',
  'staffTraining.manage',
];

/**
 * DEFAULT_ROLE_PERMISSIONS.standardUser (src/services/roleService.ts:130-179),
 * copied literally, in the same order.
 */
const STAFF_PERMISSIONS: readonly string[] = [
  'serviceRequests.view',
  'serviceRequests.delete',
  'jobs.view',
  'jobs.create',
  'jobs.edit',
  'jobs.assign',
  'jobs.changeStatus',
  'jobs.export',
  'jobs.import',
  'jobs.generatePdf',
  'jobs.viewDeleted',
  'customers.view',
  'customers.create',
  'customers.edit',
  'customers.export',
  'documentIndex.view',
  'documentIndex.manage',
  'spreadsheetTemplates.view',
  'spreadsheetTemplates.create',
  'spreadsheetTemplates.edit',
  'spreadsheetTemplates.delete',
  'spreadsheetTemplates.duplicate',
  'pdfTemplates.view',
  'pdfTemplates.create',
  'pdfTemplates.edit',
  'pdfTemplates.delete',
  'pdfTemplates.duplicate',
  'settings.view',
  'certificateNumbers.view',
  'certificateNumbers.edit',
  'records.commit',
  'records.revise',
  'staffPerformance.viewOwn',
  'staffPerformance.exportLogs',
];

export interface RoleDoc {
  name: string;
  description: string;
  permissions: string[];
  isSystemRole: true;
  createdAt: ServerTime;
  updatedAt: ServerTime;
  createdBy: 'system';
}

/** roles/admin and roles/staff, field for field as initializeSystemRoles writes them (roleService.ts:606-624). */
export const ROLE_DOCS: { readonly admin: RoleDoc; readonly staff: RoleDoc } = {
  admin: {
    name: 'Administrator',
    description: 'Full system access with customizable permissions',
    permissions: [...ADMIN_PERMISSIONS],
    isSystemRole: true,
    createdAt: SERVER_TIME,
    updatedAt: SERVER_TIME,
    createdBy: 'system',
  },
  staff: {
    name: 'Standard user',
    description: 'Default role for standard accounts (legacy user.role value: staff)',
    permissions: [...STAFF_PERMISSIONS],
    isSystemRole: true,
    createdAt: SERVER_TIME,
    updatedAt: SERVER_TIME,
    createdBy: 'system',
  },
};

// ------------------------------------------------------- b. company info
/**
 * DEFAULT_COMPANY_INFO (src/services/companyInfoService.ts:17-38), copied
 * literally. A function so every caller gets fresh nested objects.
 */
function defaultCompanyInfo() {
  return {
    companyName: '',
    logoUrl: '',
    address: {
      street: '',
      city: '',
      state: '',
      postalCode: '',
      country: '',
    },
    contactInfo: {
      phone: '',
      email: '',
      website: '',
      fax: '',
    },
    additionalInfo: {
      taxId: '',
      registrationNumber: '',
      businessLicense: '',
    },
  };
}

/**
 * system/companyInfo. createdAt/updatedAt are server time, as the app's own
 * saveCompanyInfo writes them (companyInfoService.ts:79, :91). Address, phone
 * and e-mail stay empty: the admin fills them in Settings (owner ruling R5).
 */
export function buildCompanyInfo(name: string, abbreviation: string) {
  return {
    ...defaultCompanyInfo(),
    companyName: name.trim(),
    companyAbbreviation: abbreviation.trim(),
    updatedBy: INSTALLER_ACTOR,
    createdAt: SERVER_TIME,
    updatedAt: SERVER_TIME,
  };
}

// --------------------------------------------------------- c. Job numbers
/** system/jobIdSettings: exactly the five JobIdSettings fields (src/types/index.ts:549-555). */
export function buildJobIdSettings(
  orgPrefix: string,
  typePrefix: string,
  startNumber: number,
  yearlyReset: boolean,
  labYear: number
) {
  return {
    organizationPrefix: orgPrefix,
    jobTypePrefix: typePrefix,
    currentYear: labYear,
    // the NEXT number to issue (functions/src/allocateJobNumber.ts:241-242)
    currentSequence: startNumber,
    yearlyReset,
  };
}

// ------------------------------------------------------ d. e-mail settings
/** system/emailSettings, with the same rules as the functions. Throws if a value is invalid. */
export function buildEmailSettings(sender: string, systemName: string) {
  const senderEmail = normalizeSenderEmail(sender);
  const name = normalizeSystemName(systemName);
  if (senderEmail === null) throw new Error('Sender e-mail is not valid.');
  if (name === null) throw new Error('System name is not valid.');
  return {
    senderEmail,
    systemName: name,
    updatedAt: SERVER_TIME,
    updatedBy: INSTALLER_ACTOR,
  };
}

// ---------------------------------------------------------- e. first admin
/** users/<uid>: the fields of userService.createUserProfile (src/services/userService.ts:229-240). */
export function buildAdminProfile(email: string, firstName: string, lastName: string) {
  const first = firstName.trim();
  const last = lastName.trim();
  return {
    email: email.trim().toLowerCase(),
    firstName: first,
    lastName: last,
    displayName: `${first} ${last}`,
    position: '',
    role: 'admin',
    isActive: true,
    createdAt: SERVER_TIME,
    updatedAt: SERVER_TIME,
    lastLogin: null,
  };
}

// ------------------------------------------------------------ f. validators
// Each returns a readable English message, or null when the value is fine.

const CONTROL_CHAR = /[\x00-\x1f\x7f-\x9f]/;
const CODE = /^[A-Z0-9]{1,10}$/;

function textRule(label: string, value: unknown, max: number): string | null {
  if (typeof value !== 'string' || value.trim() === '') return `${label} is empty.`;
  if (Array.from(value.trim()).length > max) return `${label} must be ${max} characters or less.`;
  if (CONTROL_CHAR.test(value)) return `${label} must not contain control characters (such as line breaks).`;
  return null;
}

export function validateCompanyName(value: unknown): string | null {
  return textRule('Company name', value, 100);
}

/** Company abbreviation and both Job prefixes: 1-10 of A-Z and 0-9. */
export function validateCode(label: string, value: unknown): string | null {
  if (typeof value !== 'string' || value === '') return `${label} is empty.`;
  if (!CODE.test(value)) return `${label} must be 1-10 characters: capital letters A-Z and digits 0-9 only.`;
  return null;
}

export function validateStartNumber(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1 || value > 999) {
    return 'Job starting number must be a whole number from 1 to 999.';
  }
  return null;
}

export function validateEmail(label: string, value: unknown): string | null {
  if (normalizeSenderEmail(value) === null) return `${label} must be exactly one e-mail address (name@domain.tld).`;
  return null;
}

export function validateSystemName(value: unknown): string | null {
  if (normalizeSystemName(value) === null) {
    return 'System name must be 1-60 characters, without control characters or any of " < > \\.';
  }
  return null;
}

export function validatePersonName(label: string, value: unknown): string | null {
  return textRule(label, value, 50);
}

/** The installer's inputs, as seedLab.ts reads them from stdin. No password field. */
export interface SeedInput {
  companyName: string;
  companyAbbreviation: string;
  senderEmail: string;
  systemName: string;
  jobOrgPrefix: string;
  jobTypePrefix: string;
  jobStartNumber: number;
  yearlyReset: boolean;
  adminEmail: string;
  adminFirstName: string;
  adminLastName: string;
}

export const SEED_INPUT_FIELDS: readonly (keyof SeedInput)[] = [
  'companyName',
  'companyAbbreviation',
  'senderEmail',
  'systemName',
  'jobOrgPrefix',
  'jobTypePrefix',
  'jobStartNumber',
  'yearlyReset',
  'adminEmail',
  'adminFirstName',
  'adminLastName',
];

/** Every problem with the input, in field order ([] = valid). Unknown fields are refused. */
export function validateSeedInput(input: unknown): string[] {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return ['The input is not a JSON object.'];
  }
  const data = input as Record<string, unknown>;
  const problems: string[] = [];
  const unknown = Object.keys(data).filter((k) => !(SEED_INPUT_FIELDS as readonly string[]).includes(k));
  if (unknown.length > 0) problems.push(`Unknown input fields: ${unknown.join(', ')}.`);
  const checks: (string | null)[] = [
    validateCompanyName(data.companyName),
    validateCode('Company abbreviation', data.companyAbbreviation),
    validateEmail('Sender Gmail address', data.senderEmail),
    validateSystemName(data.systemName),
    validateCode('Job organization prefix', data.jobOrgPrefix),
    validateCode('Job type prefix', data.jobTypePrefix),
    validateStartNumber(data.jobStartNumber),
    typeof data.yearlyReset === 'boolean' ? null : 'Yearly reset must be true or false.',
    validateEmail('Admin e-mail', data.adminEmail),
    validatePersonName('Admin first name', data.adminFirstName),
    validatePersonName('Admin last name', data.adminLastName),
  ];
  for (const c of checks) if (c !== null) problems.push(c);
  return problems;
}

// ------------------------------------------------------------ g. compareDoc
export type DocStatus = 'missing' | 'same' | 'different';

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    return a.every((v, i) => deepEqual(v, b[i]));
  }
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  const protoA = Object.getPrototypeOf(a);
  const protoB = Object.getPrototypeOf(b);
  if (protoA !== Object.prototype && protoA !== null) return false; // e.g. a Timestamp: never equal
  if (protoB !== Object.prototype && protoB !== null) return false;
  const ka = Object.keys(a as object).sort();
  const kb = Object.keys(b as object).sort();
  if (!deepEqual(ka, kb)) return false;
  return ka.every((k) => deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]));
}

/**
 * 'missing' when there is no document; 'same' when every field but the
 * top-level server-time fields (createdAt, updatedAt) is equal (arrays in
 * order, no extra or missing field); otherwise 'different'.
 */
export function compareDoc(existing: unknown, intended: Record<string, unknown>): DocStatus {
  if (existing === undefined || existing === null) return 'missing';
  if (typeof existing !== 'object' || Array.isArray(existing)) return 'different';
  const strip = (doc: Record<string, unknown>) => {
    const copy: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(doc)) if (!SERVER_TIME_FIELDS.includes(k)) copy[k] = v;
    return copy;
  };
  return deepEqual(strip(existing as Record<string, unknown>), strip(intended)) ? 'same' : 'different';
}
