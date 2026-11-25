/**
 * phase79aDossierStorage.test.ts
 *
 * Phase 79A - Validation Dossier storage, no screen (ADR-018 D11, owner rulings
 * R10-R16). Every Phase 79A test is in this file. No test reads a file at runtime.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest';

// Task 4: Firebase faked as in certificateNumberConfigService.test.ts. Two
// Firestore refusals the shared fake does not make are added here, so the
// service is held to them: a transaction read after a write, and an undefined
// value in a transaction write.
vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  const refuseUndefined = (value: unknown, trail: string): void => {
    if (value === undefined) throw new Error(`Unsupported field value: undefined (found in field ${trail})`);
    if (Array.isArray(value)) value.forEach((item, i) => refuseUndefined(item, `${trail}[${i}]`));
    else if (value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
      for (const [key, item] of Object.entries(value)) refuseUndefined(item, trail ? `${trail}.${key}` : key);
    }
  };
  const runTransaction = (db: unknown, updateFn: (transaction: any) => Promise<unknown>) =>
    fake.runTransaction(db, (transaction: any) => {
      let wrote = false;
      return updateFn({
        get: (ref: unknown) => {
          if (wrote) throw new Error('Firestore transactions require all reads to be executed before all writes.');
          return transaction.get(ref);
        },
        set: (ref: unknown, data: Record<string, unknown>) => {
          refuseUndefined(data, '');
          wrote = true;
          return transaction.set(ref, data);
        },
        update: (ref: unknown, data: Record<string, unknown>) => {
          refuseUndefined(data, '');
          wrote = true;
          return transaction.update(ref, data);
        },
        delete: (ref: unknown) => {
          wrote = true;
          return transaction.delete(ref);
        },
      });
    });
  return { ...fake, runTransaction };
});

import * as firebaseMock from '../firebase';
import { validationDossierService } from '../validationDossierService';
import { recorderTemplateService } from '../recorderTemplateService';
import { runReferenceCase, type ReferenceCase, type ReferenceCaseRun } from '../referenceCaseComparison';
import { FORCE_REV3_REFERENCE_CASE_1 } from './fixtures/forceIso7500Rev3ReferenceCase';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { FORCE_ISO_7500_REV3_CASE_1 } from '../referenceCases/forceIso7500Rev3Case1';
import { BUILT_IN_REFERENCE_CASES } from '../referenceCases';
import {
  flattenRecordTrace,
  type DossierComputedNode,
  type DossierTrace,
  type DossierTraceLeaf,
  type DossierTraceNode,
  type DossierTraceRef,
} from '../dossierTrace';
import {
  buildDossierEvidence,
  caseDirectionTrace,
  documentBytes,
  MAX_DOSSIER_DOCUMENT_BYTES,
  traceRunMismatches,
  type DossierEvidence,
} from '../validationDossierBuild';
import { enabledDirections } from '../recordEnvironment';
import type { RecordTrace } from '../recordCalculationTrace';
import type { TraceNode } from '../../modules/recorder/formula';
import type { DigitalSignature, RecorderTemplate, RecorderTemplateVersion, TemplateDirection } from '../../types';
import type { DossierDeviation, ValidationDossier } from '../../types/validationDossier';

const CASE_1 = FORCE_ISO_7500_REV3_CASE_1;
const CASE_ID = 'force-iso-7500-1-rev3-case-1';

/** A copy to change, so no test can alter the built-in case. */
function caseCopy(): ReferenceCase {
  return structuredClone(CASE_1);
}

// -- Task 1: Reference Case no. 1 in application code ---------------------------------

describe('Task 1 - Reference Case no. 1 is built into the application (R12)', () => {
  it('1d. FORCE_ISO_7500_REV3_CASE_1 deep-equals the Phase 78 fixture FORCE_REV3_REFERENCE_CASE_1 (toStrictEqual)', () => {
    expect(FORCE_ISO_7500_REV3_CASE_1).toStrictEqual(FORCE_REV3_REFERENCE_CASE_1);
  });

  it('1d. its sourceNote names docs/completed/PHASE_78_WORKBOOK_VALUES.md (the stale path is fixed)', () => {
    expect(FORCE_ISO_7500_REV3_CASE_1.sourceNote).toContain('docs/completed/PHASE_78_WORKBOOK_VALUES.md');
    expect(FORCE_ISO_7500_REV3_CASE_1.sourceNote).not.toContain(' docs/PHASE_78_WORKBOOK_VALUES.md');
  });

  it('1c. BUILT_IN_REFERENCE_CASES holds exactly case no. 1, written for "Force ISO 7500-1 Rev.3" (R13)', () => {
    expect(BUILT_IN_REFERENCE_CASES).toHaveLength(1);
    expect(BUILT_IN_REFERENCE_CASES[0].referenceCase).toBe(FORCE_ISO_7500_REV3_CASE_1);
    expect(BUILT_IN_REFERENCE_CASES[0].templateName).toBe('Force ISO 7500-1 Rev.3');
  });
});

// -- Task 2: the missing refusal -------------------------------------------------------

describe('Task 2 - an enabled direction whose input rows are an empty list is refused', () => {
  const noRows = (label: string, id: string) =>
    new Error(
      `Reference case '${CASE_ID}', direction '${label}' (${id}): no input rows. ` +
        'Every enabled direction of a case must hold at least one row.',
    );

  it('2a. Tension with rows: [] and expected rows: [] is refused, naming the case and the direction', () => {
    const changed = caseCopy();
    changed.inputs.directions.T.rows = [];
    changed.expected.T.rows = [];
    expect(() => runReferenceCase(FORCE_REV3_TEMPLATE, changed)).toThrow(noRows('Tension', 'T'));
  });

  it('2b. with its 10 expected rows left in place, the same refusal comes first (before the row-count check)', () => {
    const changed = caseCopy();
    changed.inputs.directions.T.rows = [];
    expect(changed.expected.T.rows).toHaveLength(10);
    expect(() => runReferenceCase(FORCE_REV3_TEMPLATE, changed)).toThrow(noRows('Tension', 'T'));
  });

  it('2c. Compression with rows: [] is refused, naming Compression', () => {
    const changed = caseCopy();
    changed.inputs.directions.C.rows = [];
    changed.expected.C.rows = [];
    expect(() => runReferenceCase(FORCE_REV3_TEMPLATE, changed)).toThrow(noRows('Compression', 'C'));
  });

  it('2d. case no. 1 itself still runs: 812 + 304 = 1116 lines pass, 0 fail, 10 entries not checked', () => {
    const run = runReferenceCase(FORCE_REV3_TEMPLATE, CASE_1);
    expect(run.counts).toEqual({ stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } });
    expect(run.notChecked).toHaveLength(10);
    expect(run.passed).toBe(true);
  });
});

