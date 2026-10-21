import type {
  EquipmentRecord,
  EquipmentStatus,
  UsageLog,
  CalibrationEvent,
  EquipmentDocument,
} from '../types';
import {
  db,
  storage,
  collection,
  doc,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  getDoc,
  getDocs,
  query,
  orderBy,
  where,
  onSnapshot,
  serverTimestamp,
  storageRef,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from './firebase';
import { deriveEquipmentStatus, statusAfterCalibrationEvent } from './equipmentStatus';

// ─── Helper ─────────────────────────────────────────────────────────────────

function toDate(v: unknown): Date {
  if (!v) return new Date();
  if (v instanceof Date) return v;
  if (typeof (v as any).toDate === 'function') return (v as any).toDate();
  return new Date(v as string);
}

function mapEquipment(id: string, data: Record<string, unknown>): EquipmentRecord {
  const requiresCalibration = Boolean(data.requiresCalibration);
  const nextCalibrationDate = data.nextCalibrationDate as string | undefined;
  return {
    id,
    name: data.name as string,
    category: data.category as string,
    manufacturer: data.manufacturer as string,
    model: data.model as string,
    serialNumber: data.serialNumber as string,
    location: data.location as string,
    // Derived at read time (Phase 45A): the stored value only matters for statuses a
    // person or event sets; active/due_soon/overdue always follow the due date.
    status: deriveEquipmentStatus(
      (data.status as EquipmentStatus) || 'pending',
      requiresCalibration,
      nextCalibrationDate,
      new Date()
    ),
    custodian: data.custodian as string,
    custodianName: data.custodianName as string | undefined,
    authorizedUsers: (data.authorizedUsers as string[]) || [],
    requiresCalibration,
    calibrationInterval: data.calibrationInterval as number | undefined,
    calibrationProcedure: data.calibrationProcedure as string | undefined,
    calibrationPoints:
      Array.isArray(data.calibrationPoints) &&
      data.calibrationPoints.every((p) => typeof p === 'number' && Number.isFinite(p))
        ? (data.calibrationPoints as number[])
        : undefined,
    calibrationUnit: typeof data.calibrationUnit === 'string' ? data.calibrationUnit : undefined,
    externalProvider: Boolean(data.externalProvider),
    isReferenceStandard: Boolean(data.isReferenceStandard),
    capacity: data.capacity as string | undefined,
    traceability: typeof data.traceability === 'string' ? data.traceability : undefined,
    usageRange: data.usageRange as string | undefined,
    usageCriteria: data.usageCriteria as string | undefined,
    usagePeriodStart: data.usagePeriodStart as string | undefined,
    usagePeriodEnd: data.usagePeriodEnd as string | undefined,
    registrationDate: (data.registrationDate as string) || '',
    lastCalibrationDate: data.lastCalibrationDate as string | undefined,
    nextCalibrationDate,
    notes: data.notes as string | undefined,
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    createdBy: (data.createdBy as string) || '',
  };
}

function mapUsageLog(id: string, data: Record<string, unknown>): UsageLog {
  return {
    id,
    equipmentId: (data.equipmentId as string) || '',
    date: (data.date as string) || '',
    operator: (data.operator as string) || '',
    operatorName: (data.operatorName as string) || '',
    visualInspection: (data.visualInspection as 'pass' | 'fail') || 'pass',
    functionalCheck: (data.functionalCheck as 'pass' | 'fail') || 'pass',
    documentCheck: (data.documentCheck as 'valid' | 'expired' | 'na') || 'valid',
    refValuesVerified: data.refValuesVerified as boolean | undefined,
    correctionValue: data.correctionValue as string | undefined,
    equipmentCondition: (data.equipmentCondition as 'normal' | 'abnormal') || 'normal',
    abnormalDetails: data.abnormalDetails as string | undefined,
    actionTaken: data.actionTaken as string | undefined,
    notes: data.notes as string | undefined,
    overallResult: (data.overallResult as 'pass' | 'fail') || 'pass',
    linkedJobId: data.linkedJobId as string | undefined,
    linkedJobRef: data.linkedJobRef as string | undefined,
    linkedJobTitle: data.linkedJobTitle as string | undefined,
    linkedCustomerName: data.linkedCustomerName as string | undefined,
    createdAt: toDate(data.createdAt),
  };
}

/**
 * Move the equipment according to a calibration event's outcome (Phase 45A rules in
 * equipmentStatus.ts). Writes only the fields the rules return, plus updatedAt;
 * writes nothing when they return {} or the equipment does not exist.
 */
async function applyCalibrationOutcome(
  equipmentId: string,
  event: Pick<CalibrationEvent, 'result' | 'calibrationDate' | 'receivedDate'>
): Promise<void> {
  const snap = await getDoc(doc(db, 'equipmentControl', equipmentId));
  if (!snap.exists()) return;
  const eq = mapEquipment(snap.id, snap.data() as Record<string, unknown>);
  const update = statusAfterCalibrationEvent(eq, event);
  if (Object.keys(update).length === 0) return;
  await updateDoc(doc(db, 'equipmentControl', equipmentId), {
    ...update,
    updatedAt: serverTimestamp(),
  });
}

// ─── Category prefixes ───────────────────────────────────────────────────────

export const EQUIPMENT_CATEGORIES: { code: string; label: string }[] = [
  { code: 'FRC', label: 'Force' },
  { code: 'TMP', label: 'Temperature' },
  { code: 'PRS', label: 'Pressure' },
  { code: 'DMN', label: 'Dimensional' },
  { code: 'EXP', label: 'External/Rental' },
  { code: 'ELC', label: 'Electrical' },
  { code: 'MSS', label: 'Mass' },
  { code: 'VBR', label: 'Vibration' },
];

// ─── Equipment Control Service ───────────────────────────────────────────────

export interface EquipmentInput {
  id: string;
  name: string;
  category: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  location: string;
  custodian: string;
  custodianName?: string;
  authorizedUsers: string[];
  requiresCalibration: boolean;
  calibrationInterval?: number;
  calibrationProcedure?: string;
  externalProvider: boolean;
  /** Selectable as a reference standard in a record's `standard` column (ADR-014 D3). */
  isReferenceStandard?: boolean;
  capacity?: string;
  /** Phase 49H: printed on certificates; "" clears it. */
  traceability?: string;
  usageRange?: string;
  usageCriteria?: string;
  usagePeriodStart?: string;
  usagePeriodEnd?: string;
  registrationDate: string;
  notes?: string;
  createdBy: string;
}

export const equipmentControlService = {
  // ── Subscriptions ─────────────────────────────────────────────────────────

  subscribeToEquipment(
    callback: (items: EquipmentRecord[], error?: Error) => void
  ): () => void {
    const q = query(collection(db, 'equipmentControl'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (snap) => {
        const items = snap.docs.map((d) =>
          mapEquipment(d.id, d.data() as Record<string, unknown>)
        );
        callback(items);
      },
      (err) => {
        console.error('Error subscribing to equipment:', err);
        callback([], err as Error);
      }
    );
  },

  subscribeToUsageLogs(
    equipmentId: string,
    callback: (logs: UsageLog[], error?: Error) => void
  ): () => void {
    const q = query(
      collection(db, 'equipmentControl', equipmentId, 'usageLogs'),
      orderBy('createdAt', 'desc')
    );
    return onSnapshot(
      q,
      (snap) => {
        const logs = snap.docs.map((d) =>
          mapUsageLog(d.id, d.data() as Record<string, unknown>)
        );
        callback(logs);
      },
      (err) => {
        console.error('Error subscribing to usage logs:', err);
        callback([], err as Error);
      }
    );
  },

  // ── CRUD ──────────────────────────────────────────────────────────────────

  async getEquipmentById(id: string): Promise<EquipmentRecord | null> {
    const snap = await getDoc(doc(db, 'equipmentControl', id));
    if (!snap.exists()) return null;
    return mapEquipment(snap.id, snap.data() as Record<string, unknown>);
  },

  async getAllEquipment(): Promise<EquipmentRecord[]> {
    const q = query(collection(db, 'equipmentControl'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapEquipment(d.id, d.data() as Record<string, unknown>));
  },

  async createEquipment(input: EquipmentInput): Promise<string> {
    const existing = await getDoc(doc(db, 'equipmentControl', input.id));
    if (existing.exists()) throw new Error(`Equipment ID ${input.id} already exists`);

    const serialQ = query(
      collection(db, 'equipmentControl'),
      where('serialNumber', '==', input.serialNumber)
    );
    const serialSnap = await getDocs(serialQ);
    if (!serialSnap.empty) {
      throw new Error(`Serial number ${input.serialNumber} is already registered`);
    }

    const data: Record<string, unknown> = {
      name: input.name,
      category: input.category,
      manufacturer: input.manufacturer,
      model: input.model,
      serialNumber: input.serialNumber,
      location: input.location,
      status: 'pending',
      custodian: input.custodian,
      custodianName: input.custodianName || '',
      authorizedUsers: input.authorizedUsers,
      requiresCalibration: input.requiresCalibration,
      calibrationInterval: input.calibrationInterval || null,
      calibrationProcedure: input.calibrationProcedure || '',
      externalProvider: input.externalProvider,
      capacity: input.capacity || '',
      usageRange: input.usageRange || '',
      usageCriteria: input.usageCriteria || '',
      usagePeriodStart: input.usagePeriodStart || null,
      usagePeriodEnd: input.usagePeriodEnd || null,
      registrationDate: input.registrationDate,
      notes: input.notes || '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      createdBy: input.createdBy,
    };

    await setDoc(doc(db, 'equipmentControl', input.id), data);
    return input.id;
  },

  async updateEquipment(
    id: string,
    data: Partial<Omit<EquipmentInput, 'id' | 'createdBy'>>
  ): Promise<void> {
    // Firestore rejects undefined field values — strip them before writing
    const payload = Object.fromEntries(
      Object.entries({ ...data, updatedAt: serverTimestamp() })
        .filter(([, v]) => v !== undefined)
    );
    await updateDoc(doc(db, 'equipmentControl', id), payload);
  },

  async updateStatus(id: string, status: EquipmentStatus): Promise<void> {
    await updateDoc(doc(db, 'equipmentControl', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  },

  async approveRegistration(id: string): Promise<void> {
    const eq = await this.getEquipmentById(id);
    if (!eq) throw new Error('Equipment not found');

    let status: EquipmentStatus = 'active';
    if (eq.requiresCalibration && eq.nextCalibrationDate) {
      const due = new Date(eq.nextCalibrationDate);
      const today = new Date();
      const diffDays = Math.ceil((due.getTime() - today.getTime()) / 86400000);
      if (diffDays < 0) status = 'overdue';
      else if (diffDays <= 30) status = 'due_soon';
    }

    await this.updateStatus(id, status);
  },

  async rejectRegistration(id: string): Promise<void> {
    const snap = await getDoc(doc(db, 'equipmentControl', id));
    if (!snap.exists()) return;
    // Check the STORED status, not the derived one — only an unapproved
    // registration may be removed, and nothing is deleted otherwise.
    const data = snap.data() as Record<string, unknown>;
    if (data.status !== 'pending') {
      throw new Error('Only a pending registration can be rejected');
    }

    // Firestore does not cascade: remove attached files and every subcollection
    // doc so a later registration reusing this ID does not inherit them.
    const docsSnap = await getDocs(query(collection(db, 'equipmentControl', id, 'documents')));
    for (const d of docsSnap.docs) {
      const storagePath = d.data().storagePath as string | undefined;
      if (storagePath) {
        try {
          await deleteObject(storageRef(storage, storagePath));
        } catch (err) {
          // Log but don't throw — the Firestore records must still be removed
          console.warn('Storage delete failed (file may already be removed):', err);
        }
      }
      await deleteDoc(doc(db, 'equipmentControl', id, 'documents', d.id));
    }

    for (const sub of ['usageLogs', 'calibrationEvents', 'conversionEquations', 'constants']) {
      const subSnap = await getDocs(query(collection(db, 'equipmentControl', id, sub)));
      for (const d of subSnap.docs) {
        await deleteDoc(doc(db, 'equipmentControl', id, sub, d.id));
      }
    }

    await deleteDoc(doc(db, 'equipmentControl', id));
  },

  // ── ID generation ─────────────────────────────────────────────────────────

  async suggestEquipmentId(category: string): Promise<string> {
    const prefix = `CAL-${category}-`;
    const q = query(
      collection(db, 'equipmentControl'),
      where('category', '==', category)
    );
    const snap = await getDocs(q);

    let maxSeq = 0;
    snap.docs.forEach((d) => {
      const id: string = d.id;
      if (id.startsWith(prefix)) {
        const seq = parseInt(id.slice(prefix.length), 10);
        if (!isNaN(seq) && seq > maxSeq) maxSeq = seq;
      }
    });

    const next = (maxSeq + 1).toString().padStart(3, '0');
    return `${prefix}${next}`;
  },

  validateEquipmentId(id: string): boolean {
    return /^CAL-[A-Z]{3}-\d{3}$/.test(id);
  },

  // ── Usage Logs ────────────────────────────────────────────────────────────

  async addUsageLog(
    equipmentId: string,
    log: Omit<UsageLog, 'id' | 'createdAt'>
  ): Promise<string> {
    // Firestore rejects `undefined` field values — strip them before writing
    const cleanLog = Object.fromEntries(
      Object.entries(log).filter(([, v]) => v !== undefined)
    );
    const ref = await addDoc(
      collection(db, 'equipmentControl', equipmentId, 'usageLogs'),
      { ...cleanLog, createdAt: serverTimestamp() }
    );

    if (log.overallResult === 'fail' || log.equipmentCondition === 'abnormal') {
      await this.updateStatus(equipmentId, 'out_of_service');
    } else if (log.documentCheck === 'expired') {
      const eq = await this.getEquipmentById(equipmentId);
      if (eq?.status === 'active') {
        await this.updateStatus(equipmentId, 'overdue');
      }
    }

    return ref.id;
  },

  async updateUsageLog(
    equipmentId: string,
    logId: string,
    data: Partial<Omit<UsageLog, 'id' | 'createdAt'>>
  ): Promise<void> {
    // Firestore rejects `undefined` values — strip them before writing
    const clean = Object.fromEntries(
      Object.entries(data).filter(([, v]) => v !== undefined)
    );
    await updateDoc(
      doc(db, 'equipmentControl', equipmentId, 'usageLogs', logId),
      { ...clean, updatedAt: serverTimestamp() }
    );
  },

  async deleteUsageLog(equipmentId: string, logId: string): Promise<void> {
    await deleteDoc(
      doc(db, 'equipmentControl', equipmentId, 'usageLogs', logId)
    );
  },

  async getUsageLogs(equipmentId: string): Promise<UsageLog[]> {
    const q = query(
      collection(db, 'equipmentControl', equipmentId, 'usageLogs'),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapUsageLog(d.id, d.data() as Record<string, unknown>));
  },

  // ── Calibration Events ────────────────────────────────────────────────────

  async addCalibrationEvent(
    equipmentId: string,
    event: Omit<CalibrationEvent, 'id' | 'createdAt'>
  ): Promise<string> {
    // Firestore rejects undefined field values — strip them before writing
    const payload = Object.fromEntries(
      Object.entries({ ...event, createdAt: serverTimestamp() })
        .filter(([, v]) => v !== undefined)
    );
    const ref = await addDoc(
      collection(db, 'equipmentControl', equipmentId, 'calibrationEvents'),
      payload
    );

    await applyCalibrationOutcome(equipmentId, event);

    return ref.id;
  },

  async updateCalibrationEvent(
    equipmentId: string,
    eventId: string,
    updates: Partial<Omit<CalibrationEvent, 'id' | 'createdAt' | 'createdBy' | 'equipmentId'>>
  ): Promise<void> {
    const clean = Object.fromEntries(
      Object.entries(updates).filter(([, v]) => v !== undefined)
    );
    const eventRef = doc(db, 'equipmentControl', equipmentId, 'calibrationEvents', eventId);
    await updateDoc(eventRef, clean);

    // Apply the outcome of the event as it now stands (existing fields + updates)
    const existing = await getDoc(eventRef);
    const merged = { ...(existing.exists() ? existing.data() : {}), ...clean } as Pick<
      CalibrationEvent,
      'result' | 'calibrationDate' | 'receivedDate'
    >;
    await applyCalibrationOutcome(equipmentId, merged);
  },

  async getCalibrationEvents(equipmentId: string): Promise<CalibrationEvent[]> {
    const q = query(
      collection(db, 'equipmentControl', equipmentId, 'calibrationEvents'),
      orderBy('createdAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        equipmentId: (data.equipmentId as string) || equipmentId,
        sentDate: (data.sentDate as string) || '',
        receivedDate: data.receivedDate as string | undefined,
        calibrationDate: data.calibrationDate as string | undefined,
        calibrationLab: (data.calibrationLab as string) || '',
        certificateNumber: data.certificateNumber as string | undefined,
        result: data.result as 'pass' | 'fail' | undefined,
        conditionBeforeSend: data.conditionBeforeSend as string | undefined,
        conditionAfterReceive: data.conditionAfterReceive as string | undefined,
        notes: data.notes as string | undefined,
        createdAt: toDate(data.createdAt),
        createdBy: (data.createdBy as string) || '',
      } as CalibrationEvent;
    });
  },

  // ── Documents / File Attachments ──────────────────────────────────────────

  async uploadDocument(
    equipmentId: string,
    docType: EquipmentDocument['docType'],
    file: File,
    uploadedBy: string
  ): Promise<EquipmentDocument> {
    const date = new Date().toISOString().split('T')[0];
    const sanitized = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `equipmentControl/${equipmentId}/${docType}/${date}_${sanitized}`;

    const fileRef = storageRef(storage, path);
    const uploadTask = uploadBytesResumable(fileRef, file);

    await new Promise<void>((resolve, reject) => {
      uploadTask.on('state_changed', null, reject, resolve);
    });

    const url = await getDownloadURL(fileRef);

    const docData = {
      equipmentId,
      docType,
      name: file.name,
      size: file.size,
      type: file.type,
      url,
      storagePath: path,
      uploadedAt: serverTimestamp(),
      uploadedBy,
    };

    const ref = await addDoc(
      collection(db, 'equipmentControl', equipmentId, 'documents'),
      docData
    );

    return {
      id: ref.id,
      equipmentId,
      docType,
      name: file.name,
      size: file.size,
      type: file.type,
      url,
      storagePath: path,
      uploadedAt: new Date(),
      uploadedBy,
    };
  },

  async deleteDocument(
    equipmentId: string,
    documentId: string,
    storagePath?: string
  ): Promise<void> {
    // Delete from Firestore
    await deleteDoc(
      doc(db, 'equipmentControl', equipmentId, 'documents', documentId)
    );

    // Delete from Storage if path is known
    if (storagePath) {
      try {
        await deleteObject(storageRef(storage, storagePath));
      } catch (err) {
        // Log but don't throw — the Firestore record is already gone
        console.warn('Storage delete failed (file may already be removed):', err);
      }
    }
  },

  async renameDocument(
    equipmentId: string,
    documentId: string,
    newName: string
  ): Promise<void> {
    await updateDoc(
      doc(db, 'equipmentControl', equipmentId, 'documents', documentId),
      { name: newName.trim() }
    );
  },

  async getDocuments(equipmentId: string): Promise<EquipmentDocument[]> {
    const q = query(
      collection(db, 'equipmentControl', equipmentId, 'documents'),
      orderBy('uploadedAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        equipmentId,
        docType: data.docType as EquipmentDocument['docType'],
        name: data.name as string,
        size: data.size as number,
        type: data.type as string,
        url: data.url as string,
        storagePath: (data.storagePath as string) || undefined,
        uploadedAt: toDate(data.uploadedAt),
        uploadedBy: (data.uploadedBy as string) || '',
      };
    });
  },

  // ── Shared Calibration Plan Documents (LAB-FM-QP-05-007) ─────────────────

  async uploadPlanDocument(
    file: File,
    uploadedBy: string
  ): Promise<EquipmentDocument> {
    const date = new Date().toISOString().split('T')[0];
    const sanitized = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const path = `equipmentControl/_common/cal_plan/${date}_${sanitized}`;

    const fileRef = storageRef(storage, path);
    const uploadTask = uploadBytesResumable(fileRef, file);
    await new Promise<void>((resolve, reject) => {
      uploadTask.on('state_changed', null, reject, resolve);
    });
    const url = await getDownloadURL(fileRef);

    const docData = {
      docType: 'cal_plan' as const,
      name: file.name,
      size: file.size,
      type: file.type,
      url,
      storagePath: path,
      uploadedAt: serverTimestamp(),
      uploadedBy,
    };

    const ref = await addDoc(collection(db, 'calPlanDocuments'), docData);

    return {
      id: ref.id,
      equipmentId: '_common',
      docType: 'cal_plan',
      name: file.name,
      size: file.size,
      type: file.type,
      url,
      storagePath: path,
      uploadedAt: new Date(),
      uploadedBy,
    };
  },

  async getPlanDocuments(): Promise<EquipmentDocument[]> {
    const q = query(
      collection(db, 'calPlanDocuments'),
      orderBy('uploadedAt', 'desc')
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        equipmentId: '_common',
        docType: 'cal_plan' as const,
        name: data.name as string,
        size: data.size as number,
        type: data.type as string,
        url: data.url as string,
        storagePath: (data.storagePath as string) || undefined,
        uploadedAt: toDate(data.uploadedAt),
        uploadedBy: (data.uploadedBy as string) || '',
      };
    });
  },

  async deletePlanDocument(documentId: string, storagePath?: string): Promise<void> {
    await deleteDoc(doc(db, 'calPlanDocuments', documentId));
    if (storagePath) {
      try {
        await deleteObject(storageRef(storage, storagePath));
      } catch (err) {
        console.warn('Storage delete failed:', err);
      }
    }
  },

  // ── Status helpers ────────────────────────────────────────────────────────

  computeStatus(equipment: EquipmentRecord): EquipmentStatus {
    return deriveEquipmentStatus(
      equipment.status,
      equipment.requiresCalibration,
      equipment.nextCalibrationDate,
      new Date()
    );
  },

  getStatusLabel(status: EquipmentStatus): string {
    const map: Record<EquipmentStatus, string> = {
      active: 'Active',
      due_soon: 'Due Soon',
      overdue: 'Overdue',
      calibration: 'In Calibration',
      out_of_service: 'Out of Service',
      halted: 'Halted',
      pending: 'Pending Approval',
      retired: 'Retired',
    };
    return map[status] || status;
  },

  getStatusColor(status: EquipmentStatus): string {
    const map: Record<EquipmentStatus, string> = {
      active: 'bg-green-100 text-green-800',
      due_soon: 'bg-amber-100 text-amber-800',
      overdue: 'bg-red-100 text-red-800',
      calibration: 'bg-blue-100 text-blue-800',
      out_of_service: 'bg-red-100 text-red-800',
      halted: 'bg-red-200 text-red-900',
      pending: 'bg-gray-100 text-gray-600',
      retired: 'bg-gray-200 text-gray-700',
    };
    return map[status] || 'bg-gray-100 text-gray-600';
  },

  filterEquipment(
    items: EquipmentRecord[],
    opts: { search?: string; status?: string; category?: string; custodian?: string }
  ): EquipmentRecord[] {
    let result = items;

    if (opts.search) {
      const s = opts.search.toLowerCase();
      result = result.filter(
        (e) =>
          e.id.toLowerCase().includes(s) ||
          e.name.toLowerCase().includes(s) ||
          e.serialNumber.toLowerCase().includes(s) ||
          e.manufacturer.toLowerCase().includes(s)
      );
    }

    if (opts.status && opts.status !== 'all') {
      result = result.filter((e) => e.status === opts.status);
    }

    if (opts.category && opts.category !== 'all') {
      result = result.filter((e) => e.category === opts.category);
    }

    if (opts.custodian) {
      const c = opts.custodian.toLowerCase();
      result = result.filter((e) => e.custodian.toLowerCase().includes(c));
    }

    return result;
  },
};

// Alias so pages can import { equipmentService } from this module
export { equipmentControlService as equipmentService };
