/** @vitest-environment jsdom */
/**
 * phase58bRecordInputGroups.test.tsx
 *
 * Phase 58B — RecordInputsBlock shows its fields in three groups taken from
 * the template: required checkboxes (machine condition, status line at the
 * end), other checkboxes (calibration runs), text fields (note). Display only:
 * the Normal/Abnormal rule and the onChange/onTextBlur calls are unchanged.
 * Case (a) uses the real Force fixture inputs (6 required, 3 optional) plus a
 * note, since the fixture itself has no text field.
 */

import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, cleanup, screen, fireEvent, within } from '@testing-library/react';
import { RecordInputsBlock } from '../RecordInputsBlock';
import type { RecordInputField } from '../../../../types';
import { FORCE_RECORD_INPUTS } from '../../../../services/__tests__/fixtures/forceIso7500Template';

afterEach(cleanup);

const MACHINE = 'Machine condition / ตรวจสภาพเครื่อง (ต้องติ๊กครบ)';
const RUNS = 'Calibration runs / รอบการสอบเทียบ';
const NOTE = 'Note / หมายเหตุ';

const NOTE_FIELD: RecordInputField = { id: 'NOTE', label: 'Note', type: 'text' };
const FORCE_FIELDS: RecordInputField[] = [...FORCE_RECORD_INPUTS, NOTE_FIELD];
const OPTIONAL_ONLY: RecordInputField[] = FORCE_RECORD_INPUTS.filter((f) => !f.mustBeTicked);
const REQUIRED_IDS = FORCE_RECORD_INPUTS.filter((f) => f.mustBeTicked).map((f) => f.id);

function renderBlock(
  fields: RecordInputField[],
  values: Record<string, boolean | string> = {},
  extra: Partial<{ isReadOnly: boolean; onChange: () => void; onTextBlur: () => void }> = {},
) {
  return render(
    <RecordInputsBlock
      fields={fields}
      values={values}
      isReadOnly={extra.isReadOnly ?? false}
      onChange={extra.onChange ?? vi.fn()}
      onTextBlur={extra.onTextBlur ?? vi.fn()}
    />,
  );
}

const headings = () => [MACHINE, RUNS, NOTE].filter((h) => screen.queryByText(h) !== null);
const labelsIn = (key: string) =>
  Array.from(screen.getByTestId(`record-inputs-group-${key}`).querySelectorAll('label')).map(
    (label) => label.querySelector('span')!.textContent,
  );
const allTicked = (ids: string[]) => Object.fromEntries(ids.map((id) => [id, true]));

