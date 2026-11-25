/**
 * DossierTraceViewer.tsx
 *
 * Phase 79B: shows one entry of a Validation Dossier's stored Calculation
 * Trace (ADR-018 D3, owner ruling R16), one line per formula. A row cell or
 * summary field is shown whole, its inputs nested and expandable. An input that
 * is itself a formula column or summary field was stored as one line (a leaf
 * with `ref`); its "see ..." link opens the entry that holds its own line, in
 * this same viewer, and Back returns.
 *
 * WHY NOT CalculationTraceModal. That modal reads `.inputs` on every computed
 * node (CalculationTraceModal.tsx:99), and a stored leaf is computed with no
 * `inputs`, so it would throw. The record screen uses that modal; it is not
 * changed. This viewer follows its look.
 *
 * READ-ONLY BY CONSTRUCTION: no form input, no onChange, nothing that reaches
 * Firestore (its one non-type import, dossierView.ts, is pure). It takes the
 * parsed trace and renders it; the only buttons expand, collapse, follow a
 * link, go back, or close.
 */

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import type { TraceProvenance } from '../../recorder/formula';
import type { DossierComputedNode, DossierTrace, DossierTraceLeaf, DossierTraceNode } from '../../../services/dossierTrace';
import { entryAt, refName } from '../../../services/dossierView';

export interface DossierTraceEntry {
  /** Words for the entry, e.g. "row 3, M_F1" or "summary FN". */
  where: string;
  node: DossierComputedNode;
}

export interface DossierTraceViewerProps {
  /** e.g. "Tension (T)". */
  title: string;
  trace: DossierTrace;
  start: DossierTraceEntry;
  onClose: () => void;
}

const PROVENANCE_LABEL: Record<TraceProvenance, string> = {
  computed: 'computed',
  entered: 'entered',
  'reference-standard': 'reference standard',
  'template-constant': 'template constant',
  environment: 'environment',
  'record-scalar': 'record',
};

const PROVENANCE_STYLE: Record<TraceProvenance, string> = {
  computed: 'bg-blue-50 text-blue-700 border-blue-200',
  entered: 'bg-gray-100 text-gray-700 border-gray-300',
  'reference-standard': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'template-constant': 'bg-purple-50 text-purple-700 border-purple-200',
  environment: 'bg-teal-50 text-teal-700 border-teal-200',
  'record-scalar': 'bg-slate-100 text-slate-700 border-slate-300',
};

/** Full precision: String() of a number, never rounded. */
function formatValue(value: string | number | boolean | null): string {
  if (value === null) return '?';
  if (typeof value === 'string') return `"${value}"`;
  return String(value);
}

function isLeaf(node: DossierTraceNode): node is DossierTraceLeaf {
  return node.provenance === 'computed' && 'ref' in node;
}

/** What else a node says about itself: the origin of a computed node, the round or row of a leaf. */
function detailOf(node: DossierTraceNode): string | null {
  switch (node.provenance) {
    case 'computed':
      if (node.origin.kind === 'custom-function') return `function ${node.origin.functionName}(${node.origin.params.join(', ')})`;
      if (node.origin.kind === 'column-aggregate') {
        return `${node.origin.functionName} over ${node.origin.column}, ${node.origin.rowCount} rows`;
      }
      return null;
    case 'entered':
      return [node.rowIndex !== null ? `row ${node.rowIndex + 1}` : null, node.round !== null ? `round ${node.round}` : null]
        .filter(Boolean)
        .join(', ') || null;
    case 'environment':
      return node.round !== null ? `round ${node.round}` : null;
    case 'reference-standard':
      return node.standard
        ? [node.standard.displayName, node.standard.equipmentCode, node.standard.serialNumber].filter(Boolean).join(' / ')
        : 'standard identity not stored (see the case’s reference standards)';
    case 'template-constant':
      return node.constantKind;
    default:
      return null;
  }
}

interface LineProps {
  node: DossierTraceNode;
  depth: number;
  expandAll: boolean;
  onOpen: (leaf: DossierTraceLeaf) => void;
}

