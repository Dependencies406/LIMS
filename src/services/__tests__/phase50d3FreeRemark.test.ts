/**
 * phase50d3FreeRemark.test.ts
 *
 * Phase 50D3 Task 1 — the gate, written before the code. A free Remark per
 * direction: the technician types it while Draft (R2), commit freezes it with
 * its line breaks made single spaces and its ends trimmed (R3), and a report
 * text block reads it as REMARK — blank is "", never a marker. Only a template
 * that prints REMARK stores one, so every other template commits exactly as
 * before.
 *
 *   A. REMARK filled through a text placeholder (interpolateBlockText and
 *      evaluateMockup, in block context)
 *   B. normaliseRemark
 *   C. textBlocksUseRemark
 *   D. Verify
 *   E. commit freezes the normalised remark and its sentence; approve as before
 *   F. a template that does not use REMARK: no remark key, the same document
 *   G. buildDraftPreview: the same remark and sentence, and nothing written
 *   H. a committed record refuses the edit (the existing draft guard)
 *   I. a revision copies the remark, not the sentence
 *   J. the direction data round-trip keeps the remark; absent stays absent
 *
 * The fake Firestore, the Force commit set-up and the document helpers are
 * phase50d2CertificateText.test.ts's.
 */

import { createHash } from 'node:crypto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, RecordRow, RecorderTemplate, ReportBlock, RoundEnvironment } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { evaluate, parseExpression, type CellValue } from '../../modules/recorder/formula';
import { interpolateBlockText, normaliseRemark, textBlocksUseRemark } from '../reportBlockText';
import { evaluateMockup } from '../recorderTemplateMockup';
import { makeStandardKey } from '../referenceStandardVariables';
import { recordCheckboxIds, verifyTemplate } from '../recorderTemplateValidation';
import { calibrationRecordService } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { EXCEL } from './fixtures/forceIso7500Excel';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Shared helpers ──────────────────────────────────────────────────────────

type Names = Partial<Record<'DIR_NAME' | 'DIR_UNIT' | 'UUC_UNIT' | 'REMARK', string | null>>;

/** A text block's sentence filled exactly as a record's is (phase50d2CertificateText.test.ts's `fill`). */
function fill(text: string, options: { summary?: Record<string, CellValue>; names?: Names } = {}) {
  return interpolateBlockText(text, (expression) =>
    evaluate(parseExpression(expression), {
      kind: 'block',
      block: {},
      rows: [],
      env: {},
      summary: options.summary ?? {},
      customFunctions: {},
      textPlaceholder: options.names ?? {},
    }),
  );
}

const textBlock = (text: string, id = 'TXT'): ReportBlock => ({
  id,
  label: 'Certificate sentence',
  order: 0,
  kind: 'text',
  columns: [],
  defaultRowCount: 0,
  text,
});

/** The prompt's TXT: the prefix only when there is a remark, then the remark. */
const REM_TEXT = '{"Remark:  " if REMARK != "" else ""}{REMARK}';
const REM_BLOCK = textBlock(REM_TEXT, 'REM');
const PREFIX_EXPRESSION = '"Remark:  " if REMARK != "" else ""';

/** Names as commit passes them for one direction. */
const directionNames = (remark: string | null): Names => ({ DIR_NAME: 'Tension', DIR_UNIT: 'kN', UUC_UNIT: 'N', REMARK: remark });
/** Names as commit passes them for a template without directions: no DIR_NAME, no REMARK. */
const RECORD_NAMES: Names = { DIR_UNIT: 'kN', UUC_UNIT: 'N' };

/** Every key at any depth of a stored document. */
function keysAnywhere(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) {
    value.forEach((item) => keysAnywhere(item, found));
  } else if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) {
      found.push(key);
      keysAnywhere(item, found);
    }
  }
  return found;
}

function baseTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 't',
    name: 'T',
    equipmentTypeId: 'e',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['T'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [{ id: 'CAL', label: 'C', order: 0, columns: [{ id: 'IND', label: 'I', order: 0, type: 'number' }] }],
    summaryFields: [{ id: 'MAXDEV', label: 'M', type: 'number', expression: 'col_max(CAL_IND)' }],
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u',
    updatedBy: 'u',
    ...overrides,
  } as RecorderTemplate;
}

const WITH_DIRECTIONS: Partial<RecorderTemplate> = {
  recordInputs: [{ id: 'TENS', label: 'Tension performed', type: 'checkbox' }],
  directions: [{ id: 'T', label: 'Tension', enabledBy: 'TENS' }],
};

