import { useEffect, useRef, useState } from 'react';
import { loadPopupList } from '../services/popupListService';
import { JOB_POPUP_LISTS, type JobPopupListKey } from '../services/popupLists';

/** Names per Job form list, as loaded (a list not loaded or failed is missing or []). */
export type JobPopupNames = Partial<Record<JobPopupListKey, string[]>>;

/**
 * Phase 70B — the Pop-up List names for the Job form: Unit, Accessories,
 * SoC requirements, Decision rule (the four lists of 70A).
 *
 * Each list is loaded once, when the form mounts. A list that cannot be read
 * gives [] and a console.error only: no message in the form, and the form
 * still saves (pop-ups only suggest, R6). Same pattern as
 * useInstrumentPopupNames. Names are kept as stored (line breaks included).
 */
export function useJobPopupNames(): JobPopupNames {
  const [names, setNames] = useState<JobPopupNames>({});
  const started = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    for (const { key, collection } of JOB_POPUP_LISTS) {
      // Promise.resolve().then also catches a loader that throws instead of rejecting.
      Promise.resolve()
        .then(() => loadPopupList(collection))
        .then((items) => items.map((i) => i.name).filter((n): n is string => typeof n === 'string' && n.trim() !== ''))
        .catch((err) => {
          console.error(`Could not load the pop-up list ${collection}:`, err);
          return [] as string[];
        })
        .then((list) => {
          if (mounted.current) setNames((prev) => ({ ...prev, [key]: list }));
        });
    }
  }, []);

  return names;
}
