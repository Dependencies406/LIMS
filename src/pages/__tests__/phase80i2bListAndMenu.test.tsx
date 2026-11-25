/** @vitest-environment jsdom */
/**
 * phase80i2bListAndMenu.test.tsx
 *
 * Phase 80I2B Task 5d - the way in (V71, V82):
 *   - the side-menu item "Template Verification" (Layout.tsx) shows for a holder
 *     of templateVerification.prepare, of .approve, and for an admin; not for a
 *     user with neither; every other item is as before for all four;
 *   - the Template Verification list (TemplateVerificationListPage.tsx): one row
 *     per template with a stored published version, its highest stored version
 *     (owner ruling 80I2B: not template.version) and the status of that
 *     version's newest record; a refused read shows its reason; Open goes to the
 *     verification route.
 */

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

// -- Mocks ------------------------------------------------------------------------------

vi.mock('../../services/firebase', async () => {
  const { createFakeFirestore } = await import('../../services/__tests__/fakeFirestore');
  return { ...createFakeFirestore(), auth: {}, deleteField: () => ({ __deleteField: true }) };
});

const AUTH = vi.hoisted(() => ({
  currentUser: { uid: 'u1', email: 'u1@example.com', role: 'staff' },
  loading: false,
  isAdmin: false,
  logout: async () => undefined,
}));
vi.mock('../../contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => AUTH,
}));

/** As PermissionContext.tsx:88-89: an admin can every permission. */
const PERMS = vi.hoisted(() => ({ held: new Set<string>() }));
vi.mock('../../contexts/PermissionContext', () => ({
  PermissionProvider: ({ children }: { children: React.ReactNode }) => children,
  usePermissions: () => ({ can: (permission: string) => AUTH.isAdmin || PERMS.held.has(permission), loading: false }),
}));
vi.mock('../../components/NotificationBell', () => ({ NotificationBell: () => null }));

const TPL = vi.hoisted(() => ({ getAllTemplates: vi.fn(), getAllVersions: vi.fn() }));
vi.mock('../../services/recorderTemplateService', () => ({ recorderTemplateService: TPL }));
const SVC = vi.hoisted(() => ({ listForTemplate: vi.fn() }));
vi.mock('../../services/templateVerificationService', () => ({ templateVerificationService: SVC }));

import { Layout } from '../../components/Layout';
import { TemplateVerificationListPage, verificationStatusText } from '../TemplateVerificationListPage';
import type { RecorderTemplate } from '../../types';
import type { TemplateVerification } from '../../types/templateVerification';

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await new Promise((r) => setTimeout(r, 10));
});

// -- The side menu ------------------------------------------------------------------------------

const BASE = ['Pending Requests', 'Jobs', 'Customers', 'Equipment', 'Staff', 'Documents', 'Recycle Bin'];

