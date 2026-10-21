/**
 * Phase 48D — layerDisplayName, each rule in order.
 */
import { describe, it, expect } from 'vitest';
import { layerDisplayName } from '../layerNames';
import { getElementLabel } from '../models/PdfElement';
import type { PdfElement } from '../types';

const el = (props: Partial<PdfElement>): PdfElement => ({ id: 'e1', type: 'text', x: 0, y: 0, ...props } as PdfElement);

describe('layerDisplayName', () => {
  it('1. a typed layerName wins, trimmed', () => {
    expect(layerDisplayName(el({ layerName: '  Header logo  ', staticText: 'Hello', dataSource: undefined }))).toBe('Header logo');
    expect(layerDisplayName(el({ layerName: 'Customer', dataSource: { type: 'text', key: 'job.id' } }))).toBe('Customer');
  });

  it('1. a blank layerName falls back to the automatic name', () => {
    expect(layerDisplayName(el({ layerName: '   ', staticText: 'Hello' }))).toBe('"Hello"');
  });

  it('2. static text: the text in quotes', () => {
    expect(layerDisplayName(el({ staticText: 'Calibration Certificate' }))).toBe('"Calibration Certificate"');
  });

  it('2. static text: cut at 30 characters with "…"', () => {
    const text = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    expect(layerDisplayName(el({ staticText: text }))).toBe('"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123…"');
    // exactly 30 is not cut
    expect(layerDisplayName(el({ staticText: text.slice(0, 30) }))).toBe(`"${text.slice(0, 30)}"`);
  });

  it('2. static text: multi-line shows the first line only', () => {
    expect(layerDisplayName(el({ staticText: 'Line one\nLine two\nLine three' }))).toBe('"Line one"');
    expect(layerDisplayName(el({ staticText: 'Windows one\r\nWindows two' }))).toBe('"Windows one"');
  });

  it('3. a data source: its label from the discovery service', () => {
    expect(layerDisplayName(el({ dataSource: { type: 'text', key: 'job.id' } }))).toBe('Request No.');
    expect(layerDisplayName(el({ dataSource: { type: 'text', key: 'equipment.serial' } }))).toBe('Serial Number');
    expect(layerDisplayName(el({ type: 'image', dataSource: { type: 'image', key: 'company.logo' } }))).toBe('Company Logo');
    expect(layerDisplayName(el({ dataSource: { type: 'text', key: 'customer.contact_person' } }))).toBe('Contact Person');
    expect(layerDisplayName(el({ dataSource: { type: 'text', key: 'page.counter' } }))).toBe('Page Counter (X of Y)');
  });

  it('3. a text with a data source is named by it even when staticText is also set', () => {
    expect(layerDisplayName(el({ staticText: 'ignored', dataSource: { type: 'text', key: 'job.title' } }))).toBe('Job Title');
  });

  it('4. otherwise today\'s label without the emoji', () => {
    const unknownKey = el({ dataSource: { type: 'text', key: 'no.such.key' } });
    expect(layerDisplayName(unknownKey)).toBe(getElementLabel(unknownKey).replace(/^[^\s]+\s/, ''));
    expect(layerDisplayName(unknownKey)).toBe('no.such.key');
    expect(layerDisplayName(el({ type: 'rectangle' }))).toBe('Rectangle');
    expect(layerDisplayName(el({ type: 'line' }))).toBe('Line');
    expect(
      layerDisplayName(el({ type: 'equipment-table', columns: [{ id: 'a', visible: true }, { id: 'b', visible: false }] } as any))
    ).toBe('Equipment Table (1 columns)');
  });
});