// -- Task 3: the cut trace (3b), the builder (3c), the size gate (3d) ---------------------

/** The labels the cut goes by: the Rev.3 template's formula-column keys and its `SUMMARY_<id>` labels. */
const FORMULA_COLUMN_KEYS = new Set(
  FORCE_REV3_TEMPLATE.sections.flatMap((section) =>
    section.columns
      .filter((column) => column.type === 'formula' && column.expression)
      .map((column) => `${section.id}_${column.id}`),
  ),
);
const SUMMARY_LABELS = new Set(FORCE_REV3_TEMPLATE.summaryFields.map((field) => `SUMMARY_${field.id}`));
const DIRECTION_IDS = ['T', 'C'];

function directionOf(template: RecorderTemplate, id: string): TemplateDirection {
  const direction = enabledDirections(template, CASE_1.inputs.recordInputs).find((d) => d.id === id);
  if (!direction) throw new Error(`Case no. 1 has no enabled direction '${id}'.`);
  return direction;
}

const traceMemo = new Map<string, { whole: RecordTrace; cut: DossierTrace }>();

/** Case no. 1, one direction: the whole trace as View calculation builds it, and its cut form. Tests change copies only. */
function tracesOf(id: string): { whole: RecordTrace; cut: DossierTrace } {
  let held = traceMemo.get(id);
  if (!held) {
    const whole = caseDirectionTrace(FORCE_REV3_TEMPLATE, CASE_1, directionOf(FORCE_REV3_TEMPLATE, id));
    held = { whole, cut: flattenRecordTrace(FORCE_REV3_TEMPLATE, whole) };
    traceMemo.set(id, held);
  }
  return held;
}

/** Every leaf (cut reference) of a cut trace, at any depth. */
function leavesOf(cut: DossierTrace): DossierTraceLeaf[] {
  const leaves: DossierTraceLeaf[] = [];
  const walk = (node: DossierTraceNode): void => {
    if (node.provenance !== 'computed') return;
    if ('ref' in node) leaves.push(node);
    else node.inputs.forEach(walk);
  };
  for (const cells of cut.rows) Object.values(cells).forEach(walk);
  Object.values(cut.summary).forEach(walk);
  return leaves;
}

/** The entry a ref names; undefined when the trace holds none. */
function entryOf(cut: DossierTrace, ref: DossierTraceRef): DossierComputedNode | undefined {
  const holder = ref.kind === 'row' ? cut.rows[ref.rowIndex] : cut.summary;
  return holder !== undefined && Object.hasOwn(holder, ref.key) ? holder[ref.key] : undefined;
}

interface CutComparison {
  problems: string[];
  kept: { actual: unknown[]; expected: unknown[] };
  leaves: { actual: unknown[]; expected: unknown[] };
}

/**
 * Holds a cut node against the whole node it came from. A kept node must hold
 * every field of the whole node but `inputs`. Its inputs, one by one: a node
 * that is not computed must be the very same object; a computed one labelled
 * in the cut set must be a leaf - the whole node's fields except expression,
 * substituted, inputs and notEvaluated, plus the ref this walk expects (the
 * row being walked, or the position inside a column aggregate; `SUMMARY_<id>`
 * -> summary `<id>`); any other computed one is kept, and held the same way.
 */
function compareKept(whole: TraceNode, cut: DossierTraceNode, row: number | null, where: string, into: CutComparison): void {
  if (whole.provenance !== 'computed' || cut.provenance !== 'computed' || 'ref' in cut) {
    into.problems.push(`${where}: '${whole.label}' is not kept as a computed node`);
    return;
  }
  const { inputs: wholeInputs, ...wholeFields } = whole;
  const { inputs: cutInputs, ...cutFields } = cut;
  into.kept.actual.push(cutFields);
  into.kept.expected.push(wholeFields);
  if (cutInputs.length !== wholeInputs.length) {
    into.problems.push(`${where}: '${whole.label}' has ${cutInputs.length} inputs, not ${wholeInputs.length}`);
    return;
  }
  const aggregate = whole.origin.kind === 'column-aggregate';
  wholeInputs.forEach((input, position) => {
    const at = `${where} > ${input.label}`;
    const inputRow = aggregate ? position : row;
    const cutInput = cutInputs[position];
    if (input.provenance !== 'computed') {
      if (cutInput !== input) into.problems.push(`${at}: the ${input.provenance} node was changed`);
      return;
    }
    const summary = SUMMARY_LABELS.has(input.label);
    if (!summary && !FORMULA_COLUMN_KEYS.has(input.label)) {
      compareKept(input, cutInput, inputRow, at, into);
      return;
    }
    if (!summary && inputRow === null) {
      into.problems.push(`${at}: a formula column read outside a column aggregate in a summary field`);
      return;
    }
    const ref: DossierTraceRef = summary
      ? { kind: 'summary', key: input.label.slice('SUMMARY_'.length) }
      : { kind: 'row', rowIndex: inputRow as number, key: input.label };
    const { expression, substituted, inputs, notEvaluated, ...fields } = input;
    into.leaves.actual.push(cutInput);
    into.leaves.expected.push({ ...fields, ref });
  });
}

/** The first label read as a computed input anywhere below `node` for which `wanted` holds. */
function firstRead(node: TraceNode, wanted: (label: string) => boolean): string | undefined {
  if (node.provenance !== 'computed') return undefined;
  for (const input of node.inputs) {
    if (input.provenance === 'computed' && wanted(input.label)) return input.label;
    const deeper = firstRead(input, wanted);
    if (deeper !== undefined) return deeper;
  }
  return undefined;
}

