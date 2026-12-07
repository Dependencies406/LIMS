/** @vitest-environment jsdom */
/**
 * phase80k1RemoveOldValidation.test.tsx
 *
 * Phase 80K1: the old Template Validation Record feature is removed (V126).
 *
 * - Gate (V130): the Builder's "Part of work" select is removed, but the stored
 *   `partOfWork` values must survive a Builder Save and a publish unchanged.
 * - V129 / V136: Reset version is refused while the template has an APPROVED
 *   Template Verification (replaces the 79D guard on signed old records).
 * - V126 / V130: the old feature's select is gone from the Builder.
 *
 * The fake Firestore and Builder stand-ins are copied from
 * phase80cPartOfWork.test.ts :19-122 and :226-248 (not imported: that file is
 * deleted in this phase); `publishedTwice` and `storeCopy` follow
 * phase79dCorrections.test.tsx :127 and :378-383.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, renderHook, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecordSection, RecorderTemplate } from '../../types';
import type { TemplateVerification } from '../../types/templateVerification';

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

const permission = vi.hoisted(() => ({ canEdit: true }));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'admin1', role: 'admin' } }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: permission.canEdit, loading: false }),
}));

vi.mock('../../modules/recorder/components/RecordingGrid', async () => {
  const ReactModule = await import('react');
  const RecordingGrid = ReactModule.forwardRef(function RecordingGridStandIn(_props: any, ref) {
    ReactModule.useImperativeHandle(ref, () => ({
      updateComputedValues: () => {},
      updateSummaryValues: () => {},
      addRow: () => {},
      deleteSelectedRow: () => {},
      scrollToSection: () => {},
      updateHeaders: () => {},
    }));
    return ReactModule.createElement('div', { 'data-testid': 'recording-grid' });
  });
  return { RecordingGrid };
});

import * as firebaseMock from '../firebase';
import { recorderTemplateService, TemplateVersionResetValidatedError } from '../recorderTemplateService';
import { templateVerificationService } from '../templateVerificationService';
import { useToast } from '../../hooks/useToast';
import { RecorderTemplateBuilderPage } from '../../pages/RecorderTemplateBuilderPage';

// jsdom has no scrollIntoView; the Builder calls it when a column card is expanded (focusColumn).
if (!Element.prototype.scrollIntoView) Element.prototype.scrollIntoView = () => {};

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;
const storeCopy = () => [...store().entries()].map(([path, entry]) => [path, entry.version, JSON.stringify(entry.data)]);

beforeEach(() => {
  store().clear();
  window.sessionStorage.clear();
  permission.canEdit = true;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

// -- Fixtures (phase80cPartOfWork.test.ts :72-120) ---------------------------------------

const SECTIONS_WITH_PARTS: RecordSection[] = [
  {
    id: 'CAL', label: 'Calibration', order: 0,
    columns: [
      { id: 'NOM', label: 'Nominal', order: 0, type: 'number', partOfWork: 'calibrationResults' },
      { id: 'U', label: 'Uncertainty', order: 1, type: 'formula', expression: 'CAL_NOM * 0.01', partOfWork: 'uncertaintyBudget' },
      { id: 'H', label: 'Helper', order: 2, type: 'formula', expression: 'CAL_NOM * 2', partOfWork: 'helperValues' },
      { id: 'N', label: 'No part', order: 3, type: 'formula', expression: 'CAL_NOM + 1' },
    ],
  },
];

function templateInput(sections: RecordSection[]) {
  const t: RecorderTemplate = {
    id: 'unused',
    name: 'Part of work test',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: {
      parts: ['REC'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never',
    },
    sections,
    summaryFields: [],
    customFunctions: [],
    status: 'draft',
    version: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
    createdBy: 'u1',
    updatedBy: 'u1',
  };
  const { id: _id, status: _s, version: _v, createdAt: _c, updatedAt: _u, ...input } = t;
  return input as any;
}

const partsOf = (sections: RecordSection[]) =>
  sections.flatMap((s) => s.columns.map((c) => [c.id, c.partOfWork, 'partOfWork' in c] as const));

const EXPECTED_PARTS = [
  ['NOM', 'calibrationResults', true],
  ['U', 'uncertaintyBudget', true],
  ['H', 'helperValues', true],
  ['N', undefined, false],
];

// -- Builder harness (phase80cPartOfWork.test.ts :226-248) -------------------------------

function renderBuilder(templateId: string) {
  return render(
    React.createElement(
      MemoryRouter,
      { initialEntries: [`/recorder-templates/${templateId}`] },
      React.createElement(
        Routes,
        null,
        React.createElement(Route, {
          path: '/recorder-templates/:templateId',
          element: React.createElement(RecorderTemplateBuilderPage),
        }),
      ),
    ),
  );
}

const storedSections = (id: string): RecordSection[] => store().get(`recorderTemplates/${id}`)!.data.sections;

const EDITED_LABEL = 'No part (edited in 80K1)';

/**
 * Creates the template, opens it in the Builder, changes column N's label through
 * the Builder's own "Display label" input (the column is expanded first with its
 * "Expand column CAL_N" card), clicks Save and waits for the stored label.
 * Returns the id and the stored sections from before the Save.
 */
