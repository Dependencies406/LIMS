/**
 * dossierView.ts
 *
 * Phase 79B: reads a stored Validation Dossier back into the form the screen
 * shows (ADR-018 D11, owner ruling R16). The dossier keeps everything as JSON
 * text (validationDossierBuild.ts); this file parses it, puts each trace
 * document under the case and direction that list it, and finds the entry a
 * cut trace reference ("see row 3, M_F1") names.
 *
 * Pure: no Firestore, no React, no arithmetic on any value. It parses, groups
 * and looks up. Anything it cannot place exactly is refused with an Error that
 * names the dossier and the id, never guessed: the screen shows evidence to a
 * signer, and a wrong line shown under a right number would be silent.
 */

import type { RecorderTemplate } from '../types';
import type { DossierCaseEvidence, DossierDirectionTrace, ValidationDossier } from '../types/validationDossier';
import type { ComparisonLine, ReferenceCase, ReferenceCaseRun } from './referenceCaseComparison';
import type { DossierComputedNode, DossierTrace, DossierTraceRef } from './dossierTrace';

export interface DossierDirectionView {
  traceDocId: string;
  directionId: string;
  directionLabel: string;
  trace: DossierTrace;
  /**
   * Owner ruling (79B stop 2, Option A): the keys (`${sectionId}_${columnId}`) of the
   * dossier snapshot's columns that are NOT formula columns - entered columns such as
   * M_PT. The trace stores formula cells only, so a line on one of these has no trace.
   */
  enteredColumnKeys: string[];
}

export interface DossierCaseView {
  evidence: DossierCaseEvidence;
  referenceCase: ReferenceCase;
  run: ReferenceCaseRun;
  /** In the order of `evidence.traceDocIds`. */
  directions: DossierDirectionView[];
}

/**
 * Per case, in `dossier.cases` order: the stored evidence, its parsed case and
 * run, and its trace documents (parsed) in `traceDocIds` order. Throws when a
 * listed trace document is missing, when a trace document is listed by no case
 * (or by a case it does not belong to), or when a JSON text does not parse
 * (snapshotJson included: it says which columns are entered).
 */
export function readDossierView(dossier: ValidationDossier, traces: DossierDirectionTrace[]): DossierCaseView[] {
  const snapshot = parseJson<RecorderTemplate>(dossier.id, 'snapshotJson', dossier.snapshotJson);
  const enteredColumnKeys = enteredColumnsOf(snapshot);
  const byId = new Map(traces.map((trace): [string, DossierDirectionTrace] => [trace.id, trace]));
  const listed = new Set(dossier.cases.flatMap((c) => c.traceDocIds));
  for (const trace of traces) {
    if (!listed.has(trace.id)) {
      throw new Error(`Validation record '${dossier.id}': trace document '${trace.id}' is not listed by any case.`);
    }
  }

  return dossier.cases.map((evidence) => ({
    evidence,
    referenceCase: parseJson<ReferenceCase>(dossier.id, `referenceCaseJson of case '${evidence.caseId}'`, evidence.referenceCaseJson),
    run: parseJson<ReferenceCaseRun>(dossier.id, `runJson of case '${evidence.caseId}'`, evidence.runJson),
    directions: evidence.traceDocIds.map((traceDocId): DossierDirectionView => {
      const trace = byId.get(traceDocId);
      if (!trace) {
        throw new Error(
          `Validation record '${dossier.id}': case '${evidence.caseId}' lists trace document '${traceDocId}', which was not found.`,
        );
      }
      if (trace.caseId !== evidence.caseId) {
        throw new Error(
          `Validation record '${dossier.id}': trace document '${traceDocId}' belongs to case '${trace.caseId}', ` +
            `but case '${evidence.caseId}' lists it.`,
        );
      }
      return {
        traceDocId,
        directionId: trace.directionId,
        directionLabel: trace.directionLabel,
        trace: parseJson<DossierTrace>(dossier.id, `traceJson of trace document '${traceDocId}'`, trace.traceJson),
        enteredColumnKeys,
      };
    }),
  }));
}

/** The row cell or summary field `ref` names. Throws when the trace holds none. */
export function entryAt(trace: DossierTrace, ref: DossierTraceRef): DossierComputedNode {
  const holder = ref.kind === 'row' ? trace.rows[ref.rowIndex] : trace.summary;
  if (holder !== undefined && Object.hasOwn(holder, ref.key)) return holder[ref.key];
  throw new Error(`The trace holds no ${refName(ref)}.`);
}

/** Words for a ref, as the screen writes them: "row 3, M_F1" (row index + 1) or "summary FN". */
export function refName(ref: DossierTraceRef): string {
  return ref.kind === 'row' ? `row ${ref.rowIndex + 1}, ${ref.key}` : `summary ${ref.key}`;
}

/**
 * The stored trace entry of a comparison line: rows[line.row][line.key] for a
 * 'column' line, summary[line.key] for a 'summary' line (summary keys are field
 * ids without the `SUMMARY_` prefix, as the run's lines write them). null for a
 * 'text' line (report text blocks have no stored trace) and for a 'column' line
 * on an entered column of the snapshot (no calculation; owner ruling, 79B stop 2,
 * Option A). Throws when the line is of another direction, or names any other
 * entry the trace does not hold - a formula cell with no entry is never shown as
 * "nothing to trace".
 */
export function traceFor(direction: DossierDirectionView, line: ComparisonLine): DossierComputedNode | null {
  if (line.kind === 'text') return null;
  if (line.direction !== direction.directionId) {
    throw new Error(
      `Line '${line.key}' is of direction '${line.direction}', not of trace document '${direction.traceDocId}'.`,
    );
  }
  if (line.kind === 'column') {
    if (direction.enteredColumnKeys.includes(line.key)) return null;
    if (line.row === undefined) throw new Error(`Column line '${line.key}' names no row.`);
    return entryAt(direction.trace, { kind: 'row', rowIndex: line.row, key: line.key });
  }
  return entryAt(direction.trace, { kind: 'summary', key: line.key });
}

/** Columns of the snapshot that are not formula columns (a formula column = type 'formula' with an expression, as dossierTrace.ts cuts). */
function enteredColumnsOf(snapshot: RecorderTemplate): string[] {
  return (snapshot.sections ?? []).flatMap((section) =>
    section.columns
      .filter((column) => !(column.type === 'formula' && column.expression))
      .map((column) => `${section.id}_${column.id}`),
  );
}

function parseJson<T>(dossierId: string, what: string, text: string): T {
  try {
    return JSON.parse(text) as T;
  } catch (error) {
    throw new Error(`Validation record '${dossierId}': ${what} is not valid JSON (${(error as Error).message}).`);
  }
}
