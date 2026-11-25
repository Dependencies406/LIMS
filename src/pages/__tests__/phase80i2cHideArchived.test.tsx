/** @vitest-environment jsdom */
/**
 * phase80i2cHideArchived.test.tsx
 *
 * Phase 80I2C (ruling V86, Q57 A): the Template Verification list hides templates
 * whose status is 'archived' by default; the tick box "Show archived templates (n)"
 * shows them. Only template.status === 'archived' hides a row: a 'draft' or 'active'
 * template, and a row whose records could not be read, is always listed.
 */

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// -- Mocks (copied from phase80i2bListAndMenu.test.tsx) -----------------------------------------

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

const TPL = vi.hoisted(() => ({ getAllTemplates: vi.fn(), getAllVersions: vi.fn() }));
vi.mock('../../services/recorderTemplateService', () => ({ recorderTemplateService: TPL }));
const SVC = vi.hoisted(() => ({ listForTemplate: vi.fn() }));
vi.mock('../../services/templateVerificationService', () => ({ templateVerificationService: SVC }));

import { TemplateVerificationListPage } from '../TemplateVerificationListPage';
import type { RecorderTemplate } from '../../types';
import type { TemplateVerification } from '../../types/templateVerification';

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await new Promise((r) => setTimeout(r, 10));
});

// -- Helpers (copied from phase80i2bListAndMenu.test.tsx) ---------------------------------------

function template(id: string, name: string, version: number, status: RecorderTemplate['status'] = 'active'): RecorderTemplate {
  return { id, name, version, status } as RecorderTemplate;
}

function record(templateId: string, version: number, correctionNo: number, status: TemplateVerification['status']): TemplateVerification {
  return {
    id: correctionNo === 1 ? `${templateId}_v${version}` : `${templateId}_v${version}_c${correctionNo}`,
    templateId,
    version,
    correctionNo,
    status,
  } as TemplateVerification;
}

function renderList(): void {
  render(
    <MemoryRouter initialEntries={['/template-verification']}>
      <Routes>
        <Route path="/template-verification" element={<TemplateVerificationListPage />} />
      </Routes>
    </MemoryRouter>,
  );
}

const BOX = 'Show archived templates';
const ALL_ARCHIVED = 'Every listed template is archived. Tick Show archived templates to see them.';
const NONE = 'No Recorder Template has a published version yet.';

/** The first two cells (name, template status) of every shown row. */
function shown(): string[][] {
  return screen.queryAllByTestId('verification-row').map((row) =>
    Array.from(row.querySelectorAll('td'))
      .slice(0, 2)
      .map((cell) => cell.textContent ?? ''),
  );
}

async function loaded(): Promise<void> {
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
}

function setUp(templates: RecorderTemplate[]): void {
  for (const fn of [...Object.values(TPL), ...Object.values(SVC)]) fn.mockReset();
  TPL.getAllTemplates.mockResolvedValue(templates);
  TPL.getAllVersions.mockResolvedValue([{ version: 1 }]);
  SVC.listForTemplate.mockImplementation(async (id: string) => {
    if (id === 't-refused') throw new Error('Missing or insufficient permissions.');
    return [record(id, 1, 1, 'prepared')];
  });
}

// -- Tests ------------------------------------------------------------------------------------------

describe('80I2C - hide archived templates on the Template Verification list', () => {
  beforeEach(() => {
    setUp([
      template('t-active', 'A active', 1),
      template('t-arch1', 'B archived one', 1, 'archived'),
      template('t-draft', 'C draft status', 2, 'draft'),
      template('t-arch2', 'D archived two', 1, 'archived'),
      template('t-refused', 'E refused read', 1),
    ]);
  });

  it('a: by default archived rows are not shown; active, draft-status and unreadable-record rows are', async () => {
    renderList();
    await loaded();
    expect(shown()).toEqual([
      ['A active', 'active'],
      ['C draft status', 'draft'],
      ['E refused read', 'active'],
    ]);
    expect(screen.queryByText('B archived one')).toBeNull();
    expect(screen.queryByText('D archived two')).toBeNull();
    // the unreadable row keeps its reason
    expect(screen.getByText('E refused read').closest('tr')?.textContent).toContain('Its verification records could not be read');
  });

  it('b: the box reads "(2)"; ticking shows the archived rows in name order; unticking hides them; no service call', async () => {
    renderList();
    await loaded();
    const box = screen.getByLabelText(`${BOX} (2)`) as HTMLInputElement;
    expect(box.type).toBe('checkbox');
    expect(box.checked).toBe(false);

    const calls = [TPL.getAllTemplates.mock.calls.length, TPL.getAllVersions.mock.calls.length, SVC.listForTemplate.mock.calls.length];

    fireEvent.click(box);
    expect(box.checked).toBe(true);
    expect(shown()).toEqual([
      ['A active', 'active'],
      ['B archived one', 'archived'],
      ['C draft status', 'draft'],
      ['D archived two', 'archived'],
      ['E refused read', 'active'],
    ]);
    // the label's count is of archived rows, not of the rows shown
    expect(screen.getByLabelText(`${BOX} (2)`)).toBeTruthy();

    fireEvent.click(box);
    expect(box.checked).toBe(false);
    expect(shown().map((r) => r[0])).toEqual(['A active', 'C draft status', 'E refused read']);

    expect([TPL.getAllTemplates.mock.calls.length, TPL.getAllVersions.mock.calls.length, SVC.listForTemplate.mock.calls.length]).toEqual(calls);
  });

  it('c: no archived template: no box, every row shown', async () => {
    setUp([template('t-active', 'A active', 1), template('t-draft', 'C draft status', 2, 'draft')]);
    renderList();
    await loaded();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByText(new RegExp(BOX))).toBeNull();
    expect(shown().map((r) => r[0])).toEqual(['A active', 'C draft status']);
    expect(screen.queryByText(ALL_ARCHIVED)).toBeNull();
  });

  it('d: only archived templates: the sentence and the box; ticking shows them', async () => {
    setUp([template('t-arch1', 'B archived one', 1, 'archived'), template('t-arch2', 'D archived two', 1, 'archived')]);
    renderList();
    await loaded();
    expect(screen.getByText(ALL_ARCHIVED)).toBeTruthy();
    expect(screen.queryByText(NONE)).toBeNull();
    expect(screen.queryAllByTestId('verification-row')).toHaveLength(0);
    const box = screen.getByLabelText(`${BOX} (2)`) as HTMLInputElement;

    fireEvent.click(box);
    expect(shown()).toEqual([
      ['B archived one', 'archived'],
      ['D archived two', 'archived'],
    ]);
    expect(screen.queryByText(ALL_ARCHIVED)).toBeNull();
  });

  it('e: no published template at all: the "none" sentence, no box', async () => {
    setUp([template('t0', 'Draft only', 0, 'draft')]);
    renderList();
    expect(await screen.findByText(NONE)).toBeTruthy();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByText(ALL_ARCHIVED)).toBeNull();
  });
});
