/** @vitest-environment jsdom */
/**
 * Phase 50G3 — "Reset versions" in the History dialog.
 * - shown only to an Admin (role compared lower-case, as AuthContext), above Version 1, with an actor;
 * - confirm cancelled → resetVersions not called; confirm OK → called with (id, actor), the list
 *   reloads to the "Reset by" line and the manager reloads its templates;
 * - a refusal shows the service's message in red under the list; the list is unchanged.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor, within } from '@testing-library/react';
import type { PdfTemplate, PdfTemplateVersion } from '../../modules/pdf-template-builder/types';

const mocks = vi.hoisted(() => ({
  getAllTemplates: vi.fn(),
  getVersions: vi.fn(),
  resetVersions: vi.fn(),
  role: 'admin' as string,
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
    currentUser: { uid: 'u1', firstName: 'Somchai', lastName: 'Jaidee', email: 's@example.com', role: mocks.role },
  }),
}));

vi.mock('../../services/pdfTemplateService', () => ({
  pdfTemplateService: {
    getAllTemplates: (...args: unknown[]) => mocks.getAllTemplates(...args),
    getVersions: (...args: unknown[]) => mocks.getVersions(...args),
    resetVersions: (...args: unknown[]) => mocks.resetVersions(...args),
  },
}));

vi.mock('../../hooks/useToast', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));

vi.mock('../PdfTemplateBuilderModal', () => ({
  PdfTemplateBuilderModal: () => null,
}));

import { PdfTemplateManagerModal } from '../PdfTemplateManagerModal';
import { PdfTemplateHistoryModal } from '../PdfTemplateHistoryModal';

const ALL = ['pdfTemplates.view', 'pdfTemplates.create', 'pdfTemplates.edit', 'pdfTemplates.delete', 'pdfTemplates.duplicate'];
const ACTOR = { uid: 'u1', name: 'Somchai Jaidee' };
// Phase 54B correction (owner decision 2026-10-20)
const USED_MESSAGE =
  'This template has been used for a certificate or data record, so its versions cannot be reset. Use Duplicate instead.';

/** DD/MM/YYYY HH:mm, local time — what the History modal prints. */
const local = (y: number, mo: number, d: number, h: number, mi: number) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    iso: new Date(y, mo - 1, d, h, mi).toISOString(),
    text: `${pad(d)}/${pad(mo)}/${y} ${pad(h)}:${pad(mi)}`,
  };
};

const t3 = local(2026, 10, 16, 14, 30);
const t2 = local(2026, 10, 16, 9, 5);
const t1 = local(2026, 3, 1, 8, 0);
const tReset = local(2026, 10, 18, 10, 15);

const V3_LIST: PdfTemplateVersion[] = [
  { id: 'a_v3', templateId: 'a', version: 3, content: {}, savedByUid: 'u1', savedByName: 'Somchai', savedAt: t3.iso },
  { id: 'a_v2', templateId: 'a', version: 2, content: {}, savedByUid: 'u1', savedByName: 'Somchai', savedAt: t2.iso },
  { id: 'a_v1', templateId: 'a', version: 1, content: {}, savedByUid: '', savedByName: '', savedAt: t1.iso, recordedLater: true },
];
const V3_LINES = [
  `Version 3 · Somchai · ${t3.text}`,
  `Version 2 · Somchai · ${t2.text}`,
  `Version 1 · saved before version history · ${t1.text}`,
];
const RESET_LIST: PdfTemplateVersion[] = [
  { id: 'a_v1', templateId: 'a', version: 1, content: {}, savedByUid: 'u1', savedByName: 'Somchai Jaidee', savedAt: tReset.iso, reset: true },
];

function tpl(id: string, name: string, version?: number): PdfTemplate {
  return { id, name, pageSize: 'A4', elements: [], archived: false, metadata: version === undefined ? {} : { version } };
}

const liTexts = (dialog: HTMLElement) => Array.from(dialog.querySelectorAll('li')).map((li) => li.textContent);

async function openHistory(template: PdfTemplate = tpl('a', 'Job form', 3)) {
  mocks.getAllTemplates.mockResolvedValue([template]);
  render(<PdfTemplateManagerModal isOpen onClose={vi.fn()} />);
  await screen.findByText(template.name);
  fireEvent.click(screen.getByTitle('Template history'));
  const dialog = await screen.findByRole('dialog', { name: 'Template history' });
  await within(dialog).findAllByRole('listitem');
  return dialog;
}

