/**
 * Phase 98A1 — the rules of the sender e-mail settings
 * (functions/src/emailSettingsRules.ts, pure functions).
 */
import { describe, it, expect } from 'vitest';
import {
  EMAIL_SETTINGS_DOC,
  EMAIL_SETTINGS_MISSING_MESSAGE,
  normalizeSenderEmail,
  normalizeSystemName,
  parseEmailSettings,
  formatFromHeader,
  planEmailSettingsUpdate,
} from '../../../functions/src/emailSettingsRules';
import type { EmailSettings } from '../../../functions/src/emailSettingsRules';

const CRLF = String.fromCharCode(13, 10);
const LF = String.fromCharCode(10);
const TAB = String.fromCharCode(9);
const NUL = String.fromCharCode(0);

describe('the constants', () => {
  it('name the document and the missing-setting message', () => {
    expect(EMAIL_SETTINGS_DOC).toBe('system/emailSettings');
    expect(EMAIL_SETTINGS_MISSING_MESSAGE).toBe('The sender e-mail is not set. An admin must set it in Settings.');
  });
});

describe('normalizeSenderEmail', () => {
  it('accepts one plain address', () => {
    expect(normalizeSenderEmail('a@b.co')).toBe('a@b.co');
    expect(normalizeSenderEmail('lab.mail+lims@mail.example.co.th')).toBe('lab.mail+lims@mail.example.co.th');
  });

  it('trims and lower-cases', () => {
    expect(normalizeSenderEmail('A@B.CO ')).toBe('a@b.co');
    expect(normalizeSenderEmail('  Lab@Example.COM')).toBe('lab@example.com');
  });

  it('refuses two addresses', () => {
    expect(normalizeSenderEmail('two@x.com, y@z.com')).toBeNull();
    expect(normalizeSenderEmail('two@x.com,y@z.com')).toBeNull();
    expect(normalizeSenderEmail('two@x.com;y@z.com')).toBeNull();
  });

  it('refuses a display name or angle brackets', () => {
    expect(normalizeSenderEmail('Name <a@b.co>')).toBeNull();
    expect(normalizeSenderEmail('<a@b.co>')).toBeNull();
    expect(normalizeSenderEmail('"a"@b.co')).toBeNull();
  });

  it('refuses an address without a tld', () => {
    expect(normalizeSenderEmail('a@b')).toBeNull();
    expect(normalizeSenderEmail('a@b.c')).toBeNull();
  });

  it('refuses a header injected with CR/LF, and any inner whitespace', () => {
    expect(normalizeSenderEmail(`a@b.co${CRLF}Bcc:x`)).toBeNull();
    expect(normalizeSenderEmail(`a@b.co${LF}Bcc: x@y.com`)).toBeNull();
    expect(normalizeSenderEmail('a b@c.co')).toBeNull();
    expect(normalizeSenderEmail(`a${TAB}b@c.co`)).toBeNull();
    expect(normalizeSenderEmail(`a${NUL}@b.co`)).toBeNull();
  });

  it('refuses a missing or doubled @ and empty parts', () => {
    expect(normalizeSenderEmail('ab.co')).toBeNull();
    expect(normalizeSenderEmail('@b.co')).toBeNull();
    expect(normalizeSenderEmail('a@')).toBeNull();
    expect(normalizeSenderEmail('a@@b.co')).toBeNull();
    expect(normalizeSenderEmail('a@b@c.co')).toBeNull();
    expect(normalizeSenderEmail('a@.b.co')).toBeNull();
    expect(normalizeSenderEmail('a@b..co')).toBeNull();
    expect(normalizeSenderEmail('a@b.co.')).toBeNull();
  });

  it('refuses anything that is not a non-empty string', () => {
    expect(normalizeSenderEmail('')).toBeNull();
    expect(normalizeSenderEmail('   ')).toBeNull();
    expect(normalizeSenderEmail(undefined)).toBeNull();
    expect(normalizeSenderEmail(null)).toBeNull();
    expect(normalizeSenderEmail(42)).toBeNull();
    expect(normalizeSenderEmail({ senderEmail: 'a@b.co' })).toBeNull();
    expect(normalizeSenderEmail(['a@b.co'])).toBeNull();
  });

  it('allows at most 254 characters', () => {
    const domain = '@example.com'; // 12 characters
    const at254 = 'a'.repeat(254 - domain.length) + domain;
    expect(at254).toHaveLength(254);
    expect(normalizeSenderEmail(at254)).toBe(at254);
    expect(normalizeSenderEmail('a' + at254)).toBeNull();
  });
});

describe('normalizeSystemName', () => {
  it('trims and keeps the name as typed', () => {
    expect(normalizeSystemName('  SCS LIMS ')).toBe('SCS LIMS');
    expect(normalizeSystemName('ห้องปฏิบัติการ LIMS')).toBe('ห้องปฏิบัติการ LIMS');
  });

  it('refuses an empty name', () => {
    expect(normalizeSystemName('')).toBeNull();
    expect(normalizeSystemName('   ')).toBeNull();
  });

  it('allows 60 characters and refuses 61', () => {
    expect(normalizeSystemName('x'.repeat(60))).toBe('x'.repeat(60));
    expect(normalizeSystemName('x'.repeat(61))).toBeNull();
    // Spaces around the name do not count.
    expect(normalizeSystemName(` ${'x'.repeat(60)} `)).toBe('x'.repeat(60));
  });

  it('refuses a quote, angle brackets and a backslash', () => {
    expect(normalizeSystemName('SCS "LIMS"')).toBeNull();
    expect(normalizeSystemName('SCS <LIMS>')).toBeNull();
    expect(normalizeSystemName('SCS > LIMS')).toBeNull();
    expect(normalizeSystemName('SCS\\LIMS')).toBeNull();
  });

  it('refuses a newline or any other control character inside the name', () => {
    expect(normalizeSystemName(`SCS${LF}LIMS`)).toBeNull();
    expect(normalizeSystemName(`SCS${CRLF}Bcc: x@y.com`)).toBeNull();
    expect(normalizeSystemName(`SCS${TAB}LIMS`)).toBeNull();
    expect(normalizeSystemName(`SCS${NUL}LIMS`)).toBeNull();
  });

  it('refuses anything that is not a string', () => {
    expect(normalizeSystemName(undefined)).toBeNull();
    expect(normalizeSystemName(null)).toBeNull();
    expect(normalizeSystemName(7)).toBeNull();
  });
});

