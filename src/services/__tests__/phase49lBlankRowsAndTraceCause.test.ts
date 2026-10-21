/** @vitest-environment jsdom */
/**
 * phase49lBlankRowsAndTraceCause.test.ts
 *
 * Phase 49L (owner decisions 2026-10-12).
 *   L1  A wholly blank row (`isRowEmpty`) shows NOTHING in its formula cells:
 *       `{ value: null }`, no error, DT included, stored as `{}` or with null keys.
 *   L2  View calculation (traceRecord) on a waiting cell has the grid cell's
 *       kind, and names the ROOT cause: the input actually missing, in words the
 *       technician knows. A genuine error names the column whose own formula
 *       failed, with its message.
 *
 *   i.   Force Tension: 2 real rows + 3 `{}` rows + 2 null-key rows: blank rows show nothing;
 *        the real rows and every summary equal the 2 rows alone.
 *   ii.  Job item Unit blank: row 1's M_CLSN, M_CLS and M_A trace as awaiting-input,
 *        waiting for "Unit in the Job item"; every row cell's kind equals the grid's.
 *   iii. UUC Run 1 blank in row 1: Q1, QM, CLS and U wait for "UUC Run 1 (row 1)";
 *        several missing inputs are each listed once.
 *   iv.  A genuine error in M_F1: the trace is red, names M_F1 and its own message,
 *        and every cell the grid shows red is red in the trace too.
 *   v.   A blank row's cell traces as "This row has no data yet." (quiet).
 *   vi.  The Force commit hash pinned in 49K case g is unchanged.
 *   vii. The Calculation Trace modal's top line: grey "Waiting for: …", red "Error in …".
 */

import { createHash } from 'node:crypto';
import { createElement } from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, cleanup, screen } from '@testing-library/react';
import type { RecordColumn, RecordRow, RecorderTemplate, RoundEnvironment } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import type { StandardsById } from '../recorderTemplateMockup';
import { recalculateRecord } from '../recordRecalculation';
import { traceRecord, type RecordTraceNode } from '../recordCalculationTrace';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { calibrationRecordService } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';
import { CalculationTraceModal } from '../../modules/recorder/components/CalculationTraceModal';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});
afterEach(cleanup);

// ── Force inputs (as phase49kCorrectionSummaryKinds builds them) ────────────

