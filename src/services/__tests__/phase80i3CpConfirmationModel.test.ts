/**
 * phase80i3CpConfirmationModel.test.ts
 *
 * Phase 80I3 Task 1 (1g-1l) - the pure model of the approver's formula
 * confirmation against the CP (cpConfirmationModel.ts): the rows of the three
 * real templates, latest and history, the V90 pre-fill, the blockers, the
 * input sent to confirmFormula, and the decimals text.
 */

import { describe, expect, it } from 'vitest';
import { buildCalculationInventory, type CalculationInventory } from '../templateVerification/calculationInventory';
import {
  CP_CONFIRMATION_TEXT,
  CP_TEXT_MAX_LENGTH,
  confirmBlockers,
  confirmationView,
  decimalsText,
  prefillClause,
  toConfirmationInput,
  type CpForm,
  type CpRow,
} from '../templateVerification/cpConfirmationModel';
import type { FormulaConfirmationInput } from '../templateVerificationService';
import { FORCE_REV3_TEMPLATE } from './fixtures/forceIso7500Rev3Template';
import { CROSSHEAD_REV2_TEMPLATE } from './fixtures/crossheadE2309Rev2Template';
import { CROSSHEAD_SPEED_CERT_TEMPLATE } from './fixtures/crossheadE2658CertificateTemplate';
import type { CpConfirmation } from '../../types/templateVerification';

const FORCE = buildCalculationInventory(FORCE_REV3_TEMPLATE);

function confirmation(itemKey: string, n: number, over: Partial<CpConfirmation> = {}): CpConfirmation {
  return {
    id: `${itemKey}_${n}`,
    itemKey,
    n,
    conforms: true,
    cpClause: `CP 7.${n}`,
    numberFormatJson: 'null',
    description: null,
    note: null,
    reason: n === 1 ? null : `replaces ${n - 1}`,
    confirmedBy: 'appr1',
    confirmedAt: new Date(Date.UTC(2026, 10, 22, 4, n)),
    ...over,
  };
}

const itemOf = (inventory: CalculationInventory, kind: 'column' | 'summary' | 'function') => {
  const item = inventory.items.find((i) => i.kind === kind);
  if (!item) throw new Error(`no ${kind} in the inventory`);
  return item;
};

const rowOf = (kind: 'column' | 'summary' | 'function', latest: CpConfirmation | null = null): CpRow => {
  const row = confirmationView(FORCE, []).rows.find((r) => r.kind === kind)!;
  return { ...row, latest };
};

const validForm = (over: Partial<CpForm> = {}): CpForm => ({
  conforms: true,
  cpClause: 'CP 7.2',
  description: '',
  note: '',
  reason: '',
  ...over,
});

// Type-level: the type imported from the service is the one confirmFormula takes.
const _typeCheck: FormulaConfirmationInput = toConfirmationInput(rowOf('column'), validForm());
void _typeCheck;

describe('80I3 1g - the rows of the three templates, no confirmations', () => {
  it.each([
    ['Force Rev.3', FORCE_REV3_TEMPLATE, 57],
    ['Crosshead E2309 Rev.2', CROSSHEAD_REV2_TEMPLATE, 46],
    ['Crosshead Speed E2658', CROSSHEAD_SPEED_CERT_TEMPLATE, 45],
  ] as const)('%s: %i rows in inventory order, 0 confirmed, no unknown keys', (_name, template, count) => {
    const inventory = buildCalculationInventory(template);
    const view = confirmationView(inventory, []);
    expect(view.rows).toHaveLength(count);
    expect(view.rows.map((r) => r.key)).toEqual(inventory.items.map((i) => i.key));
    expect(inventory.items.map((i) => i.order)).toEqual(inventory.items.map((_, index) => index));
    expect(view.totals).toEqual({ items: count, confirmed: 0, notConforming: 0 });
    expect(view.unknownKeys).toEqual([]);
    for (const [index, row] of view.rows.entries()) {
      const item = inventory.items[index];
      expect(row).toEqual({
        key: item.key,
        kind: item.kind,
        label: item.label,
        readable: item.readable,
        params: item.params,
        numberFormat: item.numberFormat,
        latest: null,
        history: [],
      });
    }
  });
});