/** A formula column that some cell of `cells` reads. */
function columnReadInRow(cells: Record<string, TraceNode>): string {
  for (const node of Object.values(cells)) {
    const read = firstRead(node, (label) => FORMULA_COLUMN_KEYS.has(label));
    if (read !== undefined) return read;
  }
  throw new Error('No cell of this row reads another formula column.');
}

/** A `SUMMARY_<id>` label read anywhere in `trace`. */
function summaryRead(trace: RecordTrace): string {
  for (const node of [...trace.rows.flatMap((cells) => Object.values(cells)), ...Object.values(trace.summary)]) {
    const read = firstRead(node, (label) => SUMMARY_LABELS.has(label));
    if (read !== undefined) return read;
  }
  throw new Error('No entry of this trace reads a summary field.');
}

describe('Task 3b - flattenRecordTrace: one line per formula (case no. 1 on FORCE_REV3_TEMPLATE)', () => {
  it('3b. case no. 1 runs two directions: Tension (T) and Compression (C)', () => {
    expect(enabledDirections(FORCE_REV3_TEMPLATE, CASE_1.inputs.recordInputs).map((d) => d.id)).toEqual(DIRECTION_IDS);
  });

  it.each(DIRECTION_IDS)(
    '3b. %s: 447 cut references (421 to row cells, 26 to summary fields); each holds === the value of the entry its ref names',
    (id) => {
      const { cut } = tracesOf(id);
      const leaves = leavesOf(cut);
      const notEqual = leaves.filter((leaf) => {
        const entry = entryOf(cut, leaf.ref);
        return entry === undefined || entry.value !== leaf.value;
      });
      expect(notEqual).toEqual([]);
      expect(leaves).toHaveLength(447);
      expect(leaves.filter((leaf) => leaf.ref.kind === 'row')).toHaveLength(421);
      expect(leaves.filter((leaf) => leaf.ref.kind === 'summary')).toHaveLength(26);
    },
  );

  it.each(DIRECTION_IDS)(
    '3b. %s: every row cell and summary field of the whole trace is present, and nothing but the cut references changed',
    (id) => {
      const { whole, cut } = tracesOf(id);
      const into: CutComparison = { problems: [], kept: { actual: [], expected: [] }, leaves: { actual: [], expected: [] } };
      expect(whole.rows).toHaveLength(10);
      expect(cut.rows).toHaveLength(whole.rows.length);
      whole.rows.forEach((cells, row) => {
        expect(Object.keys(cut.rows[row])).toEqual(Object.keys(cells));
        for (const [key, node] of Object.entries(cells)) compareKept(node, cut.rows[row][key], row, `row ${row}, ${key}`, into);
      });
      expect(Object.keys(cut.summary)).toEqual(Object.keys(whole.summary));
      for (const [key, node] of Object.entries(whole.summary)) compareKept(node, cut.summary[key], null, `summary field ${key}`, into);

      expect(into.problems).toEqual([]);
      expect(into.kept.actual).toStrictEqual(into.kept.expected);
      expect(into.leaves.actual).toStrictEqual(into.leaves.expected);
      // 10 rows x 44 formula columns, and 7 summary fields - all of them.
      expect(whole.rows.reduce((n, cells) => n + Object.keys(cells).length, 0)).toBe(440);
      expect(Object.keys(whole.summary)).toHaveLength(7);
      expect(into.leaves.actual).toHaveLength(447);
    },
  );

  it.each(DIRECTION_IDS)(
    '3b. %s: no computed input labelled with a formula-column key or SUMMARY_<id> still carries inputs',
    (id) => {
      const { cut } = tracesOf(id);
      const offenders: string[] = [];
      let labelled = 0;
      const walk = (node: DossierComputedNode, where: string): void => {
        for (const input of node.inputs) {
          if (input.provenance !== 'computed') continue;
          if (FORMULA_COLUMN_KEYS.has(input.label) || SUMMARY_LABELS.has(input.label)) {
            labelled++;
            if ('inputs' in input || !('ref' in input)) offenders.push(`${where} > ${input.label}`);
          } else if (!('ref' in input)) {
            walk(input, `${where} > ${input.label}`);
          }
        }
      };
      cut.rows.forEach((cells, row) => Object.entries(cells).forEach(([key, node]) => walk(node, `row ${row}, ${key}`)));
      Object.entries(cut.summary).forEach(([key, node]) => walk(node, `summary field ${key}`));
      expect(offenders).toEqual([]);
      expect(labelled).toBe(447);
    },
  );
});

describe('Task 3b - flattenRecordTrace refuses what it cannot cut (an Error naming where, never a guess)', () => {
  const tension = (): RecordTrace => structuredClone(tracesOf('T').whole);

  it('a trace holding report-block cells', () => {
    const trace = tension();
    trace.blocks = { CERT_TABLE: [] };
    expect(() => flattenRecordTrace(FORCE_REV3_TEMPLATE, trace)).toThrow(
      'The trace holds report-block cells (CERT_TABLE); a validation record trace stores row cells and summary fields only.',
    );
  });

  it('a column aggregate whose input count is not the number of rows, so an input names no single row', () => {
    const trace = tension();
    trace.rows = trace.rows.slice(0, 9);
    expect(() => flattenRecordTrace(FORCE_REV3_TEMPLATE, trace)).toThrow(
      /has 10 inputs but the trace has 9 rows, so its input \d+ names no single row\. The trace cannot be cut\./,
    );
  });

  it('a formula column read by a summary field outside a column aggregate', () => {
    const trace = tension();
    const field = Object.entries(trace.summary).find(([, node]) => node.origin.kind !== 'column-aggregate');
    if (!field) throw new Error('Every summary field of case no. 1 is a column aggregate.');
    const [fieldId, node] = field;
    const columnKey = [...FORMULA_COLUMN_KEYS][0];
    trace.summary[fieldId] = { ...node, inputs: [{ ...trace.rows[0][columnKey], label: columnKey }] };
    expect(() => flattenRecordTrace(FORCE_REV3_TEMPLATE, trace)).toThrow(
      `Trace of summary field ${fieldId}: the formula column '${columnKey}' is read outside a column aggregate, ` +
        'so it names no single row. The trace cannot be cut.',
    );
  });

  it('a row reference whose entry the trace does not hold', () => {
    const trace = tension();
    const read = columnReadInRow(trace.rows[0]);
    delete trace.rows[0][read];
    expect(() => flattenRecordTrace(FORCE_REV3_TEMPLATE, trace)).toThrow(
      `'${read}' points at row 0, ${read}, which the trace does not hold.`,
    );
  });

  it('a row reference whose entry holds another value', () => {
    const trace = tension();
    const read = columnReadInRow(trace.rows[0]);
    const value = trace.rows[0][read].value;
    trace.rows[0][read] = { ...trace.rows[0][read], value: 'changed' };
    expect(() => flattenRecordTrace(FORCE_REV3_TEMPLATE, trace)).toThrow(
      `'${read}' holds ${String(value)} but row 0, ${read} holds changed.`,
    );
  });

  it('a summary reference whose summary field the trace does not hold', () => {
    const trace = tension();
    const label = summaryRead(trace);
    const fieldId = label.slice('SUMMARY_'.length);
    delete trace.summary[fieldId];
    expect(() => flattenRecordTrace(FORCE_REV3_TEMPLATE, trace)).toThrow(
      `'${label}' points at summary field ${fieldId}, which the trace does not hold.`,
    );
  });
});

