/**
 * phase49i2ImportTemplate.test.ts
 *
 * Phase 49I2: scripts/importRecorderTemplate.ts creates a recorder template
 * draft from a template file, through firebase-admin. Proven here with a fake
 * database, no real Firestore:
 *   a. the document it writes equals, key for key, what
 *      recorderTemplateService.createTemplate writes (the builder's own create),
 *      apart from createdAt/updatedAt, which are server-timestamp sentinels in both
 *   b. without --apply nothing is written
 *   c. with --apply exactly one document is written, to recorderTemplates,
 *      status 'draft', version 0, and no other collection is written
 *   d. it stops and writes nothing when the name exists (any status), the
 *      equipment type matches 0 or 2, the email matches 0 or 2 users, or
 *      verifyTemplate has issues
 *
 * The fake is the existing fakeFirestore.ts (the same mock
 * recorderTemplateService.test.ts uses). Its setDoc is wrapped in a spy only so
 * createTemplate's document can be seen BEFORE the fake resolves the
 * serverTimestamp() sentinel; the script reaches the same store through a thin
 * admin-shaped adapter (`adminDb` below).
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { FieldValue } from 'firebase-admin/firestore';
import type { RecorderTemplate } from '../../types';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  return { ...fake, setDoc: vi.fn(fake.setDoc) };
});

import * as firebaseMock from '../firebase';
import { recorderTemplateService } from '../recorderTemplateService';
import {
  buildTemplateDocument,
  importTemplate,
  loadTemplateExport,
  parseArgs,
  type ImportDb,
  type ImportOutcome,
} from '../../../scripts/importRecorderTemplate';
import { FORCE_TEMPLATE } from './fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const fake = firebaseMock as any;
const store = () => fake.store as Store;
const setDocSpy = () => fake.setDoc as ReturnType<typeof vi.fn>;

const EQ_ID = 'eqUTM';
const EQ_NAME = 'Universal Testing Machine';
const UID = 'uid-owner';
const EMAIL = 'owner@lab.test';

/** Every document the script wrote through `adminDb`, in order. */
let scriptWrites: Array<{ collection: string; id: string; data: Record<string, any> }> = [];

/** The firebase-admin calls the script makes, onto the same fake store. */
function adminDb(): ImportDb {
  return {
    collection: (name) => ({
      where: (field, op, value) => ({
        get: async () => fake.getDocs(fake.query(fake.collection(fake.db, name), fake.where(field, op, value))),
      }),
      doc: () => {
        const ref = fake.doc(fake.collection(fake.db, name));
        return {
          id: ref.id,
          set: async (data: Record<string, any>) => {
            scriptWrites.push({ collection: name, id: ref.id, data });
            await fake.setDoc(ref, data);
          },
        };
      },
    }),
  };
}

function seed(path: string, data: Record<string, any>) {
  store().set(path, { data, version: 0 });
}

beforeEach(() => {
  store().clear();
  setDocSpy().mockClear();
  scriptWrites = [];
  seed(`certificate_number_configs/${EQ_ID}`, { name: EQ_NAME, isActive: true });
  seed('certificate_number_configs/eqOld', { name: 'Old Machine', isActive: false });
  seed(`users/${UID}`, { email: EMAIL, displayName: 'Owner' });
  seed('users/uid-other', { email: 'other@lab.test', displayName: 'Other' });
  seed('recorderTemplates/tplOther', { name: 'Some other template', status: 'active', version: 3 });
});

const OPTIONS = { equipmentTypeName: EQ_NAME, byEmail: EMAIL, apply: false };

/** What the Template Builder's Create passes to createTemplate, for `template` (RecorderTemplatesListPage.tsx:72). */
async function createThroughService(template: RecorderTemplate): Promise<Record<string, any>> {
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = template;
  setDocSpy().mockClear();
  await recorderTemplateService.createTemplate({ ...input, equipmentTypeId: EQ_ID, createdBy: UID, updatedBy: UID });
  expect(setDocSpy()).toHaveBeenCalledTimes(1);
  return setDocSpy().mock.calls[0][1];
}

function isAdminServerTimestamp(value: unknown): boolean {
  return value instanceof FieldValue && value.isEqual(FieldValue.serverTimestamp());
}

/** The two documents equal key for key, createdAt/updatedAt aside; those are each SDK's sentinel. */
function expectSameDocument(script: Record<string, any>, service: Record<string, any>) {
  expect(Object.keys(script).sort()).toEqual(Object.keys(service).sort());
  const { createdAt: sc, updatedAt: su, ...scriptRest } = script;
  const { createdAt: vc, updatedAt: vu, ...serviceRest } = service;
  expect(scriptRest).toStrictEqual(serviceRest);
  expect(isAdminServerTimestamp(sc)).toBe(true);
  expect(isAdminServerTimestamp(su)).toBe(true);
  expect(vc).toEqual({ __serverTimestamp: true });
  expect(vu).toEqual({ __serverTimestamp: true });
}

