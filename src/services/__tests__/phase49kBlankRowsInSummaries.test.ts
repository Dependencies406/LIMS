/**
 * phase49kBlankRowsInSummaries.test.ts
 *
 * Phase 49K (owner decision 2026-10-11): on screen, wholly blank rows
 * (`isRowEmpty`) are ignored by summaries and report blocks, the same way
 * commit ignores them. A summary that fails only because it reads another
 * summary that failed gets that field's KIND, with the message
 * `<FIELD> has no value because its dependency 'SUMMARY_<dep>' does not have a value.`
 * (resolveRowError's pattern), never "'SUMMARY_X' is not a known summary field."
 * for a field the template has.
 *
 *   a. Force, Tension: 10 Excel rows + 3 blank rows gives the same summary as without them.
 *   b. One real row half-filled: WORSTN waits, and CLSN / CLS / LLV wait too, quietly.
 *   c. A genuine invalid-computation upstream stays invalid-computation downstream.
 *   d. A summary naming a field the template does not have: message unchanged.
 *   e. Blank rows still appear in the per-row results, awaiting input.
 *   f. Without directions, and in a report block: blank rows ignored, filled-row values unchanged.
 *   g. The Force commit (both directions) stores byte-identical values before and after.
 *   h. The trace (View calculation) agrees with the cell, with blank rows (owner ruling 2026-10-11).
 */

import { createHash } from 'node:crypto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { RecordColumn, RecordRow, RecorderTemplate, RoundEnvironment, SummaryField } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import type { CellValue } from '../../modules/recorder/formula';
import { evaluateMockup, type StandardsById } from '../recorderTemplateMockup';
import { recalculateRecord } from '../recordRecalculation';
import { traceRecord } from '../recordCalculationTrace';
import { environmentToEnvMap } from '../recordEnvironment';
import { makeStandardKey } from '../referenceStandardVariables';
import { directionIds, directionInputIds, recordCheckboxIds } from '../recorderTemplateValidation';
import { calibrationRecordService } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Force inputs from the Excel fixture (as phase49iForceTemplate.test.ts builds them) ──

type DirectionName = keyof typeof EXCEL.directions;
const DIRECTION_ID: Record<DirectionName, string> = { Tension: 'T', Compression: 'C' };
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function equationIdOf(equation: string): string {
  return equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, equationIdOf(standard.equation));
}

const STANDARDS: StandardsById = Object.fromEntries(
  Object.entries(EXCEL.standards).map(([name, s]) => [
    standardKey(name),
    { coefficients: [s.C0, s.C1, s.C2, s.C3], outputUnit: s.outputUnit, constants: { k1: s.K1, k2: s.K2, k3: s.K3, k4: s.K4 } },
  ]),
);

function rowsOf(direction: DirectionName): RecordRow[] {
  return EXCEL.directions[direction].rows.map(({ input }) => {
    const row: RecordRow = { M_STD: standardKey(input.STD) };
    for (const key of TYPED_KEYS) row[`M_${key}`] = input[key];
    return row;
  });
}

