/**
 * Phase 75 — the rules of signing in with an emailed code
 * (functions/src/loginCodeRules.ts, pure functions).
 */
import { describe, it, expect } from 'vitest';
import {
  CODE_TTL_MS,
  MAX_WRONG_TRIES,
  RESEND_WAIT_MS,
  MAX_CODES_PER_HOUR,
  normalizeEmail,
  emailKey,
  newCode,
  newSalt,
  hashCode,
  codeMatches,
  canSendNow,
  checkCodeAttempt,
} from '../../../functions/src/loginCodeRules';

const T0 = 1_800_000_000_000;
const SECOND = 1000;
const MINUTE = 60 * SECOND;

describe('the agreed limits', () => {
  it('are 10 minutes, 5 wrong tries, 60 seconds, 5 codes per hour', () => {
    expect(CODE_TTL_MS).toBe(10 * MINUTE);
    expect(MAX_WRONG_TRIES).toBe(5);
    expect(RESEND_WAIT_MS).toBe(60 * SECOND);
    expect(MAX_CODES_PER_HOUR).toBe(5);
  });
});

describe('newCode', () => {
  it('is always exactly 6 digits, leading zeros kept', () => {
    const codes = Array.from({ length: 20000 }, () => newCode());
    for (const code of codes) expect(code).toMatch(/^\d{6}$/);
    expect(codes.some((code) => code.startsWith('0'))).toBe(true);
  });
});

describe('hashCode / newSalt', () => {
  it('a salt is 16 random bytes in hex', () => {
    const salt = newSalt();
    expect(salt).toMatch(/^[0-9a-f]{32}$/);
    expect(newSalt()).not.toBe(salt);
  });

  it('the hash is sha256 hex, does not contain the code, and depends on the salt', () => {
    const hash = hashCode('123456', 'aa');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toContain('123456');
    expect(hashCode('123456', 'bb')).not.toBe(hash);
  });
});

describe('codeMatches', () => {
  const salt = 'ab'.repeat(16);
  const hash = hashCode('123456', salt);

  it('is true for the right code', () => {
    expect(codeMatches('123456', salt, hash)).toBe(true);
  });

  it('is false for a wrong code', () => {
    expect(codeMatches('123457', salt, hash)).toBe(false);
  });

  it.each(['12345', '1234567', 'abcdef', '', ' 123456', '123456 ', '12345６', '123456\n'])(
    'is false for %j (not exactly 6 digits)',
    (code) => {
      expect(codeMatches(code, salt, hash)).toBe(false);
    }
  );

  it('is false for anything that is not a string', () => {
    expect(codeMatches(123456, salt, hash)).toBe(false);
    expect(codeMatches(undefined, salt, hash)).toBe(false);
    expect(codeMatches(null, salt, hash)).toBe(false);
    expect(codeMatches(['123456'], salt, hash)).toBe(false);
  });

  it('is false when the stored hash has the wrong length, instead of throwing', () => {
    expect(codeMatches('123456', salt, 'abcd')).toBe(false);
    expect(codeMatches('123456', salt, '')).toBe(false);
  });

  it('is false with the right code but another salt', () => {
    expect(codeMatches('123456', 'cd'.repeat(16), hash)).toBe(false);
  });
});

describe('normalizeEmail', () => {
  it('trims and lower-cases', () => {
    expect(normalizeEmail('  User.Name@Example.COM ')).toBe('user.name@example.com');
  });

  it.each(['', '   ', 'no-at-sign', '@example.com', 'user@', 'a@b@c.com', '@'])('is null for %j', (raw) => {
    expect(normalizeEmail(raw)).toBeNull();
  });

  it('is null for anything that is not a string', () => {
    expect(normalizeEmail(undefined)).toBeNull();
    expect(normalizeEmail(null)).toBeNull();
    expect(normalizeEmail(42)).toBeNull();
    expect(normalizeEmail({ email: 'a@b.com' })).toBeNull();
  });
});

describe('emailKey', () => {
  it('is the same for " A@B.com " and "a@b.com"', () => {
    expect(emailKey(' A@B.com ')).toBe(emailKey('a@b.com'));
  });

  it('is sha256 hex and differs between emails', () => {
    expect(emailKey('a@b.com')).toMatch(/^[0-9a-f]{64}$/);
    expect(emailKey('a@b.com')).not.toBe(emailKey('c@b.com'));
  });
});

