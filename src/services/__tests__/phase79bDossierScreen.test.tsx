/** @vitest-environment jsdom */
/**
 * phase79bDossierScreen.test.tsx
 *
 * Phase 79B - the Validation Dossier screen: run, view, draft (no signing).
 * Every Phase 79B test is in this file. No test reads a file at runtime.
 *
 * Task 1 is the gate: the stored form of case no. 1 (buildDossierEvidence,
 * wrapped as the service stores it) read back through dossierView.ts must give
 * the proven counts, and every cut trace reference must open exactly the entry
 * holding its value.
 */

import React from 'react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// Tasks 3-4: Firebase faked as in phase59RecorderTemplatesHideArchived.test.tsx; the services are spied on.
vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'admin1', role: 'admin' }, loading: false, isAdmin: true }),
}));

// The users the page names createdBy / updatedBy from (useUsers subscribes to Firestore; faked here).
vi.mock('../../hooks/useUsers', () => ({
  useUsers: () => ({
    users: [
      { uid: 'admin1', email: 'admin1@example.com', firstName: 'Admin', lastName: 'One', role: 'admin' },
      { uid: 'admin2', email: 'admin2@example.com', displayName: 'Second Admin', firstName: 'A', lastName: 'B', role: 'admin' },
    ],
    loading: false,
    error: null,
  }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { FORCE_ISO_7500_REV3_CASE_1 } from '../referenceCases/forceIso7500Rev3Case1';
import { buildDossierEvidence, type DossierEvidence } from '../validationDossierBuild';
import { entryAt, readDossierView, refName, traceFor, type DossierCaseView } from '../dossierView';
import type { DossierComputedNode, DossierTrace, DossierTraceLeaf, DossierTraceNode } from '../dossierTrace';
import type { RecorderTemplate, RecorderTemplateVersion } from '../../types';
import type { DossierDirectionTrace, ValidationDossier } from '../../types/validationDossier';
import type { ReferenceCaseRun } from '../referenceCaseComparison';
import { recorderTemplateService } from '../recorderTemplateService';
import { validationDossierService } from '../validationDossierService';
import { useToast } from '../../hooks/useToast';
import { LEGACY_WORKBOOK_STATEMENT, TemplateValidationPage } from '../../pages/TemplateValidationPage';
import { DossierTraceViewer } from '../../modules/validation/components/DossierTraceViewer';
import { RecorderTemplatesListPage } from '../../pages/RecorderTemplatesListPage';
import { certificateNumberConfigService } from '../certificateNumberConfigService';

const CASE_1 = FORCE_ISO_7500_REV3_CASE_1;
const CASE_ID = 'force-iso-7500-1-rev3-case-1';
const TEMPLATE_ID = FORCE_REV3_TEMPLATE.id;
const DOSSIER_ID = `${TEMPLATE_ID}_v2`;

/** A RecorderTemplateVersion doc of the Rev.3 template whose snapshot says `version` (as the 79A tests build it). */
function versionDoc(version: number, name = FORCE_REV3_TEMPLATE.name): RecorderTemplateVersion {
  const snapshot: RecorderTemplate = { ...FORCE_REV3_TEMPLATE, name, version };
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
/** buildDossierEvidence(version 2 of the Rev.3 template, [case no. 1]), built once. */
function evidenceV2(): DossierEvidence {
  evidenceMemo ??= buildDossierEvidence(versionDoc(2), [CASE_1]);
  return evidenceMemo;
}

/** The dossier and trace documents exactly as validationDossierService stores and reads them (JSON texts). */
function storedDraft(status: ValidationDossier['status'] = 'draft'): { dossier: ValidationDossier; traces: DossierDirectionTrace[] } {
  const evidence = evidenceV2();
  const dossier: ValidationDossier = {
    id: DOSSIER_ID,
    templateId: TEMPLATE_ID,
    templateName: FORCE_REV3_TEMPLATE.name,
    version: 2,
    correctionNo: 1,
    supersedes: null,
    status,
    snapshotJson: evidence.snapshotJson,
    cases: evidence.cases.map((c) => ({ ...c, counts: structuredClone(c.counts), traceDocIds: [...c.traceDocIds] })),
    deviations: [],
    createdAt: new Date('2026-11-11T08:00:00.000Z'),
    createdBy: 'admin1',
    updatedAt: new Date('2026-11-11T08:05:00.000Z'),
    updatedBy: 'admin1',
    signature: null,
  };
  const traces = evidence.traces.map((t) => ({ ...t }));
  return { dossier, traces };
}

function isLeaf(node: DossierTraceNode): node is DossierTraceLeaf {
  return node.provenance === 'computed' && 'ref' in node;
}

/** Every leaf under `node` (the node itself excluded), depth first. */
function leavesUnder(node: DossierComputedNode): DossierTraceLeaf[] {
  const found: DossierTraceLeaf[] = [];
  const walk = (n: DossierTraceNode) => {
    if (n.provenance !== 'computed') return;
    if (isLeaf(n)) {
      found.push(n);
      return;
    }
    n.inputs.forEach(walk);
  };
  node.inputs.forEach(walk);
  return found;
}

/** Every row cell and summary field of a trace, with the words the screen uses for it. */
function entriesOf(trace: DossierTrace): Array<{ where: string; node: DossierComputedNode }> {
  return [
    ...trace.rows.flatMap((cells, rowIndex) =>
      Object.entries(cells).map(([key, node]) => ({ where: refName({ kind: 'row', rowIndex, key }), node })),
    ),
    ...Object.entries(trace.summary).map(([key, node]) => ({ where: refName({ kind: 'summary', key }), node })),
  ];
}

// -- Task 1: the gate -----------------------------------------------------------------

describe('Task 1 - readDossierView on the stored form of case no. 1 (version 2)', () => {
  let view: DossierCaseView[];
  beforeAll(() => {
    const { dossier, traces } = storedDraft();
    view = readDossierView(dossier, traces);
  });

  it('one case, its run: 1116 pass (812 stored + 304 reported), 0 fail, 10 not checked, templateVersion 2, passed', () => {
    expect(view).toHaveLength(1);
    const { run, evidence } = view[0];
    expect(evidence.caseId).toBe(CASE_ID);
    expect(run.counts).toEqual({ stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } });
    expect(run.counts.stored.pass + run.counts.reported.pass).toBe(1116);
    expect(run.counts.stored.fail + run.counts.reported.fail).toBe(0);
    expect(run.lines).toHaveLength(1116);
    expect(run.lines.every((line) => line.outcome === 'pass')).toBe(true);
    expect(run.notChecked).toHaveLength(10);
    expect(run.notChecked.map((e) => `${e.direction} ${e.kind} ${e.key}`)).toEqual([
      'T column M_CLSN', 'T column M_B20', 'T column M_NA', 'T column M_PTNZ', 'T summary CLSN',
      'C column M_CLSN', 'C column M_B20', 'C column M_NA', 'C column M_PTNZ', 'C summary CLSN',
    ]);
    expect(run.templateVersion).toBe(2);
    expect(run.passed).toBe(true);
  });

  it('the parsed case is the built-in case no. 1 (toStrictEqual)', () => {
    expect(view[0].referenceCase).toStrictEqual(FORCE_ISO_7500_REV3_CASE_1);
  });

  it('directions in traceDocIds order, each with its trace parsed', () => {
    expect(view[0].directions.map((d) => [d.traceDocId, d.directionId, d.directionLabel])).toEqual([
      [`${CASE_ID}__T`, 'T', 'Tension'],
      [`${CASE_ID}__C`, 'C', 'Compression'],
    ]);
    for (const direction of view[0].directions) {
      expect(direction.trace.rows).toHaveLength(10);
      expect(Object.keys(direction.trace.summary)).toEqual(['FN', 'F0', 'F0CLSN', 'WORSTN', 'CLSN', 'CLS', 'LLV']);
    }
  });

  it('every leaf reference resolves through entryAt to exactly one entry holding the same value (894)', () => {
    let checked = 0;
    let rowRefs = 0;
    let summaryRefs = 0;
    for (const direction of view[0].directions) {
      for (const { where, node } of entriesOf(direction.trace)) {
        for (const leaf of leavesUnder(node)) {
          const matches = leaf.ref.kind === 'row'
            ? (direction.trace.rows[leaf.ref.rowIndex] && Object.hasOwn(direction.trace.rows[leaf.ref.rowIndex], leaf.ref.key) ? 1 : 0)
            : (Object.hasOwn(direction.trace.summary, leaf.ref.key) ? 1 : 0);
          expect(matches, `${direction.directionId} ${where}: ${leaf.label}`).toBe(1);
          expect(entryAt(direction.trace, leaf.ref).value, `${direction.directionId} ${where}: ${leaf.label}`).toBe(leaf.value);
          checked++;
          if (leaf.ref.kind === 'row') rowRefs++;
          else summaryRefs++;
        }
      }
    }
    console.info(`[79B Task 1] leaf references checked: ${checked} (row ${rowRefs}, summary ${summaryRefs})`);
    expect(checked).toBe(894);
    expect(rowRefs).toBe(842);
    expect(summaryRefs).toBe(52);
  });

  // 79B stop 2, owner ruling Option A: a 'column' line on an ENTERED column (M_PT, type 'number', no expression)
  // has no trace - the stored trace holds formula cells only - so traceFor gives null, like a text line.
  it("traceFor: a node for every 'summary' line and every formula-column line; null for the 64 'text' lines and the 20 entered M_PT lines", () => {
    const { run, directions } = view[0];
    const counts = { column: 0, summary: 0, text: 0 };
    const entered: string[] = [];
    let nodes = 0;
    for (const line of run.lines) {
      const direction = directions.find((d) => d.directionId === line.direction);
      expect(direction, line.direction).toBeDefined();
      counts[line.kind]++;
      const node = traceFor(direction!, line);
      if (line.kind === 'text') {
        expect(node).toBeNull();
        continue;
      }
      if (line.kind === 'column' && direction!.enteredColumnKeys.includes(line.key)) {
        expect(node).toBeNull();
        expect(Object.hasOwn(direction!.trace.rows[line.row!], line.key)).toBe(false);
        entered.push(`${line.direction} ${line.key} ${line.check}`);
        continue;
      }
      expect(node, `${line.direction} ${line.kind} ${line.row} ${line.key}`).not.toBeNull();
      nodes++;
      // For a stored check, the node's value is the value the comparison judged.
      if (line.check === 'stored') expect(node!.value).toBe(line.actual);
    }
    console.info(
      `[79B Task 1] lines: column ${counts.column}, summary ${counts.summary}, text ${counts.text}; ` +
        `nodes ${nodes}, entered-column lines (null) ${entered.length}`,
    );
    expect(counts).toEqual({ column: 1040, summary: 12, text: 64 });
    expect(nodes).toBe(1032);
    expect(entered).toEqual([...Array(10).fill('T M_PT reported'), ...Array(10).fill('C M_PT reported')]);
  });

  it('enteredColumnKeys: the snapshot columns that are not formula columns (M_PT, M_STD and the readings)', () => {
    for (const direction of view[0].directions) {
      expect(direction.enteredColumnKeys).toEqual([
        'M_PT', 'M_STD', 'M_U1', 'M_S1', 'M_U2', 'M_S2', 'M_U3', 'M_S3', 'M_U3R', 'M_S3R',
      ]);
      for (const key of direction.enteredColumnKeys) expect(Object.hasOwn(direction.trace.rows[0], key)).toBe(false);
    }
  });

  it('a formula-column line whose entry is missing still throws (never shown as "nothing to trace")', () => {
    const { run, directions } = view[0];
    const line = run.lines.find((l) => l.direction === 'T' && l.kind === 'column' && l.key === 'M_F1')!;
    const rows = directions[0].trace.rows.map((cells, i) => {
      if (i !== line.row) return cells;
      const { M_F1, ...rest } = cells;
      return rest;
    });
    const broken = { ...directions[0], trace: { ...directions[0].trace, rows } };
    expect(() => traceFor(broken, line)).toThrow(`The trace holds no row ${line.row! + 1}, M_F1.`);
  });

  it('summary keys: the lines and the stored trace both use the field id, without SUMMARY_', () => {
    const { run, directions } = view[0];
    const summaryKeys = [...new Set(run.lines.filter((l) => l.kind === 'summary').map((l) => l.key))];
    expect(summaryKeys.some((k) => k.startsWith('SUMMARY_'))).toBe(false);
    for (const direction of directions) {
      expect(Object.keys(direction.trace.summary).some((k) => k.startsWith('SUMMARY_'))).toBe(false);
      for (const key of summaryKeys) expect(Object.hasOwn(direction.trace.summary, key), key).toBe(true);
    }
  });
});

describe('Task 1 - the refusals', () => {
  it('a listed trace document that is missing', () => {
    const { dossier, traces } = storedDraft();
    expect(() => readDossierView(dossier, traces.slice(0, 1))).toThrow(
      `Validation record '${DOSSIER_ID}': case '${CASE_ID}' lists trace document '${CASE_ID}__C', which was not found.`,
    );
  });

  it('a trace document no case lists', () => {
    const { dossier, traces } = storedDraft();
    const extra = { ...traces[0], id: 'stray__T' };
    expect(() => readDossierView(dossier, [...traces, extra])).toThrow(
      `Validation record '${DOSSIER_ID}': trace document 'stray__T' is not listed by any case.`,
    );
  });

  it('a trace document listed by a case it does not belong to', () => {
    const { dossier, traces } = storedDraft();
    traces[1] = { ...traces[1], caseId: 'other-case' };
    expect(() => readDossierView(dossier, traces)).toThrow(
      `Validation record '${DOSSIER_ID}': trace document '${CASE_ID}__C' belongs to case 'other-case', but case '${CASE_ID}' lists it.`,
    );
  });

  it.each([
    ['referenceCaseJson', `referenceCaseJson of case '${CASE_ID}'`],
    ['runJson', `runJson of case '${CASE_ID}'`],
  ] as const)('%s that does not parse', (field, what) => {
    const { dossier, traces } = storedDraft();
    dossier.cases[0] = { ...dossier.cases[0], [field]: '{"broken' };
    expect(() => readDossierView(dossier, traces)).toThrow(`Validation record '${DOSSIER_ID}': ${what} is not valid JSON (`);
  });

  it('snapshotJson that does not parse', () => {
    const { dossier, traces } = storedDraft();
    dossier.snapshotJson = '{';
    expect(() => readDossierView(dossier, traces)).toThrow(`Validation record '${DOSSIER_ID}': snapshotJson is not valid JSON (`);
  });

  it('traceJson that does not parse', () => {
    const { dossier, traces } = storedDraft();
    traces[0] = { ...traces[0], traceJson: 'not json' };
    expect(() => readDossierView(dossier, traces)).toThrow(
      `Validation record '${DOSSIER_ID}': traceJson of trace document '${CASE_ID}__T' is not valid JSON (`,
    );
  });

  it('entryAt: a ref to an entry the trace does not hold', () => {
    const [{ directions }] = readDossierView(storedDraft().dossier, storedDraft().traces);
    const { trace } = directions[0];
    expect(() => entryAt(trace, { kind: 'row', rowIndex: 10, key: 'M_F1' })).toThrow('The trace holds no row 11, M_F1.');
    expect(() => entryAt(trace, { kind: 'row', rowIndex: 0, key: 'NOPE' })).toThrow('The trace holds no row 1, NOPE.');
    expect(() => entryAt(trace, { kind: 'summary', key: 'NOPE' })).toThrow('The trace holds no summary NOPE.');
    // An inherited property is not an entry.
    expect(() => entryAt(trace, { kind: 'summary', key: 'toString' })).toThrow('The trace holds no summary toString.');
  });

  it('traceFor: a line of the other direction', () => {
    const [{ run, directions }] = readDossierView(storedDraft().dossier, storedDraft().traces);
    const compressionLine = run.lines.find((l) => l.direction === 'C' && l.kind === 'column')!;
    expect(() => traceFor(directions[0], compressionLine)).toThrow(
      `Line '${compressionLine.key}' is of direction 'C', not of trace document '${CASE_ID}__T'.`,
    );
  });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// -- Task 1, through the real service: saved on the fake Firestore, read back ----------

describe('Task 1 - the same evidence through validationDossierService on the fake Firestore', () => {
  it('saveDraft(v2) then getDossier + getDossierTraces, read through readDossierView: 1116 pass, 0 fail, 10 not checked', async () => {
    vi.spyOn(recorderTemplateService, 'getVersion').mockResolvedValue(versionDoc(2));
    await validationDossierService.saveDraft(TEMPLATE_ID, 2, [CASE_1], 'admin1');
    const dossier = await validationDossierService.getDossier(DOSSIER_ID);
    const traces = await validationDossierService.getDossierTraces(DOSSIER_ID);
    expect(dossier).not.toBeNull();
    expect(dossier!.createdBy).toBe('admin1');
    expect(dossier!.updatedBy).toBe('admin1');
    expect(traces.map((t) => t.id)).toEqual([`${CASE_ID}__T`, `${CASE_ID}__C`]);
    const [view] = readDossierView(dossier!, traces);
    expect(view.run.counts).toEqual({ stored: { pass: 812, fail: 0 }, reported: { pass: 304, fail: 0 } });
    expect(view.run.notChecked).toHaveLength(10);
    expect(view.run.templateVersion).toBe(2);
    expect(view.run.passed).toBe(true);
    // The stored texts are exactly what the builder gave.
    expect(dossier!.cases[0].runJson).toBe(evidenceV2().cases[0].runJson);
    expect(traces.map((t) => t.traceJson)).toEqual(evidenceV2().traces.map((t) => t.traceJson));
    await validationDossierService.deleteDraft(DOSSIER_ID);
    expect(await validationDossierService.getDossier(DOSSIER_ID)).toBeNull();
    expect(await validationDossierService.getDossierTraces(DOSSIER_ID)).toEqual([]);
  });
});

// -- Task 3: the entry point on the list page --------------------------------------------

describe('Task 3 - the Validation button on the Recorder Templates list', () => {
  it('shown only on a template with version > 0, and it opens /recorder-templates/<id>/validation', async () => {
    vi.spyOn(recorderTemplateService, 'getAllTemplates').mockResolvedValue([
      { ...templateAt(2), id: 'published-1', name: 'Published one' },
      { ...templateAt(0), id: 'draft-1', name: 'Never published' },
    ]);
    vi.spyOn(certificateNumberConfigService, 'getActiveConfigs').mockResolvedValue([]);
    render(
      <MemoryRouter initialEntries={['/recorder-templates']}>
        <Routes>
          <Route path="/recorder-templates" element={<RecorderTemplatesListPage />} />
          <Route path="/recorder-templates/:templateId/validation" element={<p>validation page for the route</p>} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
    const rowOf = (name: string) => screen.getByText(name).closest('div.rounded-xl') as HTMLElement;
    expect(within(rowOf('Never published')).queryByRole('button', { name: 'Validation' })).toBeNull();
    fireEvent.click(within(rowOf('Published one')).getByRole('button', { name: 'Validation' }));
    expect(screen.getByText('validation page for the route')).toBeTruthy();
  });
});

// -- Task 4: the page --------------------------------------------------------------------

function templateAt(version: number): RecorderTemplate {
  return { ...FORCE_REV3_TEMPLATE, status: version > 0 ? 'active' : 'draft', version };
}

/** Draws the shared toast list, as App's ToastContainer does. */
function Toasts() {
  const { toasts } = useToast();
  return (
    <ul aria-label="toasts">
      {toasts.map((t) => (
        <li key={t.id}>{t.message}</li>
      ))}
    </ul>
  );
}

interface PageSetup {
  template?: RecorderTemplate | null;
  versions?: RecorderTemplateVersion[];
  dossier?: ValidationDossier | null;
  traces?: DossierDirectionTrace[];
  others?: ValidationDossier[];
}

function spyServices(setup: PageSetup) {
  const template = setup.template === undefined ? templateAt(2) : setup.template;
  const versions = setup.versions ?? [versionDoc(1), versionDoc(2)];
  const state = { dossier: setup.dossier ?? null, traces: setup.traces ?? [] };
  const spies = {
    getTemplateById: vi.spyOn(recorderTemplateService, 'getTemplateById').mockResolvedValue(template),
    getAllVersions: vi.spyOn(recorderTemplateService, 'getAllVersions').mockResolvedValue(versions),
    getDossier: vi.spyOn(validationDossierService, 'getDossier').mockImplementation(async () => state.dossier),
    listDossiers: vi
      .spyOn(validationDossierService, 'listDossiers')
      .mockImplementation(async () => [...(setup.others ?? []), ...(state.dossier ? [state.dossier] : [])]),
    getDossierTraces: vi.spyOn(validationDossierService, 'getDossierTraces').mockImplementation(async () => state.traces),
    saveDraft: vi.spyOn(validationDossierService, 'saveDraft').mockImplementation(async () => {
      const stored = storedDraft();
      state.dossier = stored.dossier;
      state.traces = stored.traces;
      return stored.dossier;
    }),
    deleteDraft: vi.spyOn(validationDossierService, 'deleteDraft').mockImplementation(async () => {
      state.dossier = null;
      state.traces = [];
    }),
  };
  return { spies, state };
}

async function renderPage(setup: PageSetup = {}) {
  const services = spyServices(setup);
  render(
    <MemoryRouter initialEntries={[`/recorder-templates/${TEMPLATE_ID}/validation`]}>
      <Routes>
        <Route path="/recorder-templates/:templateId/validation" element={<TemplateValidationPage />} />
      </Routes>
      <Toasts />
    </MemoryRouter>,
  );
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
  return services;
}

const ACTION_BUTTONS = ['Run reference cases and save draft', 'Run again (replaces this draft)', 'Delete draft'];
/** A button by its exact text. A DOM query: getByRole is far too slow over the 1116-line table. */
const buttonNamed = (name: string, root: ParentNode = document.body): HTMLButtonElement | null =>
  [...root.querySelectorAll('button')].find((b) => b.textContent === name || b.getAttribute('aria-label') === name) ?? null;
const button = (name: string, root?: ParentNode): HTMLButtonElement => {
  const found = buttonNamed(name, root);
  if (!found) throw new Error(`No button "${name}"`);
  return found;
};
const actionButtons = () => ACTION_BUTTONS.filter((name) => buttonNamed(name) !== null);
/** An element by its aria-label (a DOM query, for the same reason). */
const labelled = (label: string): HTMLElement => {
  const found = document.querySelector(`[aria-label="${label}"]`);
  if (!found) throw new Error(`Nothing labelled "${label}"`);
  return found as HTMLElement;
};
/** Texts of the elements under `root` whose own text is exactly `text`. */
const hasText = (root: ParentNode, text: string): boolean =>
  [...root.querySelectorAll('*')].some((el) => el.textContent === text);

describe('Task 4 - TemplateValidationPage, one state at a time', () => {
  it('not published: says so, no action button, no dossier read', async () => {
    const { spies } = await renderPage({ template: templateAt(0), versions: [] });
    expect(screen.getByText('This template is not published, so there is no version to validate.')).toBeTruthy();
    expect(actionButtons()).toEqual([]);
    expect(spies.getDossier).not.toHaveBeenCalled();
  });

  it("no built-in case for the latest version's name: says so, no Run button", async () => {
    await renderPage({ versions: [versionDoc(2, 'Some other template')] });
    expect(screen.getByText('No built-in reference case for this template')).toBeTruthy();
    expect(actionButtons()).toEqual([]);
  });

  it('no dossier: Run calls saveDraft with the LATEST version (2), case no. 1 and the uid, then shows the draft', async () => {
    const { spies } = await renderPage();
    expect(screen.getByText(/Latest published version:/).textContent).toContain('v2');
    expect(screen.getByText('No validation record for v2 yet.')).toBeTruthy();
    expect(actionButtons()).toEqual(['Run reference cases and save draft']);
    expect(spies.getDossier).toHaveBeenCalledWith(DOSSIER_ID);
    fireEvent.click(button('Run reference cases and save draft'));
    await waitFor(() => expect(screen.getByText(`Draft "${DOSSIER_ID}" saved`)).toBeTruthy());
    expect(spies.saveDraft).toHaveBeenCalledTimes(1);
    expect(spies.saveDraft).toHaveBeenCalledWith(TEMPLATE_ID, 2, [CASE_1], 'admin1');
    expect(spies.saveDraft.mock.calls[0][2][0]).toBe(FORCE_ISO_7500_REV3_CASE_1);
    await waitFor(() => expect(actionButtons()).toEqual(['Run again (replaces this draft)', 'Delete draft']));
  });

  it('template.version differs from the highest published version: both are shown and the highest is used', async () => {
    const { spies } = await renderPage({ template: templateAt(1), versions: [versionDoc(2), versionDoc(1)] });
    expect(document.querySelector('[role="alert"]')!.textContent).toBe(
      'The template says v1, but the highest published version is v2. This page uses v2.',
    );
    fireEvent.click(button('Run reference cases and save draft'));
    await waitFor(() => expect(spies.saveDraft).toHaveBeenCalledWith(TEMPLATE_ID, 2, [CASE_1], 'admin1'));
  });

  it('draft: Run again calls saveDraft only after the confirm is accepted', async () => {
    const { dossier, traces } = storedDraft();
    const { spies } = await renderPage({ dossier, traces });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fireEvent.click(button('Run again (replaces this draft)'));
    expect(confirm).toHaveBeenCalledWith(
      `Run the reference cases again on v2? This replaces the draft "${DOSSIER_ID}" and its stored evidence.`,
    );
    expect(spies.saveDraft).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(button('Run again (replaces this draft)'));
    await waitFor(() => expect(spies.saveDraft).toHaveBeenCalledWith(TEMPLATE_ID, 2, [CASE_1], 'admin1'));
  });

  it('draft: Delete draft calls deleteDraft only after the confirm is accepted, then no dossier is shown', async () => {
    const { dossier, traces } = storedDraft();
    const { spies } = await renderPage({ dossier, traces });
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    fireEvent.click(button('Delete draft'));
    expect(confirm).toHaveBeenCalledWith(`Delete the draft "${DOSSIER_ID}" and its trace documents? This cannot be undone.`);
    expect(spies.deleteDraft).not.toHaveBeenCalled();
    confirm.mockReturnValue(true);
    fireEvent.click(button('Delete draft'));
    await waitFor(() => expect(spies.deleteDraft).toHaveBeenCalledWith(DOSSIER_ID));
    await waitFor(() => expect(screen.getByText('No validation record for v2 yet.')).toBeTruthy());
    expect(actionButtons()).toEqual(['Run reference cases and save draft']);
  });

  it('a service error is shown as it is (toast), and the button works again', async () => {
    const { spies } = await renderPage();
    spies.saveDraft.mockRejectedValueOnce(new Error('Missing or insufficient permissions.'));
    fireEvent.click(button('Run reference cases and save draft'));
    await waitFor(() => expect(screen.getByText('Missing or insufficient permissions.')).toBeTruthy());
    await waitFor(() =>
      expect((button('Run reference cases and save draft') as HTMLButtonElement).disabled).toBe(false),
    );
  });

  it('buttons are disabled while a save runs', async () => {
    const { spies } = await renderPage();
    let finish: () => void = () => {};
    spies.saveDraft.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = () => resolve(storedDraft().dossier);
        }),
    );
    fireEvent.click(button('Run reference cases and save draft'));
    await waitFor(() => expect(screen.getByText('Working…')).toBeTruthy());
    expect((button('Run reference cases and save draft') as HTMLButtonElement).disabled).toBe(true);
    finish();
    await waitFor(() => expect(screen.queryByText('Working…')).toBeNull());
  });

  it('signed: shown read-only, no action button', async () => {
    const { dossier, traces } = storedDraft('signed');
    await renderPage({ dossier, traces });
    expect(screen.getByText('Signed. A signed validation record is never changed or deleted.')).toBeTruthy();
    expect(actionButtons()).toEqual([]);
    expect(screen.getByTestId('stored-counts').textContent).toBe('812 pass, 0 fail');
  });

  it('other dossiers of the template are listed read-only by id and status', async () => {
    const { dossier, traces } = storedDraft();
    const older = { ...storedDraft('signed').dossier, id: `${TEMPLATE_ID}_v1`, version: 1 };
    await renderPage({ dossier, traces, others: [older] });
    const table = screen.getByText('Other validation records of this template').parentElement as HTMLElement;
    expect(within(table).getByText(`${TEMPLATE_ID}_v1`)).toBeTruthy();
    expect(within(table).getByText('signed')).toBeTruthy();
    expect(within(table).queryByText(DOSSIER_ID)).toBeNull();
  });

  it('stored evidence that cannot be read is not shown; the draft can still be replaced or deleted', async () => {
    const { dossier, traces } = storedDraft();
    await renderPage({ dossier, traces: traces.slice(0, 1) });
    expect(document.querySelector('[role="alert"]')!.textContent).toBe(
      `The stored evidence cannot be shown: Validation record '${DOSSIER_ID}': case '${CASE_ID}' lists trace document '${CASE_ID}__C', which was not found.`,
    );
    expect(screen.queryByTestId('stored-counts')).toBeNull();
    expect(actionButtons()).toEqual(['Run again (replaces this draft)', 'Delete draft']);
  });
});

function storedRun(): ReferenceCaseRun {
  return JSON.parse(storedDraft().dossier.cases[0].runJson) as ReferenceCaseRun;
}

describe('Task 4 - case no. 1 on the page', () => {
  async function renderDraft() {
    const { dossier, traces } = storedDraft();
    return renderPage({ dossier, traces });
  }

  it('header and counts: 812 + 304 pass, 0 fail, 1116 of 1116 lines, 10 not checked, passed, worst difference', async () => {
    await renderDraft();
    const header = labelled('Validation record');
    expect(header.textContent).toContain(DOSSIER_ID);
    expect(header.textContent).toContain('draft');
    expect(header.textContent).toContain('Force ISO 7500-1 Rev.3, v2');
    // Names, not uids (owner, after the first live run); the uid is kept as the hover title.
    expect(header.textContent).toContain('Created by Admin One at');
    expect(header.textContent).toContain('updated by Admin One at');
    expect(header.textContent).not.toContain('admin1');
    expect([...header.querySelectorAll('[title]')].map((el) => el.getAttribute('title'))).toEqual(['uid admin1', 'uid admin1']);
    expect(screen.getByTestId('stored-counts').textContent).toBe('812 pass, 0 fail');
    expect(screen.getByTestId('reported-counts').textContent).toBe('304 pass, 0 fail');
    expect(screen.getByTestId('line-counts').textContent).toBe('1116 of 1116 passed');
    expect(screen.getByTestId('not-checked-count').textContent).toBe('10');
    expect(screen.getByTestId('case-passed').textContent).toBe('Yes');
    expect(screen.getByTestId('worst').textContent).toBe('8.928331263018902e-11 (C, row 9, M_U)');
  });

  it('created / updated by: the display name when there is one; the uid when the user is not found', async () => {
    const { dossier, traces } = storedDraft();
    await renderPage({ dossier: { ...dossier, createdBy: 'gone-user', updatedBy: 'admin2' }, traces });
    const header = labelled('Validation record');
    expect(header.textContent).toContain('Created by gone-user at');
    expect(header.textContent).toContain('updated by Second Admin at');
  });

  it('case: title, source, the full sourceNote, the R6 statement (ruling C), tolerance, reference standards', async () => {
    await renderDraft();
    const article = labelled(`Case ${CASE_ID}`);
    for (const text of [
      CASE_1.title,
      'Source: legacy-workbook',
      `Source note: ${CASE_1.sourceNote}`,
      LEGACY_WORKBOOK_STATEMENT,
      'Tolerance: relative 1e-9, absolute 1e-12',
      ...Object.keys(CASE_1.inputs.standards),
    ]) {
      expect(hasText(article, text), text).toBe(true);
    }
  });

  it('lines by direction (558 each), the filter, and the not-checked list', async () => {
    await renderDraft();
    expect(hasText(document.body, 'Tension (T): 558 lines')).toBe(true);
    expect(hasText(document.body, 'Compression (C): 558 lines')).toBe(true);
    expect(labelled('Lines T').querySelectorAll('tbody tr')).toHaveLength(558);
    fireEvent.click(button('Failed'));
    expect(hasText(document.body, 'Tension (T): 0 lines')).toBe(true);
    expect(hasText(document.body, 'Compression (C): 0 lines')).toBe(true);
    fireEvent.click(button('With a deviation note'));
    const withNote = storedRun().lines.filter((l) => l.deviation !== undefined);
    console.info(`[79B Task 4] lines with a deviation note: ${withNote.length}`);
    expect(hasText(document.body, `Tension (T): ${withNote.filter((l) => l.direction === 'T').length} lines`)).toBe(true);
    fireEvent.click(button('All'));
    const notChecked = labelled('Not checked').querySelectorAll('tbody tr');
    expect(notChecked).toHaveLength(10);
    expect(notChecked[0].textContent).toBe('TcolumnM_CLSN1, 2, 3, 4, 5, 6, 7, 8, 9, 10');
  });

  it('a column line opens the stored trace of its cell; a text line and an entered column say there is none', async () => {
    await renderDraft();
    const table = labelled('Lines T');
    const cells = [...table.querySelectorAll('tbody td:last-child')].map((td) => td.textContent);
    expect(cells.filter((t) => t === 'trace not stored')).toHaveLength(32);
    expect(cells.filter((t) => t === 'Entered value: no calculation to trace')).toHaveLength(10);
    expect(cells.filter((t) => t === 'Trace')).toHaveLength(558 - 32 - 10);
    fireEvent.click(button('Trace of T row 3, M_F1 (stored)', table));
    const dialog = document.querySelector('[role="dialog"][aria-label="Stored calculation trace"]') as HTMLElement;
    expect(within(dialog).getByTestId('trace-where').textContent).toBe('row 3, M_F1');
    const { trace } = readDossierView(storedDraft().dossier, storedDraft().traces)[0].directions[0];
    expect(hasText(dialog, String(trace.rows[2].M_F1.value))).toBe(true);
    fireEvent.click(button('Close', dialog));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  });

  it('a summary line opens the stored trace of its field', async () => {
    await renderDraft();
    fireEvent.click(button('Trace of C summary FN (stored)', labelled('Lines C')));
    expect(within(document.querySelector('[role="dialog"]') as HTMLElement).getByTestId('trace-where').textContent).toBe('summary FN');
  });
});

// -- Task 4: the trace viewer ------------------------------------------------------------

describe('Task 4 - DossierTraceViewer', () => {
  const directionsOf = () => readDossierView(storedDraft().dossier, storedDraft().traces)[0].directions;

  it('a leaf shows one line with its value, and its "see" link opens the entry it names; Back returns', () => {
    const [tension] = directionsOf();
    const host = entriesOf(tension.trace).find(({ node }) => node.inputs.some((i) => isLeaf(i) && i.ref.kind === 'row'))!;
    const leaf = host.node.inputs.find((i): i is DossierTraceLeaf => isLeaf(i) && i.ref.kind === 'row')!;
    const target = entryAt(tension.trace, leaf.ref);
    render(<DossierTraceViewer title="Tension (T)" trace={tension.trace} start={host} onClose={() => {}} />);
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByTestId('trace-where').textContent).toBe(host.where);
    const link = within(dialog).getAllByRole('button', { name: `see ${refName(leaf.ref)}` })[0];
    expect(link.closest('[data-testid="trace-line"]')!.textContent).toContain(String(leaf.value));
    fireEvent.click(link);
    expect(within(dialog).getByTestId('trace-where').textContent).toBe(refName(leaf.ref));
    expect(target.value).toBe(leaf.value);
    expect(within(dialog).getAllByText(String(target.value)).length).toBeGreaterThan(0);
    fireEvent.click(within(dialog).getByRole('button', { name: /^← Back to / }));
    expect(within(dialog).getByTestId('trace-where').textContent).toBe(host.where);
    expect(within(dialog).queryByRole('button', { name: /Back to/ })).toBeNull();
  });

  it('a summary leaf link opens the summary field', () => {
    const [tension] = directionsOf();
    const host = entriesOf(tension.trace).find(({ node }) => leavesUnder(node).some((l) => l.ref.kind === 'summary'))!;
    const leaf = leavesUnder(host.node).find((l) => l.ref.kind === 'summary')!;
    render(<DossierTraceViewer title="Tension (T)" trace={tension.trace} start={host} onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    fireEvent.click(screen.getAllByRole('button', { name: `see ${refName(leaf.ref)}` })[0]);
    expect(screen.getByTestId('trace-where').textContent).toBe(`summary ${leaf.ref.key}`);
  });

  it('has no form input: only buttons', () => {
    const [tension] = directionsOf();
    const [first] = entriesOf(tension.trace);
    render(<DossierTraceViewer title="Tension (T)" trace={tension.trace} start={first} onClose={() => {}} />);
    fireEvent.click(screen.getByRole('button', { name: 'Expand all' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelectorAll('input, select, textarea, [contenteditable]')).toHaveLength(0);
  });

  // 894 renders in all; one test per direction keeps each well inside the timeout under a full-suite load.
  it.each([
    ['T', 'Tension'],
    ['C', 'Compression'],
  ])('renders every stored row cell and summary field of case no. 1, direction %s, fully expanded, without throwing (447 links)', (id, label) => {
    const direction = directionsOf().find((d) => d.directionId === id)!;
    expect(direction.directionLabel).toBe(label);
    let entries = 0;
    let links = 0;
    let lines = 0;
    for (const entry of entriesOf(direction.trace)) {
      const { unmount } = render(
        <DossierTraceViewer title={direction.directionLabel} trace={direction.trace} start={entry} onClose={() => {}} />,
      );
      fireEvent.click(button('Expand all'));
      links += [...document.querySelectorAll('[role="dialog"] button')].filter((b) => b.textContent!.startsWith('see ')).length;
      lines += document.querySelectorAll('[data-testid="trace-line"]').length;
      expect(document.querySelector('[data-testid="trace-where"]')!.textContent).toBe(entry.where);
      unmount();
      entries++;
    }
    console.info(`[79B Task 4] viewer ${id}: ${entries} entries rendered fully expanded, ${lines} lines, ${links} "see" links`);
    expect(entries).toBe(10 * 44 + 7);
    expect(links).toBe(447);
  });
});