function TraceLine({ node, depth, expandAll, onOpen }: LineProps) {
  const leaf = isLeaf(node) ? node : null;
  const computed = node.provenance === 'computed' && !leaf ? (node as DossierComputedNode) : null;
  const hasChildren = computed !== null && computed.inputs.length > 0;
  const [expanded, setExpanded] = useState(expandAll || depth === 0);

  const head = node.parameter ? `${node.parameter} ← ${node.label}` : node.label;
  const named = node.name ? `${head} (${node.name})` : head;
  const detail = detailOf(node);

  return (
    <div style={{ marginLeft: depth * 20 }} data-testid="trace-line">
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 py-1 border-b border-gray-100">
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="w-4 text-gray-400 hover:text-gray-700 select-none"
            aria-label={expanded ? 'Collapse' : 'Expand'}
          >
            {expanded ? '−' : '+'}
          </button>
        ) : (
          <span className="w-4" />
        )}

        <span className="font-mono text-sm text-gray-900">{named}</span>
        <span className="text-gray-400">=</span>

        {node.error ? (
          <span className={`text-sm font-medium ${node.error.kind === 'awaiting-input' ? 'text-gray-500' : 'text-red-700'}`}>
            [{node.error.kind === 'awaiting-input' ? 'awaiting input' : 'invalid'}] {node.error.message}
          </span>
        ) : (
          <>
            <span className="font-mono text-sm font-semibold text-gray-900">{formatValue(node.value)}</span>
            {node.displayValue !== null && <span className="text-xs text-gray-500">(shows {node.displayValue})</span>}
          </>
        )}

        <span className={`text-xs px-1.5 py-0.5 rounded border ${PROVENANCE_STYLE[node.provenance]}`}>
          {PROVENANCE_LABEL[node.provenance]}
        </span>

        {detail && <span className="text-xs text-gray-400">{detail}</span>}

        {computed && computed.notEvaluated.length > 0 && (
          <span className="text-xs text-gray-400">not evaluated: {computed.notEvaluated.join(', ')}</span>
        )}

        {leaf && (
          <button
            type="button"
            onClick={() => onOpen(leaf)}
            className="text-xs text-primary-700 underline hover:text-primary-900"
          >
            see {refName(leaf.ref)}
          </button>
        )}
      </div>

      {computed && computed.expression !== null && (
        <div className="ml-4 mb-1 font-mono text-xs text-gray-500 break-all">
          <div>{computed.expression}</div>
          <div className="text-gray-600">&rarr; {computed.substituted}</div>
        </div>
      )}

      {hasChildren && expanded && (
        <div>
          {computed!.inputs.map((child, i) => (
            <TraceLine key={`${child.label}-${i}`} node={child} depth={depth + 1} expandAll={expandAll} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  );
}

function RootCauseLine({ node }: { node: DossierComputedNode }) {
  const cause = node.rootCause;
  if (!node.error || !cause) return null;
  if (cause.kind === 'error') {
    const text = cause.errors.map((e) => `Error in ${e.label}${e.name ? ` (${e.name})` : ''}: ${e.message}`).join('; ');
    return <p className="mb-2 text-sm font-medium text-red-700">{text}</p>;
  }
  const text = cause.kind === 'blank-row' ? 'This row has no data.' : `Waiting for: ${cause.waitingFor.join(', ')}`;
  return <p className="mb-2 text-sm text-gray-500">{text}</p>;
}

export const DossierTraceViewer: React.FC<DossierTraceViewerProps> = ({ title, trace, start, onClose }) => {
  const [stack, setStack] = useState<DossierTraceEntry[]>([start]);
  const [expandAll, setExpandAll] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const current = stack[stack.length - 1];

  const open = (leaf: DossierTraceLeaf) => {
    try {
      const node = entryAt(trace, leaf.ref);
      setLinkError(null);
      setStack((s) => [...s, { where: refName(leaf.ref), node }]);
    } catch (e) {
      setLinkError((e as Error).message);
    }
  };

  const back = () => {
    setLinkError(null);
    setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-label="Stored calculation trace"
        className="w-full max-w-3xl max-h-[85vh] bg-white rounded-xl shadow-xl p-6 flex flex-col"
      >
        <div className="flex items-start justify-between mb-2">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Stored calculation trace</h2>
            <p className="text-sm text-gray-500 font-mono">
              {title} &middot; <span data-testid="trace-where">{current.where}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 text-xl leading-none px-2"
            aria-label="Close"
          >
            &times;
          </button>
        </div>
        <p className="text-xs text-gray-400 mb-3">
          Read-only. The trace as the validation record stores it, one line per formula. An input that is itself a formula column
          or summary field shows its value only; &ldquo;see &hellip;&rdquo; opens its own line.
        </p>
        <div className="flex items-center gap-2 mb-2">
          {stack.length > 1 && (
            <button
              type="button"
              onClick={back}
              className="px-2.5 py-1 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              &larr; Back to {stack[stack.length - 2].where}
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpandAll((v) => !v)}
            className="px-2.5 py-1 text-xs font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            {expandAll ? 'Collapse to first level' : 'Expand all'}
          </button>
        </div>
        {linkError && <p className="mb-2 text-sm font-medium text-red-700">{linkError}</p>}
        <RootCauseLine node={current.node} />
        <div className="overflow-y-auto flex-1 border-t border-gray-200 pt-1">
          <TraceLine
            key={`${stack.length}-${current.where}-${expandAll ? 'all' : 'one'}`}
            node={current.node}
            depth={0}
            expandAll={expandAll}
            onOpen={open}
          />
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default DossierTraceViewer;