const messagesOf = (template: RecorderTemplate) => verifyTemplate(template).map((issue) => issue.message);

// ── A. Filling ──────────────────────────────────────────────────────────────

describe('A. REMARK filled through a text placeholder', () => {
  it.each([
    ['Grip replaced.', 'Remark:  Grip replaced.'],
    ['', ''],
    ['เปลี่ยนปากจับ', 'Remark:  เปลี่ยนปากจับ'],
  ])('REMARK "%s" gives "%s", with no marker', (remark, expected) => {
    const result = fill(REM_TEXT, { names: directionNames(remark) });
    expect(result.unresolved).toEqual([]);
    expect(result.text).toBe(expected);
  });

  it('typed braces are printed as typed, never filled again', () => {
    const result = fill(REM_TEXT, { summary: { SUMMARY_FN: 50 }, names: directionNames('{SUMMARY_FN}') });
    expect(result.unresolved).toEqual([]);
    expect(result.text).toBe('Remark:  {SUMMARY_FN}');
  });

  it('a supplied null, undefined or blank remark reads as "", never awaiting input', () => {
    expect(fill('[{REMARK}]', { names: directionNames(null) }).text).toBe('[]');
    expect(fill('[{REMARK}]', { names: { ...directionNames(null), REMARK: undefined } }).text).toBe('[]');
    expect(fill('[{REMARK}]', { names: directionNames('   ') }).text).toBe('[]');
  });

  it('REMARK not supplied (a template without directions): both placeholders give a marker', () => {
    const result = fill(REM_TEXT, { names: RECORD_NAMES });
    expect(result.text).toBe(`[unresolved: ${PREFIX_EXPRESSION}][unresolved: REMARK]`);
    expect(result.unresolved).toEqual([PREFIX_EXPRESSION, 'REMARK']);
  });

  it("not supplied, REMARK throws \"'REMARK' is only available in a template with directions.\"", () => {
    expect(() =>
      evaluate(parseExpression('REMARK'), {
        kind: 'block',
        block: {},
        rows: [],
        env: {},
        summary: {},
        customFunctions: {},
        textPlaceholder: RECORD_NAMES,
      }),
    ).toThrow("'REMARK' is only available in a template with directions.");
  });

  it('through evaluateMockup: the sentence with and without a remark, and markers when not supplied', () => {
    const template = baseTemplate({ ...WITH_DIRECTIONS, reportBlocks: [REM_BLOCK] });
    const rows = [{ CAL_IND: 1 }];
    expect(evaluateMockup(template, rows, {}, {}, {}, directionNames('Grip replaced.')).texts).toEqual({
      REM: { text: 'Remark:  Grip replaced.', unresolved: [] },
    });
    expect(evaluateMockup(template, rows, {}, {}, {}, directionNames('')).texts).toEqual({ REM: { text: '', unresolved: [] } });
    expect(evaluateMockup(template, rows, {}, {}, {}, RECORD_NAMES).texts).toEqual({
      REM: { text: `[unresolved: ${PREFIX_EXPRESSION}][unresolved: REMARK]`, unresolved: [PREFIX_EXPRESSION, 'REMARK'] },
    });
  });

  it('REMARK in the block context of a TABLE block (no text placeholder) is still unknown', () => {
    expect(() =>
      evaluate(parseExpression('REMARK'), {
        kind: 'block',
        block: {},
        rows: [],
        env: {},
        summary: {},
        customFunctions: {},
      }),
    ).toThrow();
  });
});

// ── B. The normaliser ───────────────────────────────────────────────────────

describe('B. normaliseRemark', () => {
  it.each([
    ['  Grip\r\nreplaced.\n ', 'Grip replaced.'],
    ['\n \n', ''],
    ['', ''],
    ['Grip   replaced.', 'Grip   replaced.'],
    ['a\rb', 'a b'],
    ['a\r\n\r\nb', 'a  b'],
    ['เปลี่ยน\nปากจับ', 'เปลี่ยน ปากจับ'],
  ])('%j gives %j', (typed, expected) => {
    expect(normaliseRemark(typed)).toBe(expected);
  });
});

// ── C. Uses REMARK ──────────────────────────────────────────────────────────