describe('80I3 1h - latest and history', () => {
  const key = itemOf(FORCE, 'column').key;

  it('n 1, 2, 3 given out of order: latest n 3, history [1, 2]; counted once', () => {
    const view = confirmationView(FORCE, [confirmation(key, 2), confirmation(key, 3), confirmation(key, 1)]);
    const row = view.rows.find((r) => r.key === key)!;
    expect(row.latest?.n).toBe(3);
    expect(row.history.map((c) => c.n)).toEqual([1, 2]);
    expect(view.totals).toEqual({ items: 57, confirmed: 1, notConforming: 0 });
  });

  it('conforms false in the latest: notConforming 1, although n 1 was true', () => {
    const view = confirmationView(FORCE, [confirmation(key, 1), confirmation(key, 2, { conforms: false })]);
    expect(view.totals.notConforming).toBe(1);
    const earlierFalse = confirmationView(FORCE, [confirmation(key, 1, { conforms: false }), confirmation(key, 2)]);
    expect(earlierFalse.totals.notConforming).toBe(0);
  });

  it('a confirmation of an unknown key: listed once, sorted; no row changes', () => {
    const plain = confirmationView(FORCE, []);
    const view = confirmationView(FORCE, [confirmation('ZZ_GONE', 1), confirmation('AA_GONE', 1), confirmation('ZZ_GONE', 2)]);
    expect(view.unknownKeys).toEqual(['AA_GONE', 'ZZ_GONE']);
    expect(view.rows).toEqual(plain.rows);
    expect(view.totals).toEqual(plain.totals);
  });
});

describe('80I3 1i - prefillClause (V90)', () => {
  it('none: ""', () => {
    expect(prefillClause([])).toBe('');
  });

  it('three with different times: the newest one\'s clause', () => {
    const at = (minute: number) => new Date(Date.UTC(2026, 10, 22, 4, minute));
    expect(
      prefillClause([
        confirmation('A', 1, { cpClause: 'old', confirmedAt: at(1) }),
        confirmation('B', 1, { cpClause: 'newest', confirmedAt: at(9) }),
        confirmation('C', 1, { cpClause: 'middle', confirmedAt: at(5) }),
      ]),
    ).toBe('newest');
  });

  it('two with the same newest time: the later one in the array', () => {
    const at = new Date(Date.UTC(2026, 10, 22, 5, 0));
    expect(
      prefillClause([
        confirmation('A', 1, { cpClause: 'older', confirmedAt: new Date(Date.UTC(2026, 10, 22, 4, 0)) }),
        confirmation('B', 1, { cpClause: 'first', confirmedAt: at }),
        confirmation('C', 1, { cpClause: 'second', confirmedAt: at }),
      ]),
    ).toBe('second');
  });
});

describe('80I3 1j - confirmBlockers', () => {
  const T = CP_CONFIRMATION_TEXT;

  it('a valid form for a column, a summary and a function gives []', () => {
    expect(confirmBlockers(rowOf('column'), validForm(), true, 'draft')).toEqual([]);
    expect(confirmBlockers(rowOf('summary'), validForm(), true, 'prepared')).toEqual([]);
    expect(confirmBlockers(rowOf('function'), validForm({ description: 'Interpolates the table' }), true, 'draft')).toEqual([]);
  });

  it('each reason alone', () => {
    const column = rowOf('column');
    expect(confirmBlockers(column, validForm(), false, 'draft')).toEqual([T.noPermission]);
    expect(T.noPermission).toBe("You do not hold the permission 'templateVerification.approve'.");
    expect(confirmBlockers(column, validForm(), true, 'approved')).toEqual([T.notOpen]);
    expect(confirmBlockers(column, validForm(), true, 'draft')).toEqual([]);
    expect(confirmBlockers(column, validForm(), true, 'prepared')).toEqual([]);
    expect(confirmBlockers(column, validForm({ conforms: null }), true, 'draft')).toEqual([T.conformsNotChosen]);
    expect(confirmBlockers(column, validForm({ conforms: false }), true, 'draft')).toEqual([]);
    expect(confirmBlockers(column, validForm({ cpClause: '   ' }), true, 'draft')).toEqual([T.clauseBlank]);
    expect(confirmBlockers(column, validForm({ cpClause: ` ${'c'.repeat(301)} ` }), true, 'draft')).toEqual([T.clauseTooLong(301)]);
    expect(T.clauseTooLong(301)).toBe('The CP clause is 301 characters, over the 300 allowed.');
    expect(confirmBlockers(column, validForm({ cpClause: ` ${'c'.repeat(CP_TEXT_MAX_LENGTH)} ` }), true, 'draft')).toEqual([]);
    const fn = rowOf('function');
    expect(confirmBlockers(fn, validForm({ description: '  ' }), true, 'draft')).toEqual([T.descriptionBlank]);
    expect(confirmBlockers(fn, validForm({ description: 'd'.repeat(301) }), true, 'draft')).toEqual([T.descriptionTooLong(301)]);
    expect(confirmBlockers(column, validForm({ description: '' }), true, 'draft')).toEqual([]);
    expect(confirmBlockers(column, validForm({ note: 'n'.repeat(301) }), true, 'draft')).toEqual([T.noteTooLong(301)]);
    expect(confirmBlockers(column, validForm({ note: '   ' }), true, 'draft')).toEqual([]);
    // The reason is required only with a latest confirmation.
    expect(confirmBlockers(column, validForm({ reason: '' }), true, 'draft')).toEqual([]);
    const confirmed = rowOf('column', confirmation(column.key, 1));
    expect(confirmBlockers(confirmed, validForm({ reason: ' ' }), true, 'draft')).toEqual([T.reasonBlank]);
    expect(confirmBlockers(confirmed, validForm({ reason: 'r'.repeat(301) }), true, 'draft')).toEqual([T.reasonTooLong(301)]);
    expect(confirmBlockers(confirmed, validForm({ reason: 'Clause renumbered' }), true, 'draft')).toEqual([]);
  });

  it('every reason at once, in the stated order', () => {
    const confirmed = rowOf('function', confirmation(itemOf(FORCE, 'function').key, 1));
    expect(
      confirmBlockers(confirmed, { conforms: null, cpClause: '', description: '', note: 'n'.repeat(301), reason: '' }, false, 'approved'),
    ).toEqual([T.noPermission, T.notOpen, T.conformsNotChosen, T.clauseBlank, T.descriptionBlank, T.noteTooLong(301), T.reasonBlank]);
  });
});

