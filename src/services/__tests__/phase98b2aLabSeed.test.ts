/**
 * Phase 98B2a - the installer's lab seed data (scripts/installer/labSeed.ts)
 * against the app's own definitions.
 *
 * The twin guard (owner ruling R3): the role documents the installer writes
 * must carry exactly the app's permission lists and role names, or the first
 * admin would be refused by firestore.rules (which fail closed on roles/<role>).
 * labSeed.ts copies the lists literally (it cannot import roleService under
 * tsx), so this test is what keeps the copies honest.
 */

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';
import { DEFAULT_ROLE_PERMISSIONS, STANDARD_USER_ROLE_NAME } from '../roleService';
import { DEFAULT_COMPANY_INFO } from '../companyInfoService';
import { validateJobIdSettings } from '../jobIdService';
import { parseEmailSettings } from '../../../functions/src/emailSettingsRules';
import {
  ROLE_DOCS,
  SERVER_TIME,
  SERVER_TIME_FIELDS,
  buildAdminProfile,
  buildCompanyInfo,
  buildEmailSettings,
  buildJobIdSettings,
  compareDoc,
  validateCode,
  validateCompanyName,
  validateEmail,
  validatePersonName,
  validateSeedInput,
  validateStartNumber,
  validateSystemName,
} from '../../../scripts/installer/labSeed';

