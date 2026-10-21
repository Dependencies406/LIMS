/** @vitest-environment jsdom */
/**
 * Phase 50G1 — archive instead of delete, and template history, on the screens.
 * - the manager's normal list hides archived templates; "Show archived templates" shows only them,
 *   with Restore (Delete permission) and History, never Edit / Duplicate / Delete;
 * - "Delete template" archives (archiveTemplate, never deleteTemplate); Restore restores;
 * - History lists the versions newest first, or one "saved before version history" line;
 * - TemplateSelectorModal and getStaffTemplates never offer an archived template.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import type { PdfTemplate, PdfTemplateVersion } from '../../modules/pdf-template-builder/types';

const mocks = vi.hoisted(() => ({
  getAllTemplates: vi.fn(),
  archiveTemplate: vi.fn(),
  restoreTemplate: vi.fn(),
  deleteTemplate: vi.fn(),
  getVersions: vi.fn(),
  granted: new Set<string>(),
}));

vi.mock('../../contexts/PermissionContext', () => ({
  usePermissions: () => ({
    permissions: mocks.granted,
    loading: false,
    can: (p: string) => mocks.granted.has(p),
  }),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    currentUser: { uid: 'u1', firstName: 'Somchai', lastName: 'Jaidee', email: 's@example.com', role: 'admin' },
  }),
}));

vi.mock('../../services/pdfTemplateService', () => ({
  pdfTemplateService: {
    getAllTemplates: (...args: unknown[]) => mocks.getAllTemplates(...args),
    archiveTemplate: (...args: unknown[]) => mocks.archiveTemplate(...args),
    restoreTemplate: (...args: unknown[]) => mocks.restoreTemplate(...args),
    deleteTemplate: (...args: unknown[]) => mocks.deleteTemplate(...args),
    getVersions: (...args: unknown[]) => mocks.getVersions(...args),
  },
}));

vi.mock('../../hooks/useToast', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));

vi.mock('../PdfTemplateBuilderModal', () => ({
  PdfTemplateBuilderModal: () => null,
}));

import { PdfTemplateManagerModal } from '../PdfTemplateManagerModal';
import { TemplateSelectorModal } from '../TemplateSelectorModal';
import { staffPdfService } from '../../services/staffPdfService';

const ALL = ['pdfTemplates.view', 'pdfTemplates.create', 'pdfTemplates.edit', 'pdfTemplates.delete', 'pdfTemplates.duplicate'];

function tpl(id: string, name: string, extra: Partial<PdfTemplate> = {}): PdfTemplate {
  return { id, name, pageSize: 'A4', elements: [], archived: false, ...extra };
}

const TEMPLATES = [
  tpl('a', 'Job form', { scope: 'jobs' }),
  tpl('b', 'Old job form', { scope: 'jobs', archived: true }),
  tpl('c', 'Staff card', { scope: 'staff' }),
];

const visibleNames = () => Array.from(document.querySelectorAll('h3')).map((h) => h.textContent);
const card = (name: string) => screen.getByText(name, { selector: 'h3' }).closest('div.rounded-lg') as HTMLElement;
const archivedBox = () => screen.getByLabelText('Show archived templates') as HTMLInputElement;

/** DD/MM/YYYY HH:mm, local time — what the History modal prints. */
const local = (y: number, mo: number, d: number, h: number, mi: number) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    iso: new Date(y, mo - 1, d, h, mi).toISOString(),
    text: `${pad(d)}/${pad(mo)}/${y} ${pad(h)}:${pad(mi)}`,
  };
};

async function openManager(granted: string[] = ALL) {
  mocks.granted = new Set(granted);
  render(<PdfTemplateManagerModal isOpen onClose={vi.fn()} />);
  await screen.findByText('Job form');
}

