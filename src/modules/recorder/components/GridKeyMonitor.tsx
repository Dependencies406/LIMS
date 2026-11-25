/**
 * GridKeyMonitor.tsx
 *
 * Phase 83A — TEMPORARY, diagnosis only. Shows which key / input / focus
 * events the Record grid receives on a real device, so Phase 83B can fix
 * "Enter / Tab confirm the value but the selected cell does not move" on
 * phones and tablets. Phase 83B removes this file.
 *
 * RecordingGrid renders it only when the page URL carries `keylog=1`.
 *
 * It only LISTENS: listeners on `document`, capture phase; it never calls
 * preventDefault / stopPropagation, never writes to the sheet, the record,
 * Firestore or localStorage. The box has `pointer-events: none`, so taps go
 * through to the grid underneath.
 *
 * Focus labels (owner ruling 2026-11-16, Phase 83A): "editor" = TREB's
 * in-cell editor `.treb-overlay-editor`; "treb-grid" = TREB's own inner
 * `.treb-grid` div — what TREB 38.6.2's Focus() focuses when its UA test says
 * mobile (treb-grid/src/types/grid.ts:1880-1881, container set at
 * 1592-1593 / 1663); "container" = the div RecordingGrid hands to
 * CreateSpreadsheet; anything else = its tagName.
 */

import React, { useEffect, useRef, useState } from 'react';

interface MonitorSheet {
  GetSelection: (qualified?: boolean) => string;
}

export interface GridKeyMonitorProps {
  /** The div RecordingGrid passes to TREB.CreateSpreadsheet (read at event time). */
  getContainer: () => HTMLElement | null;
  /** The live sheet, or null (read at event time). */
  getSheet: () => MonitorSheet | null;
}

/** Event types the monitor records. */
export const MONITORED_EVENTS = [
  'keydown',
  'keyup',
  'beforeinput',
  'input',
  'compositionstart',
  'compositionend',
  'focusin',
] as const;

/** Lines kept and shown under the first (device) line. */
const VISIBLE_LINES = 20;

/** Delay before the "after Enter / after Tab" line. */
const AFTER_KEY_DELAY_MS = 150;

/**
 * TREB 38.6.2's mobile test, written out here (treb-grid/src/util/ua.ts:40,46,49):
 * is_ipad = /iPad|iPhone/, is_android = /android|samsung/i, is_mobile = either.
 */
export function trebMobileTest(userAgent: string): boolean {
  return /iPad|iPhone/.test(userAgent) || /android|samsung/i.test(userAgent);
}

function deviceLine(): string {
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  const touch = typeof navigator === 'undefined' ? '-' : String(navigator.maxTouchPoints);
  return `UA: ${ua} · maxTouchPoints=${touch} · TREB mobile=${trebMobileTest(ua)}`;
}

function focusLabel(container: HTMLElement | null): string {
  const el = document.activeElement;
  if (!el) return '-';
  if (el.classList.contains('treb-overlay-editor')) return 'editor';
  if (el.classList.contains('treb-grid')) return 'treb-grid';
  if (container && el === container) return 'container';
  return el.tagName;
}

function cellLabel(getSheet: () => MonitorSheet | null): string {
  const sheet = getSheet();
  if (!sheet) return '-';
  try {
    return sheet.GetSelection(false) || '-';
  } catch {
    return '-';
  }
}

function eventLine(
  event: Event,
  elapsedMs: number,
  container: HTMLElement | null,
  getSheet: () => MonitorSheet | null,
): string {
  const e = event as Partial<KeyboardEvent> & Partial<InputEvent>;
  const parts = [
    `${elapsedMs}ms`,
    event.type,
    `key=${e.key ?? '-'}`,
    `code=${e.code ?? '-'}`,
    `keyCode=${e.keyCode ?? '-'}`,
    `isComposing=${e.isComposing ?? '-'}`,
  ];
  if (event.type === 'beforeinput' || event.type === 'input') {
    parts.push(`inputType=${e.inputType ?? '-'}`);
    parts.push(`data=${e.data === undefined || e.data === null ? '-' : JSON.stringify(e.data)}`);
  }
  parts.push(`focus=${focusLabel(container)}`);
  parts.push(`cell=${cellLabel(getSheet)}`);
  return parts.join(' · ');
}

export function GridKeyMonitor({ getContainer, getSheet }: GridKeyMonitorProps) {
  const [header] = useState(deviceLine);
  const [lines, setLines] = useState<string[]>([]);
  const boxRef = useRef<HTMLDivElement | null>(null);
  // Latest getters, so the listeners added once at mount always read live values.
  const getContainerRef = useRef(getContainer);
  const getSheetRef = useRef(getSheet);
  getContainerRef.current = getContainer;
  getSheetRef.current = getSheet;

  useEffect(() => {
    const start = performance.now();
    let active = true;
    const timers = new Set<ReturnType<typeof setTimeout>>();

    const append = (line: string) => {
      if (!active) return;
      setLines(prev => {
        const next = [...prev, line];
        return next.length > VISIBLE_LINES ? next.slice(next.length - VISIBLE_LINES) : next;
      });
    };

    const listener = (event: Event) => {
      try {
        const elapsed = Math.round(performance.now() - start);
        append(eventLine(event, elapsed, getContainerRef.current(), () => getSheetRef.current()));
        const key = (event as Partial<KeyboardEvent>).key;
        if (event.type === 'keydown' && (key === 'Enter' || key === 'Tab')) {
          const timer = setTimeout(() => {
            timers.delete(timer);
            append(`after ${key}: cell = ${cellLabel(() => getSheetRef.current())}`);
          }, AFTER_KEY_DELAY_MS);
          timers.add(timer);
        }
      } catch {
        // A monitor must never break typing.
      }
    };

    for (const type of MONITORED_EVENTS) {
      document.addEventListener(type, listener, true);
    }
    return () => {
      active = false;
      for (const type of MONITORED_EVENTS) {
        document.removeEventListener(type, listener, true);
      }
      timers.forEach(timer => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  // Newest line at the bottom; keep it in view (the box takes no taps, so it cannot be scrolled by hand).
  useEffect(() => {
    const box = boxRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [lines]);

  return (
    <div
      ref={boxRef}
      data-testid="grid-key-monitor"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        width: '100%',
        maxHeight: '35vh',
        overflowY: 'auto',
        pointerEvents: 'none',
        zIndex: 2147483000,
        background: 'rgba(255, 255, 235, 0.95)',
        color: '#111',
        borderBottom: '1px solid #999',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontSize: '10px',
        lineHeight: 1.3,
        padding: '4px 6px',
        boxSizing: 'border-box',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-all',
      }}
    >
      <div data-testid="grid-key-monitor-device">{header}</div>
      {lines.map((line, i) => (
        <div key={i} data-testid="grid-key-monitor-line">
          {line}
        </div>
      ))}
    </div>
  );
}

export default GridKeyMonitor;