const ROOT = resolve(__dirname, '../../..');
const source = (rel: string) => readFileSync(resolve(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

/** The body of `initializeSystemRoles` in roleService.ts. */
function initializeSystemRolesBody(): string {
  const text = source('src/services/roleService.ts');
  const start = text.indexOf('async initializeSystemRoles()');
  expect(start).toBeGreaterThan(0);
  const end = text.indexOf('} catch (error)', start);
  expect(end).toBeGreaterThan(start);
  return text.slice(start, end);
}

/** The setDoc object literal for roles/<id> inside initializeSystemRoles, as text. */
function roleBlock(id: 'admin' | 'staff'): string {
  const body = initializeSystemRolesBody();
  const start = body.indexOf(`setDoc(doc(db, 'roles', '${id}'), {`);
  expect(start).toBeGreaterThan(0);
  const end = body.indexOf('});', start);
  return body.slice(start, end);
}

/** Field names of a `{ ... }` object literal given as text (top level, one field per line). */
function literalKeys(block: string): string[] {
  return [...block.matchAll(/^\s{2,}([A-Za-z]+):/gm)].map((m) => m[1]);
}

/** Every key path of a nested plain object, e.g. "address.city". */
function keyPaths(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v !== null && typeof v === 'object' && !Array.isArray(v)
      ? keyPaths(v as Record<string, unknown>, `${prefix}${k}.`)
      : [`${prefix}${k}`]
  );
}

const withoutServerTime = (keys: string[]) => keys.filter((k) => !SERVER_TIME_FIELDS.includes(k));

describe('ROLE_DOCS - twin of the app roles (ruling R3)', () => {
  it('admin permissions deep-equal DEFAULT_ROLE_PERMISSIONS.admin (same order)', () => {
    expect(ROLE_DOCS.admin.permissions).toEqual(DEFAULT_ROLE_PERMISSIONS.admin);
  });

  it('staff permissions deep-equal DEFAULT_ROLE_PERMISSIONS.standardUser (same order)', () => {
    expect(ROLE_DOCS.staff.permissions).toEqual(DEFAULT_ROLE_PERMISSIONS.standardUser);
  });

  it('names and descriptions equal initializeSystemRoles', () => {
    const admin = roleBlock('admin');
    expect(admin).toContain(`name: '${ROLE_DOCS.admin.name}',`);
    expect(admin).toContain(`description: '${ROLE_DOCS.admin.description}',`);
    const staff = roleBlock('staff');
    expect(staff).toContain('name: STANDARD_USER_ROLE_NAME,');
    expect(ROLE_DOCS.staff.name).toBe(STANDARD_USER_ROLE_NAME);
    expect(staff).toContain(`description: '${ROLE_DOCS.staff.description}',`);
  });

  it('field names, isSystemRole and createdBy equal initializeSystemRoles', () => {
    for (const id of ['admin', 'staff'] as const) {
      const block = roleBlock(id);
      expect(Object.keys(ROLE_DOCS[id]).sort()).toEqual(literalKeys(block).sort());
      expect(block).toContain('isSystemRole: true,');
      expect(ROLE_DOCS[id].isSystemRole).toBe(true);
      expect(block).toContain("createdBy: 'system',");
      expect(ROLE_DOCS[id].createdBy).toBe('system');
      expect(block).toContain('createdAt: serverTimestamp(),');
      expect(block).toContain('updatedAt: serverTimestamp(),');
      expect(ROLE_DOCS[id].createdAt).toBe(SERVER_TIME);
      expect(ROLE_DOCS[id].updatedAt).toBe(SERVER_TIME);
    }
  });
});

describe('buildCompanyInfo', () => {
  const built = buildCompanyInfo(' Acme Calibration ', 'ACM');

  it('has DEFAULT_COMPANY_INFO keys + companyAbbreviation + updatedBy (deep), plus server-time fields', () => {
    const expected = [...keyPaths(DEFAULT_COMPANY_INFO as Record<string, unknown>), 'companyAbbreviation', 'updatedBy'];
    expect(withoutServerTime(keyPaths(built)).sort()).toEqual(expected.sort());
    expect(keyPaths(built).filter((k) => SERVER_TIME_FIELDS.includes(k)).sort()).toEqual(['createdAt', 'updatedAt']);
    expect(built.createdAt).toBe(SERVER_TIME);
    expect(built.updatedAt).toBe(SERVER_TIME);
  });

  it('fills name and abbreviation, keeps every other default value, updatedBy installer', () => {
    expect(built.companyName).toBe('Acme Calibration');
    expect(built.companyAbbreviation).toBe('ACM');
    expect(built.updatedBy).toBe('installer');
    const { companyName: _n, ...rest } = DEFAULT_COMPANY_INFO;
    for (const [k, v] of Object.entries(rest)) {
      expect((built as Record<string, unknown>)[k]).toEqual(v);
    }
  });

  it('gives fresh nested objects on each call', () => {
    const a = buildCompanyInfo('A', 'A');
    const b = buildCompanyInfo('B', 'B');
    expect(a.address).not.toBe(b.address);
  });
});

describe('buildJobIdSettings', () => {
  const built = buildJobIdSettings('LAB', 'CAL', 25, true, 2026);

  it('has exactly the five JobIdSettings fields', () => {
    expect(Object.keys(built).sort()).toEqual(
      ['currentSequence', 'currentYear', 'jobTypePrefix', 'organizationPrefix', 'yearlyReset'].sort()
    );
    const typeText = source('src/types/index.ts');
    const start = typeText.indexOf('export interface JobIdSettings {');
    const block = typeText.slice(start, typeText.indexOf('}', start));
    expect(literalKeys(block).sort()).toEqual(Object.keys(built).sort());
  });

  it('passes the app validation and stores the typed start number as currentSequence', () => {
    expect(validateJobIdSettings(built)).toEqual([]);
    expect(built.currentSequence).toBe(25);
    expect(built.currentYear).toBe(2026);
    expect(built.yearlyReset).toBe(true);
    expect(validateJobIdSettings(buildJobIdSettings('A1', 'B2', 1, false, 2026))).toEqual([]);
    expect(validateJobIdSettings(buildJobIdSettings('A1', 'B2', 999, false, 2026))).toEqual([]);
  });
});

describe('buildEmailSettings', () => {
  it('is accepted by parseEmailSettings, normalized, updatedBy installer', () => {
    const built = buildEmailSettings('  Lab.Sender@Gmail.com ', ' Acme LIMS ');
    const parsed = parseEmailSettings(built);
    expect(parsed).toEqual({ ok: true, settings: { senderEmail: 'lab.sender@gmail.com', systemName: 'Acme LIMS' } });
    expect(built.updatedBy).toBe('installer');
    expect(built.updatedAt).toBe(SERVER_TIME);
    expect(Object.keys(built).sort()).toEqual(['senderEmail', 'systemName', 'updatedAt', 'updatedBy']);
  });

  it('throws on an invalid sender or name', () => {
    expect(() => buildEmailSettings('a@b.com, c@d.com', 'X')).toThrow();
    expect(() => buildEmailSettings('a@b.com', 'bad <name>')).toThrow();
  });
});

describe('buildAdminProfile', () => {
  it('has exactly the userService.createUserProfile fields', () => {
    const text = source('src/services/userService.ts');
    const start = text.indexOf('async createUserProfile(');
    const litStart = text.indexOf('const userData = {', start);
    const block = text.slice(litStart, text.indexOf('};', litStart));
    const built = buildAdminProfile(' Admin@Lab.Example.com ', ' Somchai ', ' Jaidee ');
    expect(Object.keys(built).sort()).toEqual(literalKeys(block).sort());
    expect(built).toEqual({
      email: 'admin@lab.example.com',
      firstName: 'Somchai',
      lastName: 'Jaidee',
      displayName: 'Somchai Jaidee',
      position: '',
      role: 'admin',
      isActive: true,
      createdAt: SERVER_TIME,
      updatedAt: SERVER_TIME,
      lastLogin: null,
    });
  });
});

describe('validators', () => {
  it('company name: non-blank, <= 100, no control characters', () => {
    expect(validateCompanyName('Acme')).toBeNull();
    expect(validateCompanyName('ก'.repeat(100))).toBeNull();
    for (const bad of ['', '   ', 'x'.repeat(101), 'a\nb', 'a\tb', 42, undefined]) {
      expect(validateCompanyName(bad)).toEqual(expect.any(String));
    }
  });

  it('abbreviation and prefixes: ^[A-Z0-9]+$, 1-10 characters', () => {
    for (const ok of ['A', 'CAL', 'LAB01', 'ABCDEFGHIJ']) expect(validateCode('Prefix', ok)).toBeNull();
    for (const bad of ['', 'cal', 'Cal', 'AB-C', 'A B', ' CAL', 'ABCDEFGHIJK', 'ก', 7, null]) {
      expect(validateCode('Prefix', bad)).toEqual(expect.any(String));
    }
  });

  it('start number: integer 1-999', () => {
    for (const ok of [1, 2, 500, 999]) expect(validateStartNumber(ok)).toBeNull();
    for (const bad of [0, 1000, -1, 1.5, '1', NaN, undefined]) {
      expect(validateStartNumber(bad)).toEqual(expect.any(String));
    }
  });

  it('e-mail: exactly one address', () => {
    expect(validateEmail('Admin e-mail', 'a@b.co')).toBeNull();
    for (const bad of ['', 'a@b.com, c@d.com', 'a@b.com;c@d.com', 'a@b.com c@d.com', 'ab.com', 'a@b', '"A" <a@b.com>']) {
      expect(validateEmail('Admin e-mail', bad)).toEqual(expect.any(String));
    }
  });

  it('system name and person names', () => {
    expect(validateSystemName('Acme LIMS')).toBeNull();
    for (const bad of ['', 'x'.repeat(61), 'a<b', 'a"b']) expect(validateSystemName(bad)).toEqual(expect.any(String));
    expect(validatePersonName('First name', 'Somchai')).toBeNull();
    expect(validatePersonName('First name', 'x'.repeat(50))).toBeNull();
    for (const bad of ['', '  ', 'x'.repeat(51), 'a\u0000b']) {
      expect(validatePersonName('First name', bad)).toEqual(expect.any(String));
    }
  });

  it('validateSeedInput: valid input, unknown field (e.g. a password) refused', () => {
    const good = {
      companyName: 'Acme', companyAbbreviation: 'ACM', senderEmail: 'lab@gmail.com', systemName: 'Acme LIMS',
      jobOrgPrefix: 'ACM', jobTypePrefix: 'CAL', jobStartNumber: 1, yearlyReset: true,
      adminEmail: 'admin@acme.co.th', adminFirstName: 'Somchai', adminLastName: 'Jaidee',
    };
    expect(validateSeedInput(good)).toEqual([]);
    expect(validateSeedInput({ ...good, appPassword: 'x' })).toHaveLength(1);
    expect(validateSeedInput({ ...good, jobStartNumber: 0, jobTypePrefix: 'cal' })).toHaveLength(2);
    expect(validateSeedInput({ ...good, yearlyReset: 'yes' })).toHaveLength(1);
    expect(validateSeedInput(null)).toHaveLength(1);
    expect(validateSeedInput([])).toHaveLength(1);
  });
});

describe('compareDoc', () => {
  const intended = ROLE_DOCS.admin as unknown as Record<string, unknown>;
  const stored = () => ({
    ...JSON.parse(JSON.stringify(ROLE_DOCS.admin)),
    createdAt: { seconds: 1, nanoseconds: 0 },
    updatedAt: new Date(),
  });

  it('missing when there is no document', () => {
    expect(compareDoc(undefined, intended)).toBe('missing');
    expect(compareDoc(null, intended)).toBe('missing');
  });

  it('same when only the server-time fields differ', () => {
    expect(compareDoc(stored(), intended)).toBe('same');
    const company = buildCompanyInfo('Acme', 'ACM');
    expect(compareDoc({ ...JSON.parse(JSON.stringify(company)), createdAt: 1, updatedAt: 2 }, company)).toBe('same');
  });

  it('different when one permission is removed, reordered, or a field changed / added', () => {
    const removed = stored();
    removed.permissions = removed.permissions.slice(1);
    expect(compareDoc(removed, intended)).toBe('different');
    const reordered = stored();
    reordered.permissions = [...reordered.permissions].reverse();
    expect(compareDoc(reordered, intended)).toBe('different');
    expect(compareDoc({ ...stored(), name: 'Admin' }, intended)).toBe('different');
    expect(compareDoc({ ...stored(), extra: 1 }, intended)).toBe('different');
    const company = buildCompanyInfo('Acme', 'ACM');
    const changed = JSON.parse(JSON.stringify(company));
    changed.address.city = 'Bangkok';
    expect(compareDoc(changed, company)).toBe('different');
    expect(compareDoc('text', intended)).toBe('different');
  });
});
