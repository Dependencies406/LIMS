/**
 * phase49eEnvironmentRounds.test.ts
 *
 * Phase 49E, on the services side:
 *   - environmentRounds survive every template converter (create, update,
 *     read, publish snapshot); a template without it still loads
 *   - verifyTemplate: "needed only when ticked" may name only checkbox inputs
 *   - requiredRoundIndexes / environmentRoundName / isEnvironmentComplete /
 *     keepRequiredRounds, and a temperature-only round counts as entered
 *   - ENV_RH_ is retired: not in the env map, and the validator says why
 *   - commitRecord's environment gate: required rounds by name, a round that
 *     is not required must be absent, an old snapshot requires every round
 *
 * Uses the same fake Firestore, seeded the same way, as
 * phase49dRecordInputs.test.ts.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { CalibrationRecord, EnvironmentRoundSetting, RecordInputField, RecorderTemplate } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return createFakeFirestore();
});

import * as firebaseMock from '../firebase';
import { calibrationRecordService, RecordNotCommittableError } from '../calibrationRecordService';
import { recorderTemplateService } from '../recorderTemplateService';
import { verifyTemplate } from '../recorderTemplateValidation';
import {
  buildEnvironmentFromDrafts,
  environmentRoundName,
  environmentToEnvMap,
  isEnvironmentComplete,
  keepRequiredRounds,
  requiredRoundIndexes,
} from '../recordEnvironment';
import { validateExpression } from '../../modules/recorder/formula';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
});

// ── Fixtures ────────────────────────────────────────────────────────────────

const RECORD_INPUTS: RecordInputField[] = [
  { id: 'TENS', label: 'Tension performed', type: 'checkbox' },
  { id: 'REV', label: 'Customer requested 3′', type: 'checkbox' },
  { id: 'NOTE', label: 'Note', type: 'text' },
];

const ROUNDS: EnvironmentRoundSetting[] = [
  { label: 'Run 1 start' },
  { label: 'Run 1 end' },
  { label: '3′ start', requiredWhen: ['REV'] },
  { label: '3′ end', requiredWhen: ['REV'] },
];

function baseTemplate(overrides: Partial<RecorderTemplate> = {}): RecorderTemplate {
  return {
    id: 'tpl1',
    name: 'Environment rounds test',
    equipmentTypeId: 'eqtype1',
    roundCount: 4,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['REC'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections: [
      {
        id: 'CAL', label: 'Calibration', order: 0,
        columns: [
          { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
          { id: 'T1', label: 'Start temp', order: 1, type: 'formula', expression: 'ENV_TEMP_R1' },
          // Ternary is lazy, so an unticked REV never reads the skipped round.
          { id: 'T3', label: '3′ temp', order: 2, type: 'formula', expression: '"-" if REC_REV == 0 else ENV_TEMP_R3' },
        ],
      },
    ],
    summaryFields: [],
    customFunctions: [],
    recordInputs: RECORD_INPUTS,
    environmentRounds: ROUNDS,
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
    ...overrides,
  };
}

function templateInput(overrides: Partial<RecorderTemplate> = {}) {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = baseTemplate(overrides);
  return input;
}

const JOB_ID = 'job1';
const ITEM_ID = 'item1';
const EQTYPE_ID = 'eqtype1';
const TMP_ID = 'CAL-TMP-001';

function seedJob() {
  store().set(`jobs/${JOB_ID}`, {
    data: {
      jobId: JOB_ID,
      title: 'Test Job',
      customerName: 'Acme Labs',
      customerAddress: '123 Main St',
      customerContact: 'Jane Doe',
      customerEmail: 'jane@acme.test',
      customerPhone: '555-1234',
      assignedStaff: 'Tech One',
      receivedDate: '2026-01-01',
      equipment: [
        {
          id: ITEM_ID,
          name: 'Compression Testing Machine',
          manufacturer: 'Acme',
          model: 'X100',
          serialNumber: 'SN-1',
          assetTag: 'AT-1',
          accessories: 'None',
          machineLocation: 'Lab A',
          resolution: '0.01',
          unit: 'kN',
          certificateNumber: 'CERT-TEST-001',
          calibrationDate: '2026-10-01',
          equipmentTypeId: EQTYPE_ID,
        },
      ],
    },
    version: 0,
  });
  // Phase 49H: the temperature instrument every draft names (H2).
  store().set(`equipmentControl/${TMP_ID}`, {
    data: { name: 'Thermometer', category: 'TMP', serialNumber: 'TMP-SN-1', status: 'active' },
    version: 0,
  });
}

async function seedActiveTemplate(overrides: Partial<RecorderTemplate> = {}): Promise<string> {
  const id = await recorderTemplateService.createTemplate(templateInput(overrides) as any);
  await recorderTemplateService.publishTemplate(id, 'admin1');
  return id;
}

/** Temperatures for the given rounds only (no RH, as 49E writes them). */
function temps(...roundIndexes: number[]): CalibrationRecord['environment'] {
  return roundIndexes.map((roundIndex) => ({ roundIndex, temperatureC: 20 + roundIndex / 10 }));
}

