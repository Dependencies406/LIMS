/** @vitest-environment jsdom */
/**
 * phase88c2ExtensometerLayout.test.tsx
 *
 * Phase 88C2: the Extensometer range panel shows its gauge-length inputs as a
 * Set 1-3 table and hides the per-range Resolution / Unit boxes, through two
 * optional template fields (`directionInputTable`, `hideDirectionUucBoxes`)
 * set only in the Extensometer fixture. Absent = exactly as before.
 *
 *   Part A (Task 1, the gate, written and run on unchanged code first): every
 *     shipped fixture's DirectionPanel, drafting and read-only, has the
 *     Resolution and Unit boxes, every direction input with its label, and no
 *     <table>. The Extensometer entry uses the fixture WITHOUT the two new
 *     fields, so it pins "absent = today" for that template too.
 *   Part B (Task 4): the Extensometer fixture with the fields — the table, no
 *     Resolution / Unit, the same box behaviour; Test Data; validation.
 *
 * Same stand-ins as phase63aReportUnitBox: the fake Firestore, RecordingGrid
 * (TREB needs a real browser), auth, permissions and the PDF button.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import type { RecordDirectionData, RecorderTemplate } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

const CURRENT_USER = { uid: 'tech1', displayName: 'Tech One', email: 'tech@lab.test' };
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: CURRENT_USER, isAdmin: false }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

vi.mock('../../components/TemplateBasedRecordPdfGenerator', () => ({
  TemplateBasedRecordPdfGenerator: () => null,
}));

vi.mock('../../modules/recorder/components/RecordingGrid', async () => {
  const ReactModule = await import('react');
  const RecordingGrid = ReactModule.forwardRef(function RecordingGridStandIn(props: any, ref) {
    ReactModule.useImperativeHandle(ref, () => ({
      updateComputedValues: () => {},
      updateSummaryValues: () => {},
      addRow: () => {},
      deleteSelectedRow: () => {},
      scrollToSection: () => {},
      updateHeaders: () => {},
    }));
    return ReactModule.createElement('div', { 'data-testid': 'recording-grid', 'data-readonly': String(!!props.isReadOnly) });
  });
  return { RecordingGrid };
});

import * as firebaseMock from '../../services/firebase';
import { DirectionPanel, type DirectionPatch } from '../../modules/recorder/components/DirectionPanel';
import { TestDataRecordPreview } from '../../modules/recorder/components/TestDataRecordPreview';
import { FORCE_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Template';
import { FORCE_REV3_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_TEMPLATE } from '../../services/__tests__/fixtures/crossheadE2309Template';
import { CROSSHEAD_REV2_TEMPLATE } from '../../services/__tests__/fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_TEMPLATE } from '../../services/__tests__/fixtures/crossheadE2658Template';
import { EXTENSOMETER_TEMPLATE } from '../../services/__tests__/fixtures/extensometerIso9513Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
});
afterEach(cleanup);

/** The template as it was before Phase 88C2: the two layout fields removed (a no-op on a template without them). */
function withoutLayoutFields(template: RecorderTemplate): RecorderTemplate {
  const copy: Record<string, unknown> = { ...template };
  delete copy.directionInputTable;
  delete copy.hideDirectionUucBoxes;
  return copy as unknown as RecorderTemplate;
}

const PART_A_FIXTURES: { name: string; template: RecorderTemplate }[] = [
  { name: 'Force ISO 7500', template: FORCE_TEMPLATE },
  { name: 'Force ISO 7500 Rev.3', template: FORCE_REV3_TEMPLATE },
  { name: 'Crosshead Displacement', template: CROSSHEAD_TEMPLATE },
  { name: 'Crosshead Displacement Rev.2', template: CROSSHEAD_REV2_TEMPLATE },
  { name: 'Crosshead Speed', template: CROSSHEAD_SPEED_TEMPLATE },
  { name: 'Extensometer (without the 88C2 fields)', template: withoutLayoutFields(EXTENSOMETER_TEMPLATE) },
];

/** A value for every direction input, so read-only shows frozen text in each box. */
function sampleInputs(template: RecorderTemplate): Record<string, string> {
  return Object.fromEntries((template.directionInputs ?? []).map((input, i) => [input.id, String(i + 1)]));
}