function snapshotStore(): string {
  return JSON.stringify([...store().entries()].sort(([a], [b]) => a.localeCompare(b)));
}

// ── a. The same document as the builder's create ───────────────────────────

describe('a. the script writes what recorderTemplateService.createTemplate writes', () => {
  it('FORCE_TEMPLATE: the document --apply writes equals createTemplate’s, key for key', async () => {
    const outcome = await importTemplate(adminDb(), FORCE_TEMPLATE, { ...OPTIONS, apply: true });
    expect(outcome.kind).toBe('written');
    expect(scriptWrites).toHaveLength(1);

    const service = await createThroughService(FORCE_TEMPLATE);
    expectSameDocument(scriptWrites[0].data, service);
  });

  it('buildTemplateDocument gives that same document', async () => {
    const service = await createThroughService(FORCE_TEMPLATE);
    expectSameDocument(buildTemplateDocument(FORCE_TEMPLATE, EQ_ID, UID), service);
  });

  it('the document carries the chosen equipment type and user, not the file’s own values', () => {
    const doc = buildTemplateDocument(FORCE_TEMPLATE, EQ_ID, UID);
    expect(FORCE_TEMPLATE.equipmentTypeId).toBe('');
    expect(FORCE_TEMPLATE.createdBy).toBe('phase49i');
    expect(doc).toMatchObject({ equipmentTypeId: EQ_ID, createdBy: UID, updatedBy: UID, status: 'draft', version: 0 });
    expect(doc).not.toHaveProperty('id');
  });

  it('also for a template with a description, an undefined optional property and a report block', async () => {
    const template: RecorderTemplate = {
      ...FORCE_TEMPLATE,
      name: 'Variant',
      description: 'With a description',
      sections: [
        {
          ...FORCE_TEMPLATE.sections[0],
          columns: FORCE_TEMPLATE.sections[0].columns.map((c, i) =>
            i === 0 ? { ...c, unitMode: undefined, unit: undefined, numberFormat: { notation: 'fixed', decimals: 2 } } : c,
          ),
        },
      ],
      reportBlocks: [{ id: 'NOTE', label: 'Note', order: 0, kind: 'text', columns: [], defaultRowCount: 0, text: 'Hello' }],
    };
    const service = await createThroughService(template);
    expect(service.description).toBe('With a description');
    expect(service.sections[0].columns[0]).not.toHaveProperty('unit');
    expectSameDocument(buildTemplateDocument(template, EQ_ID, UID), service);
  });
});

// ── b. Report only ─────────────────────────────────────────────────────────

describe('b. without --apply nothing is written', () => {
  it('reports the counts and the report-only line, and the store is unchanged', async () => {
    const before = snapshotStore();
    const outcome = await importTemplate(adminDb(), FORCE_TEMPLATE, OPTIONS);
    expect(outcome.kind).toBe('report');
    expect(scriptWrites).toEqual([]);
    expect(snapshotStore()).toBe(before);
    expect(outcome.lines).toEqual([
      'Template:          Force ISO 7500-1',
      `Equipment type:    ${EQ_NAME} (id ${EQ_ID})`,
      `createdBy:         ${UID} (${EMAIL})`,
      'Status / version:  draft / 0',
      'Sections:          1',
      'Columns:           39',
      'Custom functions:  6',
      'Summary fields:    7',
      'Rounds:            16 (labelled settings: 16)',
      'Record inputs:     9',
      'Directions:        2',
      'Direction inputs:  3',
      'Report only - nothing written. Add --apply to write.',
    ]);
  });
});

// ── c. --apply ─────────────────────────────────────────────────────────────

describe('c. with --apply exactly one document is written, to recorderTemplates only', () => {
  it('one new draft at version 0; no other collection changes', async () => {
    const before = new Map(store());
    const outcome = (await importTemplate(adminDb(), FORCE_TEMPLATE, { ...OPTIONS, apply: true })) as Extract<
      ImportOutcome,
      { kind: 'written' }
    >;
    expect(outcome.kind).toBe('written');

    expect(scriptWrites).toHaveLength(1);
    expect(scriptWrites[0].collection).toBe('recorderTemplates');
    expect(scriptWrites[0].id).toBe(outcome.id);
    expect(scriptWrites[0].data).toMatchObject({ name: 'Force ISO 7500-1', status: 'draft', version: 0 });

    const added = [...store().keys()].filter((path) => !before.has(path));
    expect(added).toEqual([`recorderTemplates/${outcome.id}`]);
    for (const [path, entry] of before) expect(store().get(path)).toBe(entry);
    expect([...store().keys()].some((p) => p.startsWith('recorderTemplateVersions/'))).toBe(false);
    expect([...store().keys()].some((p) => p.startsWith('recorderTemplateActiveLocks/'))).toBe(false);
    expect(outcome.lines.at(-1)).toBe(`Written: recorderTemplates/${outcome.id} (draft). Not published.`);
  });

  it('a second --apply run stops on the name it just wrote', async () => {
    await importTemplate(adminDb(), FORCE_TEMPLATE, { ...OPTIONS, apply: true });
    const again = await importTemplate(adminDb(), FORCE_TEMPLATE, { ...OPTIONS, apply: true });
    expect(again.kind).toBe('stopped');
    expect(scriptWrites).toHaveLength(1);
  });
});

