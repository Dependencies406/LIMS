/**
 * TemplateVerificationCpConfirmation.tsx
 *
 * Phase 80I3 Task 2a (owner rulings V6, V20, V41, V51, V54, V89, V90): the
 * approver's confirmation, formula by formula, that each formula of the
 * template's calculation inventory (and its template decimals) is correct per
 * the lab's Calibration Procedure (CP). TemplateVerificationPage.tsx shows this
 * section on a draft (after the preparer's part, whether or not the sets are
 * locked), on a prepared record (under the "Prepared by" line) and, read only,
 * on an approved one (80I3B, V96).
 *
 *   - Every signed-in user sees the rows; the forms are there only for a
 *     holder of templateVerification.approve while the record is a draft or
 *     prepared (V89).
 *   - Each formula is confirmed by its own press; there is no "confirm all"
 *     (V90). The CP clause box shows the clause of the record's most recent
 *     confirmation until the user types in it (V90).
 *   - "Does not conform" may be answered (V54); such a row is shown in red.
 *   - Confirm formula is disabled while confirmBlockers gives a reason, every
 *     reason written under it; the request is built by toConfirmationInput.
 * Phase 80J2 (V116): the CP code and issue line for every user; for a holder of approve while the record is a draft
 * or prepared, its box and "Save CP code" (templateVerificationService.setCpCode, cpCodeBlockers).
 *
 * BLIND (V52): this section reads ONLY record.id, record.status, record.cpCode and the
 * snapshot (the `template` prop, parsed from record.snapshotJson), and the
 * confirmations from getConfirmations. It never reads planJson,
 * generatedReportJson, setsJson, conclusionJson, the hand values or any value
 * the app calculated: the preparer uses the same page while entering hand
 * values blind.
 *
 * Firestore only through templateVerificationService.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { templateVerificationService } from '../services/templateVerificationService';
import { buildCalculationInventory } from '../services/templateVerification/calculationInventory';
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
} from '../services/templateVerification/cpConfirmationModel';
import { CP_CODE_TEXT, cpCodeBlockers } from '../services/templateVerification/cpCodeModel';
import { useToast } from '../hooks/useToast';
import type { RecorderTemplate } from '../types';
import type { CpConfirmation, TemplateVerification } from '../types/templateVerification';

const BUTTON = 'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors disabled:opacity-40';
const PRIMARY = `${BUTTON} bg-primary-600 text-white hover:bg-primary-700`;
const SECONDARY = `${BUTTON} border border-gray-200 text-gray-700 hover:bg-gray-50`;

/** The sentences this section writes besides confirmBlockers' (docs/PHASE_80I3_RESULT.md section 5). */
export const CP_SECTION_TEXT = {
  heading: 'Formula confirmation against the CP',
  loading: 'Loading confirmations...',
  loadFailed: (message: string): string => `The confirmations could not be loaded: ${message}`,
  unknownKeys: (keys: string[]): string => `Confirmations of formulas not in this template: ${keys.join(', ')}.`,
  totals: (confirmed: number, items: number): string => `${confirmed} / ${items} formulas confirmed`,
  notConforming: (n: number): string => ` · ${n} do not conform to the CP`,
  conforms: 'Conforms to the CP',
  doesNotConform: 'Does not conform to the CP',
  confirmed: (label: string): string => `Formula '${label}' confirmed.`,
  descriptionHint: 'What the function does',
} as const;

const KIND_TEXT: Record<CpRow['kind'], string> = { column: 'Column', summary: 'Summary', function: 'Function' };

/** The page's date format (TemplateVerificationPage.tsx `when`), duplicated here. */
function when(date: Date): string {
  return date.toLocaleString();
}

const messageOf = (e: any): string => e?.message ?? String(e);

/** A row's form, with whether the user has typed in its CP clause box (V90). */
type RowForm = CpForm & { clauseTyped: boolean };

const EMPTY_FORM: RowForm = { conforms: null, cpClause: '', description: '', note: '', reason: '', clauseTyped: false };

/** The formula as text: for a function `name(param, ...)` then its body; otherwise the readable form. */
function formulaText(row: CpRow): string {
  return row.kind === 'function' ? `${row.label}(${row.params.join(', ')})\n${row.readable}` : row.readable;
}

