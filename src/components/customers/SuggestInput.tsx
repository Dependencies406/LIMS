import React, { useEffect, useMemo, useRef, useState } from 'react';
import { filterSuggestions } from '../../utils/instrumentFieldSuggest';
import { lastPartQuery, replaceLastPart } from '../../utils/jobFieldSuggest';

interface SuggestInputProps {
  id?: string;
  className?: string;
  value: string;
  disabled?: boolean;
  readOnly?: boolean;
  onChange: (value: string) => void;
  /** Names to offer; [] = no pop-up. */
  suggestions: string[];
  // ── Phase 70B (all optional; leaving them out keeps the 68G behaviour) ──
  placeholder?: string;
  required?: boolean;
  /** Input type when not multiline. Default 'text'. */
  type?: 'text' | 'email';
  /** Renders a textarea instead of an input. */
  multiline?: boolean;
  /** Textarea rows (multiline only). */
  rows?: number;
  /** Focus on an EMPTY box opens the whole list (typing still filters). */
  showAllWhenEmpty?: boolean;
  /**
   * 'replace' (default): a pick replaces the whole text.
   * 'appendComma': matching uses the text after the last comma, and a pick
   * replaces only that part, joined with ", " (Accessories, R13 revised).
   */
  pickMode?: 'replace' | 'appendComma';
  onFocus?: () => void;
  /** Called after a pick, with the picked list entry. */
  onPicked?: (value: string) => void;
}

/**
 * Phase 68G — a text box with a pop-up of matching names, behaving like the
 * Job form's Manufacturer box: the list opens while typing (and on focus when
 * the box is not empty), shows names containing the typed text, and a click
 * on a name fills the box. Typed text is kept unless a name is picked (R39).
 * Stays a plain textbox (no role attribute).
 *
 * Phase 70B adds optional props for the Job form (placeholder, required, email
 * type, textarea, whole list on an empty box, comma pick, focus / pick
 * callbacks). Multi-line names keep their line breaks in the list.
 */
export const SuggestInput: React.FC<SuggestInputProps> = ({
  id,
  className,
  value,
  disabled,
  readOnly,
  onChange,
  suggestions,
  placeholder,
  required,
  type = 'text',
  multiline = false,
  rows,
  showAllWhenEmpty = false,
  pickMode = 'replace',
  onFocus,
  onPicked,
}) => {
  const [open, setOpen] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);

  const queryOf = (v: string) => (pickMode === 'appendComma' ? lastPartQuery(v) : v);
  /** True when this text should show a list: something to match, or an empty box with showAllWhenEmpty. */
  const wantsList = (v: string) => queryOf(v).trim().length > 0 || (showAllWhenEmpty && v.trim().length === 0);

  const query = queryOf(value);
  const matches = useMemo(() => {
    if (query.trim().length > 0) return filterSuggestions(suggestions, query);
    return showAllWhenEmpty && value.trim().length === 0 ? suggestions : [];
  }, [suggestions, query, showAllWhenEmpty, value]);

  // A mousedown outside this box closes its list (as the Job form's combos).
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (!wrapper.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const shown = open && !disabled && !readOnly && matches.length > 0 && wantsList(value);

  const common = {
    id,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      onChange(e.target.value);
      setOpen(wantsList(e.target.value));
    },
    onFocus: () => {
      if (wantsList(value)) setOpen(true);
      onFocus?.();
    },
    disabled,
    readOnly,
    required,
    placeholder,
    autoComplete: 'off',
    className,
  };

  return (
    <div className="relative" ref={wrapper}>
      {multiline ? <textarea {...common} rows={rows} /> : <input {...common} type={type} />}
      {shown ? (
        <ul
          className="absolute z-50 mt-1 max-h-52 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white py-1 shadow-lg"
          role="listbox"
        >
          {matches.map((m, i) => (
            <li key={`${i}-${m}`} role="option">
              <button
                type="button"
                className="w-full whitespace-pre-line px-3 py-2 text-left text-sm hover:bg-primary-50 focus:bg-primary-50 focus:outline-none"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(pickMode === 'appendComma' ? replaceLastPart(value, m) : m);
                  setOpen(false);
                  onPicked?.(m);
                }}
              >
                {m}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
};
