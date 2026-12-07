/** @vitest-environment jsdom */
/**
 * phase88c4TestDataStartingRows.test.tsx
 *
 * Phase 88C4 (owner ruling G4): the builder's Test Data starts with the same
 * blank rows as a new record — `min(defaultRowCount, 5)` — for the record's
 * rows and for every direction; `draftStartingRows` gives each row its own object.
 *
 * Same stand-ins as phase49jTestDataRecordPreview.test.tsx (copied): the fake
 * Firestore, RecordingGrid (TREB needs a real browser; the stand-in shows the
 * rows it was given in `data-rows`), auth, permissions and the PDF button.
 */

import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import type { RecorderTemplate } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  const fake = createFakeFirestore();
  return {
    ...fake,
    setDoc: vi.fn(fake.setDoc),
    updateDoc: vi.fn(fake.updateDoc),
    addDoc: vi.fn(fake.addDoc),
    deleteDoc: vi.fn(fake.deleteDoc),
    runTransaction: vi.fn(fake.runTransaction),
    writeBatch: vi.fn(() => {
      throw new Error('writeBatch is not available in the fake Firestore');
    }),
    auth: {},
    deleteField: () => ({ __deleteField: true }),
  };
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

// The grid stand-in (phase49j's): the rows it was given show in `data-rows`.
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
    return ReactModule.createElement('div', { 'data-testid': 'recording-grid', 'data-rows': JSON.stringify(props.rows) });
  });
  return { RecordingGrid };
});

import * as firebaseMock from '../../services/firebase';
import { TestDataRecordPreview } from '../../modules/recorder/components/TestDataRecordPreview';
import { DRAFT_STARTING_ROW_CAP, draftStartingRows } from '../../services/draftStartingRows';
import { FORCE_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Template';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

beforeEach(() => {
  store().clear();
  window.localStorage.clear();
  vi.clearAllMocks();
});
afterEach(cleanup);

const gridRows = (scope: HTMLElement | Document = document) =>
  JSON.parse(within(scope as HTMLElement).getByTestId('recording-grid').getAttribute('data-rows') || 'null');
const tick = (label: string) => fireEvent.click(screen.getByLabelText(new RegExp(`^${label}`)));

/** The Force template without directions: Test Data shows the record page's single grid. */
const withoutDirections = (defaultRowCount: number): RecorderTemplate => ({ ...FORCE_TEMPLATE, directions: [], defaultRowCount });

describe('Phase 88C4 (G4): Test Data starts with min(defaultRowCount, 5) blank rows', () => {
  it.each([
    [3, 3],
    [8, 5],
    [1, 1],
  ])('no directions, defaultRowCount %i: the grid starts with %i blank rows', async (defaultRowCount, expected) => {
    render(<TestDataRecordPreview template={withoutDirections(defaultRowCount)} />);
    await screen.findByTestId('record-inputs-block');
    expect(gridRows()).toEqual(Array.from({ length: expected }, () => ({})));
  });

  it.each([
    [3, 3],
    [10, 5],
  ])('with directions, defaultRowCount %i: every direction starts with %i blank rows', async (defaultRowCount, expected) => {
    render(<TestDataRecordPreview template={{ ...FORCE_TEMPLATE, defaultRowCount }} />);
    await screen.findByTestId('record-inputs-block');
    tick('Tension performed');
    tick('Compression performed');
    const tension = await screen.findByTestId('direction-panel-T');
    const compression = await screen.findByTestId('direction-panel-C');
    const blank = Array.from({ length: expected }, () => ({}));
    expect(gridRows(tension)).toEqual(blank);
    expect(gridRows(compression)).toEqual(blank);
  });
});

describe('Phase 88C4: draftStartingRows', () => {
  it('returns min(defaultRowCount, 5) rows, each a distinct new object', () => {
    expect(DRAFT_STARTING_ROW_CAP).toBe(5);
    const rows = draftStartingRows(4);
    expect(rows).toEqual([{}, {}, {}, {}]);
    expect(new Set(rows).size).toBe(4);
    rows[0].x = 1;
    expect(rows[1]).toEqual({});
    expect(draftStartingRows(7)).toHaveLength(5);
    expect(draftStartingRows(1)).toHaveLength(1);
    expect(draftStartingRows(4)[0]).not.toBe(draftStartingRows(4)[0]);
  });
});
