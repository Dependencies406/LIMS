/** @vitest-environment jsdom */
/**
 * phase80cPartOfWork.test.ts
 *
 * Phase 80C Task 1 (gate): the optional `RecordColumn.partOfWork` field
 * survives save, publish and read-back; a template without it stays without
 * it; and publishing a later version never changes an earlier version's
 * stored snapshot (ADR-005).
 *
 * Phase 80C Task 3: the Builder's "Part of work" select (owner ruling A,
 * 2026-11-12: editable like every other column property; read-only only for a
 * viewer without edit permission).
 *
 * Uses the same fake Firestore as phase49dRecordInputs.test.ts, and the same
 * Builder stand-ins as builderTabInventory.test.tsx. Plain `.ts` (the prompt
 * names this file), so the page is rendered with React.createElement.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecordSection, RecorderTemplate } from '../../types';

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
import { recorderTemplateService } from '../recorderTemplateService';
import { RecorderTemplateBuilderPage } from '../../pages/RecorderTemplateBuilderPage';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
  window.sessionStorage.clear();
  permission.canEdit = true;
});
afterEach(cleanup);

// ── Fixtures ────────────────────────────────────────────────────────────────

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

const SECTIONS_WITHOUT_PARTS: RecordSection[] = [
  {
    id: 'CAL', label: 'Calibration', order: 0,
    columns: [
      { id: 'NOM', label: 'Nominal', order: 0, type: 'number' },
      { id: 'U', label: 'Uncertainty', order: 1, type: 'formula', expression: 'CAL_NOM * 0.01' },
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

// ── (a) save, publish, read back ────────────────────────────────────────────

describe('partOfWork — (a) save, publish and read back with the same values', () => {
  it('round-trips through createTemplate / getTemplateById', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITH_PARTS));
    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.sections).toEqual(SECTIONS_WITH_PARTS);
  });

  it('round-trips through updateTemplate (the Builder Save path)', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITHOUT_PARTS));
    await recorderTemplateService.updateTemplate(id, { sections: SECTIONS_WITH_PARTS });
    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(loaded!.sections).toEqual(SECTIONS_WITH_PARTS);
  });

  it('is frozen into the published version snapshot with the same values', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITH_PARTS));
    const { version } = await recorderTemplateService.publishTemplate(id, 'admin1');
    expect(version).toBe(1);
    const v1 = await recorderTemplateService.getVersion(id, 1);
    expect(v1!.snapshot.sections).toEqual(SECTIONS_WITH_PARTS);
    expect(partsOf(v1!.snapshot.sections)).toEqual([
      ['NOM', 'calibrationResults', true],
      ['U', 'uncertaintyBudget', true],
      ['H', 'helperValues', true],
      ['N', undefined, false],
    ]);
  });
});

// ── (b) absent stays absent ─────────────────────────────────────────────────

describe('partOfWork — (b) a template saved without the field reads back with no field', () => {
  it('no column of the stored document, the read template or the snapshot has the key', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITHOUT_PARTS));

    const raw = store().get(`recorderTemplates/${id}`)!.data;
    expect(JSON.stringify(raw)).not.toContain('partOfWork');

    const loaded = await recorderTemplateService.getTemplateById(id);
    expect(partsOf(loaded!.sections).every(([, , has]) => has === false)).toBe(true);
    expect(loaded!.sections).toEqual(SECTIONS_WITHOUT_PARTS);

    await recorderTemplateService.publishTemplate(id, 'admin1');
    const rawV1 = store().get(`recorderTemplateVersions/${id}_v1`)!.data;
    expect(JSON.stringify(rawV1)).not.toContain('partOfWork');
    const v1 = await recorderTemplateService.getVersion(id, 1);
    expect(partsOf(v1!.snapshot.sections).every(([, , has]) => has === false)).toBe(true);
  });

  it('clearing a part (undefined) removes the key instead of storing it', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITH_PARTS));
    const cleared: RecordSection[] = SECTIONS_WITH_PARTS.map((s) => ({
      ...s,
      columns: s.columns.map((c) => ({ ...c, partOfWork: undefined })),
    }));
    await recorderTemplateService.updateTemplate(id, { sections: cleared });
    const raw = store().get(`recorderTemplates/${id}`)!.data;
    expect(JSON.stringify(raw)).not.toContain('partOfWork');
  });
});

// ── (c) a new version never changes an earlier one ─────────────────────────

describe('partOfWork — (c) publishing a new version does not change the earlier snapshot', () => {
  it('v1 stored document is byte-for-byte the same after a part change is published as v2', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITH_PARTS));
    await recorderTemplateService.publishTemplate(id, 'admin1');

    const v1Key = `recorderTemplateVersions/${id}_v1`;
    const v1Before = store().get(v1Key)!;
    const v1BeforeJson = JSON.stringify(v1Before.data);
    const v1BeforeWrites = v1Before.version;

    const changed: RecordSection[] = SECTIONS_WITH_PARTS.map((s) => ({
      ...s,
      columns: s.columns.map((c) => (c.id === 'NOM' ? { ...c, partOfWork: 'helperValues' as const } : c)),
    }));
    await recorderTemplateService.updateTemplate(id, { sections: changed });
    const { version } = await recorderTemplateService.publishTemplate(id, 'admin1');
    expect(version).toBe(2);

    const v1After = store().get(v1Key)!;
    expect(v1After.version).toBe(v1BeforeWrites);
    expect(JSON.stringify(v1After.data)).toBe(v1BeforeJson);

    const v1 = await recorderTemplateService.getVersion(id, 1);
    const v2 = await recorderTemplateService.getVersion(id, 2);
    expect(v1!.snapshot.sections[0].columns[0].partOfWork).toBe('calibrationResults');
    expect(v2!.snapshot.sections[0].columns[0].partOfWork).toBe('helperValues');
  });
});

// ── Task 3: the Builder control ─────────────────────────────────────────────

/** The prompt's four labels, written out here so a changed constant cannot pass by itself. */
const EXPECTED_OPTIONS = [
  ['', 'ยังไม่แบ่งส่วน / Not split into parts'],
  ['calibrationResults', 'ผลการสอบเทียบ / Calibration results'],
  ['uncertaintyBudget', 'Uncertainty budget'],
  ['helperValues', 'ค่าช่วยคำนวณ / Helper values (not printed in report)'],
];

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