describe('canSendNow', () => {
  it('allows the first send', () => {
    expect(canSendNow([], T0)).toEqual({ ok: true, pruned: [] });
  });

  it('refuses a second send at +59 s', () => {
    expect(canSendNow([T0], T0 + 59 * SECOND)).toEqual({ ok: false, waitSeconds: 1, pruned: [T0] });
  });

  it('allows a second send at +60 s', () => {
    expect(canSendNow([T0], T0 + 60 * SECOND)).toEqual({ ok: true, pruned: [T0] });
  });

  it('rounds the wait up to a whole second', () => {
    const result = canSendNow([T0], T0 + 500);
    expect(result).toMatchObject({ ok: false, waitSeconds: 60 });
  });

  const fiveSends = [0, 2, 4, 6, 8].map((m) => T0 + m * MINUTE);

  it('refuses a 6th send inside one hour, even long after the last send', () => {
    const now = T0 + 30 * MINUTE;
    expect(canSendNow(fiveSends, now)).toEqual({
      ok: false,
      waitSeconds: 30 * 60 + 1,
      pruned: fiveSends,
    });
  });

  it('still refuses when the oldest is exactly 60 minutes old', () => {
    expect(canSendNow(fiveSends, T0 + 60 * MINUTE).ok).toBe(false);
  });

  it('allows it again once the oldest is more than 60 minutes old, and drops that send', () => {
    const now = T0 + 60 * MINUTE + 1;
    expect(canSendNow(fiveSends, now)).toEqual({ ok: true, pruned: fiveSends.slice(1) });
  });

  it('counts sends whatever order they are stored in', () => {
    const shuffled = [fiveSends[3], fiveSends[0], fiveSends[4], fiveSends[1], fiveSends[2]];
    expect(canSendNow(shuffled, T0 + 30 * MINUTE).ok).toBe(false);
    expect(canSendNow([T0 + 5 * MINUTE, T0], T0 + 5 * MINUTE + 59 * SECOND).ok).toBe(false);
  });

  it('ignores stored values that are not times', () => {
    const stored = [undefined, null, 'x', NaN, T0] as unknown as number[];
    expect(canSendNow(stored, T0 + 60 * SECOND)).toEqual({ ok: true, pruned: [T0] });
  });
});

describe('checkCodeAttempt', () => {
  const salt = 'ef'.repeat(16);
  const live = {
    uid: 'user-1',
    codeHash: hashCode('654321', salt),
    salt,
    expiresAt: T0 + CODE_TTL_MS,
    triesLeft: MAX_WRONG_TRIES,
  };

  it('accepts the right code and names the uid', () => {
    expect(checkCodeAttempt(live, '654321', T0)).toEqual({ outcome: 'accepted', uid: 'user-1' });
  });

  it('counts a wrong code', () => {
    expect(checkCodeAttempt(live, '000000', T0)).toEqual({ outcome: 'wrong', triesLeft: 4 });
  });

  it('counts a malformed code as a wrong try', () => {
    expect(checkCodeAttempt(live, 'abc', T0)).toEqual({ outcome: 'wrong', triesLeft: 4 });
    expect(checkCodeAttempt(live, undefined, T0)).toEqual({ outcome: 'wrong', triesLeft: 4 });
  });

  it('the 5th wrong try leaves 0 tries, and then even the right code is refused', () => {
    let state = { ...live };
    for (const expected of [4, 3, 2, 1, 0]) {
      const result = checkCodeAttempt(state, '000000', T0);
      expect(result).toEqual({ outcome: 'wrong', triesLeft: expected });
      state = { ...state, triesLeft: expected };
    }
    expect(checkCodeAttempt(state, '654321', T0)).toEqual({ outcome: 'refused' });
  });

  it('the right code still works after 4 wrong tries', () => {
    expect(checkCodeAttempt({ ...live, triesLeft: 1 }, '654321', T0)).toEqual({ outcome: 'accepted', uid: 'user-1' });
  });

  it('accepts until the last millisecond and refuses from the 10-minute mark', () => {
    expect(checkCodeAttempt(live, '654321', T0 + CODE_TTL_MS - 1).outcome).toBe('accepted');
    expect(checkCodeAttempt(live, '654321', T0 + CODE_TTL_MS)).toEqual({ outcome: 'refused' });
  });

  it('a wrong code on an expired entry is refused and not counted', () => {
    expect(checkCodeAttempt(live, '000000', T0 + CODE_TTL_MS)).toEqual({ outcome: 'refused' });
  });

  it('refuses when the code fields are gone (single use: nothing left to match)', () => {
    expect(checkCodeAttempt({ uid: 'user-1', sendTimes: [T0] } as object, '654321', T0)).toEqual({
      outcome: 'refused',
    });
  });

  it('refuses a missing doc and an entry for an email with no account', () => {
    expect(checkCodeAttempt({}, '654321', T0)).toEqual({ outcome: 'refused' });
    expect(checkCodeAttempt({ uid: null }, '654321', T0)).toEqual({ outcome: 'refused' });
    expect(checkCodeAttempt({ ...live, uid: null }, '654321', T0)).toEqual({ outcome: 'refused' });
    expect(checkCodeAttempt({ ...live, uid: '' }, '654321', T0)).toEqual({ outcome: 'refused' });
  });

  it('refuses when a stored field has the wrong type', () => {
    expect(checkCodeAttempt({ ...live, expiresAt: String(T0 + CODE_TTL_MS) }, '654321', T0)).toEqual({
      outcome: 'refused',
    });
    expect(checkCodeAttempt({ ...live, triesLeft: '5' }, '654321', T0)).toEqual({ outcome: 'refused' });
  });
});
