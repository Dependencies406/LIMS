/**
 * Customer portal codes (Phase 46B-1): generation, normalisation, formatting,
 * and agreement with the Cloud Function's twin.
 *
 * The cross-package import below is deliberate and is allowed ONLY in tests
 * (the convention set by certificateNumberGeneratorService.test.ts). The app
 * and the function each carry their own normalizePortalCode; the last block
 * of this file is the only executable check that the two still agree.
 */

import { describe, it, expect } from 'vitest';
import { randomBytes as nodeRandomBytes } from 'node:crypto';
import {
  PORTAL_CODE_ALPHABET,
  PORTAL_CODE_LENGTH,
  generatePortalCode,
  normalizePortalCode,
  formatPortalCode,
} from '../portalCode';
import {
  PORTAL_CODE_ALPHABET as FN_ALPHABET,
  PORTAL_CODE_LENGTH as FN_LENGTH,
  normalizePortalCode as fnNormalize,
} from '../../../functions/src/portalCode';

const realBytes = (n: number) => new Uint8Array(nodeRandomBytes(n));

/** A byte source that hands out a fixed script, recording each request size. */
function scripted(bytes: number[]) {
  let pos = 0;
  const requests: number[] = [];
  const source = (n: number) => {
    requests.push(n);
    const out = bytes.slice(pos, pos + n);
    pos += n;
    return new Uint8Array(out);
  };
  return { source, requests };
}

describe('generatePortalCode', () => {
  it('produces 10 characters, all from the alphabet', () => {
    for (let i = 0; i < 500; i++) {
      const code = generatePortalCode(realBytes);
      expect(code).toHaveLength(PORTAL_CODE_LENGTH);
      for (const ch of code) expect(PORTAL_CODE_ALPHABET).toContain(ch);
    }
  });

  it('never produces 0, O, 1 or I', () => {
    const all = Array.from({ length: 2000 }, () => generatePortalCode(realBytes)).join('');
    expect(all).not.toMatch(/[0O1I]/);
  });

  it('the alphabet itself is 32 distinct characters without 0/O/1/I', () => {
    expect(PORTAL_CODE_ALPHABET).toHaveLength(32);
    expect(new Set(PORTAL_CODE_ALPHABET).size).toBe(32);
    expect(PORTAL_CODE_ALPHABET).not.toMatch(/[0O1I]/);
  });

  it('maps bytes 0-223 onto the alphabet by byte % 32', () => {
    const { source } = scripted([0, 1, 31, 32, 63, 64, 100, 191, 192, 223]);
    const a = PORTAL_CODE_ALPHABET;
    expect(generatePortalCode(source)).toBe(
      a[0] + a[1] + a[31] + a[0] + a[31] + a[0] + a[100 % 32] + a[31] + a[0] + a[31]
    );
  });

  it('redraws bytes >= 224 (224 = 7 × 32) instead of using them', () => {
    // First round: 4 usable bytes among 6 rejected ones. Second round asks for
    // the 6 still missing.
    const { source, requests } = scripted([
      224, 0, 255, 1, 230, 2, 240, 3, 250, 225,
      4, 5, 6, 7, 8, 9,
    ]);
    const code = generatePortalCode(source);
    expect(code).toBe(
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => PORTAL_CODE_ALPHABET[i]).join('')
    );
    expect(requests).toEqual([10, 6]);
  });

  it('accepts 223 and rejects 224 — the exact boundary', () => {
    const { source } = scripted([224, 223, 223, 223, 223, 223, 223, 223, 223, 223, 223]);
    expect(generatePortalCode(source)).toBe(PORTAL_CODE_ALPHABET[31].repeat(10));
  });

  it('throws instead of looping forever when the source only returns unusable bytes', () => {
    expect(() => generatePortalCode((n) => new Uint8Array(n).fill(255))).toThrow(/unusable bytes/);
  });

  it('its output is already normalised', () => {
    for (let i = 0; i < 200; i++) {
      const code = generatePortalCode(realBytes);
      expect(normalizePortalCode(code)).toBe(code);
    }
  });
});