beforeEach(() => {
  for (const fn of [mocks.getAllTemplates, mocks.archiveTemplate, mocks.restoreTemplate, mocks.deleteTemplate, mocks.getVersions]) {
    fn.mockReset();
  }
  mocks.getAllTemplates.mockResolvedValue(TEMPLATES);
  mocks.archiveTemplate.mockResolvedValue(undefined);
  mocks.restoreTemplate.mockResolvedValue(undefined);
  mocks.getVersions.mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PdfTemplateManagerModal — Phase 50G1 archive', () => {
  it('the normal list hides archived templates; the "Show" filter still applies on top', async () => {
    await openManager();
    expect(visibleNames()).toEqual(['Job form', 'Staff card']);
    expect(archivedBox().checked).toBe(false);

    fireEvent.change(screen.getByLabelText(/Show:/), { target: { value: 'jobs' } });
    expect(visibleNames()).toEqual(['Job form']);
  });

  it('"Show archived templates" lists only archived ones, with Restore and History, no Edit/Duplicate/Delete', async () => {
    await openManager();
    fireEvent.click(archivedBox());

    expect(visibleNames()).toEqual(['Old job form']);
    const archivedCard = card('Old job form');
    expect(within(archivedCard).getByTitle('Restore template')).toBeTruthy();
    expect(within(archivedCard).getByTitle('Template history')).toBeTruthy();
    expect(screen.queryAllByTitle('Edit template')).toHaveLength(0);
    expect(screen.queryAllByTitle('Duplicate template')).toHaveLength(0);
    expect(screen.queryAllByTitle('Delete template')).toHaveLength(0);

    fireEvent.click(archivedBox());
    expect(visibleNames()).toEqual(['Job form', 'Staff card']);
  });

  it('Restore needs the Delete permission; History does not', async () => {
    await openManager(['pdfTemplates.view', 'pdfTemplates.edit']);
    // Every card, every role that opens the manager.
    expect(screen.queryAllByTitle('Template history')).toHaveLength(2);
    fireEvent.click(archivedBox());
    expect(visibleNames()).toEqual(['Old job form']);
    expect(screen.queryAllByTitle('Restore template')).toHaveLength(0);
    expect(screen.queryAllByTitle('Template history')).toHaveLength(1);
    // No action on this card → no footer.
    expect(document.querySelectorAll('.border-t')).toHaveLength(0);
  });

  it('"Delete template" archives with who did it — never deleteTemplate', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    await openManager();
    fireEvent.click(within(card('Job form')).getByTitle('Delete template'));

    await waitFor(() => expect(mocks.archiveTemplate).toHaveBeenCalledTimes(1));
    expect(mocks.archiveTemplate).toHaveBeenCalledWith('a', { uid: 'u1', name: 'Somchai Jaidee' });
    expect(mocks.deleteTemplate).not.toHaveBeenCalled();
    expect(confirm).toHaveBeenCalledWith(
      "Archive this template? It will no longer be offered for printing. Certificates and forms already printed are not affected. You can restore it from 'Show archived templates'."
    );
    // The list reloads after archiving.
    await waitFor(() => expect(mocks.getAllTemplates).toHaveBeenCalledTimes(2));
  });

  it('Delete cancelled at the confirm → nothing archived', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    await openManager();
    fireEvent.click(within(card('Job form')).getByTitle('Delete template'));
    expect(mocks.archiveTemplate).not.toHaveBeenCalled();
    expect(mocks.deleteTemplate).not.toHaveBeenCalled();
  });

  it('Restore → restoreTemplate with who did it', async () => {
    await openManager();
    fireEvent.click(archivedBox());
    fireEvent.click(screen.getByTitle('Restore template'));
    await waitFor(() => expect(mocks.restoreTemplate).toHaveBeenCalledWith('b', { uid: 'u1', name: 'Somchai Jaidee' }));
    expect(mocks.archiveTemplate).not.toHaveBeenCalled();
  });
});