describe('C. textBlocksUseRemark', () => {
  it('true for the REM block', () => {
    expect(textBlocksUseRemark([REM_BLOCK])).toBe(true);
    expect(textBlocksUseRemark([textBlock('{DIR_NAME}'), REM_BLOCK])).toBe(true);
  });

  it('false for a text block that does not read REMARK', () => {
    expect(textBlocksUseRemark([textBlock('{DIR_NAME}: {NUMTEXT(SUMMARY_FN)}')])).toBe(false);
  });

  it('false with no text block, or no blocks at all', () => {
    expect(textBlocksUseRemark([])).toBe(false);
    expect(textBlocksUseRemark(undefined)).toBe(false);
  });

  it('a word match inside a placeholder only: REMARKS, SUMMARY_REMARK and REMARK outside braces do not count', () => {
    expect(textBlocksUseRemark([textBlock('Remark: REMARK {REMARKS} {SUMMARY_REMARK}')])).toBe(false);
    expect(textBlocksUseRemark([textBlock('{ REMARK }')])).toBe(true);
  });

  it('a table block is never looked at', () => {
    const table: ReportBlock = {
      id: 'BUD',
      label: 'Budget',
      order: 0,
      kind: 'table',
      defaultRowCount: 1,
      columns: [{ id: 'X', label: 'X', order: 0, type: 'formula', expression: 'REMARK' }],
      text: '{REMARK}',
    };
    expect(textBlocksUseRemark([table])).toBe(false);
  });
});

// ── D. Verify ───────────────────────────────────────────────────────────────

describe('D. Verify', () => {
  it('REMARK in a text block of a template with directions: no issue', () => {
    expect(messagesOf(baseTemplate({ ...WITH_DIRECTIONS, reportBlocks: [REM_BLOCK] }))).toEqual([]);
  });

  it('REMARK in a column formula and in a summary field: an issue each', () => {
    const template = baseTemplate({
      ...WITH_DIRECTIONS,
      sections: [
        {
          id: 'CAL',
          label: 'C',
          order: 0,
          columns: [
            { id: 'IND', label: 'I', order: 0, type: 'number' },
            { id: 'X', label: 'X', order: 1, type: 'formula', expression: 'REMARK' },
          ],
        },
      ],
      summaryFields: [{ id: 'S', label: 'S', type: 'number', expression: 'REMARK' }],
    });
    expect(messagesOf(template)).toEqual([
      "CAL_X: 'REMARK' can only be used inside report text.",
      "SUMMARY_S: 'REMARK' can only be used inside report text.",
    ]);
  });

  it('REMARK in a text block of a template WITHOUT directions: an issue per placeholder', () => {
    expect(messagesOf(baseTemplate({ reportBlocks: [REM_BLOCK] }))).toEqual([
      `Report block 'REM', placeholder {${PREFIX_EXPRESSION}}: 'REMARK' is only available in a template with directions.`,
      "Report block 'REM', placeholder {REMARK}: 'REMARK' is only available in a template with directions.",
    ]);
  });
});

// ── Commit set-up (phase50d2CertificateText.test.ts's) ──────────────────────

type DirectionName = keyof typeof EXCEL.directions;
const TYPED_KEYS = ['PT', 'U1', 'S1', 'U2', 'S2', 'U3', 'S3', 'U3R', 'S3R'] as const;