/** R1..R8 = Tension, R9..R16 = Compression; each: Run 1 start, Run 1 end, …, Run 3′ end. */
function environment(): RoundEnvironment[] {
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

const ALL_TICKED: Record<string, boolean> = Object.fromEntries(recordCheckboxIds(FORCE_TEMPLATE).map((id) => [id, true]));

function recalcForce(direction: DirectionName, rows: RecordRow[]) {
  const zeros = EXCEL.directions[direction].residualZero;
  return recalculateRecord(
    FORCE_TEMPLATE,
    rows,
    environment(),
    STANDARDS,
    EXCEL.job.reportUnit,
    { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
    { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: ALL_TICKED },
    {
      directionIds: directionIds(FORCE_TEMPLATE),
      current: DIRECTION_ID[direction],
      inputs: { ids: directionInputIds(FORCE_TEMPLATE), values: { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) } },
    },
  );
}

const FORCE_SUMMARY_IDS = ['FN', 'F0', 'F0CLSN', 'WORSTN', 'CLSN', 'CLS', 'LLV'];
const BLANK_ROWS: RecordRow[] = [{}, {}, {}];

// ── a / b / e: Force, Tension ──────────────────────────────────────────────

describe('a. Force Tension: blank rows do not change any summary', () => {
  it('10 Excel rows + 3 blank rows give exactly the summary of the 10 rows alone; CLS 2, LLV 0.001', () => {
    const without = recalcForce('Tension', rowsOf('Tension'));
    const withBlanks = recalcForce('Tension', [...rowsOf('Tension'), ...BLANK_ROWS]);
    for (const id of FORCE_SUMMARY_IDS) {
      expect(without.summary[id].error, `${id} without blank rows`).toBeUndefined();
      expect(withBlanks.summary[id], id).toEqual(without.summary[id]);
    }
    expect(withBlanks.summary.CLS.value).toBe(2);
    expect(withBlanks.summary.LLV.value).toBe(0.001);
  });

  it('a blank row between filled rows is ignored too', () => {
    const rows = rowsOf('Tension');
    const without = recalcForce('Tension', rows);
    const interleaved = recalcForce('Tension', [rows[0], {}, ...rows.slice(1, 5), {}, ...rows.slice(5)]);
    for (const id of FORCE_SUMMARY_IDS) expect(interleaved.summary[id], id).toEqual(without.summary[id]);
  });
});

describe('b. Force Tension: a half-filled real row makes the chain wait, quietly', () => {
  const rows = rowsOf('Tension');
  // Row 1 (2 kN), not row 0: the zero point's formulas give "-" without reading U1.
  const halfFilled = [rows[0], { ...rows[1], M_U1: null }, ...rows.slice(2), ...BLANK_ROWS];
  const result = recalcForce('Tension', halfFilled);

  it('WORSTN waits (awaiting-input), as today', () => {
    expect(result.summary.WORSTN.error?.kind).toBe('awaiting-input');
  });

  it('CLSN, CLS and LLV are awaiting-input, naming the summary each one reads', () => {
    // Each names its OWN dependency, as resolveRowError does for a column:
    // CLSN reads SUMMARY_WORSTN; CLS and LLV read SUMMARY_CLSN.
    expect(result.summary.CLSN.error).toEqual({
      kind: 'awaiting-input',
      message: "SUMMARY_CLSN has no value because its dependency 'SUMMARY_WORSTN' does not have a value.",
    });
    expect(result.summary.CLS.error).toEqual({
      kind: 'awaiting-input',
      message: "SUMMARY_CLS has no value because its dependency 'SUMMARY_CLSN' does not have a value.",
    });
    expect(result.summary.LLV.error).toEqual({
      kind: 'awaiting-input',
      message: "SUMMARY_LLV has no value because its dependency 'SUMMARY_CLSN' does not have a value.",
    });
  });

  it('nothing is invalid-computation, and "is not a known summary field" appears nowhere', () => {
    for (const id of FORCE_SUMMARY_IDS) {
      expect(result.summary[id].error?.kind, id).not.toBe('invalid-computation');
    }
    expect(JSON.stringify(result.summary)).not.toContain('is not a known summary field');
  });

  it('FN, F0 and F0CLSN do not read the half-filled cell and still have their values', () => {
    const full = recalcForce('Tension', rows);
    for (const id of ['FN', 'F0', 'F0CLSN']) expect(result.summary[id], id).toEqual(full.summary[id]);
  });
});

describe('e. blank rows still appear in the per-row results, unchanged', () => {
  const formulaKeys = FORCE_TEMPLATE.sections[0].columns.filter((c) => c.type === 'formula').map((c) => `M_${c.id}`);
  /** A blank row as the grid emits it: every input key present, all null (extractInputRows). */
  const NULL_ROW: RecordRow = Object.fromEntries(
    FORCE_TEMPLATE.sections[0].columns.filter((c) => c.type !== 'formula').map((c) => [`M_${c.id}`, null]),
  );

  // Phase 49L (owner decision L1): a blank row's formula cells show nothing —
  // `{ value: null }`, no error, DT included — however the row is stored.
  it('one result per row; a blank row as the grid emits it shows nothing in its formula cells, DT included', () => {
    const result = recalcForce('Tension', [...rowsOf('Tension'), NULL_ROW, NULL_ROW]);
    expect(result.rowResults).toHaveLength(12);
    for (const key of formulaKeys) {
      expect(result.rowResults[11][key], key).toEqual({ value: null });
    }
  });

  it("a draft's untouched starting row ({}) shows nothing too (Phase 49L)", () => {
    const result = recalcForce('Tension', [...rowsOf('Tension'), {}]);
    expect(result.rowResults).toHaveLength(11);
    expect(result.rowResults[10].M_CLSN).toEqual({ value: null });
  });
});

// ── c / d / f: small templates ─────────────────────────────────────────────

const NOM: RecordColumn = { id: 'NOM', label: 'Nominal', order: 0, type: 'number' };
const IND: RecordColumn = { id: 'IND', label: 'Indicated', order: 1, type: 'number' };
const ERR: RecordColumn = { id: 'ERR', label: 'Error', order: 2, type: 'formula', expression: 'M_IND - M_NOM' };

function template(summaryFields: SummaryField[], overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tpl49k',
    name: 'Phase 49K',
    equipmentTypeId: 'eqtype1',
    roundCount: 0,
    defaultRowCount: 3,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['K'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [{ id: 'M', label: 'Points', order: 0, columns: [NOM, IND, ERR] }],
    summaryFields,
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'admin1',
    updatedBy: 'admin1',
    ...overrides,
  };
}

const FILLED: Array<Record<string, CellValue>> = [
  { M_NOM: 10, M_IND: 10.2 },
  { M_NOM: 50, M_IND: 49.7 },
];

describe('c. a genuine invalid-computation upstream stays invalid-computation', () => {
  it('B reads A, A is invalid: B is invalid-computation, naming A', () => {
    const t = template([
      { id: 'A', label: 'A', type: 'number', expression: 'col_max(M_NOM) / 0' },
      { id: 'B', label: 'B', type: 'number', expression: 'SUMMARY_A + 1' },
    ]);
    const result = evaluateMockup(t, FILLED, {});
    expect(result.summary.A.error?.kind).toBe('invalid-computation');
    expect(result.summary.B.error).toEqual({
      kind: 'invalid-computation',
      message: "SUMMARY_B has no value because its dependency 'SUMMARY_A' does not have a value.",
    });
  });
});

describe('d. a summary naming a field the template does not have', () => {
  it("still gets \"'SUMMARY_X' is not a known summary field.\"", () => {
    const t = template([{ id: 'B', label: 'B', type: 'number', expression: 'SUMMARY_X + 1' }]);
    const result = evaluateMockup(t, FILLED, {});
    expect(result.summary.B.error).toEqual({
      kind: 'invalid-computation',
      message: "'SUMMARY_X' is not a known summary field.",
    });
  });
});

describe('f. without directions, and in a report block: blank rows ignored', () => {
  const fields: SummaryField[] = [
    { id: 'MAXERR', label: 'Max error', type: 'number', expression: 'col_max(M_ERR)' },
    { id: 'MEAN', label: 'Mean nominal', type: 'number', expression: 'col_mean(M_NOM)' },
    { id: 'REL', label: 'Relative', type: 'number', expression: 'SUMMARY_MAXERR / SUMMARY_MEAN' },
  ];
  const t = template(fields, {
    reportBlocks: [
      {
        id: 'BUD', label: 'Budget', order: 0, kind: 'table',
        columns: [
          { id: 'V', label: 'v', order: 0, type: 'number' },
          { id: 'X', label: 'x', order: 1, type: 'formula', expression: 'BUD_V * SUMMARY_MAXERR + col_max(M_ERR)' },
        ],
      } as any,
    ],
  });
  const blockRows = { BUD: [{ BUD_V: 2 }] };

  it('summaries and block values over filled rows + blank rows equal those over the filled rows alone', () => {
    const without = evaluateMockup(t, FILLED, {}, {}, blockRows);
    const withBlanks = evaluateMockup(t, [{}, ...FILLED, { M_NOM: null, M_IND: null }, {}], {}, {}, blockRows);
    for (const id of ['MAXERR', 'MEAN', 'REL']) {
      expect(without.summary[id].error, id).toBeUndefined();
      expect(withBlanks.summary[id], id).toEqual(without.summary[id]);
    }
    expect(withBlanks.blocks).toEqual(without.blocks);
    expect(withBlanks.blocks.BUD[0].BUD_X.error).toBeUndefined();
  });

  it('filled-row values are the plain arithmetic (unchanged by this phase)', () => {
    const result = evaluateMockup(t, [...FILLED, {}], {}, {}, blockRows);
    const maxErr = Math.max(10.2 - 10, 49.7 - 50);
    expect(result.summary.MAXERR.value).toBe(maxErr);
    expect(result.summary.MEAN.value).toBe((10 + 50) / 2);
    expect(result.summary.REL.value).toBe(maxErr / ((10 + 50) / 2));
    expect(result.blocks.BUD[0].BUD_X.value).toBe(2 * maxErr + maxErr);
    expect(result.rows[0].M_ERR.value).toBe(10.2 - 10);
  });
});

// ── g: the Force commit, byte-identical before and after ──────────────────

/**
 * The SHA-256 of the stored `{ rows, summary }` of both directions after a
 * real commitRecord of the Force sample, recorded on the code BEFORE this
 * phase's change (2026-10-11). Commit already drops blank rows, so the change
 * must not move a byte of it.
 */
const COMMIT_HASH_BEFORE_49K = 'abb2cb7c95cbd7690818ba76330ef6cb34105bb3a78f46d6f473f524b8c5dd0b';

const JOB_ID = 'job49k';
const ITEM_ID = 'item1';
const TMP_ID = 'CAL-TMP-001';
/** FORCE_TEMPLATE leaves equipmentTypeId blank (the owner picks it in the builder). */
const EQTYPE_ID = 'eqtypeForce';

function seedForceCommit(): void {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Force 49K',
      customerName: 'Acme Labs',
      startDate: '2026-01-01',
      assignedStaff: 'Tech One', // Phase 54A (owner pre-approval 2026-10-20)
      equipment: [
        {
          id: ITEM_ID,
          name: 'Universal Testing Machine',
          serialNumber: 'SN-1',
          resolution: EXCEL.job.uucResolution,
          unit: EXCEL.job.uucUnit,
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active', nextCalibrationDate: '2099-01-01' },
    version: 0,
  });
  const seenEquipment = new Set<string>();
  for (const s of Object.values(EXCEL.standards)) {
    if (!seenEquipment.has(s.equipmentId)) {
      seenEquipment.add(s.equipmentId);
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
        const value = [s.K1, s.K2, s.K3, s.K4][i];
        store().set(`equipmentControl/${s.equipmentId}/constants/${key}`, {
          data: { key, value, createdAt: new Date(2026, 0, 1, 0, 0, i) },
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

async function commitForceSample(): Promise<string> {
  seedForceCommit();
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = FORCE_TEMPLATE;
  const templateId = await recorderTemplateService.createTemplate({ ...input, equipmentTypeId: EQTYPE_ID } as any);
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  const direction = (name: DirectionName) => {
    const zeros = EXCEL.directions[name].residualZero;
    // The draft's 3 blank rows stay in: commit drops them before evaluating.
    return {
      rows: [...rowsOf(name), ...BLANK_ROWS],
      reportUnit: EXCEL.job.reportUnit as 'kN',
      inputs: { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) },
    };
  };
  await calibrationRecordService.updateDraftRecord(recordId, {
    directions: { T: direction('Tension'), C: direction('Compression') },
    environment: environment(),
    environmentInstrumentId: TMP_ID,
    recordInputs: ALL_TICKED,
  });
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  const record = await calibrationRecordService.getRecordById(recordId);
  expect(record!.status).toBe('committed');
  const stored = {
    T: { rows: record!.directions!.T.rows, summary: record!.directions!.T.summary },
    C: { rows: record!.directions!.C.rows, summary: record!.directions!.C.summary },
  };
  return JSON.stringify(stored);
}

describe('g. the Force commit stores byte-identical values', () => {
  it('both directions: the stored rows and summary hash to the value recorded before the change', async () => {
    const json = await commitForceSample();
    const parsed = JSON.parse(json);
    expect(parsed.T.rows).toHaveLength(10);
    expect(parsed.C.rows).toHaveLength(10);
    expect(parsed.T.summary.CLS).toBe(EXCEL.directions.Tension.summary.DIRECTION_CLASS);
    if (process.env.PHASE_49K_DUMP) {
      const { writeFileSync } = await import('node:fs');
      writeFileSync(process.env.PHASE_49K_DUMP, json);
    }
    expect(createHash('sha256').update(json).digest('hex')).toBe(COMMIT_HASH_BEFORE_49K);
  });
});

// ── h: View calculation (traceRecord) agrees with the cell ────────────────
//
// Owner ruling 2026-10-11: the trace has its own copy of the summary loop, so
// it gets the same two changes. Otherwise a cell would show CLS 2 while its
// own trace showed the red "not a known summary field".

function traceForce(direction: DirectionName, rows: RecordRow[]) {
  const zeros = EXCEL.directions[direction].residualZero;
  return traceRecord({
    template: FORCE_TEMPLATE,
    rows,
    env: environmentToEnvMap(
      environment(),
      EXCEL.job.reportUnit,
      { uucResolution: EXCEL.job.uucResolution, uucUnit: EXCEL.job.uucUnit },
      { checkboxIds: recordCheckboxIds(FORCE_TEMPLATE), values: ALL_TICKED },
      {
        directionIds: directionIds(FORCE_TEMPLATE),
        current: DIRECTION_ID[direction],
        inputs: { ids: directionInputIds(FORCE_TEMPLATE), values: { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) } },
      },
    ),
    standardsById: STANDARDS,
  });
}

/** The first `column-aggregate` node at or under `node`. */
function findAggregate(node: any): any {
  if (node?.origin?.kind === 'column-aggregate') return node;
  for (const child of node?.inputs ?? []) {
    const found = findAggregate(child);
    if (found) return found;
  }
  return null;
}

describe('h. the trace (View calculation) agrees with the cell', () => {
  const rows = rowsOf('Tension');
  const withBlanks = [rows[0], {}, ...rows.slice(1, 5), {}, ...rows.slice(5), ...BLANK_ROWS];

  it('with blank rows: every summary trace has the value the cell shows, CLS 2 and LLV 0.001', () => {
    const cells = recalcForce('Tension', withBlanks).summary;
    const trace = traceForce('Tension', withBlanks).summary;
    for (const id of FORCE_SUMMARY_IDS) {
      expect(trace[id].error, id).toBeNull();
      expect(trace[id].value, id).toBe(cells[id].value);
    }
    expect(trace.CLS.value).toBe(2);
    expect(trace.LLV.value).toBe(0.001);
  });

  it('an aggregate names the record\'s own row numbers, and each row\'s input opens that row\'s own trace', () => {
    const trace = traceForce('Tension', withBlanks);
    const filledIndexes = [0, 2, 3, 4, 5, 7, 8, 9, 10, 11];
    // FN = col_max(M_PT): typed inputs, numbered as in the record.
    const fnAggregate = findAggregate(trace.summary.FN);
    expect(fnAggregate.inputs.map((input: any) => input.rowIndex)).toEqual(filledIndexes);
    // WORSTN = col_max(M_CLSN): computed inputs, each spliced from its own row.
    const worstAggregate = findAggregate(trace.summary.WORSTN);
    expect(worstAggregate.inputs).toHaveLength(10);
    worstAggregate.inputs.forEach((input: any, i: number) => {
      expect(input.substituted, `input ${i}`).toBe(trace.rows[filledIndexes[i]].M_CLSN.substituted);
    });
  });

  it('a half-filled row: the trace gives the same kinds and messages as the cells, and the leaf says why WORSTN waits', () => {
    const halfFilled = [rows[0], { ...rows[1], M_U1: null }, ...rows.slice(2), ...BLANK_ROWS];
    const cells = recalcForce('Tension', halfFilled).summary;
    const trace = traceForce('Tension', halfFilled).summary;
    for (const id of FORCE_SUMMARY_IDS) expect(trace[id].error, id).toEqual(cells[id].error ?? null);
    const worstLeaf = trace.CLSN.inputs.flatMap((input: any) => [input, ...(input.inputs ?? [])]).find((n: any) => n.label === 'SUMMARY_WORSTN') as any;
    expect(worstLeaf.error).toEqual(trace.WORSTN.error);
    expect(JSON.stringify(trace)).not.toContain('is not a known summary field');
  });

  it('report blocks: the trace has the value the cell shows, with blank rows', () => {
    const fields: SummaryField[] = [{ id: 'MAXERR', label: 'Max error', type: 'number', expression: 'col_max(M_ERR)' }];
    const t = template(fields, {
      reportBlocks: [
        {
          id: 'BUD', label: 'Budget', order: 0, kind: 'table',
          columns: [{ id: 'X', label: 'x', order: 0, type: 'formula', expression: 'SUMMARY_MAXERR + col_max(M_ERR)' }],
        } as any,
      ],
    });
    const rowsWithBlank = [{}, ...FILLED, {}];
    const cells = evaluateMockup(t, rowsWithBlank, {}, {}, { BUD: [{}] });
    const trace = traceRecord({ template: t, rows: rowsWithBlank as RecordRow[], env: {}, blockRows: { BUD: [{}] } });
    expect(trace.blocks.BUD[0].BUD_X.error).toBeNull();
    expect(trace.blocks.BUD[0].BUD_X.value).toBe(cells.blocks.BUD[0].BUD_X.value);
  });
});
