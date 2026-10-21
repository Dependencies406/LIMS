/** @vitest-environment jsdom */
/**
 * Phase 48C — Job PDF preview: choosing the instrument (D2), Change Template
 * discards the old preview, and a failed render says why.
 */
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import {
  TemplateBasedPdfPreviewModal,
  templateUsesSingleEquipmentFields,
} from '../TemplateBasedPdfPreviewModal';
import type { Job } from '../../types';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

const hoisted = vi.hoisted(() => ({
  prepareJobDataForPdf: vi.fn(),
  renderTemplate: vi.fn(),
  templates: [] as unknown[],
}));

vi.mock('../../services/pdfTemplateRenderer', () => ({
  pdfTemplateRenderer: {
    prepareJobDataForPdf: (...args: unknown[]) => hoisted.prepareJobDataForPdf(...args),
    renderTemplate: (...args: unknown[]) => hoisted.renderTemplate(...args),
  },
}));

vi.mock('../../services/pdfDataResolver', () => ({
  pdfDataResolver: {
    validateTemplate: vi.fn(() => []),
  },
}));

// One button per template in hoisted.templates.
vi.mock('../TemplateSelectorModal', () => ({
  TemplateSelectorModal: ({ isOpen, onSelect }: { isOpen: boolean; onSelect: (t: unknown) => void }) =>
    isOpen ? (
      <div>
        {(hoisted.templates as Array<{ id: string; name: string }>).map((t) => (
          <button key={t.id} type="button" onClick={() => onSelect(t)}>
            {`pick-${t.id}`}
          </button>
        ))}
      </div>
    ) : null,
}));

vi.mock('../MissingDataWarningModal', () => ({
  MissingDataWarningModal: () => null,
}));

function tpl(id: string, keys: string[], onPages = true): PdfTemplate {
  const elements = keys.map((key, i) => ({
    id: `${id}-el${i}`,
    type: 'text',
    x: 10,
    y: 10 + i * 20,
    dataSource: { type: 'text', key },
  }));
  return (onPages
    ? { id, name: `Template ${id}`, pageSize: 'A4', elements: [], pages: [{ id: 'p1', elements }] }
    : { id, name: `Template ${id}`, pageSize: 'A4', elements }) as unknown as PdfTemplate;
}

const certificateTemplate = tpl('cert', ['job.title', 'equipment.serialNumber', 'certificate.number']);
const wholeJobTemplate = tpl('sr', ['job.title', 'equipment.list', 'equipment.count']);

function job(equipment: Array<{ name?: string; serialNumber?: string }>): Job {
  return {
    id: 'job-doc-1',
    jobId: 'JOB-001',
    title: 'Test',
    status: 'Completed',
    customerCode: 'C1',
    customerContact: 'x',
    equipment: equipment.map((e, i) => ({ id: `eq-${i}`, ...e })),
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
    createdBy: 'u',
  } as unknown as Job;
}

const threeInstruments = job([
  { name: 'Gauge', serialNumber: 'SN-1' },
  { name: 'Scale', serialNumber: 'SN-2' },
  { name: '', serialNumber: '' },
]);

let urlCounter = 0;

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

beforeEach(() => {
  urlCounter = 0;
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn(() => `blob:preview-${++urlCounter}`),
    revokeObjectURL: vi.fn(),
  } as any);
  hoisted.templates = [certificateTemplate, wholeJobTemplate];
  hoisted.prepareJobDataForPdf.mockReset();
  hoisted.renderTemplate.mockReset();
  hoisted.prepareJobDataForPdf.mockResolvedValue({ prepared: true });
  hoisted.renderTemplate.mockResolvedValue({
    pdf: { output: vi.fn(() => new Blob(['%PDF'], { type: 'application/pdf' })) },
    missingData: [],
  });
});

function pick(id: string) {
  fireEvent.click(screen.getByRole('button', { name: `pick-${id}` }));
}

function iframeSrc(): string | null {
  return (screen.queryByTitle('PDF Preview') as HTMLIFrameElement | null)?.getAttribute('src') ?? null;
}

describe('templateUsesSingleEquipmentFields', () => {
  it('equipment.serialNumber, certificate.number and equipment[1].model → true', () => {
    expect(templateUsesSingleEquipmentFields(tpl('a', ['equipment.serialNumber']))).toBe(true);
    expect(templateUsesSingleEquipmentFields(tpl('b', ['certificate.number']))).toBe(true);
    expect(templateUsesSingleEquipmentFields(tpl('c', ['equipment[1].model']))).toBe(true);
    expect(templateUsesSingleEquipmentFields(tpl('d', ['certificate.date']))).toBe(true);
  });

  it('only equipment.list, equipment.count and job fields → false', () => {
    expect(templateUsesSingleEquipmentFields(wholeJobTemplate)).toBe(false);
    expect(templateUsesSingleEquipmentFields(tpl('e', ['job.title', 'customer.name', 'job.date']))).toBe(false);
  });

  it('reads a template without pages from its own elements', () => {
    expect(templateUsesSingleEquipmentFields(tpl('f', ['equipment.model'], false))).toBe(true);
    expect(templateUsesSingleEquipmentFields(tpl('g', ['equipment.list'], false))).toBe(false);
  });

  it('elements without a data source → false', () => {
    const staticOnly = {
      id: 's', name: 'S', pageSize: 'A4', elements: [],
      pages: [{ id: 'p1', elements: [{ id: 'x', type: 'text', staticText: 'Hello' }] }],
    } as unknown as PdfTemplate;
    expect(templateUsesSingleEquipmentFields(staticOnly)).toBe(false);
  });
});