function menuItems(): string[] {
  render(
    <MemoryRouter initialEntries={['/jobs']}>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route path="jobs" element={<p>jobs</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByTitle('Navigation menu'));
  return within(screen.getByRole('menu'))
    .getAllByRole('menuitem')
    .map((item) => item.textContent ?? '');
}

describe('80I2B 5c/5d - the side-menu item Template Verification', () => {
  beforeEach(() => {
    AUTH.isAdmin = false;
    PERMS.held = new Set();
  });

  it('a holder of prepare only: shown, before Settings; every other item as before', () => {
    PERMS.held = new Set(['templateVerification.prepare']);
    expect(menuItems()).toEqual([...BASE, 'Template Verification']);
  });

  it('a holder of approve only: shown', () => {
    PERMS.held = new Set(['templateVerification.approve']);
    expect(menuItems()).toEqual([...BASE, 'Template Verification']);
  });

  it('an admin: shown, before Settings', () => {
    AUTH.isAdmin = true;
    expect(menuItems()).toEqual([...BASE, 'Template Verification', 'Settings']);
  });

  it('neither prepare nor approve: not shown; every other item as before', () => {
    PERMS.held = new Set(['settings.view', 'recorderTemplates.edit']);
    expect(menuItems()).toEqual([...BASE, 'Settings']);
  });

  it('the item links to /template-verification', () => {
    PERMS.held = new Set(['templateVerification.prepare']);
    menuItems();
    const item = within(screen.getByRole('menu')).getByRole('menuitem', { name: 'Template Verification' });
    expect(item.getAttribute('href')).toBe('/template-verification');
  });
});

// -- The list -------------------------------------------------------------------------------------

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
        <Route path="/recorder-templates/:templateId/verification" element={<p data-testid="verification-route">verification page</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('80I2B 5a/5d - the Template Verification list', () => {
  beforeEach(() => {
    for (const fn of [...Object.values(TPL), ...Object.values(SVC)]) fn.mockReset();
    TPL.getAllTemplates.mockResolvedValue([
      template('t-none', 'A no verification', 1),
      template('t-draft', 'B draft', 2),
      template('t-prepared', 'C prepared', 1, 'archived'),
      template('t-approved', 'D approved', 1),
      template('t-correction', 'E correction 2', 1),
      template('t-refused', 'F refused read', 1),
      template('t-unpublished', 'G never published', 0, 'draft'),
      template('t-deleted-latest', 'H latest deleted', 3),
      template('t-no-versions', 'I every version deleted', 2),
    ]);
    TPL.getAllVersions.mockImplementation(async (id: string) => {
      if (id === 't-no-versions') return [];
      if (id === 't-deleted-latest') return [{ version: 1 }, { version: 2 }];
      if (id === 't-draft') return [{ version: 1 }, { version: 2 }];
      return [{ version: 1 }];
    });
    SVC.listForTemplate.mockImplementation(async (id: string) => {
      switch (id) {
        case 't-draft':
          return [record(id, 1, 1, 'approved'), record(id, 2, 1, 'draft')];
        case 't-prepared':
          return [record(id, 1, 1, 'prepared')];
        case 't-approved':
          return [record(id, 1, 1, 'approved')];
        case 't-correction':
          return [record(id, 1, 1, 'approved'), record(id, 1, 2, 'draft')];
        case 't-refused':
          throw new Error('Missing or insufficient permissions.');
        case 't-deleted-latest':
          return [record(id, 2, 1, 'approved'), record(id, 3, 1, 'draft')];
        default:
          return [];
      }
    });
  });

  it('one row per template with a stored version: name, status, highest stored version, the newest record of that version', async () => {
    renderList();
    await waitFor(() => expect(screen.getAllByTestId('verification-row').length).toBeGreaterThan(0));
    const rows = screen.getAllByTestId('verification-row').map((row) =>
      Array.from(row.querySelectorAll('td'))
        .slice(0, 4)
        .map((cell) => cell.textContent),
    );
    expect(rows).toEqual([
      ['A no verification', 'active', 'v1', 'No verification'],
      ['B draft', 'active', 'v2', 'Draft'],
      ['D approved', 'active', 'v1', 'Approved'],
      ['E correction 2', 'active', 'v1', 'Draft (correction 2)'],
      ['F refused read', 'active', 'v1', 'Its verification records could not be read: Missing or insufficient permissions.'],
      // template.version is 3, but v3 is no longer stored: the highest STORED version is shown, as the verification page does.
      ['H latest deleted', 'active', 'v2', 'Approved'],
    ]);
  });

  it('a never published template is not read nor listed; neither is one whose every version was deleted', async () => {
    renderList();
    await waitFor(() => expect(screen.getAllByTestId('verification-row').length).toBe(6));
    expect(screen.queryByText('G never published')).toBeNull();
    expect(screen.queryByText('I every version deleted')).toBeNull();
    expect(TPL.getAllVersions).not.toHaveBeenCalledWith('t-unpublished');
    expect(SVC.listForTemplate).not.toHaveBeenCalledWith('t-unpublished');
  });

  it('a template whose versions cannot be read shows the reason', async () => {
    TPL.getAllVersions.mockImplementation(async (id: string) => {
      if (id === 't-none') throw new Error('Failed to fetch recorder template versions');
      return [{ version: 1 }];
    });
    renderList();
    await waitFor(() => expect(screen.getByText('A no verification')).toBeTruthy());
    const row = screen.getByText('A no verification').closest('tr') as HTMLElement;
    expect(row.textContent).toContain('—');
    expect(row.textContent).toContain('Its versions could not be read: Failed to fetch recorder template versions');
  });

  it('Open goes to the verification route of that template', async () => {
    renderList();
    await waitFor(() => expect(screen.getByText('D approved')).toBeTruthy());
    const row = screen.getByText('D approved').closest('tr') as HTMLElement;
    fireEvent.click(within(row).getByRole('button', { name: 'Open' }));
    expect(await screen.findByTestId('verification-route')).toBeTruthy();
  });

  it('no published template: the sentence', async () => {
    TPL.getAllTemplates.mockResolvedValue([template('t0', 'Draft only', 0, 'draft')]);
    renderList();
    expect(await screen.findByText('No Recorder Template has a published version yet.')).toBeTruthy();
  });

  it('the status texts', () => {
    expect(verificationStatusText(null)).toBe('No verification');
    expect(verificationStatusText({ status: 'draft', correctionNo: 1 })).toBe('Draft');
    expect(verificationStatusText({ status: 'prepared', correctionNo: 1 })).toBe('Prepared');
    expect(verificationStatusText({ status: 'approved', correctionNo: 3 })).toBe('Approved (correction 3)');
  });
});
