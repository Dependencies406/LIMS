/** @vitest-environment jsdom */
/**
 * phase49f2AutosaveDirections.test.tsx
 *
 * Phase 49F2 Task 4a: the optional `directions` map in useDraftAutosave and
 * draftRecovery.
 *   - With directions: part of the server save, the local backup, and the
 *     recovery comparison; a change to directions alone triggers a save.
 *   - Without: the save payload and the stored backup are exactly what they
 *     were before 49F2 (no `directions` key anywhere).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useDraftAutosave, findRecoverableDraft } from '../useDraftAutosave';
import {
  saveLocalDraftBackup,
  loadLocalDraftBackup,
  localBackupDiffersFromServer,
  type DraftStorage,
} from '../../../../services/draftRecovery';
import type { RecordDirectionData, RecordRow, RoundEnvironment } from '../../../../types';

const updateDraftRecordMock = vi.fn().mockResolvedValue(undefined);

vi.mock('../../../../services/calibrationRecordService', () => ({
  calibrationRecordService: {
    updateDraftRecord: (...args: unknown[]) => updateDraftRecordMock(...args),
  },
}));

function memoryStorage(): DraftStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

const ROWS: RecordRow[] = [];
const ENV: RoundEnvironment[] = [{ roundIndex: 1, temperatureC: 21 }];
const DIRECTIONS: Record<string, RecordDirectionData> = {
  T: { rows: [{ M_NOM: 10, M_R: 10.1 }], reportUnit: 'kN' },
  C: { rows: [{ M_NOM: 5 }, {}], uucResolution: '0.5' },
};

const wait = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });

beforeEach(() => {
  updateDraftRecordMock.mockClear();
});

describe('useDraftAutosave — with directions', () => {
  it('saves { rows, environment, directions } and backs the directions up locally', async () => {
    const storage = memoryStorage();
    const { unmount } = renderHook(() =>
      useDraftAutosave({ recordId: 'rec1', rows: ROWS, environment: ENV, directions: DIRECTIONS, enabled: true, debounceMs: 10, storage }),
    );
    expect(loadLocalDraftBackup(storage, 'rec1')!.directions).toEqual(DIRECTIONS);

    await wait(30);
    expect(updateDraftRecordMock).toHaveBeenCalledTimes(1);
    expect(updateDraftRecordMock).toHaveBeenCalledWith('rec1', { rows: ROWS, environment: ENV, directions: DIRECTIONS });
    unmount();
  });

  it('a change to the directions map alone is saved again', async () => {
    const storage = memoryStorage();
    const { rerender, unmount } = renderHook(
      ({ directions }) =>
        useDraftAutosave({ recordId: 'rec1', rows: ROWS, environment: ENV, directions, enabled: true, debounceMs: 10, storage }),
      { initialProps: { directions: DIRECTIONS } },
    );
    await wait(30);
    const next = { ...DIRECTIONS, T: { ...DIRECTIONS.T, reportUnit: 'N' as const } };
    rerender({ directions: next });
    await wait(30);
    expect(updateDraftRecordMock).toHaveBeenCalledTimes(2);
    expect(updateDraftRecordMock).toHaveBeenLastCalledWith('rec1', { rows: ROWS, environment: ENV, directions: next });
    expect(loadLocalDraftBackup(storage, 'rec1')!.directions!.T.reportUnit).toBe('N');
    unmount();
  });
});

describe('useDraftAutosave — without directions (unchanged)', () => {
  it('saves exactly { rows, environment } and the backup has no directions key', async () => {
    const storage = memoryStorage();
    const rows: RecordRow[] = [{ M_R: 1 }];
    const { unmount } = renderHook(() =>
      useDraftAutosave({ recordId: 'rec1', rows, environment: ENV, enabled: true, debounceMs: 10, storage }),
    );
    await wait(30);
    expect(updateDraftRecordMock).toHaveBeenCalledWith('rec1', { rows, environment: ENV });
    expect(Object.keys(updateDraftRecordMock.mock.calls[0][1])).toEqual(['rows', 'environment']);
    const stored = JSON.parse(storage.data.get('lims-draft-backup:rec1')!);
    expect(Object.keys(stored)).toEqual(['recordId', 'rows', 'environment', 'savedAt']);
    unmount();
  });
});

describe('draftRecovery — directions in the backup and the comparison', () => {
  it('saveLocalDraftBackup without directions writes the same keys as before', () => {
    const storage = memoryStorage();
    saveLocalDraftBackup(storage, 'rec1', [{ M_R: 1 }], ENV);
    expect(Object.keys(JSON.parse(storage.data.get('lims-draft-backup:rec1')!))).toEqual([
      'recordId', 'rows', 'environment', 'savedAt',
    ]);
    expect(loadLocalDraftBackup(storage, 'rec1')!.directions).toBeUndefined();
  });

  it('a backup with a malformed directions value is ignored', () => {
    const storage = memoryStorage();
    storage.setItem('lims-draft-backup:rec1', JSON.stringify({
      recordId: 'rec1', rows: [], environment: [], directions: { T: { rows: 'nope' } }, savedAt: 'x',
    }));
    expect(loadLocalDraftBackup(storage, 'rec1')).toBeNull();
  });

  it('offers recovery when only the directions differ from the server', () => {
    const storage = memoryStorage();
    saveLocalDraftBackup(storage, 'rec1', ROWS, ENV, DIRECTIONS);
    const server = { ...DIRECTIONS, C: { rows: [] } };
    expect(findRecoverableDraft('rec1', ROWS, ENV, storage, server)!.directions).toEqual(DIRECTIONS);
  });

  it('does not offer it when they match, even in a different key order', () => {
    const storage = memoryStorage();
    saveLocalDraftBackup(storage, 'rec1', ROWS, ENV, DIRECTIONS);
    const reordered = {
      C: { uucResolution: '0.5', rows: [{ M_NOM: 5 }, {}] },
      T: { reportUnit: 'kN' as const, rows: [{ M_R: 10.1, M_NOM: 10 }] },
    };
    expect(findRecoverableDraft('rec1', ROWS, ENV, storage, reordered)).toBeNull();
  });

  it('without serverDirections the comparison is rows and environment only, as before', () => {
    const local = { recordId: 'rec1', rows: ROWS, environment: ENV, directions: DIRECTIONS, savedAt: 'x' };
    expect(localBackupDiffersFromServer(local, ROWS, ENV)).toBe(false);
    expect(localBackupDiffersFromServer(local, ROWS, ENV, {})).toBe(true);
  });
});
