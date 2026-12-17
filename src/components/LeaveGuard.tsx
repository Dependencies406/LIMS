import React, { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';

/**
 * Phase 77 — "Leave without saving?" for the work note page.
 *
 * The app uses BrowserRouter, where React Router's useBlocker does not work, so
 * the browser/phone Back button is caught by hand:
 *  - While the page is dirty, one extra history entry for the SAME URL is pushed
 *    (the "guard entry", marked in history.state).
 *  - Back from the guard entry lands on the page's own entry (same URL, so the
 *    router keeps the page mounted). The guard entry is pushed again at once and
 *    the dialog is shown. Stay = nothing more to do. Leave = go back past the
 *    page's own entry (history.go(-2)).
 *  - When the page stops being dirty, or leaves through the page or the app menu,
 *    the guard entry is removed first (history.back(), its popstate swallowed),
 *    and only then the leave action runs — so no stray entry is left behind.
 * Refresh / close tab use the browser's own beforeunload prompt.
 */

const GUARD_KEY = '__leaveGuard';

interface Question {
  onLeave: () => void;
  onStay: () => void;
  /** App fix 38: the page's own sentence; the work note's sentence when absent. */
  message?: string;
}

/** What a dirty page registers so the app menu can ask before leaving. */
interface ActiveGuard {
  /** True while the page is dirty or its guard entry still has to be removed. */
  needsGuard: () => boolean;
  requestLeave: (go: () => void) => void;
}

interface LeaveGuardContextValue {
  ask: (q: Question) => void;
  register: (guard: ActiveGuard) => () => void;
  active: () => ActiveGuard | null;
}

const LeaveGuardContext = createContext<LeaveGuardContextValue | null>(null);

const LeaveDialog: React.FC<{ onStay: () => void; onLeave: () => void; message?: string }> = ({ onStay, onLeave, message }) => {
  const stayRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    stayRef.current?.focus();
  }, []);
  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 px-4"
      onKeyDown={(e) => {
        if (e.key === 'Escape') onStay();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="leave-guard-title"
        aria-describedby="leave-guard-text"
        className="card p-6 w-full max-w-sm"
      >
        <h2 id="leave-guard-title" className="text-lg font-semibold text-gray-900">
          Leave without saving?
        </h2>
        <p id="leave-guard-text" className="mt-2 text-sm text-gray-600">
          {message ?? "You've written in this work note. If you leave now, it won't be saved."}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" ref={stayRef} className="btn btn-secondary min-h-[40px]" onClick={onStay}>
            Stay
          </button>
          <button type="button" className="btn btn-danger min-h-[40px]" onClick={onLeave}>
            Leave
          </button>
        </div>
      </div>
    </div>
  );
};

/** Holds the dialog and the current page's guard. Pages outside it are not guarded (no crash). */
export const LeaveGuardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [question, setQuestion] = useState<Question | null>(null);
  const activeRef = useRef<ActiveGuard | null>(null);

  const value = useMemo<LeaveGuardContextValue>(
    () => ({
      ask: (q) => setQuestion(q),
      register: (guard) => {
        activeRef.current = guard;
        return () => {
          if (activeRef.current === guard) activeRef.current = null;
        };
      },
      active: () => activeRef.current,
    }),
    []
  );

  return (
    <LeaveGuardContext.Provider value={value}>
      {children}
      {question && (
        <LeaveDialog
          message={question.message}
          onStay={() => {
            setQuestion(null);
            question.onStay();
          }}
          onLeave={() => {
            setQuestion(null);
            question.onLeave();
          }}
        />
      )}
    </LeaveGuardContext.Provider>
  );
};

let tokenCounter = 0;
function newToken(): string {
  tokenCounter += 1;
  return `${Date.now().toString(36)}-${tokenCounter}`;
}

type HistoryState = Record<string, unknown> | null;

function historyState(): HistoryState {
  const s: unknown = window.history.state;
  return s && typeof s === 'object' ? (s as Record<string, unknown>) : null;
}

export interface RequestLeaveOptions {
  /** Leave without the dialog (after a successful save). The guard entry is still removed first. */
  withoutAsking?: boolean;
}

export type RequestLeave = (go: () => void, options?: RequestLeaveOptions) => void;

/**
 * Guards the calling page while `dirty` is true. Returns requestLeave(go) for the
 * page's own Cancel / ← Back: asks first when dirty, then runs `go`.
 * `fallback` is used for "Leave" after browser Back when the page was the first
 * app page in this tab (nothing to go back to).
 */
