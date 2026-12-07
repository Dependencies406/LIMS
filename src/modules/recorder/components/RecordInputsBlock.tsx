/**
 * RecordInputsBlock.tsx
 *
 * Phase 49D — "Record inputs": the template's per-record checkboxes and text
 * fields, in template order, above the Environment block. A `mustBeTicked`
 * checkbox left unticked means the machine's condition is Abnormal, and
 * commitRecord refuses the record; the status line says so up front.
 * Renders nothing for a template without record inputs.
 *
 * Phase 49J: moved here unchanged from RecordEntryPage so the builder's Test
 * Data can show the same block. `showVariableNames` (Test Data only, default
 * off) adds each checkbox's formula name, REC_<ID>, in small grey text under
 * its label; with it off the block is exactly as the record page had it.
 *
 * Phase 58B: display-only grouping, assigned from the template. Required
 * checkboxes (machine condition, status line at the end), other checkboxes
 * (calibration runs), then text fields (note). Template order inside each
 * group; an empty group is not shown. If there are no required checkboxes the
 * status line stays after all groups.
 *
 * Phase 88A: a number field (REC_<ID>, typed once per record) is a box like a
 * direction input's — decimal keyboard, red "not a number" while it does not
 * parse — in its own group between the runs and the note. Typing is local;
 * blur saves, as a text field. Read-only it shows the frozen number. A
 * template without number fields renders exactly as before.
 */

import React from 'react';
import type { RecordInputField, RecordInputValue } from '../../../types';
import { parseRecordNumberInput } from '../../../services/recordEnvironment';

export function RecordInputsBlock({
  fields,
  values,
  isReadOnly,
  onChange,
  onTextBlur,
  showVariableNames = false,
}: {
  fields: RecordInputField[];
  values: Record<string, RecordInputValue>;
  isReadOnly: boolean;
  onChange: (fieldId: string, value: boolean | string, persist: boolean) => void;
  onTextBlur: () => void;
  showVariableNames?: boolean;
}) {
  if (fields.length === 0) return null;
  const isNormal = fields.every(
    (field) => field.type !== 'checkbox' || !field.mustBeTicked || values[field.id] === true,
  );
  const statusLine = (
    <p className={`text-sm font-semibold ${isNormal ? 'text-green-700' : 'text-red-700'}`} data-testid="machine-condition">
      {isNormal ? 'Machine condition: Normal' : 'Abnormal: cannot commit'}
    </p>
  );
  const groups = [
    {
      key: 'machine',
      heading: 'Machine condition / ตรวจสภาพเครื่อง (ต้องติ๊กครบ)',
      fields: fields.filter((field) => field.type === 'checkbox' && field.mustBeTicked),
    },
    {
      key: 'runs',
      heading: 'Calibration runs / รอบการสอบเทียบ',
      fields: fields.filter((field) => field.type === 'checkbox' && !field.mustBeTicked),
    },
    {
      key: 'numbers',
      heading: 'Values / ค่าที่บันทึก',
      fields: fields.filter((field) => field.type === 'number'),
    },
    {
      key: 'note',
      heading: 'Note / หมายเหตุ',
      fields: fields.filter((field) => field.type !== 'checkbox' && field.type !== 'number'),
    },
  ].filter((group) => group.fields.length > 0);
  const statusInMachineGroup = groups[0].key === 'machine';

  const renderNumberField = (field: RecordInputField) => {
    const value = values[field.id];
    const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value : '';
    const notANumber = text.trim() !== '' && parseRecordNumberInput(text) === null;
    return (
      <div key={field.id} className="flex flex-col gap-0.5">
        <label className="flex items-center gap-2 text-sm text-gray-800">
          {showVariableNames ? (
            <span className="min-w-[80px]">
              <span className="block font-medium">{field.label}</span>
              <span className="block font-mono text-[10px] text-gray-400">REC_{field.id}</span>
            </span>
          ) : (
            <span className="min-w-[80px] font-medium">{field.label}</span>
          )}
          {isReadOnly ? (
            <span className="text-gray-700" data-testid={`frozen-record-input-${field.id}`}>{text !== '' ? text : '—'}</span>
          ) : (
            <input
              type="text"
              inputMode="decimal"
              aria-label={field.label}
              aria-invalid={notANumber}
              value={text}
              onChange={(e) => onChange(field.id, e.target.value, false)}
              onBlur={onTextBlur}
              className={`w-32 border rounded px-2 py-1 text-sm bg-yellow-50 ${notANumber ? 'border-red-500' : 'border-gray-300'}`}
            />
          )}
        </label>
        {!isReadOnly && notANumber && <span className="text-xs text-red-600">not a number</span>}
      </div>
    );
  };

  const renderField = (field: RecordInputField) =>
    field.type === 'number' ? renderNumberField(field) : field.type === 'checkbox' ? (
      <label key={field.id} className="flex items-center gap-2 text-sm text-gray-800">
        <input
          type="checkbox"
          checked={values[field.id] === true}
          disabled={isReadOnly}
          onChange={(e) => onChange(field.id, e.target.checked, true)}
          className="h-4 w-4 rounded border-gray-300"
        />
        {showVariableNames ? (
          <span>
            <span className="block">{field.label}</span>
            <span className="block font-mono text-[10px] text-gray-400">REC_{field.id}</span>
          </span>
        ) : (
          <span>{field.label}</span>
        )}
        {field.mustBeTicked && <span className="text-xs font-medium text-red-600">(required)</span>}
      </label>
    ) : (
      <label key={field.id} className="flex items-center gap-2 text-sm text-gray-800">
        <span className="min-w-[80px] font-medium">{field.label}</span>
        {isReadOnly ? (
          <span className="text-gray-700">{typeof values[field.id] === 'string' && values[field.id] ? values[field.id] : '—'}</span>
        ) : (
          <input
            type="text"
            value={typeof values[field.id] === 'string' ? (values[field.id] as string) : ''}
            onChange={(e) => onChange(field.id, e.target.value, false)}
            onBlur={onTextBlur}
            className="flex-1 max-w-md border border-gray-300 rounded px-2 py-1 text-sm bg-yellow-50"
          />
        )}
      </label>
    );

  return (
    <div className="border border-gray-200 rounded-lg p-4 space-y-3" data-testid="record-inputs-block">
      <p className="text-sm font-bold text-gray-900">Record inputs / ข้อมูลประจำใบบันทึก</p>
      {groups.map((group, index) => (
        <section
          key={group.key}
          className={`space-y-2${index > 0 ? ' border-t border-gray-200 pt-3' : ''}`}
          data-testid={`record-inputs-group-${group.key}`}
        >
          <p className="text-xs font-bold text-gray-700">{group.heading}</p>
          <div className="space-y-2">{group.fields.map(renderField)}</div>
          {group.key === 'machine' && statusLine}
        </section>
      ))}
      {!statusInMachineGroup && statusLine}
    </div>
  );
}