async function setupDraft(
  environment: CalibrationRecord['environment'],
  recordInputs: Record<string, boolean | string> = {},
  templateOverrides: Partial<RecorderTemplate> = {},
): Promise<{ templateId: string; recordId: string }> {
  seedJob();
  const templateId = await seedActiveTemplate(templateOverrides);
  const recordId = await calibrationRecordService.createDraftRecord(JOB_ID, ITEM_ID, 'tech1');
  await calibrationRecordService.updateDraftRecord(recordId, {
    rows: [{ CAL_NOM: 100 }] as CalibrationRecord['rows'],
    environment,
    recordInputs,
    environmentInstrumentId: TMP_ID,
  });
  return { templateId, recordId };
}

async function commitIssues(recordId: string): Promise<string[]> {
  const error = await calibrationRecordService.commitRecord(recordId, 'tech1').catch((e) => e);
  expect(error).toBeInstanceOf(RecordNotCommittableError);
  return (error as RecordNotCommittableError).issues;
}

// ── Template converters ─────────────────────────────────────────────────────

describe('environmentRounds — template converters', () => {
  it('round-trips through createTemplate / getTemplateById', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput() as any);
    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.environmentRounds).toEqual(ROUNDS);
  });

  it('round-trips through updateTemplate (the builder Save path)', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput({ environmentRounds: [] }) as any);
    await recorderTemplateService.updateTemplate(id, { environmentRounds: ROUNDS });
    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.environmentRounds).toEqual(ROUNDS);
  });

  it('an update without environmentRounds leaves them untouched', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput() as any);
    await recorderTemplateService.updateTemplate(id, { name: 'Renamed' });
    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.environmentRounds).toEqual(ROUNDS);
  });

  it('is frozen into the published version snapshot', async () => {
    const id = await seedActiveTemplate();
    const version = await recorderTemplateService.getVersion(id, 1);
    expect(version!.snapshot.environmentRounds).toEqual(ROUNDS);
  });

  it('keeps entries beyond roundCount, so lowering and raising Round count loses nothing', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput({ roundCount: 2 }) as any);
    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.roundCount).toBe(2);
    expect(loaded!.environmentRounds).toEqual(ROUNDS);
  });

  it('a template document written before 49E (no environmentRounds key) loads with []', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput() as any);
    const entry = store().get(`recorderTemplates/${id}`)!;
    const { environmentRounds: _er, ...oldData } = entry.data;
    store().set(`recorderTemplates/${id}`, { data: oldData, version: entry.version });

    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.environmentRounds).toEqual([]);
    expect(loaded!.roundCount).toBe(4);
    expect(loaded!.recordInputs).toEqual(RECORD_INPUTS);
    expect(loaded!.sections).toEqual(baseTemplate().sections);
  });
});

// ── verifyTemplate ──────────────────────────────────────────────────────────