describe('normalizePortalCode', () => {
  it('upper-cases and removes the dash', () => {
    expect(normalizePortalCode('abcde-fghjk')).toBe('ABCDEFGHJK');
  });

  it('removes spaces, including leading and trailing ones', () => {
    expect(normalizePortalCode(' ABCDE FGHJK ')).toBe('ABCDEFGHJK');
  });

  it('removes a non-breaking space and Unicode dashes a phone or mail client may substitute', () => {
    expect(normalizePortalCode('ABCDE FGHJK')).toBe('ABCDEFGHJK');
    expect(normalizePortalCode('ABCDE–FGHJK')).toBe('ABCDEFGHJK'); // en dash
    expect(normalizePortalCode('ABCDE—FGHJK')).toBe('ABCDEFGHJK'); // em dash
  });

  it('rejects 9 and 11 characters', () => {
    expect(normalizePortalCode('ABCDE-FGHJ')).toBeNull();
    expect(normalizePortalCode('ABCDE-FGHJKL')).toBeNull();
  });

  it.each(['O', '0', '1', 'I'])("rejects a code containing '%s'", (ch) => {
    expect(normalizePortalCode(`ABCDE-FGHJ${ch}`)).toBeNull();
    expect(normalizePortalCode(`ABCDE-FGHJ${ch.toLowerCase()}`)).toBeNull();
  });

  it('rejects empty, punctuation and non-string input', () => {
    expect(normalizePortalCode('')).toBeNull();
    expect(normalizePortalCode('-----------')).toBeNull();
    expect(normalizePortalCode('ABCDE_FGHJK')).toBeNull();
    expect(normalizePortalCode('ABCDE.FGHJK')).toBeNull();
    expect(normalizePortalCode(undefined as unknown as string)).toBeNull();
    expect(normalizePortalCode(1234567890 as unknown as string)).toBeNull();
  });

  it('never upper-cases a non-ASCII look-alike into a valid character', () => {
    // 'ſ'.toUpperCase() === 'S' and 'ß'.toUpperCase() === 'SS'.
    expect(normalizePortalCode('ABCDEFGHJſ')).toBeNull();
    expect(normalizePortalCode('ABCDEFGHß')).toBeNull();
  });
});

describe('formatPortalCode', () => {
  it("shows a stored code as 'XXXXX-XXXXX'", () => {
    expect(formatPortalCode('ABCDEFGHJK')).toBe('ABCDE-FGHJK');
  });

  it('round-trips with normalizePortalCode', () => {
    for (let i = 0; i < 200; i++) {
      const code = generatePortalCode(realBytes);
      const shown = formatPortalCode(code);
      expect(shown).toMatch(/^[A-Z2-9]{5}-[A-Z2-9]{5}$/);
      expect(normalizePortalCode(shown)).toBe(code);
      expect(formatPortalCode(shown)).toBe(shown);
    }
  });

  it('returns a value that is not a valid code unchanged', () => {
    expect(formatPortalCode('not a code')).toBe('not a code');
  });
});

describe('twin agreement with functions/src/portalCode.ts', () => {
  it('has the same alphabet and length', () => {
    expect(FN_ALPHABET).toBe(PORTAL_CODE_ALPHABET);
    expect(FN_LENGTH).toBe(PORTAL_CODE_LENGTH);
  });

  it('normalises every input exactly as the app does', () => {
    const inputs = [
      'abcde-fghjk', ' ABCDE FGHJK ', 'ABCDE FGHJK', 'ABCDE–FGHJK', 'ABCDE—FGHJK',
      'ABCDE-FGHJ', 'ABCDE-FGHJKL', 'ABCDE-FGHJO', 'ABCDE-FGHJ0', 'ABCDE-FGHJ1', 'ABCDE-FGHJI',
      '', '-----------', 'ABCDE_FGHJK', 'ABCDEFGHJſ', 'ABCDEFGHß', 'zzzzz zzzzz', '22222-99999',
      ...Array.from({ length: 200 }, () => formatPortalCode(generatePortalCode(realBytes)).toLowerCase()),
    ];
    for (const input of inputs) {
      expect(fnNormalize(input)).toBe(normalizePortalCode(input));
    }
  });
});
