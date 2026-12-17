/** @vitest-environment jsdom */
/**
 * Phase 48F — Settings → PDF Templates shows each template's module and filters by it.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

const mocks = vi.hoisted(() => ({
  getAllTemplates: vi.fn(),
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

function tpl(id: string, name: string, scope?: PdfTemplate['scope']): PdfTemplate {
  return { id, name, scope, pageSize: 'A4', elements: [] };
}

const TEMPLATES = [
  tpl('a', 'Job form', 'jobs'),
  tpl('b', 'Staff card', 'staff'),
  tpl('c', 'Global form', 'global'),
  tpl('d', 'Legacy form'),
];

/** The card that holds the given template name. */
const card = (name: string) => screen.getByText(name).closest('div.flex.flex-col') as HTMLElement;
const showSelect = () => screen.getByLabelText(/Show:/) as HTMLSelectElement;
const visibleNames = () =>
  Array.from(document.querySelectorAll('h3')).map((h) => h.textContent);

beforeEach(() => {
  mocks.getAllTemplates.mockReset();
  mocks.getAllTemplates.mockResolvedValue(TEMPLATES);
});

afterEach(() => {
  cleanup();
});

describe('PdfTemplateManagerModal — Phase 48F', () => {
  it('each card shows its module badge: grey for a module, amber "Not assigned" otherwise', async () => {
    render(<PdfTemplateManagerModal isOpen onClose={vi.fn()} />);
    await screen.findByText('Job form');

    const jobBadge = within(card('Job form')).getByText('Job (Request)');
    expect(jobBadge.className).toContain('bg-gray-100');
    expect(within(card('Staff card')).getByText('Staff').className).toContain('bg-gray-100');

    const globalBadge = within(card('Global form')).getByText('Not assigned');
    expect(globalBadge.className).toContain('bg-amber-100');
    expect(within(card('Legacy form')).getByText('Not assigned').className).toContain('bg-amber-100');
  });

  it('the "Show" filter defaults to All and shows only matching cards', async () => {
    render(<PdfTemplateManagerModal isOpen onClose={vi.fn()} />);
    await screen.findByText('Job form');

    expect(showSelect().value).toBe('all');
    expect(Array.from(showSelect().options).map((o) => o.textContent)).toEqual([
      'All',
      'Job (Request)',
      'Staff',
      'Document index',
      'Calibration certificate (Record)',
      // Phase 54B (owner pre-approval 2026-10-20)
      'Calibration data record (Record)',
      // Phase 99B (owner approval 2026-12-15)
      'Equipment register',
      'Equipment control record',
      'Equipment usage log',
      'Not assigned',
    ]);
    expect(visibleNames()).toEqual(['Job form', 'Staff card', 'Global form', 'Legacy form']);

    fireEvent.change(showSelect(), { target: { value: 'jobs' } });
    expect(visibleNames()).toEqual(['Job form']);

    fireEvent.change(showSelect(), { target: { value: 'staff' } });
    expect(visibleNames()).toEqual(['Staff card']);

    fireEvent.change(showSelect(), { target: { value: 'documents' } });
    expect(visibleNames()).toEqual([]);

    fireEvent.change(showSelect(), { target: { value: 'all' } });
    expect(visibleNames()).toHaveLength(4);
  });

  it('"Not assigned" shows the \'global\' and the missing-scope templates', async () => {
    render(<PdfTemplateManagerModal isOpen onClose={vi.fn()} />);
    await screen.findByText('Job form');

    fireEvent.change(showSelect(), { target: { value: 'unassigned' } });
    expect(visibleNames()).toEqual(['Global form', 'Legacy form']);
  });
});
