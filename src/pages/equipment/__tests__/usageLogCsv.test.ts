/**
 * usageLogCsv.test.ts
 *
 * Phase 45F: Usage Log History's CSV export wrapped each cell in quotes without
 * doubling embedded quotes, so a note such as `12" gauge` split the row.
 * `csvCell` quotes one cell per RFC 4180. Tested directly because the page has no
 * router/auth test harness.
 */

import { describe, it, expect, vi } from 'vitest';

// UsageLogHistoryPage.tsx transitively imports ../../services/firebase (via AuthContext,
// useEquipment), which initialises Firebase at module load. Mock it so importing the
// page for this ONE pure function never touches real Firebase — the same guard
// retirementNotes.test.ts uses.
vi.mock('../../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

import { csvCell } from '../UsageLogHistoryPage';

describe('csvCell', () => {
  it('plain text is wrapped in quotes', () => {
    expect(csvCell('pass')).toBe('"pass"');
    expect(csvCell('2026-10-04')).toBe('"2026-10-04"');
  });

  it('an embedded quote is doubled', () => {
    expect(csvCell('12" gauge')).toBe('"12"" gauge"');
    expect(csvCell('"quoted"')).toBe('"""quoted"""');
  });

  it('null and undefined -> empty quoted cell', () => {
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
  });

  it('commas and newlines stay inside the quotes', () => {
    expect(csvCell('a, b')).toBe('"a, b"');
    expect(csvCell('line one\nline two')).toBe('"line one\nline two"');
  });

  it('Thai text is unchanged', () => {
    expect(csvCell('ตรวจสอบแล้ว ปกติ')).toBe('"ตรวจสอบแล้ว ปกติ"');
  });

  it('a row with a quote keeps its cell count', () => {
    const row = ['2026-10-04', 'Somchai', '12" gauge, worn'].map(csvCell).join(',');
    expect(row).toBe('"2026-10-04","Somchai","12"" gauge, worn"');
  });
});