function equationIdOf(equation: string): string {
  return equation.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

function standardKey(name: string): string {
  const standard = EXCEL.standards[name as keyof typeof EXCEL.standards];
  return makeStandardKey(standard.equipmentId, equationIdOf(standard.equation));
}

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

/** Every checkbox ticked, REV included: the 49I golden inputs (T and C ticked). */
const ALL_TICKED: Record<string, boolean> = Object.fromEntries(recordCheckboxIds(FORCE_TEMPLATE).map((id) => [id, true]));

function zerosOf(direction: DirectionName): Record<string, string> {
  const zeros = EXCEL.directions[direction].residualZero;
  return { Z1: String(zeros[0]), Z2: String(zeros[1]), Z3: String(zeros[2]) };
}

// The Job id and title are phase50d2CertificateText.test.ts's on purpose: both
// reach the committed document, so F can compare against the SHA-256 recorded there.
const JOB_ID = 'job50d2';
const ITEM_ID = 'item1';
const TMP_ID = 'CAL-TMP-001';
const FORCE_EQTYPE_ID = 'eqtypeForce';

function seedForceJob(): void {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Certificate text 50D2',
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
          equipmentTypeId: FORCE_EQTYPE_ID,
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

async function publish(template: RecorderTemplate, equipmentTypeId: string): Promise<string> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = template;
  const templateId = await recorderTemplateService.createTemplate({ ...input, equipmentTypeId } as any);
  await recorderTemplateService.publishTemplate(templateId, 'admin1');
  return templateId;
}

type Remarks = Partial<Record<'T' | 'C', string>>;

/**
 * A complete two-direction Force draft on the 49I golden inputs, T and C
 * ticked, with `remarks` typed into the directions. `reportBlocks` absent:
 * the fixture as it is.
 */
async function forceDraft(reportBlocks: ReportBlock[] | undefined, remarks: Remarks = {}): Promise<string> {
  seedForceJob();
  await publish(reportBlocks ? { ...FORCE_TEMPLATE, reportBlocks } : FORCE_TEMPLATE, FORCE_EQTYPE_ID);
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  const direction = (name: DirectionName, remark: string | undefined) => ({
    rows: rowsOf(name),
    reportUnit: 'kN' as const,
    inputs: zerosOf(name),
    ...(remark !== undefined ? { remark } : {}),
  });
  await calibrationRecordService.updateDraftRecord(recordId, {
    directions: { T: direction('Tension', remarks.T), C: direction('Compression', remarks.C) },
    environment: environment(),
    environmentInstrumentId: TMP_ID,
    recordInputs: ALL_TICKED,
  });
  return recordId;
}

async function readDraft(recordId: string): Promise<CalibrationRecord> {
  const draft = await calibrationRecordService.getRecordById(recordId);
  expect(draft!.status).toBe('draft');
  return draft!;
}

async function commit(recordId: string): Promise<CalibrationRecord> {
  await calibrationRecordService.commitRecord(recordId, 'tech1');
  const record = await calibrationRecordService.getRecordById(recordId);
  expect(record!.status).toBe('committed');
  return record!;
}

const storedDoc = (recordId: string) => store().get(`records/${recordId}`)!.data;

/** Timestamps and fake auto ids replaced by a fixed word, keys sorted: equal JSON is a deep-equal document. */
function normalisedDocument(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalisedDocument);
  if (value instanceof Date) return '<Date>';
  if (value !== null && typeof value === 'object') {
    if (typeof (value as { toDate?: unknown }).toDate === 'function') return '<Timestamp>';
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, normalisedDocument((value as Record<string, unknown>)[key])]),
    );
  }
  if (typeof value === 'string' && /^auto_\d+$/.test(value)) return '<auto id>';
  return value;
}

/** Commits a fresh draft (the store cleared first) and returns its normalised document. */
async function committedDocument(reportBlocks: ReportBlock[] | undefined, remarks: Remarks = {}): Promise<any> {
  store().clear();
  const recordId = await forceDraft(reportBlocks, remarks);
  await commit(recordId);
  return normalisedDocument(storedDoc(recordId));
}

/**
 * phase50d2CertificateText.test.ts's FORCE_COMMIT_SHA256_BEFORE_50D2: the
 * committed Force document with no text block, recorded before 50D2 and still
 * asserted there.
 *
 * Re-recorded in Phase 50H3 (owner ruling, 2026-10-19): the same pre-50D2
 * document with only contextSnapshot.job.receivedDate changed, '' →
 * '2026-01-01' (the seeded Job's startDate, which commit now requires).
 * Before 50H3: ce97dffe8e1c9e0265c3e6d9548ef25c7cc0ed934c563ed697524e471bda16f6.
 *
 * Re-recorded in Phase 54A (owner pre-approval 2026-10-20): the same document
 * with only contextSnapshot.job.assignedStaff '' → 'Tech One' (the seeded Job's
 * Staff, which commit now requires) and the new assignedStaffName 'Tech One'.
 * Before 54A: e5f60c8a1d43e28ad3a5923eec2111ee59319dc6b6fc6c98b6c5cd145380b6a8.
 */
const FORCE_COMMIT_SHA256_BEFORE_50D2 = 'eec2ff00d224031eeece367dcbe98592166b19c73ed6be98e2ce0919ddb0b09a';
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');

function copyStored(value: unknown): unknown {
  if (value instanceof Date) return new Date(value.getTime());
  if (Array.isArray(value)) return value.map(copyStored);
  if (value !== null && typeof value === 'object' && typeof (value as { toDate?: unknown }).toDate !== 'function') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, copyStored(item)]));
  }
  return value;
}