describe('Phase 58B — record inputs grouped', () => {
  it('a. Force-like fields: three headings in order, each field under its heading in template order', () => {
    renderBlock(FORCE_FIELDS);
    expect(headings()).toEqual([MACHINE, RUNS, NOTE]);
    const groups = screen.getByTestId('record-inputs-block').querySelectorAll('section');
    expect(Array.from(groups).map((g) => g.getAttribute('data-testid'))).toEqual([
      'record-inputs-group-machine',
      'record-inputs-group-runs',
      'record-inputs-group-note',
    ]);
    expect(labelsIn('machine')).toEqual(FORCE_RECORD_INPUTS.slice(0, 6).map((f) => f.label));
    expect(labelsIn('runs')).toEqual(['Tension performed', 'Compression performed', 'Customer requested reverse run 3′']);
    expect(labelsIn('note')).toEqual(['Note']);
    // Divider above the 2nd and 3rd group, not the first.
    expect(groups[0].className).not.toContain('border-t');
    expect(groups[1].className).toContain('border-t border-gray-200');
    expect(groups[2].className).toContain('border-t border-gray-200');
    // Status line is the last thing in the machine group; "(required)" kept on the six.
    const machine = screen.getByTestId('record-inputs-group-machine');
    expect(machine.lastElementChild).toBe(screen.getByTestId('machine-condition'));
    expect(within(machine).getAllByText('(required)')).toHaveLength(6);
    expect(within(screen.getByTestId('record-inputs-group-runs')).queryByText('(required)')).toBeNull();
  });

  it('b. only optional checkboxes: no machine heading, status line still shown after the groups', () => {
    renderBlock(OPTIONAL_ONLY);
    expect(headings()).toEqual([RUNS]);
    const status = screen.getByTestId('machine-condition');
    expect(status.textContent).toBe('Machine condition: Normal');
    expect(screen.getByTestId('record-inputs-block').lastElementChild).toBe(status);
    expect(screen.getByTestId('record-inputs-group-runs').className).not.toContain('border-t');
  });

  it('c. only text fields: only the Note heading', () => {
    renderBlock([NOTE_FIELD, { id: 'OP', label: 'Operator', type: 'text' }]);
    expect(headings()).toEqual([NOTE]);
    expect(labelsIn('note')).toEqual(['Note', 'Operator']);
  });

  it('d. no fields: renders nothing', () => {
    const { container } = renderBlock([]);
    expect(container.innerHTML).toBe('');
  });

  it('e. Normal/Abnormal follows the required boxes only', () => {
    const { rerender } = renderBlock(FORCE_FIELDS, {});
    expect(screen.getByTestId('machine-condition').textContent).toBe('Abnormal: cannot commit');

    const props = { fields: FORCE_FIELDS, isReadOnly: false, onChange: vi.fn(), onTextBlur: vi.fn() };
    const fiveTicked = allTicked(REQUIRED_IDS.slice(0, 5));
    rerender(<RecordInputsBlock {...props} values={{ ...fiveTicked, TENS: true, COMP: true, REV: true }} />);
    expect(screen.getByTestId('machine-condition').textContent).toBe('Abnormal: cannot commit');

    rerender(<RecordInputsBlock {...props} values={allTicked(REQUIRED_IDS)} />);
    expect(screen.getByTestId('machine-condition').textContent).toBe('Machine condition: Normal');

    rerender(<RecordInputsBlock {...props} values={{ ...allTicked(REQUIRED_IDS), TENS: true, REV: true }} />);
    expect(screen.getByTestId('machine-condition').textContent).toBe('Machine condition: Normal');
  });

  it('f. ticking calls onChange(id, true, true); text blur calls onTextBlur', () => {
    const onChange = vi.fn();
    const onTextBlur = vi.fn();
    renderBlock(FORCE_FIELDS, {}, { onChange, onTextBlur });
    fireEvent.click(screen.getByRole('checkbox', { name: /Tension performed/ }));
    expect(onChange).toHaveBeenCalledWith('TENS', true, true);
    fireEvent.click(screen.getByRole('checkbox', { name: /^No cracks/ }));
    expect(onChange).toHaveBeenCalledWith('INS1', true, true);

    const note = screen.getByRole('textbox');
    fireEvent.change(note, { target: { value: 'ok' } });
    expect(onChange).toHaveBeenCalledWith('NOTE', 'ok', false);
    expect(onTextBlur).not.toHaveBeenCalled();
    fireEvent.blur(note);
    expect(onTextBlur).toHaveBeenCalledTimes(1);
  });

  it('g. read-only: checkboxes disabled, text shows its value or "—"', () => {
    renderBlock(
      [...FORCE_FIELDS, { id: 'OP', label: 'Operator', type: 'text' }],
      { ...allTicked(REQUIRED_IDS), NOTE: 'all fine' },
      { isReadOnly: true },
    );
    const boxes = screen.getAllByRole('checkbox');
    expect(boxes).toHaveLength(9);
    boxes.forEach((box) => expect((box as HTMLInputElement).disabled).toBe(true));
    expect(screen.queryByRole('textbox')).toBeNull();
    const note = screen.getByTestId('record-inputs-group-note');
    expect(within(note).getByText('all fine')).toBeTruthy();
    expect(within(note).getByText('—')).toBeTruthy();
  });
});