export function useLeaveGuard(dirty: boolean, fallback?: () => void, message?: string): RequestLeave {
  const ctx = useContext(LeaveGuardContext);
  const messageRef = useRef(message);
  messageRef.current = message;

  const dirtyRef = useRef(dirty);
  const fallbackRef = useRef(fallback);
  const tokenRef = useRef<string>(newToken());
  /** Our guard entry exists in the history (current, or just left by Back). */
  const guardActive = useRef(false);
  /** history.back() was called to remove the guard entry; its popstate is ours. */
  const releasing = useRef(false);
  const afterRelease = useRef<(() => void) | null>(null);
  /** history.go(-2) after "Leave" on browser Back; the page is going away. */
  const leaving = useRef(false);
  const dialogOpen = useRef(false);

  useLayoutEffect(() => {
    dirtyRef.current = dirty;
    fallbackRef.current = fallback;
  });

  const onGuardEntry = () => historyState()?.[GUARD_KEY] === tokenRef.current;

  const pushGuard = useCallback(() => {
    const s = historyState() ?? {};
    const idx = typeof s.idx === 'number' ? s.idx + 1 : s.idx;
    window.history.pushState({ ...s, idx, [GUARD_KEY]: tokenRef.current }, '', window.location.href);
    guardActive.current = true;
  }, []);

  /** Removes the guard entry (if it is the current entry), then runs `then`. */
  const release = useCallback((then: (() => void) | null) => {
    if (releasing.current) {
      // A plain cleanup (then = null) must not drop a leave that is already waiting.
      if (then) afterRelease.current = then;
      return;
    }
    if (guardActive.current && onGuardEntry()) {
      releasing.current = true;
      afterRelease.current = then;
      window.history.back();
      return;
    }
    guardActive.current = false;
    then?.();
  }, []);

  const requestLeave = useCallback<RequestLeave>(
    (go, options) => {
      if (!ctx || !dirtyRef.current || options?.withoutAsking) {
        if (ctx) release(go);
        else go();
        return;
      }
      if (dialogOpen.current) return;
      dialogOpen.current = true;
      ctx.ask({
        message: messageRef.current,
        onStay: () => {
          dialogOpen.current = false;
        },
        onLeave: () => {
          dialogOpen.current = false;
          release(go);
        },
      });
    },
    [ctx, release]
  );

  // A guard entry left by a refresh (or reached with Forward) is ours to remove.
  useEffect(() => {
    if (!ctx) return;
    const marker = historyState()?.[GUARD_KEY];
    if (typeof marker === 'string' && !guardActive.current && !releasing.current) {
      tokenRef.current = marker;
      guardActive.current = true;
      if (!dirtyRef.current) release(null);
    }
  }, [ctx, release]);

  // Browser / phone Back.
  useEffect(() => {
    if (!ctx) return;
    const onPop = () => {
      if (leaving.current) return;
      if (releasing.current) {
        releasing.current = false;
        guardActive.current = false;
        const then = afterRelease.current;
        afterRelease.current = null;
        if (then) then();
        else if (dirtyRef.current) pushGuard();
        return;
      }
      if (!guardActive.current || onGuardEntry()) return;
      // Back from the guard entry: we are on the page's own entry (same URL).
      guardActive.current = false;
      if (!dirtyRef.current) return;
      const pageIdx = historyState()?.idx;
      pushGuard();
      if (dialogOpen.current) return;
      dialogOpen.current = true;
      ctx.ask({
        message: messageRef.current,
        onStay: () => {
          dialogOpen.current = false;
        },
        onLeave: () => {
          dialogOpen.current = false;
          if (typeof pageIdx === 'number' && pageIdx > 0) {
            leaving.current = true;
            window.history.go(-2);
          } else {
            release(fallbackRef.current ?? (() => window.history.back()));
          }
        },
      });
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [ctx, pushGuard, release]);

  // Push the guard entry while dirty; remove it when no longer dirty.
  useEffect(() => {
    if (!ctx) return;
    if (dirty) {
      if (!guardActive.current && !releasing.current) pushGuard();
    } else if (guardActive.current) {
      release(null);
    }
  }, [ctx, dirty, pushGuard, release]);

  // Refresh / close tab: the browser shows its own wording.
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // Let the app menu, bottom bar and Sign out ask through this page.
  useEffect(() => {
    if (!ctx) return;
    return ctx.register({
      needsGuard: () => dirtyRef.current || guardActive.current || releasing.current,
      requestLeave: (go) => requestLeave(go),
    });
  }, [ctx, requestLeave]);

  return requestLeave;
}

/**
 * For Layout: guardLeave(action, event?) — when the current page is dirty, the
 * event's default is prevented and the dialog is shown; `action` runs only on
 * Leave. When not dirty: with an event (a Link click) the default navigation
 * happens and `action` is not run; without an event `action` runs at once.
 */
export function useGuardedAction(): (action: () => void, event?: { preventDefault: () => void }) => void {
  const ctx = useContext(LeaveGuardContext);
  return useCallback(
    (action, event) => {
      const active = ctx?.active();
      if (active && active.needsGuard()) {
        event?.preventDefault();
        active.requestLeave(action);
        return;
      }
      if (!event) action();
    },
    [ctx]
  );
}
