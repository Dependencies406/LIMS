import { describe, it, expect } from 'vitest';
import { attachmentsWithout, performerName } from '../customerInstrumentLog';
import { currentPhoto, photosAfterDelete, type PhotoRecord } from '../customerInstrumentPhotos';

/** Phase 68D — automatic Performed by, delete one file, delete the shown photo (pure helpers). */

function record(uploadedAt: string, name = uploadedAt, extra: Record<string, unknown> = {}): PhotoRecord {
  return {
    storagePath: `customerInstruments/abc/photos/instrument_${name}.jpg`,
    url: `https://example.test/${name}.jpg`,
    uploadedAt,
    uploadedBy: 'uid-1',
    ...extra,
  };
}

describe('Phase 68D performerName', () => {
  it('1 first + last name, trimmed; falls back to displayName, then email, then empty', () => {
    expect(performerName({ firstName: ' Somchai ', lastName: 'Jaidee ', displayName: 'SJ', email: 'a@b.c' })).toBe(
      'Somchai Jaidee'
    );
    expect(performerName({ firstName: 'Somchai', lastName: '' })).toBe('Somchai');
    expect(performerName({ firstName: '', lastName: '', displayName: 'Somchai J', email: 'a@b.c' })).toBe('Somchai J');
    expect(performerName({ firstName: '', lastName: '', email: 'a@b.c' })).toBe('a@b.c');
    expect(performerName({ firstName: '', lastName: '' })).toBe('');
    expect(performerName(null)).toBe('');
  });
});

describe('Phase 68D attachmentsWithout', () => {
  const a = { name: 'a.pdf', path: 'customerInstrumentLogs/l1/1_a.pdf', url: 'u1', extra: 'kept' };
  const b = { name: 'b.pdf', path: 'customerInstrumentLogs/l1/2_b.pdf', url: 'u2' };

  it('2 removes only the matching path and keeps raw extra keys', () => {
    expect(attachmentsWithout([a, b], b.path)).toEqual([a]);
    expect(attachmentsWithout([a, b], a.path)).toEqual([b]);
    expect((attachmentsWithout([a, b], b.path)[0] as { extra: string }).extra).toBe('kept');
  });

  it('2b an unknown path or a non-array leaves a copy unchanged', () => {
    const list = [a, b];
    const out = attachmentsWithout(list, 'nope');
    expect(out).toEqual(list);
    expect(out).not.toBe(list);
    expect(attachmentsWithout(undefined, 'x')).toEqual([]);
  });
});

describe('Phase 68D photosAfterDelete', () => {
  const old = record('2026-11-01T08:00:00.000Z', 'old');
  const mid = record('2026-11-02T08:00:00.000Z', 'mid', { extra: 'kept' });
  const shown = record('2026-11-03T08:00:00.000Z', 'new');
  const plate = record('2026-11-01T09:00:00.000Z', 'plate');

  it('3 removes the shown photo, hides the other photos of that kind, leaves the other kind alone', () => {
    const raw = { instrument: [old, shown, mid], nameplate: [plate] };
    const out = photosAfterDelete(raw, 'instrument');
    expect(out.removed).toEqual(shown);
    expect(out.photos.instrument).toEqual([
      { ...old, hidden: true },
      { ...mid, hidden: true },
    ]);
    expect(out.photos.nameplate).toEqual([plate]);
  });

  it('3b nothing to delete when the kind has no shown photo', () => {
    const out = photosAfterDelete({ instrument: [{ ...old, hidden: true }] }, 'instrument');
    expect(out.removed).toBeNull();
    expect(out.photos.instrument).toEqual([{ ...old, hidden: true }]);
    expect(photosAfterDelete(undefined, 'nameplate').removed).toBeNull();
  });

  it('3c a hidden photo is never the one removed, even if newest', () => {
    const hiddenNewest = { ...shown, hidden: true };
    const out = photosAfterDelete({ instrument: [old, hiddenNewest] }, 'instrument');
    expect(out.removed).toEqual(old);
    expect(out.photos.instrument).toEqual([{ ...hiddenNewest, hidden: true }]);
  });
});

describe('Phase 68D currentPhoto and hidden', () => {
  it('4 all hidden → none shown; a newer non-hidden upload after hidden ones is shown', () => {
    const a = record('2026-11-01T08:00:00.000Z', 'a', { hidden: true });
    const b = record('2026-11-02T08:00:00.000Z', 'b', { hidden: true });
    expect(currentPhoto([a, b] as PhotoRecord[])).toBeNull();
    const fresh = record('2026-11-04T08:00:00.000Z', 'fresh');
    expect(currentPhoto([a, b, fresh] as PhotoRecord[])).toBe(fresh);
    // a non-hidden photo older than hidden ones still shows
    const older = record('2026-10-01T08:00:00.000Z', 'older');
    expect(currentPhoto([a, b, older] as PhotoRecord[])).toBe(older);
  });

  it('5 without hidden flags it behaves as in Phase 68A', () => {
    expect(currentPhoto([])).toBeNull();
    const a = record('2026-11-01T08:00:00.000Z', 'a');
    const b = record('2026-11-03T08:00:00.000Z', 'b');
    const c = record('2026-11-02T08:00:00.000Z', 'c');
    expect(currentPhoto([a, b, c])).toBe(b);
  });
});
