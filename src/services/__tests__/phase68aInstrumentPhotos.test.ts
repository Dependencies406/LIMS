import { describe, it, expect } from 'vitest';
import {
  currentPhoto,
  fitWithin,
  isAcceptedImage,
  photoStoragePath,
  photosOf,
  type PhotoRecord,
} from '../customerInstrumentPhotos';

/** Phase 68A — instrument photo and nameplate photo (pure helpers). */

function record(uploadedAt: string, name = uploadedAt): PhotoRecord {
  return {
    storagePath: `customerInstruments/abc/photos/instrument_${name}.jpg`,
    url: `https://example.test/${name}.jpg`,
    uploadedAt,
    uploadedBy: 'uid-1',
  };
}

describe('Phase 68A instrument photos', () => {
  it('1 fitWithin keeps the ratio, shrinks to 2000 px and never enlarges', () => {
    expect(fitWithin(4000, 3000)).toEqual({ width: 2000, height: 1500 });
    expect(fitWithin(3000, 4000)).toEqual({ width: 1500, height: 2000 });
    expect(fitWithin(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it('2 photoStoragePath builds a new file name from the time', () => {
    const at = new Date('2026-11-03T10:00:00.000Z');
    expect(photoStoragePath('abc', 'nameplate', at)).toBe(
      `customerInstruments/abc/photos/nameplate_${at.getTime()}.jpg`
    );
    const later = new Date(at.getTime() + 1);
    expect(photoStoragePath('abc', 'nameplate', later)).not.toBe(photoStoragePath('abc', 'nameplate', at));
  });

  it('3 currentPhoto is the newest uploadedAt', () => {
    expect(currentPhoto([])).toBeNull();
    const a = record('2026-11-01T08:00:00.000Z', 'a');
    const b = record('2026-11-03T08:00:00.000Z', 'b');
    const c = record('2026-11-02T08:00:00.000Z', 'c');
    expect(currentPhoto([a, b, c])).toBe(b);
  });

  it('4 photosOf reads missing or malformed values as empty and drops bad records', () => {
    for (const value of [undefined, 'x', {}]) {
      expect(photosOf(value)).toEqual({ instrument: [], nameplate: [] });
    }
    const a = record('2026-11-01T08:00:00.000Z', 'a');
    const b = record('2026-11-02T08:00:00.000Z', 'b');
    const noUrl = { storagePath: 'customerInstruments/abc/photos/nameplate_1.jpg', uploadedAt: '', uploadedBy: '' };
    expect(photosOf({ instrument: [a, noUrl, b], nameplate: [noUrl] })).toEqual({
      instrument: [a, b],
      nameplate: [],
    });
  });

  it('5 isAcceptedImage accepts image types only', () => {
    expect(isAcceptedImage('image/jpeg')).toBe(true);
    expect(isAcceptedImage('image/png')).toBe(true);
    expect(isAcceptedImage('application/pdf')).toBe(false);
    expect(isAcceptedImage('')).toBe(false);
  });
});