describe('verifyTemplate — environment rounds', () => {
  it('the fixture template (REV, a checkbox, in requiredWhen) verifies clean', () => {
    expect(verifyTemplate(baseTemplate())).toEqual([]);
  });

  it('a template without environmentRounds verifies exactly as before', () => {
    expect(verifyTemplate(baseTemplate({ environmentRounds: undefined }))).toEqual([]);
  });

  it('an unknown id in requiredWhen is an issue naming the round', () => {
    const issues = verifyTemplate(baseTemplate({
      environmentRounds: [{}, {}, { requiredWhen: ['XYZ'] }],
    }));
    expect(issues.map((i) => i.message)).toEqual(["Round 3: 'XYZ' is not a checkbox record input."]);
  });

  it('a TEXT record input in requiredWhen is an issue', () => {
    const issues = verifyTemplate(baseTemplate({ environmentRounds: [{ requiredWhen: ['NOTE'] }] }));
    expect(issues.map((i) => i.message)).toEqual(["Round 1: 'NOTE' is not a checkbox record input."]);
  });

  it('two checkbox ids are fine', () => {
    expect(verifyTemplate(baseTemplate({ environmentRounds: [{ requiredWhen: ['TENS', 'REV'] }] }))).toEqual([]);
  });

  it('entries beyond roundCount are not checked', () => {
    const rounds: EnvironmentRoundSetting[] = [{}, {}, {}, {}, { requiredWhen: ['XYZ'] }];
    expect(verifyTemplate(baseTemplate({ environmentRounds: rounds }))).toEqual([]);
  });

  it('ENV_RH_R1 in a formula gives the "no longer available" message', () => {
    const template = baseTemplate({
      sections: [
        {
          id: 'CAL', label: 'C', order: 0,
          columns: [{ id: 'H', label: 'Humidity', order: 0, type: 'formula', expression: 'ENV_RH_R1 + 1' }],
        },
      ],
    });
    const messages = verifyTemplate(template).map((i) => i.message);
    expect(messages.some((m) => m.includes(
      "'ENV_RH_R1' is no longer available: relative humidity is not recorded. Use ENV_TEMP_R{n}.",
    ))).toBe(true);
  });
});

describe('validator — ENV_RH_ retired', () => {
  const shape = { columns: [], roundCount: 2, summaryFieldIds: [], customFunctions: [] };

  it('ENV_RH_R1 in a row formula gives the new message', () => {
    const issues = validateExpression('ENV_RH_R1', { context: 'row', template: shape }).issues;
    expect(issues.map((i) => i.message)).toEqual([
      "'ENV_RH_R1' is no longer available: relative humidity is not recorded. Use ENV_TEMP_R{n}.",
    ]);
  });

  it('the same in a summary field, even within roundCount', () => {
    const issues = validateExpression('ENV_RH_R2 * 2', { context: 'summary', template: shape }).issues;
    expect(issues.map((i) => i.message)).toEqual([
      "'ENV_RH_R2' is no longer available: relative humidity is not recorded. Use ENV_TEMP_R{n}.",
    ]);
  });

  it('ENV_TEMP_R{n} is still valid', () => {
    expect(validateExpression('ENV_TEMP_R1 + ENV_TEMP_R2', { context: 'row', template: shape }).issues).toEqual([]);
  });
});

// ── Pure helpers ────────────────────────────────────────────────────────────

describe('requiredRoundIndexes', () => {
  it('no settings -> every round, 1..roundCount', () => {
    expect(requiredRoundIndexes({ roundCount: 4 }, {})).toEqual([1, 2, 3, 4]);
    expect(requiredRoundIndexes({ roundCount: 3, environmentRounds: [] }, undefined)).toEqual([1, 2, 3]);
  });

  it('REV unticked -> its rounds are out', () => {
    expect(requiredRoundIndexes(baseTemplate(), {})).toEqual([1, 2]);
    expect(requiredRoundIndexes(baseTemplate(), { REV: false })).toEqual([1, 2]);
  });

  it('REV ticked -> its rounds are in', () => {
    expect(requiredRoundIndexes(baseTemplate(), { REV: true })).toEqual([1, 2, 3, 4]);
  });

  it('only === true counts as ticked', () => {
    expect(requiredRoundIndexes(baseTemplate(), { REV: 'yes' })).toEqual([1, 2]);
  });

  it('two ids -> both must be ticked', () => {
    const template = { roundCount: 2, environmentRounds: [{ requiredWhen: ['TENS', 'REV'] }] };
    expect(requiredRoundIndexes(template, { TENS: true })).toEqual([2]);
    expect(requiredRoundIndexes(template, { REV: true })).toEqual([2]);
    expect(requiredRoundIndexes(template, { TENS: true, REV: true })).toEqual([1, 2]);
  });

  it('an empty entry or empty list means always required; a shorter list leaves the rest required', () => {
    const template = { roundCount: 3, environmentRounds: [{}, { requiredWhen: [] }] };
    expect(requiredRoundIndexes(template, {})).toEqual([1, 2, 3]);
  });

  it('entries beyond roundCount are ignored', () => {
    const template = { roundCount: 2, environmentRounds: [{}, {}, { requiredWhen: ['REV'] }] };
    expect(requiredRoundIndexes(template, {})).toEqual([1, 2]);
  });
});