function storeContents() {
  return new Map(
    [...store().entries()].map(([path, entry]) => [path, { entry, version: entry.version, data: copyStored(entry.data) }]),
  );
}

/** Nothing was written since `before`: the same entries, versions and data. */
function expectNoWrites(before: ReturnType<typeof storeContents>) {
  const after = storeContents();
  expect([...after.keys()]).toEqual([...before.keys()]);
  for (const [path, read] of before) {
    expect(after.get(path)!.entry, path).toBe(read.entry);
    expect(after.get(path)!.version, path).toBe(read.version);
    expect(after.get(path)!.data, path).toEqual(read.data);
  }
}

const signature = (signerName: string) => ({ signatureData: 'sig', signerName, signedDate: new Date() });

const TYPED_T = '  Grip\nreplaced.  ';

// ── E. Commit ───────────────────────────────────────────────────────────────

describe('E. commit freezes the remark, normalised, and its sentence', () => {
  it('T typed "  Grip\\nreplaced.  ", C none: T remark "Grip replaced.", C no remark key; the REM sentences', async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: TYPED_T });
    expect((await readDraft(recordId)).directions!.T.remark).toBe(TYPED_T);

    const record = await commit(recordId);
    expect(record.directions!.T.remark).toBe('Grip replaced.');
    expect(record.directions!.T.reportText).toEqual({ REM: 'Remark:  Grip replaced.' });
    expect('remark' in record.directions!.C).toBe(false);
    expect(record.directions!.C.reportText).toEqual({ REM: '' });

    // As stored, not only as read back.
    const stored = storedDoc(recordId);
    expect(stored.directions.T.remark).toBe('Grip replaced.');
    expect(stored.directions.T.reportText).toEqual({ REM: 'Remark:  Grip replaced.' });
    expect('remark' in stored.directions.C).toBe(false);
    expect(stored.directions.C.reportText).toEqual({ REM: '' });
    expect('remark' in stored).toBe(false);
  });

  it('commits exactly as without a remark: only T.remark and T.reportText.REM differ', async () => {
    const withRemark = await committedDocument([REM_BLOCK], { T: TYPED_T });
    const without = await committedDocument([REM_BLOCK]);
    expect(withRemark.directions.T.remark).toBe('Grip replaced.');
    expect('remark' in without.directions.T).toBe(false);
    expect(without.directions.T.reportText).toEqual({ REM: '' });

    const { remark: _remark, ...plainT } = withRemark.directions.T;
    const comparable = { ...withRemark, directions: { ...withRemark.directions, T: { ...plainT, reportText: { REM: '' } } } };
    expect(JSON.stringify(comparable)).toBe(JSON.stringify(without));
  });

  it('a remark that is only spaces and line breaks commits as no remark', async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: ' \n \r\n ' });
    const record = await commit(recordId);
    expect('remark' in storedDoc(recordId).directions.T).toBe(false);
    expect(record.directions!.T.reportText).toEqual({ REM: '' });
  });

  it('reviews and approves exactly as without a remark', async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: TYPED_T });
    await commit(recordId);
    await calibrationRecordService.reviewRecord(recordId, signature('Reviewer'), 'reviewer1');
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('reviewed');
    const before = copyStored(storedDoc(recordId)) as Record<string, unknown>;
    await calibrationRecordService.approveRecord(recordId, signature('Approver'), 'approver1');
    const after = storedDoc(recordId) as Record<string, unknown>;
    expect(after.status).toBe('approved');
    const changed = Object.keys(after)
      .filter((key) => JSON.stringify(normalisedDocument(after[key])) !== JSON.stringify(normalisedDocument(before[key])))
      .sort();
    expect(changed).toEqual(['approvedAt', 'approvedBy', 'approverSignature', 'status']);
    expect((after.directions as any).T.remark).toBe('Grip replaced.');
  });
});

// ── F. A template that does not use REMARK ──────────────────────────────────

