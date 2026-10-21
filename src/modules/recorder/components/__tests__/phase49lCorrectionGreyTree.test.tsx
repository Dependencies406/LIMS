/** @vitest-environment jsdom */
/**
 * phase49lCorrectionGreyTree.test.tsx
 *
 * Phase 49L correction (owner ruling 2026-10-12): in View calculation, a
 * waiting (awaiting-input) line of the tree is grey like the grid, and only an
 * invalid-computation line is red.
 *
 *   a. Force, Job item Unit blank, M_CLSN: every waiting line carries
 *      `text-gray-500`; nothing in the modal carries `text-red-700`.
 *   b. A genuine error (M_F1 = M_S1 / 0, as 49L case iv), M_Q1: every
 *      "[invalid]" line carries `text-red-700`; no waiting line does.
 */

import React from 'react';
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import type { RecordColumn, RecordRow, RecorderTemplate, RoundEnvironment } from '../../../../types';
import { traceRecord, type RecordTraceNode } from '../../../../services/recordCalculationTrace';
import { environmentToEnvMap } from '../../../../services/recordEnvironment';
import { makeStandardKey } from '../../../../services/referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds } from '../../../../services/recorderTemplateValidation';
import { EXCEL } from '../../../../services/__tests__/fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from '../../../../services/__tests__/fixtures/forceIso7500Template';
import { CalculationTraceModal } from '../CalculationTraceModal';

afterEach(cleanup);

// ── Force inputs (as phase49lBlankRowsAndTraceCause builds them) ────────────

const tension = EXCEL.directions.Tension;
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;
const equationIdOf = (equation: string) => equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const standardKey = (name: string) => {
  const s = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(s.equipmentId, equationIdOf(s.equation));
};
const STANDARDS = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);
const ROWS: RecordRow[] = tension.rows.map(({ input }) => {
  const row: RecordRow = { M_STD: standardKey(input.STD) };
  for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
  return row;
});
/** The owner's two rows: the 2 kN and 50 kN points. Row 1 on screen is the 2 kN point. */
const GUIDE_ROWS: RecordRow[] = [ROWS[1], ROWS[9]];

function environment(): RoundEnvironment[] {
  const { start, end } = tension.temperatures_run1_run2_run3_run3prime;
  const rounds: RoundEnvironment[] = [];
  for (let run = 0; run < 4; run++) {
    rounds.push({ roundIndex: run * 2 + 1, temperatureC: start[run] });
    rounds.push({ roundIndex: run * 2 + 2, temperatureC: end[run] });
  }
  return rounds;
}

function trace(uucUnit: string, template: RecorderTemplate = FORCE_TEMPLATE) {
  return traceRecord({
    template,
    rows: GUIDE_ROWS,
    env: environmentToEnvMap(
      environment(),
      'kN',
      { uucResolution: '0.01', uucUnit },
      { checkboxIds: recordCheckboxIds(template), values: { TENS: true, REV: true } },
      {
        directionIds: directionIds(template),
        current: 'T',
        inputs: {
          ids: directionInputIds(template),
          values: { Z1: String(tension.residualZero[0]), Z2: String(tension.residualZero[1]), Z3: String(tension.residualZero[2]) },
        },
      },
    ),
    standardsById: STANDARDS,
  });
}

/** FORCE_TEMPLATE with M_F1 forced to a genuine invalid-computation (division by zero). */
const BROKEN_F1: RecorderTemplate = {
  ...FORCE_TEMPLATE,
  sections: FORCE_TEMPLATE.sections.map((section) => ({
    ...section,
    columns: section.columns.map((column): RecordColumn =>
      column.id === 'F1' ? { ...column, expression: 'M_S1 / 0' } : column,
    ),
  })),
};

/** Renders the modal and opens every collapsed node, so the whole tree is on screen. */
function openWholeTree(node: RecordTraceNode): HTMLElement {
  const { baseElement } = render(<CalculationTraceModal title="t" node={node} onClose={() => {}} />);
  for (let guard = 0; guard < 500; guard++) {
    const closed = baseElement.querySelector('button[aria-label="Expand"]');
    if (!closed) break;
    fireEvent.click(closed);
  }
  return baseElement;
}

/** The tree's error lines: the spans that print `[awaiting input]` or `[invalid]`. */
function errorLines(root: HTMLElement) {
  const lines = [...root.querySelectorAll('span')].filter((span) => /^\[(awaiting input|invalid)\]/.test(span.textContent ?? ''));
  return {
    waiting: lines.filter((span) => span.textContent!.startsWith('[awaiting input]')),
    invalid: lines.filter((span) => span.textContent!.startsWith('[invalid]')),
  };
}

describe('a. Job item Unit blank: the whole explanation is grey', () => {
  it("M_CLSN's tree: every waiting line is text-gray-500, and nothing is text-red-700", () => {
    const root = openWholeTree(trace('').rows[0].M_CLSN);
    const { waiting, invalid } = errorLines(root);
    // M_CLSN waits on M_CLS, which waits on M_A: the tree has exactly these two waiting lines.
    expect(waiting).toHaveLength(2);
    expect(invalid).toHaveLength(0);
    for (const line of waiting) {
      expect(line.className).toContain('text-gray-500');
      expect(line.className).not.toContain('text-red-700');
    }
    expect(root.querySelectorAll('.text-red-700')).toHaveLength(0);
    // The top line (49L) is grey too.
    expect(root.textContent).toContain('Waiting for: Unit in the Job item');
  });
});

describe('b. a genuine error stays red', () => {
  it("M_Q1's tree after M_F1 = M_S1 / 0: every [invalid] line is text-red-700, and no waiting line is", () => {
    const root = openWholeTree(trace('N', BROKEN_F1).rows[0].M_Q1);
    const { waiting, invalid } = errorLines(root);
    expect(invalid.length).toBeGreaterThanOrEqual(2);
    for (const line of invalid) {
      expect(line.className).toContain('text-red-700');
      expect(line.className).not.toContain('text-gray-500');
    }
    for (const line of waiting) expect(line.className).not.toContain('text-red-700');
    expect(invalid.some((line) => line.textContent!.includes('Division by zero.'))).toBe(true);
  });
});
