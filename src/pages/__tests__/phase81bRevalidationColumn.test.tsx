/** @vitest-environment jsdom */
/**
 * phase81bRevalidationColumn.test.tsx
 *
 * Phase 81B (V153-V164): the column "Re-verification" on the Template
 * Verification list (TemplateVerificationListPage.tsx). The latest stored
 * version's snapshot is compared with the snapshot of the newest approved
 * record of the template (revalidationState, templateImpact.ts); the texts are
 * owner ruling V163; "Show changes (n)" opens one row of changes under the row
 * (V162). Snapshots are built from FORCE_REV3_TEMPLATE with structuredClone, as
 * the 81A test does: cosmetic = name, structural = equipmentTypeId,
 * computational = section M column F1 expression.
 */

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// -- Mocks (as phase80i2bListAndMenu.test.tsx) ---------------------------------------------------

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

const TPL = vi.hoisted(() => ({ getAllTemplates: vi.fn(), getAllVersions: vi.fn() }));
vi.mock('../../services/recorderTemplateService', () => ({ recorderTemplateService: TPL }));
const SVC = vi.hoisted(() => ({ listForTemplate: vi.fn() }));
vi.mock('../../services/templateVerificationService', () => ({ templateVerificationService: SVC }));

import { TemplateVerificationListPage, revalidationText } from '../TemplateVerificationListPage';
import type { RecorderTemplate } from '../../types';
import type { TemplateVerification } from '../../types/templateVerification';
import type { RevalidationState, TemplateDiff } from '../../services/templateVerification/templateImpact';
import { FORCE_REV3_TEMPLATE } from '../../services/__tests__/fixtures/forceIso7500Rev3Template';

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await new Promise((r) => setTimeout(r, 10));
});

// -- Helpers ------------------------------------------------------------------------------------

// Tests mutate deep paths freely.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type T = any;

/** U+2013 EN DASH, built from its code so the expected texts do not depend on how this file is encoded. */
const DASH = String.fromCharCode(0x2013);

const clone = <V,>(value: V): V => structuredClone(value);
const F1 = (t: T): T => t.sections.find((s: T) => s.id === 'M').columns.find((c: T) => c.id === 'F1');

/** A stored version's snapshot of the Force Rev.3 fixture, optionally changed. */
function snapshot(version: number, change?: (t: T) => void): RecorderTemplate {
  const t: T = { ...clone(FORCE_REV3_TEMPLATE), status: 'active', version };
  change?.(t);
  return t as RecorderTemplate;
}

const cosmetic = (t: T): void => {
  t.name = 'Renamed';
};
const structural = (t: T): void => {
  t.equipmentTypeId = 'ET-2';
};
const computational = (t: T): void => {
  F1(t).expression = `${F1(t).expression} + 0`;
};

function template(id: string, name: string, version: number, status: RecorderTemplate['status'] = 'active'): RecorderTemplate {
  return { id, name, version, status } as RecorderTemplate;
}

function record(
  templateId: string,
  version: number,
  correctionNo: number,
  status: TemplateVerification['status'],
  snap: RecorderTemplate | string,
): TemplateVerification {
  return {
    id: correctionNo === 1 ? `${templateId}_v${version}` : `${templateId}_v${version}_c${correctionNo}`,
    templateId,
    version,
    correctionNo,
    status,
    snapshotJson: typeof snap === 'string' ? snap : JSON.stringify(snap),
  } as TemplateVerification;
}

interface Case {
  template: RecorderTemplate;
  versions?: Array<{ version: number; snapshot: RecorderTemplate }>;
  records?: TemplateVerification[];
  versionsError?: string;
  recordsError?: string;
}

