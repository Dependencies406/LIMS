/**
 * Job numbers (Phase 46C) — the numbering rules the allocateJobNumber Cloud
 * Function uses, and agreement with the browser's preview.
 *
 * The cross-package import below is deliberate and is allowed ONLY in tests.
 * Application code must not import across `src/` and `functions/` (they are
 * separate packages that bundle separately) — which is exactly why the
 * formatter is duplicated, and why the twin-agreement test below exists. Same
 * arrangement as certificateNumberGeneratorService.test.ts.
 */

import { describe, it, expect, vi } from 'vitest';

// The module under test — imported across packages, in a test only.
import {
  MAX_JOB_SEQUENCE,
  formatJobNumber,
  startPoint,
  jobNumberLedgerId,
  isValidLedgerId,
} from '../../../functions/src/jobNumberMath';

// jobIdService imports the Firebase wiring; formatJobId never touches it.
vi.mock('../firebase', () => ({
  db: {},
  doc: vi.fn(),
  getDoc: vi.fn(),
  setDoc: vi.fn(),
}));

import { formatJobId } from '../jobIdService';

describe('formatJobNumber — twin agreement with the browser preview (formatJobId)', () => {
  const cases: Array<[string, string, number, number]> = [
    ['CPN', 'CAL', 2025, 1],
    ['CPN', 'CAL', 2026, 7],
    ['SCS', 'CAL', 2026, 11],
    ['SCS', 'CAL', 2026, 100],
    ['SCS', 'CAL', 2026, 999],
    ['A', 'B', 2000, 42],
    ['ORGPREFIX1', 'TYPEPREF10', 2099, 500],
    ['X1', 'Y2', 2100, 10],
    // Above the cap both print the number in full; the function never issues it.
    ['CPN', 'CAL', 2026, 1000],
  ];

  it.each(cases)('%s-%s, year %i, sequence %i', (organizationPrefix, jobTypePrefix, year, sequence) => {
    const server = formatJobNumber({ organizationPrefix, jobTypePrefix, year, sequence });
    const browser = formatJobId({
      organizationPrefix,
      jobTypePrefix,
      currentYear: year,
      currentSequence: sequence,
      yearlyReset: true,
    });
    expect(server).toBe(browser);
  });

  it('pads the running number to three digits: 7 -> 007', () => {
    expect(formatJobNumber({ organizationPrefix: 'CPN', jobTypePrefix: 'CAL', year: 2026, sequence: 7 })).toBe(
      'CPN-CAL-26007'
    );
  });

  it('caps a year at 999 numbers', () => {
    expect(MAX_JOB_SEQUENCE).toBe(999);
  });
});

describe('startPoint — where the search for a free number starts', () => {
  // 31 Dec 2025 17:00 UTC is 1 Jan 2026 00:00 in Bangkok (UTC+7).
  const lastSecondOf2025InBangkok = new Date(Date.UTC(2025, 11, 31, 16, 59, 59));
  const firstSecondOf2026InBangkok = new Date(Date.UTC(2025, 11, 31, 17, 0, 0));

  it('continues the stored counter within the same lab year', () => {
    expect(
      startPoint({ currentYear: 2025, currentSequence: 42, yearlyReset: true }, lastSecondOf2025InBangkok)
    ).toEqual({ year: 2025, sequence: 42 });
  });

  it('rolls over to sequence 1 of the new year at Bangkok midnight on 1 January', () => {
    expect(
      startPoint({ currentYear: 2025, currentSequence: 42, yearlyReset: true }, firstSecondOf2026InBangkok)
    ).toEqual({ year: 2026, sequence: 1 });
  });

  it('does not roll over when yearly reset is off', () => {
    expect(
      startPoint({ currentYear: 2025, currentSequence: 42, yearlyReset: false }, firstSecondOf2026InBangkok)
    ).toEqual({ year: 2025, sequence: 42 });
  });

  it('a counter already on the new year continues', () => {
    expect(
      startPoint({ currentYear: 2026, currentSequence: 3, yearlyReset: true }, firstSecondOf2026InBangkok)
    ).toEqual({ year: 2026, sequence: 3 });
  });
});

describe('jobNumberLedgerId / isValidLedgerId — the ledger document id', () => {
  it('is the number itself for every number the function generates', () => {
    for (const n of ['CPN-CAL-26001', 'SCS-CAL-26999', 'A-B-00042']) {
      expect(jobNumberLedgerId(n)).toBe(n);
      expect(isValidLedgerId(jobNumberLedgerId(n))).toBe(true);
    }
  });

  it("escapes '/' so a typed number like SCS/CAL/001 still gets a ledger row", () => {
    expect(jobNumberLedgerId('SCS/CAL/001')).toBe('SCS%2FCAL%2F001');
    expect(isValidLedgerId(jobNumberLedgerId('SCS/CAL/001'))).toBe(true);
  });

  it("escapes '%' first, so two different numbers never share an id", () => {
    expect(jobNumberLedgerId('A/B')).toBe('A%2FB');
    expect(jobNumberLedgerId('A%2FB')).toBe('A%252FB');
    expect(jobNumberLedgerId('A/B')).not.toBe(jobNumberLedgerId('A%2FB'));
  });

  it('refuses ids Firestore cannot store', () => {
    expect(isValidLedgerId('')).toBe(false);
    expect(isValidLedgerId('.')).toBe(false);
    expect(isValidLedgerId('..')).toBe(false);
    expect(isValidLedgerId('__JOB__')).toBe(false);
    expect(isValidLedgerId('a/b')).toBe(false);
    expect(isValidLedgerId('x'.repeat(1501))).toBe(false);
    expect(isValidLedgerId('x'.repeat(1500))).toBe(true);
    // 500 Thai characters are 1,500 bytes of UTF-8; one more is too long.
    expect(isValidLedgerId('ก'.repeat(500))).toBe(true);
    expect(isValidLedgerId('ก'.repeat(501))).toBe(false);
  });
});