async function saveLabelChangeThroughBuilder(): Promise<{ id: string; before: RecordSection[] }> {
  const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITH_PARTS));
  const before = structuredClone(storedSections(id));
  renderBuilder(id);
  await screen.findByLabelText('Sections tab');
  fireEvent.click(await screen.findByRole('button', { name: 'Expand column CAL_N' }));
  const labelInput = (await screen.findByDisplayValue('No part')) as HTMLInputElement;
  expect(labelInput.placeholder).toBe('e.g. Indicated value');
  fireEvent.change(labelInput, { target: { value: EDITED_LABEL } });
  fireEvent.click(screen.getByText('Save'));
  await waitFor(() => expect(storedSections(id)[0].columns[3].label).toBe(EDITED_LABEL));
  return { id, before };
}

// -- Gate --------------------------------------------------------------------------------

describe('80K1 gate (V130) - saving a template keeps the stored partOfWork', () => {
  it('g1: a Builder Save of a label change keeps every stored partOfWork and every other column field', async () => {
    const { id, before } = await saveLabelChangeThroughBuilder();
    const after = storedSections(id);
    expect(partsOf(after)).toEqual(EXPECTED_PARTS);
    const expected = structuredClone(before);
    expected[0].columns[3].label = EDITED_LABEL;
    expect(after[0].columns).toStrictEqual(expected[0].columns);
  });

  it('g2: publishing after that Save freezes the same partOfWork values into the v1 snapshot', async () => {
    const { id } = await saveLabelChangeThroughBuilder();
    const { version } = await recorderTemplateService.publishTemplate(id, 'admin1');
    expect(version).toBe(1);
    const v1 = await recorderTemplateService.getVersion(id, 1);
    expect(partsOf(v1!.snapshot.sections)).toEqual(EXPECTED_PARTS);
  });
});

// -- Reset version (V129, V136) ----------------------------------------------------------

