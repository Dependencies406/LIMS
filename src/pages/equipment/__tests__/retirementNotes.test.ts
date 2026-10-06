/**
 * retirementNotes.test.ts
 *
 * Phase 45C: retiring an instrument used to REPLACE its notes with the retirement
 * line. `buildRetirementNotes` keeps the existing notes and appends the line.
 * Extracted and tested directly because the page has no router/auth test harness.
 */

import { describe, it, expect, vi } from 'vitest';

// RetirementPage.tsx transitively imports ../../services/firebase (via AuthContext,
// equipmentControlService), which initialises Firebase at module load. Mock it so
// importing the page for this ONE pure function never touches real Firebase — the
// same guard normalizeEquationName.test.ts uses.
vi.mock('../../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

import { buildRetirementNotes } from '../RetirementPage';

// 5 March 2026, local time: unambiguous in dd/mm/yyyy vs mm/dd/yyyy.
const DATE = new Date(2026, 2, 5, 9, 14);

describe('buildRetirementNotes', () => {
  it('undefined, empty or whitespace-only notes -> the retirement line only', () => {
    const line = '[RETIRED 05/03/2026] Beyond repair';
    expect(buildRetirementNotes(undefined, 'Beyond repair', DATE)).toBe(line);
    expect(buildRetirementNotes('', 'Beyond repair', DATE)).toBe(line);
    expect(buildRetirementNotes('  \n ', 'Beyond repair', DATE)).toBe(line);
  });

  it('existing notes are kept and the line is appended on a new line', () => {
    expect(buildRetirementNotes('Cable replaced 2024', 'Beyond repair', DATE)).toBe(
      'Cable replaced 2024\n[RETIRED 05/03/2026] Beyond repair'
    );
  });

  it('trailing whitespace on the existing notes does not leave blank lines', () => {
    expect(buildRetirementNotes('Cable replaced 2024\n\n  ', 'Beyond repair', DATE)).toBe(
      'Cable replaced 2024\n[RETIRED 05/03/2026] Beyond repair'
    );
  });

  it('earlier retirement history (multi-line notes) stays intact', () => {
    const existing = 'Line one\nLine two';
    expect(buildRetirementNotes(existing, 'Replaced', DATE)).toBe(
      'Line one\nLine two\n[RETIRED 05/03/2026] Replaced'
    );
  });

  it('the reason is trimmed', () => {
    expect(buildRetirementNotes(undefined, '  Exceeded service life \n', DATE)).toBe(
      '[RETIRED 05/03/2026] Exceeded service life'
    );
  });

  it('the date is dd/mm/yyyy', () => {
    expect(buildRetirementNotes(undefined, 'x', new Date(2026, 11, 31))).toBe('[RETIRED 31/12/2026] x');
    expect(buildRetirementNotes(undefined, 'x', new Date(2026, 0, 2))).toBe('[RETIRED 02/01/2026] x');
  });
});