/** A RecorderTemplateVersion doc of the Rev.3 template whose snapshot says `version`. */
function versionDoc(version: number): RecorderTemplateVersion {
  const snapshot: RecorderTemplate = { ...FORCE_REV3_TEMPLATE, version };
  return {
    id: `${snapshot.id}_v${version}`,
    templateId: snapshot.id,
    version,
    snapshot,
    publishedAt: new Date('2026-11-11T00:00:00.000Z'),
    publishedBy: 'uid-admin',
  };
}

let evidenceMemo: DossierEvidence | undefined;

/** buildDossierEvidence(version 3 of the Rev.3 template, [case no. 1]), built once. */
function evidenceV3(): DossierEvidence {
  evidenceMemo ??= buildDossierEvidence(versionDoc(3), [CASE_1]);
  return evidenceMemo;
}

describe('Task 3c - buildDossierEvidence', () => {
  const TEMPLATE_ID = FORCE_REV3_TEMPLATE.id;

  it('3c. case no. 1 on a version whose snapshot is { ...FORCE_REV3_TEMPLATE, version: 3 }: templateVersion 3, 1116 pass, 0 fail, 10 not checked, passed', () => {
    const evidence = evidenceV3();
    expect(evidence.cases).toHaveLength(1);
    const [stored] = evidence.cases;
    const run = JSON.parse(stored.runJson) as ReferenceCaseRun;
    expect(run.templateVersion).toBe(3);
    expect(run.counts).toEqual({ stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } });
    expect(run.counts.stored.pass + run.counts.reported.pass).toBe(1116);
    expect(run.notChecked).toHaveLength(10);
    expect(run.passed).toBe(true);
    expect(stored).toMatchObject({
      caseId: CASE_ID,
      caseTitle: CASE_1.title,
      source: CASE_1.source,
      passed: true,
      counts: { stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } },
      traceDocIds: [`${CASE_ID}__T`, `${CASE_ID}__C`],
    });
  });

  it("3c. every stored text is the engine's own value as JSON: the run, the case, the snapshot", () => {
    const version = versionDoc(3);
    const evidence = evidenceV3();
    expect(evidence.cases[0].runJson).toBe(JSON.stringify(runReferenceCase(version.snapshot, CASE_1)));
    expect(evidence.cases[0].referenceCaseJson).toBe(JSON.stringify(CASE_1));
    expect(JSON.parse(evidence.cases[0].referenceCaseJson)).toStrictEqual(CASE_1);
    expect(evidence.snapshotJson).toBe(JSON.stringify(version.snapshot));
    expect(JSON.parse(evidence.snapshotJson)).toMatchObject({ id: TEMPLATE_ID, version: 3 });
  });

  it('3c. two trace documents, Tension then Compression, each the cut trace of its direction as JSON text', () => {
    const version = versionDoc(3);
    const evidence = evidenceV3();
    expect(evidence.traces.map(({ id, caseId, directionId, directionLabel }) => ({ id, caseId, directionId, directionLabel }))).toEqual([
      { id: `${CASE_ID}__T`, caseId: CASE_ID, directionId: 'T', directionLabel: 'Tension' },
      { id: `${CASE_ID}__C`, caseId: CASE_ID, directionId: 'C', directionLabel: 'Compression' },
    ]);
    for (const trace of evidence.traces) {
      const whole = caseDirectionTrace(version.snapshot, CASE_1, directionOf(version.snapshot, trace.directionId));
      expect(trace.traceJson).toBe(JSON.stringify(flattenRecordTrace(version.snapshot, whole)));
    }
  });

  it('3c. the traces show every value the comparison judged; a changed or missing entry is named', () => {
    const evidence = evidenceV3();
    const run = JSON.parse(evidence.cases[0].runJson) as ReferenceCaseRun;
    for (const trace of evidence.traces) {
      expect(traceRunMismatches(run, trace.directionId, JSON.parse(trace.traceJson) as DossierTrace)).toEqual([]);
    }
    const tension = JSON.parse(evidence.traces[0].traceJson) as DossierTrace;
    const column = run.lines.find((l) => l.direction === 'T' && l.check === 'stored' && l.kind === 'column' && l.actual !== null);
    const summary = run.lines.find((l) => l.direction === 'T' && l.check === 'stored' && l.kind === 'summary' && l.actual !== null);
    if (!column || column.row === undefined || !summary) throw new Error('Case no. 1 has no stored Tension column and summary lines.');
    tension.rows[column.row][column.key] = { ...tension.rows[column.row][column.key], value: 999 };
    delete tension.summary[summary.key];
    expect(traceRunMismatches(run, 'T', tension)).toEqual([
      `row ${column.row}, ${column.key}: trace 999, comparison ${String(column.actual)}`,
      `summary field ${summary.key}: no trace entry`,
    ]);
  });

  it('3c. refuses an empty case list, naming the version', () => {
    expect(() => buildDossierEvidence(versionDoc(3), [])).toThrow(
      `Template version '${TEMPLATE_ID}' v3: no reference case given. A validation record needs at least one.`,
    );
  });

  it("3c. refuses a version whose snapshot is another template's (snapshot.id !== templateId)", () => {
    const version = { ...versionDoc(3), templateId: 'force-iso-7500-1-rev2' };
    expect(() => buildDossierEvidence(version, [CASE_1])).toThrow(
      `Template version 'force-iso-7500-1-rev2' v3: its snapshot is of template '${TEMPLATE_ID}', not 'force-iso-7500-1-rev2'.`,
    );
  });

  it('3c. refuses a version whose snapshot says another version (snapshot.version !== version)', () => {
    const version = { ...versionDoc(3), version: 4 };
    expect(() => buildDossierEvidence(version, [CASE_1])).toThrow(
      `Template version '${TEMPLATE_ID}' v4: its snapshot says version 3, not 4.`,
    );
  });

  it('3c. refuses two cases with the same id', () => {
    expect(() => buildDossierEvidence(versionDoc(3), [CASE_1, caseCopy()])).toThrow(
      `Template version '${TEMPLATE_ID}' v3: reference case '${CASE_ID}' is given twice.`,
    );
  });

  it('3c. a case the engine refuses is refused here too, with the engine message (nothing is built)', () => {
    const changed = caseCopy();
    changed.inputs.directions.T.rows = [];
    changed.expected.T.rows = [];
    expect(() => buildDossierEvidence(versionDoc(3), [changed])).toThrow(
      `Reference case '${CASE_ID}', direction 'Tension' (T): no input rows.`,
    );
  });

  it('3c. refuses, naming the line, when a stored trace would not show a value the comparison judged (flattenRecordTrace altered through a mock)', async () => {
    vi.resetModules();
    vi.doMock('../dossierTrace', async (importOriginal) => {
      const original = await importOriginal<typeof import('../dossierTrace')>();
      return {
        ...original,
        flattenRecordTrace: (template: RecorderTemplate, trace: RecordTrace) => {
          const cut = original.flattenRecordTrace(template, trace);
          if (cut.rows[0]?.M_F1) cut.rows[0].M_F1 = { ...cut.rows[0].M_F1, value: 999 };
          return cut;
        },
      };
    });
    try {
      const fresh = await import('../validationDossierBuild');
      expect(() => fresh.buildDossierEvidence(versionDoc(3), [CASE_1])).toThrow(
        `Reference case '${CASE_ID}', direction 'Tension' (T): the trace does not show the values the comparison judged (1): ` +
          'row 0, M_F1: trace 999, comparison 0.',
      );
    } finally {
      vi.doUnmock('../dossierTrace');
      vi.resetModules();
    }
  });
});