function setUp(cases: Case[]): void {
  for (const fn of [...Object.values(TPL), ...Object.values(SVC)]) fn.mockReset();
  const byId = new Map(cases.map((c) => [c.template.id, c]));
  TPL.getAllTemplates.mockResolvedValue(cases.map((c) => c.template));
  TPL.getAllVersions.mockImplementation(async (id: string) => {
    const c = byId.get(id);
    if (c?.versionsError) throw new Error(c.versionsError);
    return c?.versions ?? [];
  });
  SVC.listForTemplate.mockImplementation(async (id: string) => {
    const c = byId.get(id);
    if (c?.recordsError) throw new Error(c.recordsError);
    return c?.records ?? [];
  });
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

async function loaded(): Promise<void> {
  await waitFor(() => expect(screen.queryByText('Loading…')).toBeNull());
}

function rowNamed(name: string): HTMLElement {
  return screen.getByText(name).closest('tr') as HTMLElement;
}

function cellsOf(row: HTMLElement): HTMLElement[] {
  return Array.from(row.querySelectorAll(':scope > td')) as HTMLElement[];
}

/** The Re-verification cell (the 5th) of a row. */
function reCell(name: string): HTMLElement {
  return cellsOf(rowNamed(name))[4];
}

/** The text span of a Re-verification cell. */
function reText(name: string): HTMLElement {
  return reCell(name).querySelector('span') as HTMLElement;
}

function changesRows(): HTMLElement[] {
  return screen.queryAllByTestId('revalidation-changes');
}

/** The cells of each change line in the open changes table(s). */
function changeLines(): string[][] {
  return changesRows().flatMap((row) =>
    // ':scope table tbody tr': the inner table's body rows only (its header row also sits inside the outer tbody)
    Array.from(row.querySelectorAll(':scope table tbody tr')).map((line) =>
      Array.from(line.querySelectorAll('td')).map((cell) => cell.textContent ?? ''),
    ),
  );
}

const NONE: TemplateDiff = { impact: 'none', changes: [] };
const COSMETIC: TemplateDiff = { impact: 'cosmetic', changes: [{ path: 'name', before: 'a', after: 'b', impact: 'cosmetic', rule: 'name' }] };

// -- Tests ----------------------------------------------------------------------------------------

describe('81B - the Re-verification column', () => {
  beforeEach(() => {
    for (const fn of [...Object.values(TPL), ...Object.values(SVC)]) fn.mockReset();
  });

  it('a: revalidationText for the six cases, with and without the correction suffix', () => {
    expect(DASH.charCodeAt(0)).toBe(0x2013);
    const at = (kind: 'covered' | 'recommended' | 'required', diff: TemplateDiff, c = 1): RevalidationState => ({
      kind,
      verifiedVersion: 1,
      verifiedCorrectionNo: c,
      diff,
    });
    expect(revalidationText({ kind: 'neverVerified' })).toEqual({ text: 'Never verified', tone: 'grey' });
    expect(revalidationText({ kind: 'verified', verifiedVersion: 3, verifiedCorrectionNo: 2 })).toEqual({ text: 'Up to date', tone: 'green' });
    expect(revalidationText(at('covered', NONE))).toEqual({ text: `Covered by v1 ${DASH} no change`, tone: 'green' });
    expect(revalidationText(at('covered', COSMETIC))).toEqual({ text: `Covered by v1 ${DASH} cosmetic changes only`, tone: 'green' });
    expect(revalidationText(at('recommended', { ...COSMETIC, impact: 'structural' }))).toEqual({
      text: `New verification recommended ${DASH} structural changes since v1`,
      tone: 'amber',
    });
    expect(revalidationText(at('required', { ...COSMETIC, impact: 'computational' }))).toEqual({
      text: `New verification required ${DASH} calculation changes since v1`,
      tone: 'red',
    });
    // correctionNo 1: no suffix (above); 2: the suffix
    expect(revalidationText(at('covered', NONE, 2)).text).toBe(`Covered by v1 (correction 2) ${DASH} no change`);
    expect(revalidationText(at('required', { ...COSMETIC, impact: 'computational' }, 2)).text).toBe(
      `New verification required ${DASH} calculation changes since v1 (correction 2)`,
    );
  });

  it('b: only a draft and a prepared record -> "Never verified", grey, no button', async () => {
    setUp([
      {
        template: template('t-b', 'B open only', 2),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2) }],
        records: [record('t-b', 1, 1, 'prepared', snapshot(1)), record('t-b', 2, 1, 'draft', snapshot(2))],
      },
    ]);
    renderList();
    await loaded();
    expect(reText('B open only').textContent).toBe('Never verified');
    expect(reText('B open only').className).toContain('text-gray-500');
    expect(within(reCell('B open only')).queryByRole('button')).toBeNull();
  });

  it('c: an approved record of the latest version (and an older approved one) -> "Up to date", green, no button', async () => {
    setUp([
      {
        template: template('t-c', 'C up to date', 2),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2, computational) }],
        records: [record('t-c', 1, 1, 'approved', snapshot(1)), record('t-c', 2, 1, 'approved', snapshot(2, computational))],
      },
    ]);
    renderList();
    await loaded();
    expect(reText('C up to date').textContent).toBe('Up to date');
    expect(reText('C up to date').className).toContain('text-green-700');
    expect(within(reCell('C up to date')).queryByRole('button')).toBeNull();
  });

  it('d: approved v1, latest v2 identical -> "Covered by v1 – no change", no button', async () => {
    setUp([
      {
        template: template('t-d', 'D same', 2),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2) }],
        records: [record('t-d', 1, 1, 'approved', snapshot(1))],
      },
    ]);
    renderList();
    await loaded();
    expect(reText('D same').textContent).toBe(`Covered by v1 ${DASH} no change`);
    expect(reText('D same').className).toContain('text-green-700');
    expect(within(reCell('D same')).queryByRole('button')).toBeNull();
  });

  it('e: a cosmetic change -> covered, cosmetic only; Show changes (1) opens one changes row; Hide closes it', async () => {
    setUp([
      {
        template: template('t-e', 'E renamed', 2),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2, cosmetic) }],
        records: [record('t-e', 1, 1, 'approved', snapshot(1))],
      },
    ]);
    renderList();
    await loaded();
    expect(reText('E renamed').textContent).toBe(`Covered by v1 ${DASH} cosmetic changes only`);
    expect(reText('E renamed').className).toContain('text-green-700');
    expect(changesRows()).toHaveLength(0);

    const button = within(reCell('E renamed')).getByRole('button', { name: 'Show changes (1)' });
    expect(button.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(button);

    expect(changesRows()).toHaveLength(1);
    expect(changesRows()[0].getAttribute('data-testid')).toBe('revalidation-changes');
    // right after the row
    expect(rowNamed('E renamed').nextElementSibling).toBe(changesRows()[0]);
    expect(within(changesRows()[0]).getByRole('table', { name: 'Changes since v1' })).toBeTruthy();
    expect(changeLines()).toEqual([['name', 'name', 'Cosmetic', FORCE_REV3_TEMPLATE.name, 'Renamed']]);
    const hide = within(reCell('E renamed')).getByRole('button', { name: 'Hide changes (1)' });
    expect(hide.getAttribute('aria-expanded')).toBe('true');

    fireEvent.click(hide);
    expect(changesRows()).toHaveLength(0);
    expect(within(reCell('E renamed')).getByRole('button', { name: 'Show changes (1)' }).getAttribute('aria-expanded')).toBe('false');
  });

  it('f: a structural change -> recommended text, amber', async () => {
    setUp([
      {
        template: template('t-f', 'F new equipment type', 2),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2, structural) }],
        records: [record('t-f', 1, 1, 'approved', snapshot(1))],
      },
    ]);
    renderList();
    await loaded();
    expect(reText('F new equipment type').textContent).toBe(`New verification recommended ${DASH} structural changes since v1`);
    expect(reText('F new equipment type').className).toContain('text-amber-700');
    fireEvent.click(within(reCell('F new equipment type')).getByRole('button', { name: /^Show changes \(\d+\)$/ }));
    const line = changeLines().find((cells) => cells[0] === 'equipmentTypeId');
    expect(line?.slice(1, 3)).toEqual(['equipment type', 'Structural']);
    expect(line?.[4]).toBe('ET-2');
  });

  it('g: a computational change -> required text, red; Before / After show the two expressions as plain strings', async () => {
    const before = F1(snapshot(1)).expression as string;
    setUp([
      {
        template: template('t-g', 'G new formula', 2),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2, computational) }],
        records: [record('t-g', 1, 1, 'approved', snapshot(1))],
      },
    ]);
    renderList();
    await loaded();
    expect(reText('G new formula').textContent).toBe(`New verification required ${DASH} calculation changes since v1`);
    expect(reText('G new formula').className).toContain('text-red-600');
    fireEvent.click(within(reCell('G new formula')).getByRole('button', { name: 'Show changes (1)' }));
    expect(changeLines()).toEqual([
      ['sections[M].columns[F1].expression', 'formula expression', 'Computational', before, `${before} + 0`],
    ]);
    // plain strings, not JSON-quoted
    expect(changeLines()[0][3].startsWith('"')).toBe(false);
  });

  it('h: approved v1 c1 and v1 c2 with different snapshots, latest v2 = the c2 snapshot -> covered by v1 (correction 2), no change', async () => {
    setUp([
      {
        template: template('t-h', 'H corrected', 2),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2) }],
        // c1 differs by a calculation change: had c1 been compared, the text would be "required"
        records: [record('t-h', 1, 1, 'approved', snapshot(1, computational)), record('t-h', 1, 2, 'approved', snapshot(1))],
      },
    ]);
    renderList();
    await loaded();
    expect(reText('H corrected').textContent).toBe(`Covered by v1 (correction 2) ${DASH} no change`);
    expect(within(reCell('H corrected')).queryByRole('button')).toBeNull();
  });

  it('i: the approved snapshotJson is "{" -> the reason in red; the Verification cell and the other rows as normal', async () => {
    setUp([
      {
        template: template('t-i', 'I broken snapshot', 2),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2) }],
        records: [record('t-i', 1, 1, 'approved', '{'), record('t-i', 2, 1, 'prepared', snapshot(2))],
      },
      {
        template: template('t-ok', 'J fine', 2),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2) }],
        records: [record('t-ok', 1, 1, 'approved', snapshot(1))],
      },
    ]);
    renderList();
    await loaded();
    const reason = reText('I broken snapshot');
    expect(reason.className).toContain('text-red-600');
    expect(reason.textContent).toMatch(
      /^Its re-verification state could not be worked out: The approved Template Verification of version 1, correction 1 has a snapshot that is not valid JSON: /,
    );
    expect(cellsOf(rowNamed('I broken snapshot')).slice(0, 4).map((c) => c.textContent)).toEqual([
      'I broken snapshot',
      'active',
      'v2',
      'Prepared',
    ]);
    expect(cellsOf(rowNamed('J fine')).slice(0, 4).map((c) => c.textContent)).toEqual(['J fine', 'active', 'v2', 'No verification']);
    expect(reText('J fine').textContent).toBe(`Covered by v1 ${DASH} no change`);
  });

  it('j: versions or records that cannot be read -> "—"; the Verification cells keep the existing reasons', async () => {
    setUp([
      { template: template('t-v', 'K versions refused', 1), versionsError: 'Failed to fetch recorder template versions' },
      {
        template: template('t-r', 'L records refused', 1),
        versions: [{ version: 1, snapshot: snapshot(1) }],
        recordsError: 'Missing or insufficient permissions.',
      },
    ]);
    renderList();
    await loaded();
    const k = cellsOf(rowNamed('K versions refused'));
    expect(k[3].textContent).toBe('Its versions could not be read: Failed to fetch recorder template versions');
    expect(k[4].textContent).toBe('—');
    const l = cellsOf(rowNamed('L records refused'));
    expect(l[3].textContent).toBe('Its verification records could not be read: Missing or insufficient permissions.');
    expect(l[4].textContent).toBe('—');
  });

  it('k: one read per template; opening and closing changes reads nothing; verification-row does not count changes rows', async () => {
    setUp([
      {
        template: template('t-k1', 'M renamed', 2),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2, cosmetic) }],
        records: [record('t-k1', 1, 1, 'approved', snapshot(1))],
      },
      {
        template: template('t-k2', 'N same', 1),
        versions: [{ version: 1, snapshot: snapshot(1) }],
        records: [record('t-k2', 1, 1, 'approved', snapshot(1))],
      },
      { template: template('t-k3', 'O never', 1), versions: [{ version: 1, snapshot: snapshot(1) }], records: [] },
      { template: template('t-k4', 'P never published', 0, 'draft') },
    ]);
    renderList();
    await loaded();
    expect(TPL.getAllTemplates).toHaveBeenCalledTimes(1);
    expect(TPL.getAllVersions.mock.calls.map((c) => c[0]).sort()).toEqual(['t-k1', 't-k2', 't-k3']);
    expect(SVC.listForTemplate.mock.calls.map((c) => c[0]).sort()).toEqual(['t-k1', 't-k2', 't-k3']);
    const calls = [TPL.getAllTemplates.mock.calls.length, TPL.getAllVersions.mock.calls.length, SVC.listForTemplate.mock.calls.length];

    fireEvent.click(within(reCell('M renamed')).getByRole('button', { name: 'Show changes (1)' }));
    expect(changesRows()).toHaveLength(1);
    expect(screen.getAllByTestId('verification-row')).toHaveLength(3);
    fireEvent.click(within(reCell('M renamed')).getByRole('button', { name: 'Hide changes (1)' }));
    expect(changesRows()).toHaveLength(0);

    expect([TPL.getAllTemplates.mock.calls.length, TPL.getAllVersions.mock.calls.length, SVC.listForTemplate.mock.calls.length]).toEqual(calls);
  });

  it('l: an archived template with its changes open: unticking Show archived templates hides both rows', async () => {
    setUp([
      { template: template('t-a', 'Q active', 1), versions: [{ version: 1, snapshot: snapshot(1) }], records: [] },
      {
        template: template('t-arch', 'R archived renamed', 2, 'archived'),
        versions: [{ version: 1, snapshot: snapshot(1) }, { version: 2, snapshot: snapshot(2, cosmetic) }],
        records: [record('t-arch', 1, 1, 'approved', snapshot(1))],
      },
    ]);
    renderList();
    await loaded();
    expect(screen.queryByText('R archived renamed')).toBeNull();
    const box = screen.getByLabelText('Show archived templates (1)') as HTMLInputElement;
    fireEvent.click(box);
    fireEvent.click(within(reCell('R archived renamed')).getByRole('button', { name: 'Show changes (1)' }));
    expect(changesRows()).toHaveLength(1);

    fireEvent.click(box);
    expect(box.checked).toBe(false);
    expect(screen.queryByText('R archived renamed')).toBeNull();
    expect(changesRows()).toHaveLength(0);
    expect(screen.getAllByTestId('verification-row')).toHaveLength(1);
  });
});
