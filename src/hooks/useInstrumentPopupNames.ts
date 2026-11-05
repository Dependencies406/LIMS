import { useEffect, useRef, useState } from 'react';
import { loadPopupList } from '../services/popupListService';
import { SUGGEST_LIST_FIELD, type InstrumentFieldKey, type PopupNames } from '../utils/instrumentFieldSuggest';

/**
 * Phase 68G — the Pop-up List names for the instrument forms.
 *
 * Each list is loaded once, the first time `enabled` is true. A list that
 * cannot be read gives [] and a console.error only: no message in the form,
 * and the form still saves (pop-ups only suggest, R39).
 */
export function useInstrumentPopupNames(enabled: boolean): PopupNames {
  const [names, setNames] = useState<PopupNames>({});
  const started = useRef(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!enabled || started.current) return;
    started.current = true;
    for (const [field, collectionName] of Object.entries(SUGGEST_LIST_FIELD) as [InstrumentFieldKey, string][]) {
      // Promise.resolve().then also catches a loader that throws instead of rejecting.
      Promise.resolve()
        .then(() => loadPopupList(collectionName))
        .then((items) => items.map((i) => i.name).filter((n): n is string => typeof n === 'string' && n.trim() !== ''))
        .catch((err) => {
          console.error(`Could not load the pop-up list ${collectionName}:`, err);
          return [] as string[];
        })
        .then((list) => {
          if (mounted.current) setNames((prev) => ({ ...prev, [field]: list }));
        });
    }
  }, [enabled]);

  return names;
}