describe('environmentRoundName', () => {
  it('the label, trimmed', () => {
    expect(environmentRoundName({ environmentRounds: [{ label: '  Run 1 start  ' }] }, 1)).toBe('Run 1 start');
  });

  it('"Round n" when there is no label, a blank label, or no settings at all', () => {
    expect(environmentRoundName({ environmentRounds: [{ label: 'A' }, { label: '   ' }] }, 2)).toBe('Round 2');
    expect(environmentRoundName({ environmentRounds: [{ label: 'A' }] }, 3)).toBe('Round 3');
    expect(environmentRoundName({}, 1)).toBe('Round 1');
  });
});

describe('isEnvironmentComplete / keepRequiredRounds', () => {
  it('true when every required round is present, whatever else is missing', () => {
    expect(isEnvironmentComplete(temps(1, 2), [1, 2])).toBe(true);
    expect(isEnvironmentComplete(temps(1), [1, 2])).toBe(false);
    expect(isEnvironmentComplete(temps(2, 1), [1, 2])).toBe(true);
  });

  it('no required rounds -> complete', () => {
    expect(isEnvironmentComplete([], [])).toBe(true);
  });

  it('keepRequiredRounds drops the rounds that are not required', () => {
    expect(keepRequiredRounds(temps(1, 2, 3, 4), [1, 2])).toEqual(temps(1, 2));
    expect(keepRequiredRounds(temps(1, 3), [1, 2, 3, 4])).toEqual(temps(1, 3));
  });
});

describe('temperature-only rounds', () => {
  it('a round with only a temperature counts as entered (no RH written)', () => {
    expect(buildEnvironmentFromDrafts([{ roundIndex: 1, temperatureC: '21.3' }])).toEqual([
      { roundIndex: 1, temperatureC: 21.3 },
    ]);
  });

  it('with requiredRounds, a round not in the list is never emitted', () => {
    const drafts = [
      { roundIndex: 1, temperatureC: '20' },
      { roundIndex: 2, temperatureC: '21' },
      { roundIndex: 3, temperatureC: '22' },
    ];
    expect(buildEnvironmentFromDrafts(drafts, [1, 2])).toEqual([
      { roundIndex: 1, temperatureC: 20 },
      { roundIndex: 2, temperatureC: 21 },
    ]);
  });

  it('the env map has ENV_TEMP_R{n} only, even for a saved pre-49E round with RH', () => {
    const env = environmentToEnvMap([{ roundIndex: 1, temperatureC: 20, relativeHumidity: 50 }]);
    expect(env).toEqual({ ENV_TEMP_R1: 20, REPORT_TO_N: null });
    expect(Object.keys(env).some((k) => k.startsWith('ENV_RH_'))).toBe(false);
  });
});

// ── Commit gate ─────────────────────────────────────────────────────────────