/** One confirmation's fields (the latest, or an earlier one marked "(replaced)"). */
const ConfirmationDetails: React.FC<{
  confirmation: CpConfirmation;
  kind: CpRow['kind'];
  replaced: boolean;
  userName: (uid: string | null) => string;
}> = ({ confirmation, kind, replaced, userName }) => (
  <div className={replaced ? 'text-xs text-gray-500 space-y-0.5' : 'text-sm text-gray-700 space-y-0.5'} data-testid={replaced ? 'cp-history' : 'cp-latest'}>
    <p className={confirmation.conforms ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>
      {replaced ? '(replaced) ' : ''}
      {confirmation.conforms ? CP_SECTION_TEXT.conforms : CP_SECTION_TEXT.doesNotConform}
    </p>
    <p>CP clause: {confirmation.cpClause}</p>
    {kind === 'function' && confirmation.description !== null && <p>Description: {confirmation.description}</p>}
    {confirmation.note !== null && <p>Note: {confirmation.note}</p>}
    <p>
      Confirmed by {userName(confirmation.confirmedBy)} on {when(confirmation.confirmedAt)}
    </p>
    {confirmation.n >= 2 && confirmation.reason !== null && <p>Reason: {confirmation.reason}</p>}
  </div>
);

/** A text box with its count against CP_TEXT_MAX_LENGTH. */
const TextBox: React.FC<{
  title: string;
  hint?: string;
  value: string;
  onChange: (text: string) => void;
  disabled: boolean;
}> = ({ title, hint, value, onChange, disabled }) => {
  const length = value.trim().length;
  const tooLong = length > CP_TEXT_MAX_LENGTH;
  return (
    <div className="space-y-0.5">
      <label className="block text-xs font-medium text-gray-800">
        {title}
        <input
          type="text"
          className={`input text-sm mt-1 w-full ${tooLong ? 'border-red-400' : ''}`}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
      <p className={`text-xs ${tooLong ? 'text-red-600' : 'text-gray-400'}`}>
        {length} of {CP_TEXT_MAX_LENGTH} characters
      </p>
    </div>
  );
};

export const CpConfirmationSection: React.FC<{
  record: TemplateVerification;
  /** The page's snapshot (parsed from record.snapshotJson). */
  template: RecorderTemplate;
  canApprove: boolean;
  uid: string;
  userName: (uid: string | null) => string;
  /** 80I3B 2b: called with what each load sets (the list, or null on failure). */
  onConfirmationsChange?: (confirmations: CpConfirmation[] | null) => void;
  /** 80J2 4a: called after a saved CP code (the page reloads the record). */
  onRecordChanged?: () => Promise<unknown>;
}> = ({ record, template, canApprove, uid, userName, onConfirmationsChange, onRecordChanged }) => {
  const { success, error: showError } = useToast();
  const notifyConfirmations = useRef(onConfirmationsChange);
  notifyConfirmations.current = onConfirmationsChange;
  // As the service's inventoryOf: the inventory of the record's snapshot.
  const inventory = useMemo(() => buildCalculationInventory(template), [template]);
  const [confirmations, setConfirmations] = useState<CpConfirmation[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [forms, setForms] = useState<Record<string, RowForm>>({});
  // Confirmed rows whose "Change confirmation" form is open.
  const [changing, setChanging] = useState<Record<string, boolean>>({});
  const [pressing, setPressing] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  // 80J2: the CP code typed (null = nothing typed: the box shows the saved code) and whether its save runs.
  const [codeTyped, setCodeTyped] = useState<string | null>(null);
  const [savingCode, setSavingCode] = useState(false);

  const recordId = record.id;
  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await templateVerificationService.getConfirmations(recordId);
      setConfirmations(list);
      notifyConfirmations.current?.(list);
    } catch (e: any) {
      setConfirmations(null);
      notifyConfirmations.current?.(null);
      setLoadError(messageOf(e));
    } finally {
      setLoading(false);
    }
  }, [recordId]);

  useEffect(() => {
    load();
  }, [load]);

  const view = useMemo(() => (confirmations === null ? null : confirmationView(inventory, confirmations)), [inventory, confirmations]);
  const prefill = useMemo(() => prefillClause(confirmations ?? []), [confirmations]);
  const open = record.status === 'draft' || record.status === 'prepared';
  const withForms = canApprove && open;
  const busy = pressing !== null;

  const formOf = (key: string): RowForm => forms[key] ?? EMPTY_FORM;
  /** The form as it is sent: an untouched CP clause box holds the pre-fill. */
  const effectiveForm = (key: string): CpForm => {
    const { clauseTyped, ...form } = formOf(key);
    return { ...form, cpClause: clauseTyped ? form.cpClause : prefill };
  };
  const edit = (key: string, change: Partial<RowForm>) =>
    setForms((all) => ({ ...all, [key]: { ...(all[key] ?? EMPTY_FORM), ...change } }));
  const dropForm = (key: string) => {
    setForms((all) => {
      const rest = { ...all };
      delete rest[key];
      return rest;
    });
    setChanging((all) => {
      const rest = { ...all };
      delete rest[key];
      return rest;
    });
  };

  /** One press: on success the row's form is cleared and closed; on a refusal every typed text stays. */
  const press = async (row: CpRow) => {
    if (busy) return;
    setPressing(row.key);
    setRefusal(null);
    try {
      const input = toConfirmationInput(row, effectiveForm(row.key));
      await templateVerificationService.confirmFormula(record.id, row.key, input, uid);
      dropForm(row.key);
      success(CP_SECTION_TEXT.confirmed(row.label));
    } catch (e: any) {
      const message = messageOf(e);
      setRefusal(message);
      showError(message, 10000);
    }
    try {
      await load();
    } finally {
      setPressing(null);
    }
  };

  const savedCode = record.cpCode ?? null;
  const codeBox = codeTyped ?? savedCode ?? '';
  const codeBlockers = cpCodeBlockers(codeBox, savedCode, record.status);

  /** 80J2 (V116): on success the typed text is cleared (the box shows the saved code); on a refusal it stays. */
  const saveCode = async () => {
    if (busy || savingCode) return;
    setSavingCode(true);
    setRefusal(null);
    try {
      try {
        await templateVerificationService.setCpCode(record.id, codeBox, uid);
      } catch (e: any) {
        const message = messageOf(e);
        setRefusal(message);
        showError(message, 10000);
        return;
      }
      success(CP_CODE_TEXT.saved);
      setCodeTyped(null);
      await onRecordChanged?.();
    } finally {
      setSavingCode(false);
    }
  };

  const renderForm = (row: CpRow) => {
    const form = formOf(row.key);
    const shownClause = form.clauseTyped ? form.cpClause : prefill;
    const blockers = confirmBlockers(row, effectiveForm(row.key), canApprove, record.status);
    const name = `cp-conforms-${row.key}`;
    return (
      <div className="space-y-2 border-t border-gray-100 pt-2" data-testid="cp-form">
        <div className="flex items-center gap-4 flex-wrap text-sm">
          <label className="inline-flex items-center gap-1">
            <input
              type="radio"
              name={name}
              checked={form.conforms === true}
              disabled={busy}
              onChange={() => edit(row.key, { conforms: true })}
            />
            Conforms to the CP
          </label>
          <label className="inline-flex items-center gap-1">
            <input
              type="radio"
              name={name}
              checked={form.conforms === false}
              disabled={busy}
              onChange={() => edit(row.key, { conforms: false })}
            />
            Does not conform
          </label>
        </div>
        <TextBox
          title="CP clause"
          value={shownClause}
          disabled={busy}
          onChange={(text) => edit(row.key, { cpClause: text, clauseTyped: true })}
        />
        {row.kind === 'function' && (
          <TextBox
            title="Description"
            hint={CP_SECTION_TEXT.descriptionHint}
            value={form.description}
            disabled={busy}
            onChange={(text) => edit(row.key, { description: text })}
          />
        )}
        <TextBox title="Note (optional)" value={form.note} disabled={busy} onChange={(text) => edit(row.key, { note: text })} />
        {row.latest !== null && (
          <TextBox title="Reason" value={form.reason} disabled={busy} onChange={(text) => edit(row.key, { reason: text })} />
        )}
        <div className="flex items-center gap-2 flex-wrap">
          <button type="button" className={PRIMARY} onClick={() => press(row)} disabled={busy || blockers.length > 0}>
            Confirm formula
          </button>
          {row.latest !== null && (
            <button type="button" className={SECONDARY} onClick={() => dropForm(row.key)} disabled={busy}>
              Cancel
            </button>
          )}
        </div>
        {blockers.length > 0 && (
          <ul className="text-xs text-gray-600 list-disc pl-5" data-testid="cp-blockers">
            {blockers.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <section className="space-y-3 border-t border-gray-100 pt-4" aria-label={CP_SECTION_TEXT.heading}>
      <h3 className="text-sm font-semibold text-gray-900">{CP_SECTION_TEXT.heading}</h3>
      <div className="space-y-2" data-testid="cp-code">
        <p className="text-sm text-gray-700" data-testid="cp-code-line">
          {CP_CODE_TEXT.line(savedCode)}
        </p>
        {withForms && (
          <>
            <TextBox
              title={CP_CODE_TEXT.label}
              hint={CP_CODE_TEXT.hint}
              value={codeBox}
              disabled={busy || savingCode}
              onChange={(text) => setCodeTyped(text)}
            />
            <button
              type="button"
              className={PRIMARY}
              onClick={() => saveCode()}
              disabled={busy || savingCode || codeBlockers.length > 0}
            >
              Save CP code
            </button>
            {codeBlockers.length > 0 && (
              <ul className="text-xs text-gray-600 list-disc pl-5" data-testid="cp-code-blockers">
                {codeBlockers.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
      {!canApprove && open && <p className="text-sm text-gray-600">{CP_CONFIRMATION_TEXT.noPermission}</p>}

      {loadError !== null && (
        <div className="space-y-2" data-testid="cp-load-error">
          <p className="text-sm text-red-600">{CP_SECTION_TEXT.loadFailed(loadError)}</p>
          <button type="button" className={SECONDARY} onClick={() => load()} disabled={loading}>
            Reload confirmations
          </button>
        </div>
      )}
      {view === null && loading && <p className="text-sm text-gray-500">{CP_SECTION_TEXT.loading}</p>}

      {refusal && (
        <p className="text-sm text-red-600 border border-red-200 bg-red-50 rounded-lg px-3 py-2" data-testid="cp-refusal">
          {refusal}
        </p>
      )}

      {view !== null && (
        <>
          <p className="text-sm text-gray-700" data-testid="cp-totals">
            {CP_SECTION_TEXT.totals(view.totals.confirmed, view.totals.items)}
            {view.totals.notConforming > 0 && <span className="text-red-700">{CP_SECTION_TEXT.notConforming(view.totals.notConforming)}</span>}
          </p>
          {view.unknownKeys.length > 0 && <p className="text-sm text-red-600">{CP_SECTION_TEXT.unknownKeys(view.unknownKeys)}</p>}
          <ol className="space-y-2">
            {view.rows.map((row) => {
              const red = row.latest !== null && !row.latest.conforms;
              return (
                <li
                  key={row.key}
                  className={`rounded-lg border p-3 space-y-2 ${red ? 'border-red-200 bg-red-50' : 'border-gray-200'}`}
                  data-testid="cp-row"
                >
                  <div className="flex items-baseline gap-2 flex-wrap">
                    <span className="text-sm font-medium text-gray-900">{row.label}</span>
                    <span className="text-xs text-gray-500">{KIND_TEXT[row.kind]}</span>
                  </div>
                  <pre className="font-mono text-xs whitespace-pre-wrap break-words bg-gray-50 border border-gray-100 rounded p-2" data-testid="cp-formula">
                    {formulaText(row)}
                  </pre>
                  <p className="text-xs text-gray-600">Template decimals: {decimalsText(row.numberFormat)}</p>
                  {row.latest !== null && <ConfirmationDetails confirmation={row.latest} kind={row.kind} replaced={false} userName={userName} />}
                  {row.history.map((earlier) => (
                    <ConfirmationDetails key={earlier.id} confirmation={earlier} kind={row.kind} replaced userName={userName} />
                  ))}
                  {withForms &&
                    (row.latest === null || changing[row.key] ? (
                      renderForm(row)
                    ) : (
                      <button
                        type="button"
                        className={SECONDARY}
                        onClick={() => setChanging((all) => ({ ...all, [row.key]: true }))}
                        disabled={busy}
                      >
                        Change confirmation
                      </button>
                    ))}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </section>
  );
};