describe('80K1 (V129, V136) - Reset version and approved Template Verifications', () => {
  const REFUSED_TOAST = 'Cannot reset — this template has 1 approved Template Verification(s). Publish a new version instead.';

  /** phase79dCorrections.test.tsx :378-383, with this file's template. */
  async function publishedTwice(): Promise<string> {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITH_PARTS));
    await recorderTemplateService.publishTemplate(id, 'admin1');
    await recorderTemplateService.publishTemplate(id, 'admin1'); // v2
    return id;
  }

  const storedVersion = (id: string) => store().get(`recorderTemplates/${id}`)!.data.version;

  const records = (...statuses: TemplateVerification['status'][]) =>
    statuses.map((status, i) => ({ id: `tv${i}`, status }) as unknown as TemplateVerification);

  /** Opens the Builder, empties the app-wide toast list, clicks Reset Version. */
  async function clickResetInBuilder(id: string) {
    const toast = renderHook(() => useToast());
    renderBuilder(id);
    await screen.findByLabelText('Sections tab');
    toast.result.current.toasts.forEach((t) => toast.result.current.removeToast(t.id));
    fireEvent.click(screen.getByRole('button', { name: 'Reset Version' }));
    return toast;
  }

  it('r1: the 4th argument resolving 1 - TemplateVersionResetValidatedError (signedCount 1, the V129 message); nothing changes', async () => {
    const id = await publishedTwice();
    const before = storeCopy();
    const error = await recorderTemplateService
      .resetTemplateVersion(id, 'admin1', vi.fn().mockResolvedValue(0), vi.fn().mockResolvedValue(1))
      .catch((e: Error) => e);
    expect(error).toBeInstanceOf(TemplateVersionResetValidatedError);
    expect((error as TemplateVersionResetValidatedError).signedCount).toBe(1);
    expect((error as Error).message).toBe(
      "Cannot reset this template's version — the template has 1 approved Template Verification(s). " +
        'Publish a new version instead (V129).',
    );
    expect(storeCopy()).toEqual(before);
    expect((await recorderTemplateService.getTemplateById(id))!.version).toBe(2);
    expect(await recorderTemplateService.getVersion(id, 1)).not.toBeNull();
    expect(await recorderTemplateService.getVersion(id, 2)).not.toBeNull();
  });

  it('r2: the 4th argument resolving 0 - the reset happens', async () => {
    const id = await publishedTwice();
    await recorderTemplateService.resetTemplateVersion(id, 'admin1', vi.fn().mockResolvedValue(0), vi.fn().mockResolvedValue(0));
    expect((await recorderTemplateService.getTemplateById(id))!.version).toBe(0);
    expect(await recorderTemplateService.getVersion(id, 1)).toBeNull();
    expect(await recorderTemplateService.getVersion(id, 2)).toBeNull();
  });

  it('r3: Builder, one APPROVED verification - the refused toast; the version stays 2', async () => {
    const id = await publishedTwice();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const list = vi.spyOn(templateVerificationService, 'listForTemplate').mockResolvedValue(records('approved'));
    const toast = await clickResetInBuilder(id);
    await waitFor(() => expect(toast.result.current.toasts.map((t) => t.message)).toEqual([REFUSED_TOAST]));
    expect(list).toHaveBeenCalledWith(id);
    expect(storedVersion(id)).toBe(2);
  });

  it('r4: Builder, only draft and prepared verifications - the reset happens', async () => {
    const id = await publishedTwice();
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.spyOn(templateVerificationService, 'listForTemplate').mockResolvedValue(records('draft', 'prepared'));
    const toast = await clickResetInBuilder(id);
    await waitFor(() => expect(toast.result.current.toasts.map((t) => t.message)).toEqual(['Version reset to 0.']));
    expect(storedVersion(id)).toBe(0);
  });

  it('r5: the confirm text names an approved Template Verification, not the old record', async () => {
    const id = await publishedTwice();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await clickResetInBuilder(id);
    expect(confirm).toHaveBeenCalledTimes(1);
    const text = confirm.mock.calls[0][0] as string;
    expect(text).toContain('approved Template Verification');
    expect(text).not.toContain('Template Validation Record');
    expect(storedVersion(id)).toBe(2);
  });
});

// -- The old feature is gone (V126, V130) ------------------------------------------------

describe('80K1 (V126, V130) - the old feature is gone', () => {
  it('x1: the Builder of a template with parts of work has no "Part of work" select', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITH_PARTS));
    renderBuilder(id);
    await screen.findByLabelText('Sections tab');
    // The first column's full editor is open (the 80C select used to be in it); open column N's too.
    await screen.findByDisplayValue('Nominal');
    fireEvent.click(await screen.findByRole('button', { name: 'Expand column CAL_N' }));
    await screen.findByDisplayValue('No part');
    expect(screen.queryByLabelText('Part of work')).toBeNull();
    expect(screen.queryByText('ส่วนของงาน / Part of work')).toBeNull();
  });
});
