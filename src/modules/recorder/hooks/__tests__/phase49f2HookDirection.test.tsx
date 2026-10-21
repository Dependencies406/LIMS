/** @vitest-environment jsdom */
/**
 * phase49f2HookDirection.test.tsx
 *
 * Phase 49F2 Task 1b/1c: useLiveRecalculation's two optional primitive
 * parameters, `directionIdsKey` ('T,C') and `currentDirection` ('C').
 *   - Without them the hook recalculates exactly as before: the same rows and
 *     summary `recalculateRecord` gives with no direction argument.
 *   - With currentDirection 'C', DIR_IS_C = 1 and DIR_IS_T = 0.
 *   - Re-rendering with the same strings keeps the handlers' identity (the
 *     freeze class: the direction object is built inside `recalc`).
 */

import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useRef } from 'react';
import { useLiveRecalculation } from '../useLiveRecalculation';
import { recalculateRecord } from '../../../../services/recordRecalculation';
import type { RecordRow, RecorderTemplate } from '../../../../types';
import type { RecordingGridHandle } from '../../components/RecordingGrid';

function template(withDirections: boolean): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'T',
    equipmentTypeId: 'eq1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'M', label: 'M', order: 0,
        columns: [
          { id: 'R', label: 'Reading', order: 0, type: 'number' },
          { id: 'F', label: 'Force', order: 1, type: 'formula', expression: 'M_R * REPORT_TO_N + UUC_RES + REC_TENS + ENV_TEMP_R1' },
          ...(withDirections
            ? [
                { id: 'DT', label: 'Is T', order: 2, type: 'formula' as const, expression: 'DIR_IS_T' },
                { id: 'DC', label: 'Is C', order: 3, type: 'formula' as const, expression: 'DIR_IS_C' },
                { id: 'K', label: 'Code', order: 4, type: 'formula' as const, expression: '1 if DIR_IS_T == 1 else 2' },
              ]
            : []),
        ],
      },
    ],
    summaryFields: [{ id: 'S', label: 'Sum', type: 'number', expression: 'col_sum(M_F)' }],
    customFunctions: [],
    recordInputs: [
      { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
      { id: 'COMP', label: 'Compression performed', type: 'checkbox' },
    ],
    directions: withDirections
      ? [
          { id: 'T', label: 'Tension', enabledBy: 'TENS' },
          { id: 'C', label: 'Compression', enabledBy: 'COMP' },
        ]
      : [],
    status: 'active',
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u',
    updatedBy: 'u',
  } as RecorderTemplate;
}

const ROWS: RecordRow[] = [{ M_R: 2 }, { M_R: 3 }];
const ENV = [{ roundIndex: 1, temperatureC: 20 }];
const NO_ROWS: RecordRow[] = [];
const NO_STANDARDS = {};
const NO_OPTIONS: never[] = [];

function useHarness(tpl: RecorderTemplate, directionIdsKey?: string, currentDirection?: string) {
  const gridRef = useRef<RecordingGridHandle | null>(null);
  return useLiveRecalculation(
    tpl, NO_ROWS, ENV, gridRef, NO_STANDARDS, 'kN', NO_OPTIONS, '0.01', 'kN', 'TENS', directionIdsKey, currentDirection,
  );
}

describe('useLiveRecalculation — without the direction parameters (unchanged)', () => {
  it('gives exactly what recalculateRecord gives with no direction argument', () => {
    const tpl = template(false);
    const { result } = renderHook(() => useHarness(tpl));
    act(() => result.current.handleRowsChange(ROWS));

    const expected = recalculateRecord(tpl, ROWS, ENV, {}, 'kN', { uucResolution: '0.01', uucUnit: 'kN' }, {
      checkboxIds: ['TENS', 'COMP'],
      values: { TENS: true },
    });
    expect(result.current.rowResults).toEqual(expected.rowResults);
    expect(result.current.summary).toEqual(expected.summary);
    // 2 * 1000 + 0.01 + 1 + 20
    expect(result.current.rowResults[0].M_F.value).toBeCloseTo(2021.01, 10);
  });

  it('on a template with directions, DIR_IS_* is still the pre-49F2 error without them', () => {
    const { result } = renderHook(() => useHarness(template(true)));
    act(() => result.current.handleRowsChange(ROWS));
    expect(result.current.rowResults[0].M_DT.error?.message).toBe("'DIR_IS_T' is not a direction in this template.");
  });

  it('an empty directionIdsKey with no currentDirection is the same as leaving both out', () => {
    const tpl = template(false);
    const a = renderHook(() => useHarness(tpl));
    const b = renderHook(() => useHarness(tpl, ''));
    act(() => a.result.current.handleRowsChange(ROWS));
    act(() => b.result.current.handleRowsChange(ROWS));
    expect(b.result.current.rowResults).toEqual(a.result.current.rowResults);
    expect(b.result.current.summary).toEqual(a.result.current.summary);
  });
});

describe('useLiveRecalculation — with directionIdsKey and currentDirection', () => {
  it("currentDirection 'C': DIR_IS_C = 1 and DIR_IS_T = 0", () => {
    const { result } = renderHook(() => useHarness(template(true), 'T,C', 'C'));
    act(() => result.current.handleRowsChange(ROWS));
    for (const row of result.current.rowResults) {
      expect(row.M_DC).toEqual({ value: 1 });
      expect(row.M_DT).toEqual({ value: 0 });
      expect(row.M_K).toEqual({ value: 2 });
    }
  });

  it("currentDirection 'T': DIR_IS_T = 1 and DIR_IS_C = 0", () => {
    const { result } = renderHook(() => useHarness(template(true), 'T,C', 'T'));
    act(() => result.current.handleRowsChange(ROWS));
    expect(result.current.rowResults[0].M_DT).toEqual({ value: 1 });
    expect(result.current.rowResults[0].M_DC).toEqual({ value: 0 });
    expect(result.current.rowResults[0].M_K).toEqual({ value: 1 });
  });

  it('matches recalculateRecord called with { directionIds, current }', () => {
    const tpl = template(true);
    const { result } = renderHook(() => useHarness(tpl, 'T,C', 'C'));
    act(() => result.current.handleRowsChange(ROWS));
    const expected = recalculateRecord(
      tpl, ROWS, ENV, {}, 'kN', { uucResolution: '0.01', uucUnit: 'kN' },
      { checkboxIds: ['TENS', 'COMP'], values: { TENS: true } },
      { directionIds: ['T', 'C'], current: 'C' },
    );
    expect(result.current.rowResults).toEqual(expected.rowResults);
    expect(result.current.summary).toEqual(expected.summary);
  });

  it('re-rendering with the same strings keeps handleRowsChange stable (no fresh object per render)', () => {
    const tpl = template(true);
    const { result, rerender } = renderHook(() => useHarness(tpl, 'T,C', 'C'));
    const first = result.current.handleRowsChange;
    rerender();
    rerender();
    expect(result.current.handleRowsChange).toBe(first);
  });
});