beforeEach(() => {
  for (const fn of [mocks.getAllTemplates, mocks.getVersions, mocks.resetVersions]) fn.mockReset();
  mocks.role = 'admin';
  mocks.granted = new Set(ALL);
  mocks.getVersions.mockResolvedValue(V3_LIST);
  mocks.resetVersions.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PdfTemplateHistoryModal — Phase 50G3 Reset versions', () => {
  it('Admin + Version 3 → "Reset versions" shown, outside the list', async () => {
    const dialog = await openHistory();
    const button = within(dialog).getByTitle('Reset versions');
    expect(button.textContent).toBe('Reset versions');
    expect(button.closest('ul')).toBeNull();
  });

  it('role "Admin" counts as Admin (lower-case rule, as AuthContext)', async () => {
    mocks.role = 'Admin';
    const dialog = await openHistory();
    expect(within(dialog).queryByTitle('Reset versions')).not.toBeNull();
  });

  it('non-Admin → hidden', async () => {
    mocks.role = 'staff';
    const dialog = await openHistory();
    expect(within(dialog).queryByTitle('Reset versions')).toBeNull();
  });

  it('Admin + Version 1 → hidden; Admin + no version (legacy = 1) → hidden', async () => {
    const dialog = await openHistory(tpl('a', 'Job form', 1));
    expect(within(dialog).queryByTitle('Reset versions')).toBeNull();
    cleanup();
    const legacy = await openHistory(tpl('a', 'Job form'));
    expect(within(legacy).queryByTitle('Reset versions')).toBeNull();
  });

  it('no actor (rendered without one) → hidden even for an Admin', async () => {
    render(<PdfTemplateHistoryModal template={tpl('a', 'Job form', 3)} onClose={vi.fn()} isAdmin />);
    const dialog = await screen.findByRole('dialog', { name: 'Template history' });
    await within(dialog).findAllByRole('listitem');
    expect(within(dialog).queryByTitle('Reset versions')).toBeNull();
  });

  it('confirm cancelled → resetVersions not called; list unchanged', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const dialog = await openHistory();
    fireEvent.click(within(dialog).getByTitle('Reset versions'));
    expect(confirm).toHaveBeenCalledWith(
      'Reset the versions of "Job form"? Its current content becomes Version 1 and Versions 1–3 are removed. This cannot be undone.'
    );
    expect(mocks.resetVersions).not.toHaveBeenCalled();
    expect(liTexts(dialog)).toEqual(V3_LINES);
  });

  it('confirm OK → resetVersions(id, actor); list shows the one Reset line; manager reloads (onReset); button gone', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const dialog = await openHistory();
    expect(mocks.getAllTemplates).toHaveBeenCalledTimes(1);
    mocks.getVersions.mockResolvedValue(RESET_LIST);

    fireEvent.click(within(dialog).getByTitle('Reset versions'));

    await within(dialog).findByText(`Version 1 · Reset by Somchai Jaidee · ${tReset.text}`);
    expect(mocks.resetVersions).toHaveBeenCalledTimes(1);
    expect(mocks.resetVersions).toHaveBeenCalledWith('a', ACTOR);
    expect(liTexts(dialog)).toEqual([`Version 1 · Reset by Somchai Jaidee · ${tReset.text}`]);
    await waitFor(() => expect(mocks.getAllTemplates).toHaveBeenCalledTimes(2));
    expect(within(dialog).queryByTitle('Reset versions')).toBeNull();
    expect(dialog.querySelector('.text-red-600')).toBeNull();
  });

  it('refusal → the message in red under the list; list unchanged; manager not reloaded', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.resetVersions.mockRejectedValue(new Error(USED_MESSAGE));
    const dialog = await openHistory();

    fireEvent.click(within(dialog).getByTitle('Reset versions'));

    const message = await within(dialog).findByText(USED_MESSAGE);
    expect(message.className).toContain('text-red-600');
    const list = dialog.querySelector('ul')!;
    expect(list.compareDocumentPosition(message) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(liTexts(dialog)).toEqual(V3_LINES);
    expect(mocks.getVersions).toHaveBeenCalledTimes(1);
    expect(mocks.getAllTemplates).toHaveBeenCalledTimes(1);
  });
});
