/** @vitest-environment jsdom */
/**
 * Phase 48G — "+ Create New Template" needs onCreateNew AND pdfTemplates.create.
 * The template list and selecting a template do not depend on any permission (P1).
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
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

import { TemplateSelectorModal } from '../TemplateSelectorModal';

function tpl(id: string, name: string, scope?: PdfTemplate['scope']): PdfTemplate {
  return { id, name, scope, pageSize: 'A4', elements: [] };
}

const TEMPLATES = [
  tpl('a', 'Job form', 'jobs'),
  tpl('b', 'Staff card', 'staff'),
  tpl('c', 'Global form', 'global'),
  tpl('d', 'Legacy form'),
];

const listedNames = () =>
  Array.from(document.querySelectorAll('.grid button div.font-semibold')).map((d) => d.textContent);

async function open(granted: string[], templates: PdfTemplate[] = TEMPLATES, onSelect = vi.fn()) {
  mocks.granted = new Set(granted);
  mocks.getAllTemplates.mockResolvedValue(templates);
  render(
    <TemplateSelectorModal isOpen onClose={vi.fn()} onSelect={onSelect} scope="jobs" onCreateNew={vi.fn()} />,
  );
  if (templates.length > 0) {
    await screen.findByText('Job form');
  } else {
    await screen.findByText(/No templates found/);
  }
  return onSelect;
}

beforeEach(() => {
  mocks.getAllTemplates.mockReset();
});

afterEach(() => {
  cleanup();
});

describe('TemplateSelectorModal — Phase 48G create permission', () => {
  it('with onCreateNew and pdfTemplates.create → "+ Create New Template" shows', async () => {
    await open(['pdfTemplates.create']);
    expect(screen.getByText('+ Create New Template')).toBeTruthy();
  });

  it('with onCreateNew but no pdfTemplates.create → hidden (and Cancel stays)', async () => {
    await open([]);
    expect(screen.queryByText('+ Create New Template')).toBeNull();
    expect(screen.getByText('Cancel')).toBeTruthy();
  });

  it('with no templates: "+ Create your first template" follows the same permission', async () => {
    await open(['pdfTemplates.create'], []);
    expect(screen.getByText('+ Create your first template')).toBeTruthy();
    cleanup();

    await open([], []);
    expect(screen.queryByText('+ Create your first template')).toBeNull();
  });

  it('the list of templates is identical with and without create, and selecting works', async () => {
    await open(['pdfTemplates.create']);
    const withCreate = listedNames();
    cleanup();

    const onSelect = await open([]);
    const withoutCreate = listedNames();

    expect(withCreate).toEqual(['Job form', 'Global form', 'Legacy form']);
    expect(withoutCreate).toEqual(withCreate);

    fireEvent.click(screen.getByText('Job form'));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }));
  });
});