describe('PdfTemplateHistoryModal — Phase 50G1', () => {
  it('lists the versions newest first; an empty savedByName reads "saved before version history"', async () => {
    const t3 = local(2026, 10, 16, 14, 30);
    const t2 = local(2026, 10, 16, 9, 5);
    const t1 = local(2026, 3, 1, 8, 0);
    const versions: PdfTemplateVersion[] = [
      { id: 'a_v3', templateId: 'a', version: 3, content: {}, savedByUid: 'u1', savedByName: 'Somchai', savedAt: t3.iso },
      { id: 'a_v2', templateId: 'a', version: 2, content: {}, savedByUid: 'u1', savedByName: 'Somchai', savedAt: t2.iso },
      { id: 'a_v1', templateId: 'a', version: 1, content: {}, savedByUid: '', savedByName: '', savedAt: t1.iso, recordedLater: true },
    ];
    mocks.getVersions.mockResolvedValue(versions);
    await openManager();
    fireEvent.click(within(card('Job form')).getByTitle('Template history'));

    const dialog = await screen.findByRole('dialog', { name: 'Template history' });
    await within(dialog).findByText(`Version 3 · Somchai · ${t3.text}`);
    expect(mocks.getVersions).toHaveBeenCalledWith('a');
    expect(Array.from(dialog.querySelectorAll('li')).map((li) => li.textContent)).toEqual([
      `Version 3 · Somchai · ${t3.text}`,
      `Version 2 · Somchai · ${t2.text}`,
      `Version 1 · saved before version history · ${t1.text}`,
    ]);

    fireEvent.click(within(dialog).getByTitle('Close history'));
    expect(screen.queryByRole('dialog', { name: 'Template history' })).toBeNull();
  });

  it('no versions yet → one line: Version 1 · saved before version history · <updatedAt>', async () => {
    const updated = local(2026, 5, 27, 16, 45);
    mocks.getAllTemplates.mockResolvedValue([
      tpl('a', 'Job form', { scope: 'jobs', metadata: { updatedAt: updated.iso } }),
    ]);
    mocks.getVersions.mockResolvedValue([]);
    await openManager();
    fireEvent.click(screen.getByTitle('Template history'));

    const dialog = await screen.findByRole('dialog', { name: 'Template history' });
    await within(dialog).findByText(`Version 1 · saved before version history · ${updated.text}`);
    expect(dialog.querySelectorAll('li')).toHaveLength(1);
  });
});

describe('print pickers never offer an archived template — Phase 50G1', () => {
  it('TemplateSelectorModal does not list an archived template', async () => {
    mocks.granted = new Set(['pdfTemplates.view']);
    render(<TemplateSelectorModal isOpen onClose={vi.fn()} onSelect={vi.fn()} scope="jobs" />);
    await screen.findByText('Job form');
    expect(screen.queryByText('Old job form')).toBeNull();
  });

  it('TemplateSelectorModal without a scope does not list it either', async () => {
    mocks.granted = new Set(['pdfTemplates.view']);
    render(<TemplateSelectorModal isOpen onClose={vi.fn()} onSelect={vi.fn()} />);
    await screen.findByText('Job form');
    expect(screen.getByText('Staff card')).toBeTruthy();
    expect(screen.queryByText('Old job form')).toBeNull();
  });

  it('getStaffTemplates drops archived templates, before choosing staff or all', async () => {
    mocks.getAllTemplates.mockResolvedValue([
      tpl('s1', 'Staff card', { scope: 'staff' }),
      tpl('s2', 'Old staff card', { scope: 'staff', archived: true }),
      tpl('g', 'Global form'),
    ]);
    expect((await staffPdfService.getStaffTemplates()).map((t) => t.id)).toEqual(['s1']);

    // Only archived staff templates → falls back to all non-archived templates.
    mocks.getAllTemplates.mockResolvedValue([
      tpl('s2', 'Old staff card', { scope: 'staff', archived: true }),
      tpl('g', 'Global form'),
      tpl('x', 'Old global', { archived: true }),
    ]);
    expect((await staffPdfService.getStaffTemplates()).map((t) => t.id)).toEqual(['g']);
  });
});