const tension = EXCEL.directions.Tension;
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;
const equationIdOf = (equation: string) => equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const standardKey = (name: string) => {
  const s = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(s.equipmentId, equationIdOf(s.equation));
};
const STANDARDS: StandardsById = Object.fromEntries(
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

/** A blank row as the grid emits it: every input key present, all null. */
const NULL_ROW: RecordRow = Object.fromEntries(
  FORCE_TEMPLATE.sections[0].columns.filter((c) => c.type !== 'formula').map((c) => [`M_${c.id}`, null]),
);
const FORMULA_KEYS = FORCE_TEMPLATE.sections[0].columns.filter((c) => c.type === 'formula').map((c) => `M_${c.id}`);

function environment(): RoundEnvironment[] {
  const { start, end } = tension.temperatures_run1_run2_run3_run3prime;
  const rounds: RoundEnvironment[] = [];
  for (let run = 0; run < 4; run++) {
    rounds.push({ roundIndex: run * 2 + 1, temperatureC: start[run] });
    rounds.push({ roundIndex: run * 2 + 2, temperatureC: end[run] });
  }
  return rounds;
}

const TICKS = { TENS: true, REV: true };
const ZEROS = { Z1: String(tension.residualZero[0]), Z2: String(tension.residualZero[1]), Z3: String(tension.residualZero[2]) };
const SUMMARY_IDS = ['FN', 'F0', 'F0CLSN', 'WORSTN', 'CLSN', 'CLS', 'LLV'];

function directionEnv(template: RecorderTemplate, zeros: Record<string, string> = ZEROS) {
  return { directionIds: directionIds(template), current: 'T', inputs: { ids: directionInputIds(template), values: zeros } };
}

function recalc(rows: RecordRow[], uucUnit: string, template: RecorderTemplate = FORCE_TEMPLATE) {
  return recalculateRecord(
    template,
    rows,
    environment(),
    STANDARDS,
    'kN',
    { uucResolution: '0.01', uucUnit },
    { checkboxIds: recordCheckboxIds(template), values: TICKS },
    directionEnv(template),
  );
}

function trace(rows: RecordRow[], uucUnit: string, template: RecorderTemplate = FORCE_TEMPLATE, rounds = environment()) {
  return traceRecord({
    template,
    rows,
    env: environmentToEnvMap(
      rounds,
      'kN',
      { uucResolution: '0.01', uucUnit },
      { checkboxIds: recordCheckboxIds(template), values: TICKS },
      directionEnv(template),
    ),
    standardsById: STANDARDS,
  });
}

const cause = (node: unknown) => (node as RecordTraceNode).rootCause;

// ── i. Blank rows show nothing ─────────────────────────────────────────────

describe('i. Force Tension: a wholly blank row shows nothing (L1)', () => {
  const MIXED: RecordRow[] = [GUIDE_ROWS[0], {}, NULL_ROW, {}, GUIDE_ROWS[1], NULL_ROW, {}];
  const BLANK_INDEXES = [1, 2, 3, 5, 6];
  const REAL_INDEXES = [0, 4];

  for (const unit of ['N', '']) {
    it(`Unit "${unit}": every formula cell of the 5 blank rows is { value: null }, DT included`, () => {
      const { rowResults } = recalc(MIXED, unit);
      expect(rowResults).toHaveLength(7);
      for (const i of BLANK_INDEXES) {
        for (const key of FORMULA_KEYS) expect(rowResults[i][key], `row ${i + 1} ${key}`).toEqual({ value: null });
      }
    });

    it(`Unit "${unit}": the 2 real rows and every summary equal the same 2 rows alone`, () => {
      const mixed = recalc(MIXED, unit);
      const alone = recalc(GUIDE_ROWS, unit);
      REAL_INDEXES.forEach((i, n) => expect(mixed.rowResults[i], `row ${i + 1}`).toEqual(alone.rowResults[n]));
      for (const id of SUMMARY_IDS) expect(mixed.summary[id], id).toEqual(alone.summary[id]);
    });
  }

  it('a null-key blank row keeps its input keys, each empty', () => {
    const { rowResults } = recalc(MIXED, 'N');
    expect(rowResults[2].M_PT).toEqual({ value: null });
    expect(rowResults[1].M_PT).toBeUndefined();
  });
});

// ── ii. Unit blank: the trace waits for the Unit ──────────────────────────

describe('ii. Job item Unit blank: View calculation waits for "Unit in the Job item"', () => {
  it("row 1's M_CLSN, M_CLS and M_A are awaiting-input, naming the Unit as the root cause", () => {
    const row = trace(GUIDE_ROWS, '').rows[0];
    for (const key of ['M_CLSN', 'M_CLS', 'M_A']) {
      expect(row[key].error?.kind, key).toBe('awaiting-input');
      expect(cause(row[key]), key).toEqual({ kind: 'waiting', waitingFor: ['Unit in the Job item'], errors: [] });
    }
    expect(JSON.stringify(row.M_CLSN.error)).not.toContain('is not a known column');
  });

  it('every row cell: the trace has the grid cell\'s kind and message', () => {
    const cells = recalc(GUIDE_ROWS, '').rowResults;
    const traced = trace(GUIDE_ROWS, '').rows;
    cells.forEach((row, i) => {
      for (const key of FORMULA_KEYS) {
        expect(traced[i][key].error, `row ${i + 1} ${key}`).toEqual(row[key].error ?? null);
        if (!row[key].error) expect(traced[i][key].value, `row ${i + 1} ${key}`).toEqual(row[key].value);
      }
    });
  });

  it('a nested reference to a waiting column shows that column\'s own wait, not "is not a known column"', () => {
    const row = trace(GUIDE_ROWS, '').rows[0];
    const clsLeaf = row.M_CLSN.inputs.find((n) => n.label === 'M_CLS');
    expect(clsLeaf?.error).toEqual(row.M_CLS.error);
  });
});

// ── iii. A missing typed value is named with its row ──────────────────────

describe('iii. UUC Run 1 blank in row 1', () => {
  const rows = [{ ...GUIDE_ROWS[0], M_U1: null }, GUIDE_ROWS[1]];

  it('Q1, QM, CLS and U wait for "UUC Run 1 (row 1)" only', () => {
    const row = trace(rows, 'N').rows[0];
    for (const key of ['M_Q1', 'M_QM', 'M_CLS', 'M_U']) {
      expect(row[key].error?.kind, key).toBe('awaiting-input');
      expect(cause(row[key]), key).toEqual({ kind: 'waiting', waitingFor: ['UUC Run 1 (row 1)'], errors: [] });
    }
  });

  it('UUC Run 1 and the Unit both missing: CLS lists both, once each', () => {
    const waitingFor = cause(trace(rows, '').rows[0].M_CLS)!.waitingFor;
    expect([...waitingFor].sort()).toEqual(['UUC Run 1 (row 1)', 'Unit in the Job item']);
  });

  it('UUC Run 1 and UUC Run 2 missing: QM lists both, once each (the second one sits behind the first)', () => {
    const both = [{ ...GUIDE_ROWS[0], M_U1: null, M_U2: null }, GUIDE_ROWS[1]];
    const waitingFor = cause(trace(both, 'N').rows[0].M_QM)!.waitingFor;
    expect([...waitingFor].sort()).toEqual(['UUC Run 1 (row 1)', 'UUC Run 2 (row 1)']);
  });

  it('the second row is named as row 2', () => {
    const second = [GUIDE_ROWS[0], { ...GUIDE_ROWS[1], M_U1: null }];
    expect(cause(trace(second, 'N').rows[1].M_Q1)!.waitingFor).toEqual(['UUC Run 1 (row 2)']);
  });

  it('other inputs in words the technician knows: round label, direction input, standard', () => {
    const noRound2 = environment().map((r) => (r.roundIndex === 2 ? { ...r, temperatureC: null } : r));
    expect(cause(trace(GUIDE_ROWS, 'N', FORCE_TEMPLATE, noRound2 as RoundEnvironment[]).rows[0].M_DT)!.waitingFor).toEqual([
      'Tension Run 1 end',
    ]);
    const noStandard = [{ ...GUIDE_ROWS[0], M_STD: null }, GUIDE_ROWS[1]];
    expect(cause(trace(noStandard, 'N').rows[0].M_F1)!.waitingFor).toEqual(['Standard not selected in this row']);
    const reportRead = traceRecord({
      template: FORCE_TEMPLATE,
      rows: GUIDE_ROWS,
      env: environmentToEnvMap(
        environment(),
        null,
        { uucResolution: '', uucUnit: 'N' },
        { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: TICKS },
        directionEnv(FORCE_TEMPLATE, { Z1: '', Z2: ZEROS.Z2, Z3: ZEROS.Z3 }),
      ),
      standardsById: STANDARDS,
    });
    expect(cause(reportRead.rows[0].M_A)!.waitingFor).toEqual(['Resolution in the Job item', 'Reporting unit']);
    expect(cause(reportRead.summary.F0)!.waitingFor).toEqual(['Zero after Run 1']);
  });
});

// ── iv. A genuine error is named where it happened ────────────────────────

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

describe('iv. a genuine error in M_F1', () => {
  it('M_F1 is red and names itself with its own message', () => {
    const row = trace(GUIDE_ROWS, 'N', BROKEN_F1).rows[0];
    expect(row.M_F1.error).toEqual({ kind: 'invalid-computation', message: 'Division by zero.' });
    expect(cause(row.M_F1)).toEqual({
      kind: 'error',
      waitingFor: [],
      errors: [{ label: 'M_F1', name: 'Ref. force Run 1', message: 'Division by zero.' }],
    });
  });

  it('every cell the grid shows red is red in the trace and names M_F1; the cells after M_F1 are red', () => {
    const cells = recalc(GUIDE_ROWS, 'N', BROKEN_F1).rowResults[0];
    const row = trace(GUIDE_ROWS, 'N', BROKEN_F1).rows[0];
    for (const key of ['M_Q1', 'M_QM', 'M_B', 'M_V', 'M_CLS', 'M_CLSN', 'M_UREP', 'M_UC', 'M_NU', 'M_K', 'M_U', 'M_REPU']) {
      expect(cells[key].error?.kind, key).toBe('invalid-computation');
    }
    for (const key of FORMULA_KEYS) {
      expect(row[key].error, key).toEqual(cells[key].error ?? null);
      if (cells[key].error?.kind === 'invalid-computation') {
        expect(cause(row[key])!.errors, key).toEqual([{ label: 'M_F1', name: 'Ref. force Run 1', message: 'Division by zero.' }]);
      }
    }
  });
});

// ── v. A blank row's cell ─────────────────────────────────────────────────

describe('v. a blank row in View calculation', () => {
  it('each formula cell of a blank row says the row has no data yet, quietly', () => {
    const traced = trace([GUIDE_ROWS[0], {}, NULL_ROW], 'N').rows;
    for (const i of [1, 2]) {
      for (const key of FORMULA_KEYS) {
        expect(traced[i][key].error, `row ${i + 1} ${key}`).toEqual({ kind: 'awaiting-input', message: 'This row has no data yet.' });
        expect(cause(traced[i][key])?.kind, `row ${i + 1} ${key}`).toBe('blank-row');
      }
    }
  });

  it('a cell with a value has no root cause', () => {
    expect(cause(trace(GUIDE_ROWS, 'N').rows[0].M_Q1)).toBeUndefined();
  });
});

// ── vi. The Force commit hash pinned in 49K case g ────────────────────────

const COMMIT_HASH_BEFORE_49K = 'abb2cb7c95cbd7690818ba76330ef6cb34105bb3a78f46d6f473f524b8c5dd0b';

type DirectionName = keyof typeof EXCEL.directions;
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(recordCheckboxIds(FORCE_TEMPLATE).map((id) => [id, true]));

function rowsOf(direction: DirectionName): RecordRow[] {
  return EXCEL.directions[direction].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
}

/** R1..R8 = Tension, R9..R16 = Compression. */
function bothEnvironments(): RoundEnvironment[] {
  const rounds: RoundEnvironment[] = [];
  (Object.keys(EXCEL.directions) as DirectionName[]).forEach((name, d) => {
    const { start, end } = EXCEL.directions[name].temperatures_run1_run2_run3_run3prime;
    for (let run = 0; run < 4; run++) {
      const roundIndex = d * 8 + run * 2 + 1;
      rounds.push({ roundIndex, temperatureC: start[run] });
      rounds.push({ roundIndex: roundIndex + 1, temperatureC: end[run] });
    }
  });
  return rounds;
}

function seedForceCommit(): void {
  store().set('jobs/job49l', {
    data: {
      jobId: 'job49l',
      title: 'Force 49L',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One', // Phase 54A (owner pre-approval 2026-10-20)
      equipment: [
        {
          id: 'item1',
          name: 'Universal Testing Machine',
          serialNumber: 'SN-1',
          resolution: EXCEL.job.uucResolution,
          unit: EXCEL.job.uucUnit,
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: 'eqtypeForce',
        },
      ],
    },
    version: 0,
  });
  store().set('equipmentControl/CAL-TMP-001', {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active', nextCalibrationDate: '2099-01-01' },
    version: 0,
  });
  const seen = new Set<string>();
  for (const s of Object.values(EXCEL.standards)) {
    if (!seen.has(s.equipmentId)) {
      seen.add(s.equipmentId);
      store().set(`equipmentControl/${s.equipmentId}`, {
        data: {
          name: `Load cell ${s.equipmentId}`,
          category: 'FRC',
          serialNumber: `SN-${s.equipmentId}`,
          isReferenceStandard: true,
          status: 'active',
          nextCalibrationDate: '2099-01-01',
        },
        version: 0,
      });
      (['k1', 'k2', 'k3', 'k4'] as const).forEach((key, i) => {
        store().set(`equipmentControl/${s.equipmentId}/constants/${key}`, {
          data: { key, value: [s.K1, s.K2, s.K3, s.K4][i], createdAt: new Date(2026, 0, 1, 0, 0, i) },
          version: 0,
        });
      });
    }
    store().set(`equipmentControl/${s.equipmentId}/conversionEquations/${equationIdOf(s.equation)}`, {
      data: {
        name: s.equation,
        inputUnit: s.inputUnit,
        outputUnit: s.outputUnit,
        degree: 3,
        coefficients: [s.C3, s.C2, s.C1, s.C0].map((value) => ({ value, inputMode: 'decimal', raw: String(value) })),
        divisor: 1,
        createdAt: new Date(2026, 0, 1),
      },
      version: 0,
    });
  }
}

describe('vi. the Force commit stores byte-identical values', () => {
  it('both directions, with blank rows left in the draft: the 49K hash', async () => {
    seedForceCommit();
    const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = FORCE_TEMPLATE;
    const templateId = await recorderTemplateService.createTemplate({ ...input, equipmentTypeId: 'eqtypeForce' } as any);
    await recorderTemplateService.publishTemplate(templateId, 'admin1');
    const recordId = await calibrationRecordService.createDraftRecord('job49l', 'item1', 'tech1');
    const direction = (name: DirectionName) => {
      const zeros = EXCEL.directions[name].residualZero;
      return {
        rows: [...rowsOf(name), {}, {}, {}],
        reportUnit: EXCEL.job.reportUnit as 'kN',
        inputs: { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) },
      };
    };
    await calibrationRecordService.updateDraftRecord(recordId, {
      directions: { T: direction('Tension'), C: direction('Compression') },
      environment: bothEnvironments(),
      environmentInstrumentId: 'CAL-TMP-001',
      recordInputs: ALL_TICKED,
    });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    const json = JSON.stringify({
      T: { rows: record!.directions!.T.rows, summary: record!.directions!.T.summary },
      C: { rows: record!.directions!.C.rows, summary: record!.directions!.C.summary },
    });
    expect(createHash('sha256').update(json).digest('hex')).toBe(COMMIT_HASH_BEFORE_49K);
  });
});