function renderPanel(
  template: RecorderTemplate,
  mode: 'draft' | 'readOnly',
  onPatch: (directionId: string, patch: DirectionPatch, persist: boolean) => void = vi.fn(),
  data?: RecordDirectionData,
) {
  const direction = template.directions![0];
  const panelData: RecordDirectionData =
    data ??
    (mode === 'readOnly'
      ? { rows: [], uucResolution: '0.001', uucUnit: 'mm', inputs: sampleInputs(template) }
      : { rows: [] });
  const result = render(
    <DirectionPanel
      direction={direction}
      template={template}
      data={panelData}
      recordId="rec1"
      recordStatus={mode === 'readOnly' ? 'committed' : 'draft'}
      isReadOnly={mode === 'readOnly'}
      environment={[]}
      jobResolution="0.01"
      jobUnit="mm"
      directionIdsKey={(template.directions ?? []).map((d) => d.id).join(',')}
      tickedRecordInputs=""
      recordCheckboxIdList={[]}
      recordInputs={undefined}
      standardsById={{}}
      standardOptions={[]}
      standardSnapshotLabels={{}}
      standardIdentityById={{}}
      traceNames={{}}
      conversionEnabledColumns={new Set()}
      columnUnits={undefined}
      conversionRules={[]}
      resetKey={0}
      onPatch={onPatch}
    />,
  );
  return { panel: screen.getByTestId(`direction-panel-${direction.id}`), direction, rerender: result.rerender };
}

// ── Part A — today's panels (the gate) ─────────────────────────────────────

describe('Part A: every shipped fixture, drafting', () => {
  for (const { name, template } of PART_A_FIXTURES) {
    it(`${name}: Resolution and Unit boxes, every direction input with its label, no table`, () => {
      const { panel, direction } = renderPanel(template, 'draft');
      const label = direction.label || direction.id;
      expect(within(panel).getByText('Resolution', { selector: 'label' })).toBeTruthy();
      expect(within(panel).getByText('Unit', { selector: 'label' })).toBeTruthy();
      const resolution = within(panel).getByLabelText(`${label} resolution`) as HTMLInputElement;
      const unit = within(panel).getByLabelText(`${label} unit`) as HTMLInputElement;
      expect(resolution.placeholder).toBe('Job: 0.01');
      expect(unit.placeholder).toBe('Job: mm');
      for (const input of template.directionInputs ?? []) {
        const inputLabel = input.label?.trim() || input.id;
        expect(within(panel).getByText(inputLabel, { selector: 'label' })).toBeTruthy();
        expect(within(panel).getByLabelText(`${label} ${inputLabel}`).tagName).toBe('INPUT');
      }
      expect(panel.querySelector('table')).toBeNull();
    });
  }
});

describe('Part A: every shipped fixture, read-only', () => {
  for (const { name, template } of PART_A_FIXTURES) {
    it(`${name}: Resolution and Unit text, every direction input's label and frozen value, no table`, () => {
      const { panel, direction } = renderPanel(template, 'readOnly');
      expect(within(panel).getByText('Resolution', { selector: 'label' })).toBeTruthy();
      expect(within(panel).getByText('Unit', { selector: 'label' })).toBeTruthy();
      expect(within(panel).getByTestId(`frozen-resolution-${direction.id}`).textContent).toBe('0.001');
      expect(within(panel).getByTestId(`frozen-unit-${direction.id}`).textContent).toBe('mm');
      const values = sampleInputs(template);
      for (const input of template.directionInputs ?? []) {
        const inputLabel = input.label?.trim() || input.id;
        expect(within(panel).getByText(inputLabel, { selector: 'label' })).toBeTruthy();
        expect(within(panel).getByTestId(`frozen-input-${direction.id}-${input.id}`).textContent).toBe(values[input.id]);
      }
      expect(panel.querySelectorAll('input').length).toBe(0);
      expect(panel.querySelector('table')).toBeNull();
    });
  }
});

// ── Part B — the Extensometer fixture with the 88C2 fields ─────────────────