describe('Task 3d - the size gate (R16: no document over 900,000 bytes)', () => {
  /**
   * signatureData as the record sign-off stores it: SignatureCanvas's
   * canvas.toDataURL('image/png'), a 400 x 150 pad times devicePixelRatio.
   * Measured on 2026-11-11 in the desktop app's Chromium with SignatureCanvas's
   * own settings: a synthetic signature of 1,395 px of ink gave 26,322 / 60,966 /
   * 97,830 characters at devicePixelRatio 1 / 2 / 3. 100,000 covers a ratio-3 phone.
   */
  const SIGNATURE_DATA_CHARS = 100_000;
  const PREFIX = 'data:image/png;base64,';
  const sampleSignatureData = PREFIX + 'A'.repeat(SIGNATURE_DATA_CHARS - PREFIX.length);

  function signedDossier(evidence: DossierEvidence, signatureData: string): ValidationDossier {
    return {
      id: `${FORCE_REV3_TEMPLATE.id}_v3`,
      templateId: FORCE_REV3_TEMPLATE.id,
      templateName: 'Force ISO 7500-1 Rev.3',
      version: 3,
      correctionNo: 1,
      supersedes: null,
      status: 'signed',
      snapshotJson: evidence.snapshotJson,
      cases: evidence.cases,
      deviations: [],
      createdAt: new Date('2026-11-11T01:00:00.000Z'),
      createdBy: 'uid-admin',
      updatedAt: new Date('2026-11-11T02:00:00.000Z'),
      updatedBy: 'uid-admin',
      signature: {
        signatureData,
        signerName: 'Sample Signer',
        signerPosition: 'Technical Manager',
        signedDate: new Date('2026-11-11T02:00:00.000Z'),
        signedByUid: 'uid-admin',
      },
    };
  }

  it('documentBytes is the UTF-8 length of the JSON, as TextEncoder counts it', () => {
    const thai = String.fromCharCode(0x0e01, 0x0e32);
    const emoji = String.fromCodePoint(0x1f600);
    for (const value of [{ a: 'plain' }, { a: thai }, { a: emoji, b: [1.5, null, true] }, sampleSignatureData]) {
      expect(documentBytes(value)).toBe(new TextEncoder().encode(JSON.stringify(value)).length);
    }
    expect(documentBytes({ a: thai })).toBe(JSON.stringify({ a: '' }).length + 6);
    expect(documentBytes({ a: emoji })).toBe(JSON.stringify({ a: '' }).length + 4);
  });

  it('3d. the main dossier document of case no. 1 (signature of 100,000 characters) and both trace documents are under 900,000 bytes', () => {
    const evidence = evidenceV3();
    expect(sampleSignatureData).toHaveLength(SIGNATURE_DATA_CHARS);
    const sizes: Record<string, number> = {
      main: documentBytes(signedDossier(evidence, sampleSignatureData)),
      ...evidence.sizes.traces,
    };
    expect(Object.keys(sizes)).toEqual(['main', `${CASE_ID}__T`, `${CASE_ID}__C`]);
    for (const [document, bytes] of Object.entries(sizes)) {
      expect({ document, underTheLimit: bytes < MAX_DOSSIER_DOCUMENT_BYTES }).toEqual({ document, underTheLimit: true });
    }
    expect(MAX_DOSSIER_DOCUMENT_BYTES).toBe(900_000);
    for (const trace of evidence.traces) expect(evidence.sizes.traces[trace.id]).toBe(documentBytes(trace));
    expect(evidence.sizes.snapshotJson).toBe(documentBytes(evidence.snapshotJson));
    expect(evidence.sizes.cases).toBe(documentBytes(evidence.cases));
  });
});