describe('parseEmailSettings', () => {
  it('is missing when there is no document', () => {
    expect(parseEmailSettings(undefined)).toEqual({ ok: false, reason: 'missing' });
    expect(parseEmailSettings(null)).toEqual({ ok: false, reason: 'missing' });
  });

  it('is invalid when either field fails its rule', () => {
    expect(parseEmailSettings({})).toEqual({ ok: false, reason: 'invalid' });
    expect(parseEmailSettings({ senderEmail: 'a@b.co' })).toEqual({ ok: false, reason: 'invalid' });
    expect(parseEmailSettings({ systemName: 'SCS LIMS' })).toEqual({ ok: false, reason: 'invalid' });
    expect(parseEmailSettings({ senderEmail: 'Name <a@b.co>', systemName: 'SCS LIMS' })).toEqual({
      ok: false,
      reason: 'invalid',
    });
    expect(parseEmailSettings({ senderEmail: 'a@b.co', systemName: '' })).toEqual({ ok: false, reason: 'invalid' });
    expect(parseEmailSettings('a@b.co')).toEqual({ ok: false, reason: 'invalid' });
  });

  it('returns the normalized settings when both fields pass', () => {
    expect(
      parseEmailSettings({ senderEmail: ' SCS.Lims1@Gmail.com ', systemName: ' SCS LIMS ', updatedBy: 'seed-script' })
    ).toEqual({ ok: true, settings: { senderEmail: 'scs.lims1@gmail.com', systemName: 'SCS LIMS' } });
  });
});

describe('formatFromHeader', () => {
  it('quotes the name and brackets the address', () => {
    expect(formatFromHeader({ senderEmail: 'a@b.co', systemName: 'Lab LIMS' })).toBe('"Lab LIMS" <a@b.co>');
  });
});

describe('planEmailSettingsUpdate', () => {
  const current: EmailSettings = { senderEmail: 'a@b.co', systemName: 'Old Name' };

  it('tests first when there are no valid settings yet', () => {
    expect(planEmailSettingsUpdate(null, { senderEmail: 'A@B.CO', systemName: ' New ' })).toEqual({
      action: 'save',
      settings: { senderEmail: 'a@b.co', systemName: 'New' },
      testFirst: true,
    });
  });

  it('does not test when only the name changes', () => {
    expect(planEmailSettingsUpdate(current, { senderEmail: 'a@b.co', systemName: 'New Name' })).toEqual({
      action: 'save',
      settings: { senderEmail: 'a@b.co', systemName: 'New Name' },
      testFirst: false,
    });
  });

  it('does not test when nothing changes', () => {
    expect(planEmailSettingsUpdate(current, { senderEmail: 'a@b.co', systemName: 'Old Name' })).toEqual({
      action: 'save',
      settings: current,
      testFirst: false,
    });
  });

  it('does not test when the sender differs only by case or spaces', () => {
    expect(planEmailSettingsUpdate(current, { senderEmail: '  A@B.Co ', systemName: 'Old Name' })).toEqual({
      action: 'save',
      settings: current,
      testFirst: false,
    });
  });

  it('tests first when the sender changes', () => {
    expect(planEmailSettingsUpdate(current, { senderEmail: 'c@d.co', systemName: 'Old Name' })).toEqual({
      action: 'save',
      settings: { senderEmail: 'c@d.co', systemName: 'Old Name' },
      testFirst: true,
    });
  });

  it('rejects an invalid sender, checked before the name', () => {
    expect(planEmailSettingsUpdate(current, { senderEmail: 'Name <a@b.co>', systemName: 'Old Name' })).toEqual({
      action: 'reject',
      field: 'senderEmail',
    });
    expect(planEmailSettingsUpdate(current, { senderEmail: 'a@b', systemName: '' })).toEqual({
      action: 'reject',
      field: 'senderEmail',
    });
    expect(planEmailSettingsUpdate(null, { systemName: 'Old Name' })).toEqual({ action: 'reject', field: 'senderEmail' });
  });

  it('rejects an invalid name', () => {
    expect(planEmailSettingsUpdate(current, { senderEmail: 'a@b.co', systemName: 'x'.repeat(61) })).toEqual({
      action: 'reject',
      field: 'systemName',
    });
    expect(planEmailSettingsUpdate(current, { senderEmail: 'a@b.co', systemName: 'A "B"' })).toEqual({
      action: 'reject',
      field: 'systemName',
    });
    expect(planEmailSettingsUpdate(null, { senderEmail: 'a@b.co' })).toEqual({ action: 'reject', field: 'systemName' });
  });

  it('rejects input that is not an object (the live callable can be sent anything)', () => {
    expect(planEmailSettingsUpdate(current, undefined)).toEqual({ action: 'reject', field: 'senderEmail' });
    expect(planEmailSettingsUpdate(current, null)).toEqual({ action: 'reject', field: 'senderEmail' });
    expect(planEmailSettingsUpdate(current, 'a@b.co')).toEqual({ action: 'reject', field: 'senderEmail' });
  });
});
