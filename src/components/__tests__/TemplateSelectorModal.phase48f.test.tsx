/** @vitest-environment jsdom */
/**
 * Phase 48F — the module selector lists the same templates as before (its own module's,
 * plus 'global' and missing scope), with the new wording and the "Not assigned" badge.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

const mocks = vi.hoisted(() => ({
  getAllTemplates: vi.fn(),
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

beforeEach(() => {
  mocks.getAllTemplates.mockReset();
  mocks.getAllTemplates.mockResolvedValue([
    tpl('a', 'Job form', 'jobs'),
    tpl('b', 'Staff card', 'staff'),
    tpl('c', 'Global form', 'global'),
    tpl('d', 'Legacy form'),
  ]);
});

afterEach(() => {
  cleanup();
});

/** The list button that holds the given template name. */
const item = (name: string) => screen.getByText(name).closest('button') as HTMLElement;

describe('TemplateSelectorModal — Phase 48F', () => {
  it('scope "jobs" → exactly the jobs, global and missing-scope templates', async () => {
    render(<TemplateSelectorModal isOpen onClose={vi.fn()} onSelect={vi.fn()} scope="jobs" />);
    await screen.findByText('Job form');

    expect(screen.getByText('Global form')).toBeTruthy();
    expect(screen.getByText('Legacy form')).toBeTruthy();
    expect(screen.queryByText('Staff card')).toBeNull();
  });

  it('shows the new wording', async () => {
    render(<TemplateSelectorModal isOpen onClose={vi.fn()} onSelect={vi.fn()} scope="jobs" />);
    await screen.findByText('Job form');

    expect(screen.getByText('Showing Job (Request) templates and templates not yet assigned')).toBeTruthy();
    expect(screen.queryByText(/shared templates/)).toBeNull();
  });

  it('unassigned templates show the amber "Not assigned" badge; the module\'s own do not', async () => {
    render(<TemplateSelectorModal isOpen onClose={vi.fn()} onSelect={vi.fn()} scope="jobs" />);
    await screen.findByText('Job form');

    for (const name of ['Global form', 'Legacy form']) {
      const badge = item(name).querySelector('span');
      expect(badge?.textContent).toBe('Not assigned');
      expect(badge?.className).toContain('bg-amber-100');
    }
    expect(item('Job form').textContent).not.toContain('Not assigned');
  });
});