describe('F. a template that does not use REMARK commits as if there were no remark', () => {
  it('a text block without REMARK, T remark "x": no remark key; the document equals the commit with no remark', async () => {
    const otherText = [textBlock('{DIR_NAME}: {FIXED(SUMMARY_FN, 0)} {DIR_UNIT}')];
    store().clear();
    const recordId = await forceDraft(otherText, { T: 'x' });
    // The draft does hold it, so leaving it out is commit's doing.
    expect((await readDraft(recordId)).directions!.T.remark).toBe('x');
    await commit(recordId);
    expect(keysAnywhere(storedDoc(recordId))).not.toContain('remark');
    const withRemark = normalisedDocument(storedDoc(recordId));

    const without = await committedDocument(otherText);
    expect(JSON.stringify(withRemark)).toBe(JSON.stringify(without));
  });

  it('no text block at all, T remark "x": the document written before 50D2 (its recorded SHA-256)', async () => {
    const document = await committedDocument(undefined, { T: 'x' });
    expect(keysAnywhere(document)).not.toContain('remark');
    expect(sha256(JSON.stringify(document))).toBe(FORCE_COMMIT_SHA256_BEFORE_50D2);
  });
});

// ── G. Draft preview ────────────────────────────────────────────────────────

describe('G. buildDraftPreview returns the remark and sentence commit writes, and writes nothing', () => {
  it('Force, T with a remark, C without', async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: TYPED_T });
    const draft = await readDraft(recordId);
    const before = storeContents();
    const preview = await calibrationRecordService.buildDraftPreview(draft);
    expectNoWrites(before);
    expect(preview.issues).toEqual([]);
    expect(preview.record.directions!.T.remark).toBe('Grip replaced.');
    expect(preview.record.directions!.T.reportText).toEqual({ REM: 'Remark:  Grip replaced.' });
    expect('remark' in preview.record.directions!.C).toBe(false);
    expect(preview.record.directions!.C.reportText).toEqual({ REM: '' });

    const committed = await commit(recordId);
    expect(preview.record.directions!.T.remark).toBe(committed.directions!.T.remark);
    expect(preview.record.directions!.T.reportText).toEqual(committed.directions!.T.reportText);
    expect(preview.record.directions!.C.reportText).toEqual(committed.directions!.C.reportText);
  });
});

// ── H. Only while Draft ─────────────────────────────────────────────────────

describe('H. a committed record refuses a remark edit', () => {
  it('updateDraftRecord with a changed remark on a committed record: refused, the document unchanged', async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: TYPED_T });
    const committed = await commit(recordId);
    const before = storeContents();
    const error = await calibrationRecordService
      .updateDraftRecord(recordId, {
        directions: { ...committed.directions!, T: { ...committed.directions!.T, remark: 'Changed after commit.' } },
      })
      .catch((e) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe('Cannot edit a record in status "committed" — it is no longer a draft.');
    expectNoWrites(before);
    expect(storedDoc(recordId).directions.T.remark).toBe('Grip replaced.');
  });
});

// ── I. Revision ─────────────────────────────────────────────────────────────

describe('I. a revision copies the remark, not the sentence', () => {
  it("the revision draft's T holds remark \"Grip replaced.\"; no reportText; C has no remark", async () => {
    const recordId = await forceDraft([REM_BLOCK], { T: TYPED_T });
    await commit(recordId);

    const revisionId = await calibrationRecordService.createRevision(recordId, 'Wrong serial number', 'tech1');
    const revision = await readDraft(revisionId);
    expect(revision.directions!.T.remark).toBe('Grip replaced.');
    expect(revision.directions!.T.reportText).toBeUndefined();
    expect('remark' in revision.directions!.C).toBe(false);
    const stored = storedDoc(revisionId);
    expect(stored.directions.T.remark).toBe('Grip replaced.');
    expect('remark' in stored.directions.C).toBe(false);
    expect(keysAnywhere(stored)).not.toContain('reportText');
  });
});

// ── J. Round-trip ───────────────────────────────────────────────────────────

describe('J. the direction data round-trip keeps the remark', () => {
  it('saved as typed, read back as typed; a direction without one has no remark key and nothing undefined', async () => {
    const recordId = await forceDraft(undefined, { T: 'Line one\nline two ' });
    const draft = await readDraft(recordId);
    expect(draft.directions!.T.remark).toBe('Line one\nline two ');
    expect('remark' in draft.directions!.C).toBe(false);
    const stored = storedDoc(recordId);
    expect(stored.directions.T.remark).toBe('Line one\nline two ');
    expect('remark' in stored.directions.C).toBe(false);
    expect(Object.values(stored.directions.C)).not.toContain(undefined);

    // Written straight back, as a screen saving its directions map does.
    await calibrationRecordService.updateDraftRecord(recordId, { directions: draft.directions });
    const again = await readDraft(recordId);
    expect(again.directions!.T.remark).toBe('Line one\nline two ');
    expect('remark' in again.directions!.C).toBe(false);
  });
});