// ── vii. The modal's top line ─────────────────────────────────────────────

describe("vii. the Calculation Trace modal's top line", () => {
  const open = (node: RecordTraceNode) => render(createElement(CalculationTraceModal, { title: 't', node, onClose: () => {} }));

  it('Unit blank, a waiting cell: grey "Waiting for: Unit in the Job item" above the unchanged tree', () => {
    open(trace(GUIDE_ROWS, '').rows[0].M_CLSN);
    const line = screen.getByText('Waiting for: Unit in the Job item');
    expect(line.className).toContain('text-gray-500');
    expect(line.className).not.toContain('red');
    expect(screen.getByText(/\[awaiting input\] M_CLSN has no value because its dependency 'M_CLS'/)).toBeTruthy();
  });

  it('a genuine error: red "Error in M_F1 (Ref. force Run 1): Division by zero."', () => {
    open(trace(GUIDE_ROWS, 'N', BROKEN_F1).rows[0].M_Q1);
    expect(screen.getByText('Error in M_F1 (Ref. force Run 1): Division by zero.').className).toContain('text-red-700');
  });

  it('Unit typed: a cell with a value has no top line', () => {
    open(trace(GUIDE_ROWS, 'N').rows[0].M_CLSN);
    expect(screen.queryByText(/^Waiting for:/)).toBeNull();
    expect(screen.queryByText(/^Error in /)).toBeNull();
  });
});