describe('commitRecord — environment rounds', () => {
  it('a missing required round is refused with the round\'s name', async () => {
    const { recordId } = await setupDraft(temps(1));
    const issues = await commitIssues(recordId);
    expect(issues).toEqual(["Environment: 'Run 1 end' has no temperature."]);

    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('draft');
    expect(record!.recordNumber).toBeUndefined();
  });

  it('an empty environment names every required round, in order', async () => {
    const { recordId } = await setupDraft([]);
    // The row formula reading ENV_TEMP_R1 reports its own issue too; only the gate's lines are checked here.
    const issues = (await commitIssues(recordId)).filter((i) => i.startsWith('Environment:'));
    expect(issues).toEqual([
      "Environment: 'Run 1 start' has no temperature.",
      "Environment: 'Run 1 end' has no temperature.",
    ]);
  });

  it('a round that is not required and absent -> commits; the guarded formula never reads it', async () => {
    const { recordId } = await setupDraft(temps(1, 2), { REV: false });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    expect(record!.rows[0].CAL_T1).toBe(20.1);
    expect(record!.rows[0].CAL_T3).toBe('-');
    expect(record!.environment).toEqual(temps(1, 2));
  });

  it('a round that is not required but present -> refused', async () => {
    const { recordId } = await setupDraft(temps(1, 2, 3));
    const issues = await commitIssues(recordId);
    expect(issues).toEqual([
      "Environment: '3′ start' has a temperature, but its box is not ticked. Reopen the record and try again.",
    ]);
  });

  it('REV ticked -> its rounds become required, and the formula reads them', async () => {
    const missing = await setupDraft(temps(1, 2), { REV: true });
    const issues = await commitIssues(missing.recordId);
    // The guard now takes the ENV_TEMP_R3 branch, which has no value yet.
    expect(issues).toContain("Row 1, CAL_T3: 'ENV_TEMP_R3' is not a known environment value.");
    expect(issues.filter((i) => i.startsWith('Environment:'))).toEqual([
      "Environment: '3′ start' has no temperature.",
      "Environment: '3′ end' has no temperature.",
    ]);
  });

  it('REV ticked with all four rounds -> commits', async () => {
    const { recordId } = await setupDraft(temps(1, 2, 3, 4), { REV: true });
    await calibrationRecordService.commitRecord(recordId, 'tech1');
    const record = await calibrationRecordService.getRecordById(recordId);
    expect(record!.status).toBe('committed');
    expect(record!.rows[0].CAL_T3).toBe(20.3);
  });

  it('a label-less round is named "Round n"', async () => {
    const { recordId } = await setupDraft(temps(1), {}, { environmentRounds: [] });
    const issues = await commitIssues(recordId);
    expect(issues).toEqual([
      "Environment: 'Round 2' has no temperature.",
      "Environment: 'Round 3' has no temperature.",
      "Environment: 'Round 4' has no temperature.",
    ]);
  });

  it('an old snapshot (published before 49E, no environmentRounds) requires every round', async () => {
    const { templateId, recordId } = await setupDraft(temps(1, 2), {}, {
      sections: [{ id: 'CAL', label: 'C', order: 0, columns: [{ id: 'NOM', label: 'Nominal', order: 0, type: 'number' }] }],
    });
    const versionKey = `recorderTemplateVersions/${templateId}_v1`;
    const entry = store().get(versionKey)!;
    const { environmentRounds: _er, ...oldSnapshot } = entry.data.snapshot;
    store().set(versionKey, { data: { ...entry.data, snapshot: oldSnapshot }, version: entry.version });

    const issues = await commitIssues(recordId);
    expect(issues).toEqual([
      "Environment: 'Round 3' has no temperature.",
      "Environment: 'Round 4' has no temperature.",
    ]);
  });

  it('an old snapshot with every round filled still commits, RH or not', async () => {
    const { templateId, recordId } = await setupDraft(
      [
        { roundIndex: 1, temperatureC: 20, relativeHumidity: 50 },
        { roundIndex: 2, temperatureC: 21 },
      ],
      {},
      {
        roundCount: 2,
        sections: [{ id: 'CAL', label: 'C', order: 0, columns: [{ id: 'NOM', label: 'Nominal', order: 0, type: 'number' }] }],
      },
    );
    const versionKey = `recorderTemplateVersions/${templateId}_v1`;
    const entry = store().get(versionKey)!;
    const { environmentRounds: _er, ...oldSnapshot } = entry.data.snapshot;
    store().set(versionKey, { data: { ...entry.data, snapshot: oldSnapshot }, version: entry.version });

    await calibrationRecordService.commitRecord(recordId, 'tech1');
    expect((await calibrationRecordService.getRecordById(recordId))!.status).toBe('committed');
  });
});