const TABLE = EXTENSOMETER_TEMPLATE.directionInputTable!;
const TABLE_IDS = TABLE.rows.flatMap((row) => row.inputIds);
const inputById = new Map((EXTENSOMETER_TEMPLATE.directionInputs ?? []).map((input) => [input.id, input]));
const ariaFor = (id: string) => `Range 1 ${inputById.get(id)!.label}`;

describe('Part B: the fixture carries the two fields as ruled', () => {
  it('hideDirectionUucBoxes true; the table is Set 1-3 x Nominal Le, Reading 1-3', () => {
    expect(EXTENSOMETER_TEMPLATE.hideDirectionUucBoxes).toBe(true);
    expect(TABLE.columns).toEqual(['Nominal Le (mm, 0 = not used)', 'Reading 1 (mm)', 'Reading 2 (mm)', 'Reading 3 (mm)']);
    expect(TABLE.rows).toEqual([
      { label: 'Set 1', inputIds: ['LE1', 'G1A', 'G1B', 'G1C'] },
      { label: 'Set 2', inputIds: ['LE2', 'G2A', 'G2B', 'G2C'] },
      { label: 'Set 3', inputIds: ['LE3', 'G3A', 'G3B', 'G3C'] },
    ]);
  });
});

describe('Part B: Extensometer range panel, drafting', () => {
  it('no Resolution / Unit box and no "Job:" placeholder', () => {
    const { panel } = renderPanel(EXTENSOMETER_TEMPLATE, 'draft');
    expect(within(panel).queryByText('Resolution', { selector: 'label' })).toBeNull();
    expect(within(panel).queryByText('Unit', { selector: 'label' })).toBeNull();
    expect(within(panel).queryByLabelText('Range 1 resolution')).toBeNull();
    expect(within(panel).queryByLabelText('Range 1 unit')).toBeNull();
    expect(panel.querySelector('[placeholder^="Job:"]')).toBeNull();
    expect(panel.textContent).not.toContain('Job:');
  });

  it('LEU and RU, with their labels, on one row above the table; nothing else in that row', () => {
    const { panel } = renderPanel(EXTENSOMETER_TEMPLATE, 'draft');
    const loose = within(panel).getByTestId('direction-inputs-R1');
    const table = within(panel).getByTestId('direction-input-table-R1');
    expect([...loose.querySelectorAll('input')].map((el) => el.getAttribute('aria-label'))).toEqual([
      ariaFor('LEU'),
      ariaFor('RU'),
    ]);
    expect(within(loose).getByText('Le used (mm)', { selector: 'label' })).toBeTruthy();
    expect(within(loose).getByText(inputById.get('RU')!.label, { selector: 'label' })).toBeTruthy();
    expect(loose.className).toContain('flex-wrap');
    expect(loose.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The table scrolls sideways inside its wrapper on a narrow screen.
    expect(within(panel).getByTestId('direction-input-table-wrap-R1').className).toContain('overflow-x-auto');
  });

  it('the table: an empty corner + the 4 headings, rows Set 1-3, 12 boxes with the existing aria-labels, no visible box label', () => {
    const { panel } = renderPanel(EXTENSOMETER_TEMPLATE, 'draft');
    const table = within(panel).getByTestId('direction-input-table-R1');
    expect([...table.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['', ...TABLE.columns]);
    const bodyRows = [...table.querySelectorAll('tbody tr')];
    expect(bodyRows.map((tr) => tr.querySelector('th')!.textContent)).toEqual(['Set 1', 'Set 2', 'Set 3']);
    bodyRows.forEach((tr, i) => {
      const boxes = [...tr.querySelectorAll('td input')] as HTMLInputElement[];
      expect(boxes.map((el) => el.getAttribute('aria-label'))).toEqual(TABLE.rows[i].inputIds.map(ariaFor));
      expect(boxes.map((el) => el.title)).toEqual(TABLE.rows[i].inputIds.map((id) => inputById.get(id)!.label));
      boxes.forEach((el) => expect(el.getAttribute('inputmode')).toBe('decimal'));
    });
    expect(table.querySelectorAll('input')).toHaveLength(12);
    expect(table.querySelectorAll('label')).toHaveLength(0);
    // Every direction input is on the panel exactly once.
    expect(panel.querySelectorAll('input')).toHaveLength(14);
  });

  it('typing in a table box is local; blur saves — the same patches as the box before 88C2', () => {
    const tableCalls = vi.fn();
    const { panel } = renderPanel(EXTENSOMETER_TEMPLATE, 'draft', tableCalls, { rows: [], inputs: { LEU: '25' } });
    fireEvent.change(within(panel).getByLabelText(ariaFor('G2B')), { target: { value: '25.207' } });
    fireEvent.blur(within(panel).getByLabelText(ariaFor('G2B')));
    cleanup();

    const beforeCalls = vi.fn();
    const before = renderPanel(withoutLayoutFields(EXTENSOMETER_TEMPLATE), 'draft', beforeCalls, { rows: [], inputs: { LEU: '25' } });
    fireEvent.change(within(before.panel).getByLabelText(ariaFor('G2B')), { target: { value: '25.207' } });
    fireEvent.blur(within(before.panel).getByLabelText(ariaFor('G2B')));

    expect(tableCalls).toHaveBeenCalledWith('R1', { inputs: { LEU: '25', G2B: '25.207' } }, false);
    expect(tableCalls).toHaveBeenCalledWith('R1', {}, true);
    expect(tableCalls.mock.calls).toEqual(beforeCalls.mock.calls);
  });

  it('a non-number in a table box shows the same mark', () => {
    const { panel } = renderPanel(EXTENSOMETER_TEMPLATE, 'draft', vi.fn(), { rows: [], inputs: { G1A: 'abc' } });
    const box = within(panel).getByLabelText(ariaFor('G1A'));
    expect(box.getAttribute('aria-invalid')).toBe('true');
    expect(box.className).toContain('border-red-500');
    const cell = box.closest('td')!;
    expect(within(cell).getByText('not a number')).toBeTruthy();
    expect(within(panel).getAllByText('not a number')).toHaveLength(1);
  });
});

describe('Part B: Extensometer range panel, read-only', () => {
  it('the same table with the frozen values; no Resolution / Unit text', () => {
    const { panel, direction } = renderPanel(EXTENSOMETER_TEMPLATE, 'readOnly');
    const values = sampleInputs(EXTENSOMETER_TEMPLATE);
    const table = within(panel).getByTestId('direction-input-table-R1');
    expect([...table.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['', ...TABLE.columns]);
    for (const id of TABLE_IDS) {
      const frozen = within(table).getByTestId(`frozen-input-R1-${id}`);
      expect(frozen.textContent).toBe(values[id]);
      expect(frozen.title).toBe(inputById.get(id)!.label);
    }
    const loose = within(panel).getByTestId('direction-inputs-R1');
    expect(within(loose).getByTestId('frozen-input-R1-LEU').textContent).toBe(values.LEU);
    expect(within(loose).getByTestId('frozen-input-R1-RU').textContent).toBe(values.RU);
    expect(within(panel).queryByTestId(`frozen-resolution-${direction.id}`)).toBeNull();
    expect(within(panel).queryByTestId(`frozen-unit-${direction.id}`)).toBeNull();
    expect(within(panel).queryByText('Resolution', { selector: 'label' })).toBeNull();
    expect(within(panel).queryByText('Unit', { selector: 'label' })).toBeNull();
    expect(panel.querySelectorAll('input')).toHaveLength(0);
  });
});

describe('Part B: Test Data with the Extensometer fixture', () => {
  it('Range 1 ticked → its panel shows the table and no "Job:" placeholder', async () => {
    render(<TestDataRecordPreview template={EXTENSOMETER_TEMPLATE} />);
    await screen.findByTestId('record-inputs-block');
    fireEvent.click(screen.getByLabelText(/^Range 1 calibrated/));
    const panel = await screen.findByTestId('direction-panel-R1');
    const table = within(panel).getByTestId('direction-input-table-R1');
    expect(table.querySelectorAll('td input')).toHaveLength(12);
    expect(panel.querySelector('[placeholder^="Job:"]')).toBeNull();
    expect(panel.textContent).not.toContain('Job:');
    expect(within(panel).queryByLabelText('Range 1 resolution')).toBeNull();
    expect(within(panel).queryByLabelText('Range 1 unit')).toBeNull();
    expect(screen.queryByTestId('direction-panel-R2')).toBeNull();
  });
});
