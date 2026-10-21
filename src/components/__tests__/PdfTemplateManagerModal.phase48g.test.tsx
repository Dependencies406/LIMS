/** @vitest-environment jsdom */
/**
 * Phase 48G — Settings → PDF Templates shows each action only with its permission:
 * create → "+ New Template" / "Create Your First Template"; edit, delete → that card
 * button; duplicate → its card button only together with create (P5). Cards, badges and the "Show" filter need no action permission.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

const mocks = vi.hoisted(() => ({
  getAllTemplates: vi.fn(),
  granted: new Set<string>(),
}));

vi.mock('../../contexts/PermissionContext', () => ({
  usePermissions: () => ({
    permissions: mocks.granted,
    loading: false,
    can: (p: string) => mocks.granted.has(p),
  }),
}));

vi.mock('../../services/pdfTemplateService', () => ({
  pdfTemplateService: {
    getAllTemplates: (...args: unknown[]) => mocks.getAllTemplates(...args),
  },
}));

vi.mock('../../hooks/useToast', () => ({
  useToast: () => ({ success: vi.fn(), error: vi.fn() }),
}));

vi.mock('../PdfTemplateBuilderModal', () => ({
  PdfTemplateBuilderModal: () => null,
}));

import { PdfTemplateManagerModal } from '../PdfTemplateManagerModal';

const ALL = ['pdfTemplates.view', 'pdfTemplates.create', 'pdfTemplates.edit', 'pdfTemplates.delete', 'pdfTemplates.duplicate'];

function tpl(id: string, name: string, scope?: PdfTemplate['scope']): PdfTemplate {
  return { id, name, scope, pageSize: 'A4', elements: [] };
}

const TEMPLATES = [tpl('a', 'Job form', 'jobs'), tpl('b', 'Legacy form')];

const newButton = () => screen.queryByText('+ New Template');
const firstButton = () => screen.queryByText('Create Your First Template');
const count = (title: string) => screen.queryAllByTitle(title).length;

async function open(granted: string[], templates: PdfTemplate[] = TEMPLATES) {
  mocks.granted = new Set(granted);
  mocks.getAllTemplates.mockResolvedValue(templates);
  render(<PdfTemplateManagerModal isOpen onClose={vi.fn()} />);
  if (templates.length > 0) {
    await screen.findByText('Job form');
  } else {
    await screen.findByText('No templates found');
  }
}

beforeEach(() => {
  mocks.getAllTemplates.mockReset();
});

afterEach(() => {
  cleanup();
});

describe('PdfTemplateManagerModal — Phase 48G permissions', () => {
  it('view only → cards, badges and filter visible; no Create/Edit/Duplicate/Delete', async () => {
    await open(['pdfTemplates.view']);
    expect(screen.getByText('Job form')).toBeTruthy();
    expect(screen.getByText('Legacy form')).toBeTruthy();
    // The badges (the same labels are also options in the "Show" filter).
    expect(screen.getByText('Job (Request)', { selector: 'span' })).toBeTruthy();
    expect(screen.getByText('Not assigned', { selector: 'span' })).toBeTruthy();
    expect(screen.getByLabelText(/Show:/)).toBeTruthy();

    expect(newButton()).toBeNull();
    expect(count('Edit template')).toBe(0);
    expect(count('Duplicate template')).toBe(0);
    expect(count('Delete template')).toBe(0);
  });

  it('view only with no templates → no "Create Your First Template"', async () => {
    await open(['pdfTemplates.view'], []);
    expect(firstButton()).toBeNull();
    expect(newButton()).toBeNull();
  });

  it('create alone → both Create buttons, no card buttons', async () => {
    await open(['pdfTemplates.view', 'pdfTemplates.create']);
    expect(newButton()).toBeTruthy();
    expect(count('Edit template')).toBe(0);
    expect(count('Duplicate template')).toBe(0);
    expect(count('Delete template')).toBe(0);
    cleanup();

    await open(['pdfTemplates.view', 'pdfTemplates.create'], []);
    expect(firstButton()).toBeTruthy();
  });

  it('edit alone → only Edit, on every card', async () => {
    await open(['pdfTemplates.view', 'pdfTemplates.edit']);
    expect(newButton()).toBeNull();
    expect(count('Edit template')).toBe(2);
    expect(count('Duplicate template')).toBe(0);
    expect(count('Delete template')).toBe(0);
  });

  // P5: a duplicate is a create, so Duplicate shows only with Duplicate AND Create.
  it('duplicate alone → no Duplicate and no footer; duplicate + create → Duplicate and Create', async () => {
    await open(['pdfTemplates.view', 'pdfTemplates.duplicate']);
    expect(newButton()).toBeNull();
    expect(count('Edit template')).toBe(0);
    expect(count('Duplicate template')).toBe(0);
    expect(count('Delete template')).toBe(0);
    // The card footer is the only `border-t` element in the modal.
    expect(document.querySelectorAll('.border-t')).toHaveLength(0);
    cleanup();

    await open(['pdfTemplates.view', 'pdfTemplates.duplicate', 'pdfTemplates.create']);
    expect(newButton()).toBeTruthy();
    expect(count('Edit template')).toBe(0);
    expect(count('Duplicate template')).toBe(2);
    expect(count('Delete template')).toBe(0);
  });

  it('delete alone → only Delete, on every card', async () => {
    await open(['pdfTemplates.view', 'pdfTemplates.delete']);
    expect(newButton()).toBeNull();
    expect(count('Edit template')).toBe(0);
    expect(count('Duplicate template')).toBe(0);
    expect(count('Delete template')).toBe(2);
  });

  it('all five → all buttons', async () => {
    await open(ALL);
    expect(newButton()).toBeTruthy();
    expect(count('Edit template')).toBe(2);
    expect(count('Duplicate template')).toBe(2);
    expect(count('Delete template')).toBe(2);
    cleanup();

    await open(ALL, []);
    expect(firstButton()).toBeTruthy();
  });
});
