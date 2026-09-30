/** @vitest-environment jsdom */
/**
 * renameIdControl.test.tsx
 *
 * Phase 39A Task 3 — the ADR-020 D1 safety property, at the UI level.
 *
 * Phase 39 made every ID box in the recorder-template builder read-only once
 * it holds a value, because a formula variable name is built from those IDs
 * and free typing rewrote them on every keystroke with nothing following the
 * change. That property shipped with no UI test at all: deleting the locked
 * branch of `renderIdInput` and returning to free typing would have broken
 * nothing in the suite. This file is that missing test.
 *
 * It covers the CONTROL, not the engine — applying a rename is covered by
 * `src/services/__tests__/templateIdRename.test.ts`, and the dialog's Confirm
 * is deliberately not driven here.
 *
 * Two of the assertions are deliberately state-level rather than DOM-level.
 * `Focus section READ` is the navigator's label for the section, rendered
 * from `section.id`; asserting it still says READ after a change event proves
 * the DRAFT did not move, which is the property that matters. Asserting only
 * that the input's own `value` snapped back would also pass if React merely
 * restored a controlled input, which is a weaker thing to know.
 *
 * The mock setup mirrors `builderTabInventory.test.tsx` exactly — same fake
 * Firestore, same admin AuthContext, same permissive usePermission — rather
 * than inventing a second harness for the same page.
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import type { RecorderTemplate } from '../../types';

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'admin1', role: 'admin' } }),
}));

vi.mock('../../hooks/usePermission', () => ({
  usePermission: () => ({ hasPermission: true, loading: false }),
}));

import * as firebaseMock from '../../services/firebase';
import { recorderTemplateService } from '../../services/recorderTemplateService';
import { RecorderTemplateBuilderPage } from '../RecorderTemplateBuilderPage';

beforeEach(() => {
  (firebaseMock as any).store.clear();
  window.sessionStorage.clear();
});
afterEach(cleanup);

async function seedTemplate(): Promise<string> {
  return recorderTemplateService.createTemplate({
    name: 'UTM Calibration',
    equipmentTypeId: 'eqtype1',
    roundCount: 1,
    defaultRowCount: 1,
    allowRowAdd: true,
    recordNumberFormat: { parts: ['UTM'], separator: '-', includeYear: false, yearDigits: 2, numberPadding: 3, resetPolicy: 'never' },
    sections: [
      {
        id: 'READ', label: 'Measurements', order: 0,
        columns: [
          { id: 'R1', label: 'Reading 1', order: 0, type: 'number' },
          { id: 'ERR', label: 'Error', order: 1, type: 'formula', expression: 'READ_R1' },
        ],
      },
    ],
    summaryFields: [{ id: 'MAXDEV', label: 'Max Deviation', type: 'number', expression: 'col_max(READ_ERR)' }],
    customFunctions: [],
    createdBy: 'admin1',
    updatedBy: 'admin1',
  } as Omit<RecorderTemplate, 'id' | 'createdAt' | 'updatedAt' | 'status' | 'version'>);
}

async function openBuilder(): Promise<void> {
  const id = await seedTemplate();
  render(
    <MemoryRouter initialEntries={[`/recorder-templates/${id}`]}>
      <Routes>
        <Route path="/recorder-templates/:templateId" element={<RecorderTemplateBuilderPage />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByLabelText('Sections tab');
}

/** The one section's ID box. Its Rename button is its DOM sibling. */
function sectionIdBox(): HTMLInputElement {
  return screen.getByPlaceholderText('e.g. CAL') as HTMLInputElement;
}

function renameButtonBeside(box: HTMLElement): HTMLElement {
  return within(box.parentElement!).getByText('Rename');
}

describe('ADR-020 D1 — an ID that has a value cannot be typed over', () => {
  it('the existing section ID box is read-only', async () => {
    await openBuilder();
    const box = sectionIdBox();
    expect(box.value).toBe('READ');
    expect(box.readOnly).toBe(true);
  });

  // Deliberately separate from the assertion above, so that neither stands in
  // for the other: `readOnly` is the attribute, this is the consequence. If
  // the lock were removed, both would fail on their own.
  it('a change event on the existing section ID box does not move the draft', async () => {
    await openBuilder();
    fireEvent.change(sectionIdBox(), { target: { value: 'NEW' } });

    // State-level: the navigator labels the section from `section.id`, so this
    // reads the draft rather than the input React just re-rendered.
    expect(screen.getByLabelText('Focus section READ')).toBeTruthy();
    expect(screen.queryByLabelText('Focus section NEW')).toBeNull();
    expect(sectionIdBox().value).toBe('READ');
  });

  it('renders a Rename button beside the locked ID box', async () => {
    await openBuilder();
    expect(renameButtonBeside(sectionIdBox())).toBeTruthy();
  });

  it('Rename opens the dialog, with a field for the new name', async () => {
    await openBuilder();
    fireEvent.click(renameButtonBeside(sectionIdBox()));

    expect(await screen.findByText('Rename section ID')).toBeTruthy();
    expect(screen.getByPlaceholderText('e.g. RES')).toBeTruthy();
  });

  it('Cancel closes the dialog and leaves the section ID exactly as it was', async () => {
    await openBuilder();
    fireEvent.click(renameButtonBeside(sectionIdBox()));
    await screen.findByText('Rename section ID');

    fireEvent.change(screen.getByPlaceholderText('e.g. RES'), { target: { value: 'RES' } });
    fireEvent.click(screen.getByText('Cancel'));

    expect(screen.queryByPlaceholderText('e.g. RES')).toBeNull();
    expect(sectionIdBox().value).toBe('READ');
    expect(screen.getByLabelText('Focus section READ')).toBeTruthy();
  });

  // The other half of D1: the lock must not stop an author naming something
  // that nothing can refer to yet, which is the case the read-only rule would
  // break if it were applied on the first keystroke.
  it('a newly added section still has a free-text ID box, and stays typable', async () => {
    await openBuilder();
    fireEvent.click(screen.getByText('+ Add section'));

    const fresh = (screen.getAllByPlaceholderText('e.g. CAL') as HTMLInputElement[])
      .find((b) => b.value === '');
    expect(fresh).toBeTruthy();
    expect(fresh!.readOnly).toBe(false);

    fireEvent.change(fresh!, { target: { value: 'NEW' } });

    const typed = (screen.getAllByPlaceholderText('e.g. CAL') as HTMLInputElement[])
      .find((b) => b.value === 'NEW');
    expect(typed).toBeTruthy();
    // Still free text after the first keystroke, so the author can finish the
    // word — locking on each keystroke is exactly the bug ADR-020 D1 removes.
    expect(typed!.readOnly).toBe(false);
  });
});