// ── d. Every stop writes nothing ───────────────────────────────────────────

describe('d. it stops, and writes nothing', () => {
  async function expectStopped(template: RecorderTemplate, options: typeof OPTIONS, firstLine: RegExp) {
    const before = snapshotStore();
    for (const apply of [false, true]) {
      const outcome = await importTemplate(adminDb(), template, { ...options, apply });
      expect(outcome.kind).toBe('stopped');
      expect(outcome.lines[0]).toMatch(firstLine);
      expect(outcome.lines.at(-1)).toBe('STOPPED - nothing written.');
    }
    expect(scriptWrites).toEqual([]);
    expect(snapshotStore()).toBe(before);
  }

  it.each(['draft', 'active', 'archived'])('when a template with the same name exists (%s)', async (status) => {
    seed('recorderTemplates/tplSame', { name: 'Force ISO 7500-1', status, version: status === 'draft' ? 0 : 2 });
    await expectStopped(FORCE_TEMPLATE, OPTIONS, /^A recorder template named 'Force ISO 7500-1' already exists/);
  });

  it('when the equipment type matches no name', async () => {
    await expectStopped(FORCE_TEMPLATE, { ...OPTIONS, equipmentTypeName: 'Universal testing machine' }, /0 active match/);
  });

  it('when the only match is an inactive equipment type (the screen does not offer it either)', async () => {
    await expectStopped(FORCE_TEMPLATE, { ...OPTIONS, equipmentTypeName: 'Old Machine' }, /0 active match/);
  });

  it('when the equipment type matches 2 names', async () => {
    seed('certificate_number_configs/eqUTM2', { name: EQ_NAME, isActive: true });
    await expectStopped(FORCE_TEMPLATE, OPTIONS, /2 active match/);
  });

  it('when the email matches no user', async () => {
    await expectStopped(FORCE_TEMPLATE, { ...OPTIONS, byEmail: 'nobody@lab.test' }, /^User 'nobody@lab.test': 0 match/);
  });

  it('when the email matches 2 users', async () => {
    seed('users/uid-dup', { email: EMAIL, displayName: 'Duplicate' });
    await expectStopped(FORCE_TEMPLATE, OPTIONS, /^User 'owner@lab.test': 2 match/);
  });

  it('when verifyTemplate has issues', async () => {
    const broken: RecorderTemplate = {
      ...FORCE_TEMPLATE,
      summaryFields: [...FORCE_TEMPLATE.summaryFields, { id: 'BAD', label: 'Bad', type: 'number', expression: 'M_NOPE * 2' }],
    };
    await expectStopped(broken, OPTIONS, /^Verify found \d+ issue\(s\) in 'Force ISO 7500-1':$/);
  });

  it('when the template has no name', async () => {
    await expectStopped({ ...FORCE_TEMPLATE, name: '  ' }, OPTIONS, /^The template has no name\.$/);
  });
});

// ── The command line and the template file ─────────────────────────────────

describe('arguments and loading the template file', () => {
  const LINE = ['--file', 'src/services/__tests__/fixtures/forceIso7500Template.ts', '--export', 'FORCE_TEMPLATE',
    '--equipment-type', EQ_NAME, '--by', EMAIL];

  it('parses the documented command line; --apply is off unless given', () => {
    expect(parseArgs(LINE)).toEqual({
      file: LINE[1], exportName: 'FORCE_TEMPLATE', equipmentTypeName: EQ_NAME, byEmail: EMAIL, apply: false,
    });
    expect(parseArgs([...LINE, '--apply'])).toMatchObject({ apply: true });
  });

  it('names every missing option', () => {
    const result = parseArgs(['--file', 'x.ts', '--by']);
    expect(result).toHaveProperty('error');
    expect((result as { error: string }).error).toMatch(/^Missing --export, --equipment-type, --by\./);
  });

  it('loads FORCE_TEMPLATE from the 49I fixture file', async () => {
    const template = await loadTemplateExport(LINE[1], 'FORCE_TEMPLATE');
    expect(template).toBe(FORCE_TEMPLATE);
  });

  it('a missing export is an error that lists what the file exports', async () => {
    await expect(loadTemplateExport(LINE[1], 'NOPE')).rejects.toThrow(
      /has no template export named 'NOPE'\. Exports found: .*FORCE_TEMPLATE/,
    );
  });
});