async function partSelect(): Promise<HTMLSelectElement> {
  await screen.findByLabelText('Sections tab');
  return (await screen.findByLabelText('Part of work')) as HTMLSelectElement;
}

const storedFirstColumn = (id: string) => store().get(`recorderTemplates/${id}`)!.data.sections[0].columns[0];

describe('Builder "Part of work" select', () => {
  it('shows the label and four options, default "not split into parts"', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITHOUT_PARTS));
    renderBuilder(id);
    const select = await partSelect();

    expect(screen.getByText('ส่วนของงาน / Part of work')).toBeTruthy();
    expect(Array.from(select.options).map((o) => [o.value, o.textContent])).toEqual(EXPECTED_OPTIONS);
    expect(select.value).toBe('');
    expect(select.disabled).toBe(false);
  });

  it('a value set on a draft survives Save and reopening the template', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITHOUT_PARTS));
    renderBuilder(id);
    fireEvent.change(await partSelect(), { target: { value: 'uncertaintyBudget' } });
    fireEvent.click(screen.getByText('Save'));
    await waitFor(() => expect(storedFirstColumn(id).partOfWork).toBe('uncertaintyBudget'));

    cleanup();
    renderBuilder(id);
    expect((await partSelect()).value).toBe('uncertaintyBudget');
  });

  it('setting it back to "not split" removes the stored key', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITH_PARTS));
    renderBuilder(id);
    fireEvent.change(await partSelect(), { target: { value: '' } });
    fireEvent.click(screen.getByText('Save'));
    await waitFor(() => expect('partOfWork' in storedFirstColumn(id)).toBe(false));
  });

  it('a published template shows its value; read-only for a viewer without edit permission (ruling A)', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITH_PARTS));
    await recorderTemplateService.publishTemplate(id, 'admin1');

    permission.canEdit = false;
    renderBuilder(id);
    const viewerSelect = await partSelect();
    expect(viewerSelect.value).toBe('calibrationResults');
    expect(viewerSelect.disabled).toBe(true);
  });

  it('on a published template an editor changes it, and the earlier version keeps its value (ruling A, O2)', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITH_PARTS));
    await recorderTemplateService.publishTemplate(id, 'admin1');
    const v1Json = JSON.stringify(store().get(`recorderTemplateVersions/${id}_v1`)!.data);

    renderBuilder(id);
    const select = await partSelect();
    expect(select.value).toBe('calibrationResults');
    expect(select.disabled).toBe(false);
    fireEvent.change(select, { target: { value: 'helperValues' } });
    fireEvent.click(screen.getByText('Publish'));
    await waitFor(() => expect(store().has(`recorderTemplateVersions/${id}_v2`)).toBe(true));

    expect(JSON.stringify(store().get(`recorderTemplateVersions/${id}_v1`)!.data)).toBe(v1Json);
    expect((await recorderTemplateService.getVersion(id, 1))!.snapshot.sections[0].columns[0].partOfWork).toBe('calibrationResults');
    expect((await recorderTemplateService.getVersion(id, 2))!.snapshot.sections[0].columns[0].partOfWork).toBe('helperValues');
  });

  it('a template with no value opens with "not split" and Publish is not blocked (O1)', async () => {
    const id = await recorderTemplateService.createTemplate(templateInput(SECTIONS_WITHOUT_PARTS));
    renderBuilder(id);
    expect((await partSelect()).value).toBe('');
    fireEvent.click(screen.getByText('Publish'));
    await waitFor(() => expect(store().has(`recorderTemplateVersions/${id}_v1`)).toBe(true));
    expect(store().get(`recorderTemplates/${id}`)!.data.status).toBe('active');
    expect(JSON.stringify(store().get(`recorderTemplateVersions/${id}_v1`)!.data)).not.toContain('partOfWork');
  });
});