describe('TemplateBasedPdfPreviewModal — Phase 48C', () => {
  it('3 instruments + single-instrument template → the select is shown; item 2 renders with selectedEquipmentIndex 1', async () => {
    render(<TemplateBasedPdfPreviewModal isOpen onClose={vi.fn()} job={threeInstruments} />);
    pick('cert');

    await waitFor(() => expect(hoisted.renderTemplate).toHaveBeenCalledTimes(1));
    expect(hoisted.renderTemplate.mock.calls[0][2]).toMatchObject({ selectedEquipmentIndex: 0 });

    const select = screen.getByRole('combobox') as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
      'Item 1 – Gauge (S/N SN-1)',
      'Item 2 – Scale (S/N SN-2)',
      'Item 3',
    ]);
    expect(select.value).toBe('0');
    await waitFor(() => expect(iframeSrc()).toBe('blob:preview-1'));

    fireEvent.change(select, { target: { value: '1' } });

    await waitFor(() => expect(hoisted.renderTemplate).toHaveBeenCalledTimes(2));
    expect(hoisted.renderTemplate.mock.calls[1][2]).toMatchObject({ selectedEquipmentIndex: 1 });
    await waitFor(() => expect(iframeSrc()).toBe('blob:preview-2'));
    expect((screen.getByRole('combobox') as HTMLSelectElement).value).toBe('1');
  });

  it('with the select shown, Download adds -item<N> to the file name', async () => {
    const downloads: string[] = [];
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloads.push(this.download);
      });
    try {
      render(<TemplateBasedPdfPreviewModal isOpen onClose={vi.fn()} job={threeInstruments} />);
      pick('cert');
      await waitFor(() => expect(iframeSrc()).toBe('blob:preview-1'));
      fireEvent.change(screen.getByRole('combobox'), { target: { value: '1' } });
      await waitFor(() => expect(iframeSrc()).toBe('blob:preview-2'));

      fireEvent.click(screen.getByRole('button', { name: /Download PDF/ }));

      expect(downloads).toHaveLength(1);
      expect(downloads[0]).toMatch(/^job-JOB-001-\d{4}-\d{2}-\d{2}-item2\.pdf$/);
    } finally {
      clickSpy.mockRestore();
    }
  });

  it('a whole-job template → no select, rendered as before (no instrument index)', async () => {
    const downloads: string[] = [];
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        downloads.push(this.download);
      });
    try {
      render(<TemplateBasedPdfPreviewModal isOpen onClose={vi.fn()} job={threeInstruments} />);
      pick('sr');

      await waitFor(() => expect(hoisted.renderTemplate).toHaveBeenCalledTimes(1));
      expect(hoisted.renderTemplate.mock.calls[0][2].selectedEquipmentIndex).toBeUndefined();
      await waitFor(() => expect(iframeSrc()).toBe('blob:preview-1'));
      expect(screen.queryByRole('combobox')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: /Download PDF/ }));
      expect(downloads[0]).toMatch(/^job-JOB-001-\d{4}-\d{2}-\d{2}\.pdf$/);
    } finally {
      clickSpy.mockRestore();
    }
  });

  it('a job with one instrument → no select, even for a single-instrument template', async () => {
    render(<TemplateBasedPdfPreviewModal isOpen onClose={vi.fn()} job={job([{ name: 'Gauge', serialNumber: 'SN-1' }])} />);
    pick('cert');

    await waitFor(() => expect(hoisted.renderTemplate).toHaveBeenCalledTimes(1));
    expect(hoisted.renderTemplate.mock.calls[0][2].selectedEquipmentIndex).toBeUndefined();
    await waitFor(() => expect(iframeSrc()).toBe('blob:preview-1'));
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('Change Template to a second template → rendered with the second template, and the iframe src changes', async () => {
    render(<TemplateBasedPdfPreviewModal isOpen onClose={vi.fn()} job={threeInstruments} />);
    pick('sr');
    await waitFor(() => expect(iframeSrc()).toBe('blob:preview-1'));
    expect(hoisted.renderTemplate.mock.calls[0][0]).toBe(wholeJobTemplate);

    fireEvent.click(screen.getByRole('button', { name: 'Change Template' }));
    pick('cert');

    await waitFor(() => expect(hoisted.renderTemplate).toHaveBeenCalledTimes(2));
    expect(hoisted.renderTemplate.mock.calls[1][0]).toBe(certificateTemplate);
    await waitFor(() => expect(iframeSrc()).toBe('blob:preview-2'));
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:preview-1');
  });

  it("renderTemplate rejects with Error('X') → 'X' is shown with Retry; Retry renders again", async () => {
    hoisted.renderTemplate.mockRejectedValueOnce(new Error('X'));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(<TemplateBasedPdfPreviewModal isOpen onClose={vi.fn()} job={threeInstruments} />);
      pick('sr');

      await waitFor(() => expect(screen.getByText('X')).toBeTruthy());
      expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
      expect(screen.queryByText('No preview available')).toBeNull();
      expect(hoisted.renderTemplate).toHaveBeenCalledTimes(1);

      fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

      await waitFor(() => expect(iframeSrc()).toBe('blob:preview-1'));
      expect(hoisted.renderTemplate).toHaveBeenCalledTimes(2);
      expect(screen.queryByText('X')).toBeNull();
    } finally {
      consoleError.mockRestore();
    }
  });
});
