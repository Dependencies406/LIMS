import { describe, it, expect, beforeEach, vi } from 'vitest';

// Storage stubs live here (not in fakeFirestore.ts). Hoisted so the vi.mock
// factory below can reference them and each test can inspect/override them.
const storageMocks = vi.hoisted(() => ({
  storageRef: vi.fn((_storage: unknown, path: string) => ({ fullPath: path })),
  deleteObject: vi.fn(async (_ref: { fullPath: string }) => {}),
}));

vi.mock('../firebase', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  return {
    ...createFakeFirestore(),
    storage: {},
    storageRef: storageMocks.storageRef,
    deleteObject: storageMocks.deleteObject,
  };
});

import * as firebaseMock from '../firebase';
import { equipmentControlService } from '../equipmentControlService';

type Store = Map<string, { data: any; version: number }>;
const store = () => (firebaseMock as any).store as Store;

const SUBCOLLECTIONS = ['usageLogs', 'calibrationEvents', 'conversionEquations', 'constants'];

function seedEquipment(id: string, status: string, extra: Record<string, unknown> = {}) {
  store().set(`equipmentControl/${id}`, { data: { name: `Equipment ${id}`, status, ...extra }, version: 0 });
}

/** Seeds two documents with Storage files plus one doc in each other subcollection. */
function seedChildren(id: string) {
  store().set(`equipmentControl/${id}/documents/d1`, {
    data: { docType: 'verification', storagePath: `equipmentControl/${id}/verification/a.xlsx` },
    version: 0,
  });
  store().set(`equipmentControl/${id}/documents/d2`, {
    data: { docType: 'certificate', storagePath: `equipmentControl/${id}/certificate/b.pdf` },
    version: 0,
  });
  for (const sub of SUBCOLLECTIONS) {
    store().set(`equipmentControl/${id}/${sub}/x1`, { data: { note: sub }, version: 0 });
  }
}

const pathsUnder = (id: string) =>
  [...store().keys()].filter((p) => p === `equipmentControl/${id}` || p.startsWith(`equipmentControl/${id}/`));

beforeEach(() => {
  store().clear();
  storageMocks.deleteObject.mockReset();
  storageMocks.deleteObject.mockImplementation(async () => {});
  storageMocks.storageRef.mockClear();
});