// -- Task 4: the Firestore service ------------------------------------------------------

type FakeEntry = { data: Record<string, any>; version: number };
const fakeStore = (): Map<string, FakeEntry> => (firebaseMock as unknown as { store: Map<string, FakeEntry> }).store;
const fakeTimestamp = (date: Date): unknown =>
  (firebaseMock as unknown as { Timestamp: { fromDate(d: Date): unknown } }).Timestamp.fromDate(date);

const TEMPLATE_ID = FORCE_REV3_TEMPLATE.id;
const DOSSIERS = 'recorderTemplateValidations';
const V3 = `${TEMPLATE_ID}_v3`;
const TRACE_T = `${CASE_ID}__T`;
const TRACE_C = `${CASE_ID}__C`;

/** Version `version` of the Rev.3 template in the fake store, as publishTemplate writes it (dates as Timestamps). */
function publishVersion(version: number): void {
  const { createdAt, updatedAt, ...rest } = FORCE_REV3_TEMPLATE;
  fakeStore().set(`recorderTemplateVersions/${TEMPLATE_ID}_v${version}`, {
    data: {
      templateId: TEMPLATE_ID,
      version,
      snapshot: { ...rest, version, status: 'active', createdAt: fakeTimestamp(createdAt), updatedAt: fakeTimestamp(updatedAt) },
      publishedAt: fakeTimestamp(new Date('2026-11-11T00:00:00.000Z')),
      publishedBy: 'uid-admin',
    },
    version: 0,
  });
}

/** Every stored path under the dossier collection, sorted. */
const dossierPaths = (): string[] => [...fakeStore().keys()].filter((path) => path.startsWith(`${DOSSIERS}/`)).sort();

/** Everything stored - path, write count, data - to prove that a refusal wrote nothing. */
const storeCopy = (filter: (path: string) => boolean = () => true) =>
  [...fakeStore().entries()]
    .filter(([path]) => filter(path))
    .map(([path, entry]) => [path, entry.version, JSON.stringify(entry.data)]);

const SIGNATURE: DigitalSignature = {
  signatureData: 'data:image/png;base64,AAAA',
  signerName: 'Sample Signer',
  signerPosition: 'Technical Manager',
  signedDate: new Date('2026-11-11T03:00:00.000Z'),
};
const DEVIATION: DossierDeviation = { id: 'dev-1', text: 'Row 3 rounds differently in the workbook.', appliesTo: 'T row 3 M_F1' };
/** 80D (R73): the Platform Validation Report saved on a draft before it is signed. */
const PVR = 'platform-validation-local-2026-11-12T02-50-47-506Z-4cf4cb45941e.md';

