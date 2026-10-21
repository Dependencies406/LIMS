/**
 * phase54c1BooleanText.test.ts
 *
 * Phase 54C1 Task 5.4 — a text element bound to a true / false value (the
 * data record's tick boxes, INS1–INS6) prints the words the element names in
 * `booleanText` — "Normal" / "Abnormal" by the owner's decision — in a box
 * of any size, and never draws the checkbox. Without `booleanText` nothing
 * changes: a box of 18 pt or less draws a checkbox, a larger one prints
 * "Yes" / "No".
 *
 * Service mocks follow phase51RecordTableColumns.test.ts; the element is
 * resolved and drawn through the renderer's own text path.
 */

import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('../companyInfoService', () => ({
  getCompanyInfo: vi.fn().mockResolvedValue({ companyName: 'Test Co' }),
  formatCompanyAddress: vi.fn(() => ''),
}));
vi.mock('../customerService', () => ({
  customerService: { getCustomerByCode: vi.fn().mockResolvedValue(null) },
}));
vi.mock('../userService', () => ({
  userService: { getUserById: vi.fn().mockResolvedValue({ displayName: 'Staff' }) },
}));
vi.mock('../documentIndexService', () => ({
  documentIndexService: { list: vi.fn().mockResolvedValue([]) },
}));

import { pdfTemplateRenderer } from '../pdfTemplateRenderer';
import type { TextElement } from '../../modules/pdf-template-builder/types';

afterEach(() => {
  vi.restoreAllMocks();
});

function makePdf() {
  let fontSize = 10;
  const texts: string[] = [];
  return {
    texts,
    setFontSize: vi.fn((s: number) => { fontSize = s; }),
    getFontSize: () => fontSize,
    setFont: vi.fn(),
    setTextColor: vi.fn(),
    setDrawColor: vi.fn(),
    setLineWidth: vi.fn(),
    setFillColor: vi.fn(),
    text: vi.fn((s: unknown) => { texts.push(String(s)); }),
    rect: vi.fn(),
    line: vi.fn(),
    lines: vi.fn(),
    getTextWidth: (s: string) => String(s ?? '').length * fontSize * 0.5,
    internal: { pageSize: { width: 595, height: 842 } },
  } as any;
}

const NORMAL = { true: 'Normal', false: 'Abnormal' };

function tickBox(size: number, overrides: Partial<TextElement> = {}): TextElement {
  return {
    id: 'ins1',
    type: 'text',
    x: 100,
    y: 100,
    width: size,
    height: size,
    fontSize: 9,
    dataSource: { type: 'boolean', key: 'record.recordInputs.INS1' },
    ...overrides,
  } as TextElement;
}

const jobData = (ticked: boolean) => ({ record: { recordInputs: { INS1: ticked } } });

const resolve = (element: TextElement, ticked: boolean) =>
  (pdfTemplateRenderer as any).resolveTextElementContent(element, jobData(ticked), {});

function draw(element: TextElement, ticked: boolean) {
  const pdf = makePdf();
  const drawCheckbox = vi.spyOn(pdfTemplateRenderer as any, 'drawCheckbox');
  (pdfTemplateRenderer as any).renderTextElement(pdf, element, jobData(ticked), {});
  return { texts: pdf.texts, checkboxDrawn: drawCheckbox.mock.calls.length > 0 };
}

describe('booleanText: the element\'s own words', () => {
  it('prints "Normal" for true and "Abnormal" for false in a 60 pt box', () => {
    expect(resolve(tickBox(60, { booleanText: NORMAL }), true).text).toBe('Normal');
    expect(resolve(tickBox(60, { booleanText: NORMAL }), false).text).toBe('Abnormal');
    expect(draw(tickBox(60, { booleanText: NORMAL }), true).texts).toEqual(['Normal']);
    expect(draw(tickBox(60, { booleanText: NORMAL }), false).texts).toEqual(['Abnormal']);
  });

  it('even in an 18 x 18 box: the words, never the drawn checkbox', () => {
    for (const ticked of [true, false]) {
      const resolved = resolve(tickBox(18, { booleanText: NORMAL }), ticked);
      expect(resolved.renderAs).toBeUndefined();
      expect(resolved.text).toBe(ticked ? 'Normal' : 'Abnormal');

      const drawn = draw(tickBox(18, { booleanText: NORMAL }), ticked);
      expect(drawn.checkboxDrawn).toBe(false);
      expect(drawn.texts).toEqual([ticked ? 'Normal' : 'Abnormal']);
    }
  });

  it('a value that is not true / false is untouched by booleanText', () => {
    const el = tickBox(60, { booleanText: NORMAL });
    const text = (pdfTemplateRenderer as any).resolveTextElementContent(el, { record: { recordInputs: { INS1: 'seen' } } }, {}).text;
    expect(text).toBe('seen');
  });
});

describe('without booleanText: unchanged', () => {
  it('a 60 pt box prints "Yes" / "No"', () => {
    expect(resolve(tickBox(60), true).text).toBe('Yes');
    expect(resolve(tickBox(60), false).text).toBe('No');
    expect(draw(tickBox(60), false).texts).toEqual(['No']);
  });

  it('an 18 x 18 box draws a checkbox, ticked or not', () => {
    for (const ticked of [true, false]) {
      const resolved = resolve(tickBox(18), ticked);
      expect(resolved.renderAs).toBe('checkbox');
      expect(resolved.checked).toBe(ticked);
      const drawn = draw(tickBox(18), ticked);
      expect(drawn.checkboxDrawn).toBe(true);
      expect(drawn.texts).toEqual([]);
    }
  });

  it('a booleanText missing one of its words is ignored (today\'s output)', () => {
    const half = { true: 'Normal' } as unknown as TextElement['booleanText'];
    expect(resolve(tickBox(60, { booleanText: half }), false).text).toBe('No');
    expect(resolve(tickBox(18, { booleanText: half }), true).renderAs).toBe('checkbox');
  });
});