describe('equipmentControlService.rejectRegistration', () => {
  it('removes documents, their Storage files, every subcollection and the equipment doc', async () => {
    seedEquipment('CAL-F-001', 'pending');
    seedChildren('CAL-F-001');

    await equipmentControlService.rejectRegistration('CAL-F-001');

    expect(pathsUnder('CAL-F-001')).toEqual([]);
    expect(storageMocks.deleteObject).toHaveBeenCalledTimes(2);
    const deletedPaths = storageMocks.deleteObject.mock.calls.map(([ref]) => ref.fullPath).sort();
    expect(deletedPaths).toEqual([
      'equipmentControl/CAL-F-001/certificate/b.pdf',
      'equipmentControl/CAL-F-001/verification/a.xlsx',
    ]);
  });

  it('does not call Storage for a document without storagePath, but still deletes the doc', async () => {
    seedEquipment('CAL-F-001', 'pending');
    store().set('equipmentControl/CAL-F-001/documents/legacy', { data: { docType: 'other' }, version: 0 });

    await equipmentControlService.rejectRegistration('CAL-F-001');

    expect(storageMocks.deleteObject).not.toHaveBeenCalled();
    expect(pathsUnder('CAL-F-001')).toEqual([]);
  });

  it('keeps deleting Firestore records when a Storage delete fails', async () => {
    seedEquipment('CAL-F-001', 'pending');
    seedChildren('CAL-F-001');
    storageMocks.deleteObject.mockRejectedValue(new Error('storage/object-not-found'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(equipmentControlService.rejectRegistration('CAL-F-001')).resolves.toBeUndefined();

    expect(pathsUnder('CAL-F-001')).toEqual([]);
    expect(storageMocks.deleteObject).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });

  it('throws for a non-pending (active) registration and deletes nothing', async () => {
    seedEquipment('CAL-F-001', 'active');
    seedChildren('CAL-F-001');
    const before = [...store().keys()].sort();

    await expect(equipmentControlService.rejectRegistration('CAL-F-001')).rejects.toThrow(
      'Only a pending registration can be rejected'
    );

    expect([...store().keys()].sort()).toEqual(before);
    expect(storageMocks.deleteObject).not.toHaveBeenCalled();
  });

  it('checks the STORED status: a stored "active" with a past due date (derived overdue) is still refused', async () => {
    seedEquipment('CAL-F-001', 'active', { requiresCalibration: true, nextCalibrationDate: '2000-01-01' });

    await expect(equipmentControlService.rejectRegistration('CAL-F-001')).rejects.toThrow(
      'Only a pending registration can be rejected'
    );
    expect(store().has('equipmentControl/CAL-F-001')).toBe(true);
  });

  it('does nothing and does not throw when the equipment does not exist', async () => {
    seedEquipment('CAL-F-002', 'pending');
    seedChildren('CAL-F-002');
    const before = [...store().keys()].sort();

    await expect(equipmentControlService.rejectRegistration('CAL-F-404')).resolves.toBeUndefined();

    expect([...store().keys()].sort()).toEqual(before);
    expect(storageMocks.deleteObject).not.toHaveBeenCalled();
  });

  it("leaves a DIFFERENT equipment's doc, subcollections and files untouched", async () => {
    seedEquipment('CAL-F-001', 'pending');
    seedChildren('CAL-F-001');
    seedEquipment('CAL-F-0011', 'pending'); // shares the "CAL-F-001" prefix
    seedChildren('CAL-F-0011');
    seedEquipment('CAL-F-002', 'active');
    seedChildren('CAL-F-002');
    const otherBefore = [...pathsUnder('CAL-F-0011'), ...pathsUnder('CAL-F-002')].sort();

    await equipmentControlService.rejectRegistration('CAL-F-001');

    expect(pathsUnder('CAL-F-001')).toEqual([]);
    expect([...pathsUnder('CAL-F-0011'), ...pathsUnder('CAL-F-002')].sort()).toEqual(otherBefore);
    const deletedPaths = storageMocks.deleteObject.mock.calls.map(([ref]) => ref.fullPath);
    expect(deletedPaths.every((p) => p.startsWith('equipmentControl/CAL-F-001/'))).toBe(true);
  });
});

describe('equipmentControlService — calibration points / unit read back (Phase 45D Task 3a)', () => {
  it('reads saved calibrationPoints and calibrationUnit back', async () => {
    seedEquipment('CAL-F-001', 'active', { calibrationPoints: [500, 1000, 2000], calibrationUnit: 'kN' });

    const eq = await equipmentControlService.getEquipmentById('CAL-F-001');

    expect(eq?.calibrationPoints).toEqual([500, 1000, 2000]);
    expect(eq?.calibrationUnit).toBe('kN');
  });

  it('returns undefined for missing or malformed values', async () => {
    seedEquipment('A', 'active');
    seedEquipment('B', 'active', { calibrationPoints: [1, '2', 3], calibrationUnit: 5 });
    seedEquipment('C', 'active', { calibrationPoints: 'x', calibrationUnit: null });

    for (const id of ['A', 'B', 'C']) {
      const eq = await equipmentControlService.getEquipmentById(id);
      expect(eq?.calibrationPoints).toBeUndefined();
      expect(eq?.calibrationUnit).toBeUndefined();
    }
  });

  it('a cleared value (empty array / empty string) is saved and reads back empty', async () => {
    seedEquipment('CAL-F-001', 'active', { calibrationPoints: [500], calibrationUnit: 'kN' });

    await equipmentControlService.updateEquipment('CAL-F-001', {
      calibrationPoints: [],
      calibrationUnit: '',
    } as any);
    const eq = await equipmentControlService.getEquipmentById('CAL-F-001');

    expect(eq?.calibrationPoints).toEqual([]);
    expect(eq?.calibrationUnit).toBe('');
  });
});