describe('Task 4 - validationDossierService (Firebase faked)', () => {
  const service = validationDossierService;

  beforeEach(() => {
    fakeStore().clear();
    publishVersion(3);
  });

  it('the fake used here refuses a transaction read after a write, and an undefined value, as Firestore does', async () => {
    const { runTransaction, doc, db } = firebaseMock;
    await expect(
      runTransaction(db, async (transaction) => {
        transaction.set(doc(db, 'scratch', 'a'), { a: 1 });
        await transaction.get(doc(db, 'scratch', 'b'));
      }),
    ).rejects.toThrow('Firestore transactions require all reads to be executed before all writes.');
    await expect(
      runTransaction(db, async (transaction) => {
        transaction.set(doc(db, 'scratch', 'a'), { a: { b: undefined } });
      }),
    ).rejects.toThrow('Unsupported field value: undefined (found in field a.b)');
    expect(fakeStore().has('scratch/a')).toBe(false);
  });

  it('saveDraft writes the draft `${templateId}_v3` and one trace document per direction; it reads back with Dates', async () => {
    const dossier = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    expect(dossierPaths()).toEqual([`${DOSSIERS}/${V3}`, `${DOSSIERS}/${V3}/traces/${TRACE_C}`, `${DOSSIERS}/${V3}/traces/${TRACE_T}`]);
    expect(dossier).toMatchObject({
      id: V3,
      templateId: TEMPLATE_ID,
      templateName: 'Force ISO 7500-1 Rev.3',
      version: 3,
      correctionNo: 1,
      supersedes: null,
      status: 'draft',
      deviations: [],
      createdBy: 'uid-admin',
      updatedBy: 'uid-admin',
      signature: null,
    });
    expect(dossier.createdAt).toBeInstanceOf(Date);
    expect(dossier.updatedAt).toBeInstanceOf(Date);
    const stored = fakeStore().get(`${DOSSIERS}/${V3}`)!.data;
    expect(stored.createdAt).not.toBeInstanceOf(Date);
    expect(typeof stored.createdAt.toDate).toBe('function');

    const run = JSON.parse(dossier.cases[0].runJson) as ReferenceCaseRun;
    expect(run.templateVersion).toBe(3);
    expect(run.counts).toEqual({ stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } });
    expect(run.notChecked).toHaveLength(10);
    expect(dossier.cases[0].passed).toBe(true);

    // What is stored is exactly what the builder makes of the version as getVersion reads it.
    const version = await recorderTemplateService.getVersion(TEMPLATE_ID, 3);
    const evidence = buildDossierEvidence(version!, [CASE_1]);
    expect(dossier.snapshotJson).toBe(evidence.snapshotJson);
    expect(dossier.cases).toEqual(evidence.cases);
    expect(await service.getDossierTraces(V3)).toEqual(evidence.traces);
  });

  it('saveDraft refuses a version that is not published, and a case list the builder refuses; nothing is written', async () => {
    const before = storeCopy();
    await expect(service.saveDraft(TEMPLATE_ID, 9, [CASE_1], 'uid-admin')).rejects.toThrow(
      `Template '${TEMPLATE_ID}' has no published version 9, so there is nothing to validate.`,
    );
    await expect(service.saveDraft(TEMPLATE_ID, 3, [], 'uid-admin')).rejects.toThrow(
      `Template version '${TEMPLATE_ID}' v3: no reference case given. A validation record needs at least one.`,
    );
    expect(storeCopy()).toEqual(before);
  });

  it('draft -> sign: status signed, signature = { ...signature, signedByUid }, signedDate a Date; no trace document touched', async () => {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    const traces = storeCopy((path) => path.includes('/traces/'));
    await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
    const signed = await service.signDossier(V3, SIGNATURE, 'uid-signer');
    expect(signed.status).toBe('signed');
    expect(signed.signature).toEqual({ ...SIGNATURE, signedByUid: 'uid-signer' });
    expect(signed.signature?.signedDate).toBeInstanceOf(Date);
    expect(signed).toMatchObject({ createdBy: 'uid-admin', updatedBy: 'uid-signer' });
    expect(storeCopy((path) => path.includes('/traces/'))).toEqual(traces);
    expect(typeof fakeStore().get(`${DOSSIERS}/${V3}`)!.data.signature.signedDate.toDate).toBe('function');
  });

  it('a signature without a signer position is stored without one (Firestore refuses undefined)', async () => {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
    const signed = await service.signDossier(V3, { ...SIGNATURE, signerPosition: undefined }, 'uid-signer');
    expect(Object.keys(fakeStore().get(`${DOSSIERS}/${V3}`)!.data.signature).sort()).toEqual(
      ['signatureData', 'signedByUid', 'signedDate', 'signerName'],
    );
    expect(signed.signature).toEqual({
      signatureData: SIGNATURE.signatureData,
      signerName: SIGNATURE.signerName,
      signedDate: SIGNATURE.signedDate,
      signedByUid: 'uid-signer',
    });
  });

  it('signing twice is refused and changes nothing', async () => {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
    await service.signDossier(V3, SIGNATURE, 'uid-signer');
    const before = storeCopy();
    await expect(service.signDossier(V3, SIGNATURE, 'uid-signer')).rejects.toThrow(
      `Validation record '${V3}' is signed. A signed validation record is never changed or deleted (R15); start a correction instead.`,
    );
    expect(storeCopy()).toEqual(before);
  });

  it('setDeviations, deleteDraft and saveDraft on a signed dossier are refused and change nothing', async () => {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
    await service.signDossier(V3, SIGNATURE, 'uid-signer');
    const before = storeCopy();
    const signedMessage = `Validation record '${V3}' is signed.`;
    await expect(service.setDeviations(V3, [DEVIATION], 'uid-admin')).rejects.toThrow(signedMessage);
    await expect(service.deleteDraft(V3)).rejects.toThrow(signedMessage);
    await expect(service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin')).rejects.toThrow(signedMessage);
    expect(storeCopy()).toEqual(before);
  });

  it('setDeviations replaces the deviations of a draft', async () => {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    const deviations: DossierDeviation[] = [DEVIATION, { id: 'dev-2', text: 'A note on the whole dossier.', appliesTo: null }];
    const updated = await service.setDeviations(V3, deviations, 'uid-admin-2');
    expect(updated.deviations).toEqual(deviations);
    expect(updated).toMatchObject({ status: 'draft', createdBy: 'uid-admin', updatedBy: 'uid-admin-2' });
    expect((await service.setDeviations(V3, [], 'uid-admin')).deviations).toEqual([]);
  });

  it('deleteDraft deletes a draft and every trace document under it, and nothing else', async () => {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    await service.deleteDraft(V3);
    expect(dossierPaths()).toEqual([]);
    expect(await service.getDossier(V3)).toBeNull();
    expect([...fakeStore().keys()]).toEqual([`recorderTemplateVersions/${V3}`]);
    await expect(service.deleteDraft(V3)).rejects.toThrow(`Validation record '${V3}' does not exist.`);
  });

  it('saveDraft over a draft replaces it: createdAt, createdBy and deviations kept; trace documents not rewritten are deleted', async () => {
    const other: ReferenceCase = { ...caseCopy(), id: 'case-1-copy' };
    await service.saveDraft(TEMPLATE_ID, 3, [other], 'uid-admin');
    await service.setDeviations(V3, [DEVIATION], 'uid-admin');
    expect(dossierPaths()).toEqual([`${DOSSIERS}/${V3}`, `${DOSSIERS}/${V3}/traces/case-1-copy__C`, `${DOSSIERS}/${V3}/traces/case-1-copy__T`]);
    const createdAt = fakeStore().get(`${DOSSIERS}/${V3}`)!.data.createdAt;

    const replaced = await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin-2');
    expect(dossierPaths()).toEqual([`${DOSSIERS}/${V3}`, `${DOSSIERS}/${V3}/traces/${TRACE_C}`, `${DOSSIERS}/${V3}/traces/${TRACE_T}`]);
    expect(replaced).toMatchObject({ status: 'draft', createdBy: 'uid-admin', updatedBy: 'uid-admin-2', deviations: [DEVIATION] });
    expect(replaced.cases.map((c) => c.caseId)).toEqual([CASE_ID]);
    expect(fakeStore().get(`${DOSSIERS}/${V3}`)!.data.createdAt).toBe(createdAt);
  });

  it('startCorrection: refused on a draft; signed _v3 -> draft _v3_c2 (supersedes _v3); signed _c2 -> _v3_c3 (supersedes _c2)', async () => {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    await expect(service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.')).rejects.toThrow(
      `Validation record '${V3}' is a draft. Only a signed validation record is corrected; change the draft itself.`,
    );
    await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
    await service.signDossier(V3, SIGNATURE, 'uid-signer');
    const signedV3 = storeCopy((path) => path.startsWith(`${DOSSIERS}/${V3}/`) || path === `${DOSSIERS}/${V3}`);

    const c2 = await service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.');
    expect(c2).toMatchObject({
      id: `${V3}_c2`,
      templateId: TEMPLATE_ID,
      version: 3,
      correctionNo: 2,
      supersedes: V3,
      status: 'draft',
      deviations: [],
      signature: null,
      createdBy: 'uid-admin',
    });
    expect((await service.getDossierTraces(`${V3}_c2`)).map((trace) => trace.id)).toEqual([TRACE_T, TRACE_C]);

    await service.setPlatformValidationReport(`${V3}_c2`, PVR, 'uid-admin'); // 80D (R73)
    await service.signDossier(`${V3}_c2`, SIGNATURE, 'uid-signer');
    const c3 = await service.startCorrection(`${V3}_c2`, [CASE_1], 'uid-admin', 'A reason.');
    expect(c3).toMatchObject({ id: `${V3}_c3`, correctionNo: 3, supersedes: `${V3}_c2`, status: 'draft' });

    expect(storeCopy((path) => path.startsWith(`${DOSSIERS}/${V3}/`) || path === `${DOSSIERS}/${V3}`)).toEqual(signedV3);
    expect((await service.listDossiers(TEMPLATE_ID)).map((d) => [d.id, d.correctionNo, d.supersedes, d.status])).toEqual([
      [V3, 1, null, 'signed'],
      [`${V3}_c2`, 2, V3, 'signed'],
      [`${V3}_c3`, 3, `${V3}_c2`, 'draft'],
    ]);
  });

  it('79D (R36): correcting _v3 again while the _c3 draft is open is refused (one correction draft at a time); no _c4 exists', async () => {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
    await service.signDossier(V3, SIGNATURE, 'uid-signer');
    await service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.');
    await service.setPlatformValidationReport(`${V3}_c2`, PVR, 'uid-admin'); // 80D (R73)
    await service.signDossier(`${V3}_c2`, SIGNATURE, 'uid-signer');
    await service.startCorrection(`${V3}_c2`, [CASE_1], 'uid-admin', 'A reason.');
    await expect(service.startCorrection(V3, [CASE_1], 'uid-admin', 'A reason.')).rejects.toThrow(
      `Validation record '${V3}' cannot be corrected: the correction draft '${V3}_c3' of template '${TEMPLATE_ID}' v3 is open. ` +
        'Continue that draft or delete it first; only one correction draft of a version is open at a time (R36). Nothing was written.',
    );
    expect(await service.getDossier(`${V3}_c4`)).toBeNull();
  });

  it('saveCorrectionDraft rebuilds a correction draft in place; it refuses a first dossier and a signed correction', async () => {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
    await service.signDossier(V3, SIGNATURE, 'uid-signer');
    await service.startCorrection(V3, [{ ...caseCopy(), id: 'case-1-copy' }], 'uid-admin', 'A reason.');
    await service.setDeviations(`${V3}_c2`, [DEVIATION], 'uid-admin');

    const rebuilt = await service.saveCorrectionDraft(`${V3}_c2`, [CASE_1], 'uid-admin-2');
    expect(rebuilt).toMatchObject({
      id: `${V3}_c2`,
      correctionNo: 2,
      supersedes: V3,
      status: 'draft',
      deviations: [DEVIATION],
      createdBy: 'uid-admin',
      updatedBy: 'uid-admin-2',
    });
    expect((await service.getDossierTraces(`${V3}_c2`)).map((trace) => trace.id)).toEqual([TRACE_T, TRACE_C]);

    publishVersion(4);
    await service.saveDraft(TEMPLATE_ID, 4, [CASE_1], 'uid-admin');
    await expect(service.saveCorrectionDraft(`${TEMPLATE_ID}_v4`, [CASE_1], 'uid-admin')).rejects.toThrow(
      `Validation record '${TEMPLATE_ID}_v4' is not a correction. Rebuild it with saveDraft.`,
    );
    await service.setPlatformValidationReport(`${V3}_c2`, PVR, 'uid-admin'); // 80D (R73)
    await service.signDossier(`${V3}_c2`, SIGNATURE, 'uid-signer');
    await expect(service.saveCorrectionDraft(`${V3}_c2`, [CASE_1], 'uid-admin')).rejects.toThrow(`Validation record '${V3}_c2' is signed.`);
  });

  it('the size refusal writes nothing: a trace document over 900,000 bytes is named with its size', async () => {
    // Case no. 1 with its rows twice over (20 rows per direction): each trace document is over 900,000 bytes.
    const twenty = caseCopy();
    twenty.id = 'case-1-twenty-rows';
    for (const id of DIRECTION_IDS) {
      twenty.inputs.directions[id].rows = [...twenty.inputs.directions[id].rows, ...twenty.inputs.directions[id].rows];
      twenty.expected[id].rows = [...twenty.expected[id].rows, ...twenty.expected[id].rows];
    }
    const refusal = new RegExp(
      `^Validation record '${V3}': trace document 'case-1-twenty-rows__T' would be (\\d+) bytes, over the 900000 a validation record ` +
        'document may hold \\(R16\\)\\. Nothing was written\\.$',
    );
    const before = storeCopy();
    const error = await service.saveDraft(TEMPLATE_ID, 3, [twenty], 'uid-admin').catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toMatch(refusal);
    expect(Number(refusal.exec((error as Error).message)?.[1])).toBeGreaterThan(MAX_DOSSIER_DOCUMENT_BYTES);
    expect(storeCopy()).toEqual(before);

    // Over an existing draft: the draft and its trace documents stay as they were.
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    const draft = storeCopy();
    await expect(service.saveDraft(TEMPLATE_ID, 3, [twenty], 'uid-admin')).rejects.toThrow(refusal);
    expect(storeCopy()).toEqual(draft);
  });

  it('a signature that would take the dossier document over 900,000 bytes is refused, naming the document and its size', async () => {
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    await service.setPlatformValidationReport(V3, PVR, 'uid-admin'); // 80D (R73)
    const before = storeCopy();
    const large = { ...SIGNATURE, signatureData: 'data:image/png;base64,' + 'A'.repeat(700_000) };
    await expect(service.signDossier(V3, large, 'uid-signer')).rejects.toThrow(
      new RegExp(
        `^Validation record '${V3}': the signed validation record document would be \\d+ bytes, over the 900000 a validation record document may hold ` +
          '\\(R16\\)\\. Nothing was written\\.$',
      ),
    );
    expect(storeCopy()).toEqual(before);
  });

  it('getDossier of a missing id is null; listDossiers keeps to its template, by version then correction', async () => {
    expect(await service.getDossier(`${TEMPLATE_ID}_v1`)).toBeNull();
    publishVersion(1);
    await service.saveDraft(TEMPLATE_ID, 3, [CASE_1], 'uid-admin');
    await service.saveDraft(TEMPLATE_ID, 1, [CASE_1], 'uid-admin');
    expect(await service.listDossiers('another-template')).toEqual([]);
    expect((await service.listDossiers(TEMPLATE_ID)).map((d) => d.id)).toEqual([`${TEMPLATE_ID}_v1`, V3]);
  });
});