describe('80I3 1k - toConfirmationInput', () => {
  it('a column: description null; a blank note null; the first: reason null; the clause trimmed', () => {
    expect(toConfirmationInput(rowOf('column'), validForm({ cpClause: '  CP 7.2  ', note: '   ', description: 'ignored' }))).toEqual({
      conforms: true,
      cpClause: 'CP 7.2',
      description: null,
      note: null,
      reason: null,
    });
  });

  it('a summary: description null; a note trimmed; conforms false', () => {
    expect(toConfirmationInput(rowOf('summary'), validForm({ conforms: false, note: ' see 7.3 ' }))).toEqual({
      conforms: false,
      cpClause: 'CP 7.2',
      description: null,
      note: 'see 7.3',
      reason: null,
    });
  });

  it('a function: the description trimmed; with a latest: the reason trimmed', () => {
    const fn = rowOf('function', confirmation(itemOf(FORCE, 'function').key, 1));
    expect(toConfirmationInput(fn, validForm({ description: '  Interpolates  ', reason: '  Clause renumbered ' }))).toEqual({
      conforms: true,
      cpClause: 'CP 7.2',
      description: 'Interpolates',
      note: null,
      reason: 'Clause renumbered',
    });
  });

  it('refuses a form confirmBlockers refuses', () => {
    expect(() => toConfirmationInput(rowOf('column'), validForm({ conforms: null }))).toThrow(CP_CONFIRMATION_TEXT.conformsNotChosen);
    expect(() => toConfirmationInput(rowOf('column'), validForm({ cpClause: ' ' }))).toThrow(CP_CONFIRMATION_TEXT.clauseBlank);
    expect(() => toConfirmationInput(rowOf('function'), validForm())).toThrow(CP_CONFIRMATION_TEXT.descriptionBlank);
    const confirmed = rowOf('column', confirmation(itemOf(FORCE, 'column').key, 1));
    expect(() => toConfirmationInput(confirmed, validForm())).toThrow(CP_CONFIRMATION_TEXT.reasonBlank);
  });
});

describe('80I3 1l - decimalsText', () => {
  it('null, fixed 0 / 1 / 3, scientific 2', () => {
    expect(decimalsText(null)).toBe('None set on the template');
    expect(decimalsText({ notation: 'fixed', decimals: 0 })).toBe('Fixed, 0 decimals');
    expect(decimalsText({ notation: 'fixed', decimals: 1 })).toBe('Fixed, 1 decimal');
    expect(decimalsText({ notation: 'fixed', decimals: 3 })).toBe('Fixed, 3 decimals');
    expect(decimalsText({ notation: 'scientific', decimals: 2 })).toBe('Scientific, 2 decimals');
  });
});
