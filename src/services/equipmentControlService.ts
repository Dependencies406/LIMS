import type {
  EquipmentRecord,
  EquipmentStatus,
  UsageLog,
  CalibrationEvent,
  EquipmentDocument,
  EquipmentStatusChange,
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
import { calibrationEventIssue, deriveEquipmentStatus, statusAfterCalibrationEvent } from './equipmentStatus';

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
  /** App fix 22 (2026-12-16): asked by the registration wizard when calibration is required. */
  nextCalibrationDate?: string;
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
      ...(input.nextCalibrationDate ? { nextCalibrationDate: input.nextCalibrationDate } : {}),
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

  /**
   * App fix 17 (owner, 2026-12-16): Admin returns an Out of Service / Halted equipment to service,
   * with a required reason and the check evidence (e.g. an intermediate check), kept as a
   * Verification document. The new status follows the due date (Active / Due Soon / Overdue).
   * Logged in statusChanges with who and when.
   */
  async returnToService(
    id: string,
    reason: string,
    evidence: File,
    by: { uid: string; name: string; email: string }
  ): Promise<EquipmentStatus> {
    const text = (reason || '').trim();
    if (!text) throw new Error('Give the reason for returning the equipment to service.');
    if (!evidence) throw new Error('Attach the check evidence (e.g. the intermediate check record).');
    const eq = await this.getEquipmentById(id);
    if (!eq) throw new Error('Equipment not found');
    const stored = await this.getStoredStatus(id);
    if (stored !== 'out_of_service' && stored !== 'halted') {
      throw new Error('Only Out of Service or Halted equipment can be returned to service.');
    }
    const document = await this.uploadDocument(id, 'verification', evidence, by.email);
    const toStatus = deriveEquipmentStatus(null, eq.requiresCalibration, eq.nextCalibrationDate, new Date());
    // The log first: if it cannot be written, the status is not changed either.
    await addDoc(collection(db, 'equipmentControl', id, 'statusChanges'), {
      action: 'return_to_service',
      fromStatus: stored,
      toStatus,
      reason: text,
      evidenceDocumentId: document.id,
      evidenceName: document.name,
      evidencePath: document.storagePath || '',
      byUid: by.uid,
      byName: by.name,
      at: serverTimestamp(),
    });
    await this.updateStatus(id, toStatus);
    return toStatus;
  },

  /**
   * App fix 26 (owner, 2026-12-16): Admin undoes a retirement with a required reason. The new status
   * follows the due date; a dated line is added to the notes; logged in statusChanges.
   */
  async undoRetirement(id: string, reason: string, by: { uid: string; name: string }): Promise<EquipmentStatus> {
    const text = (reason || '').trim();
    if (!text) throw new Error('Give the reason for undoing the retirement.');
    const eq = await this.getEquipmentById(id);
    if (!eq) throw new Error('Equipment not found');
    const stored = await this.getStoredStatus(id);
    if (stored !== 'retired') throw new Error('Only retired equipment can have its retirement undone.');
    const toStatus = deriveEquipmentStatus(null, eq.requiresCalibration, eq.nextCalibrationDate, new Date());
    const today = new Date();
    const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const line = `[${date}] Retirement undone by ${by.name}: ${text}`;
    // The log first: if it cannot be written, the retirement is not undone either.
    await addDoc(collection(db, 'equipmentControl', id, 'statusChanges'), {
      action: 'undo_retirement',
      fromStatus: 'retired',
      toStatus,
      reason: text,
      byUid: by.uid,
      byName: by.name,
      at: serverTimestamp(),
    });
    await updateDoc(doc(db, 'equipmentControl', id), {
      status: toStatus,
      notes: eq.notes ? `${eq.notes}\n${line}` : line,
      updatedAt: serverTimestamp(),
    });
    return toStatus;
  },

  /** The status as stored (not derived from the due date). */
  async getStoredStatus(id: string): Promise<EquipmentStatus | null> {
    const snap = await getDoc(doc(db, 'equipmentControl', id));
    return snap.exists() ? ((snap.data().status as EquipmentStatus) ?? null) : null;
  },

  /** App fixes 17 / 26: the equipment's status changes by Admin action, newest first. */
  async getStatusChanges(id: string): Promise<EquipmentStatusChange[]> {
    const snap = await getDocs(query(collection(db, 'equipmentControl', id, 'statusChanges'), orderBy('at', 'desc')));
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        action: data.action as EquipmentStatusChange['action'],
        fromStatus: data.fromStatus as EquipmentStatus,
        toStatus: data.toStatus as EquipmentStatus,
        reason: (data.reason as string) || '',
        evidenceDocumentId: (data.evidenceDocumentId as string) || undefined,
        evidenceName: (data.evidenceName as string) || undefined,
        evidencePath: (data.evidencePath as string) || undefined,
        byUid: (data.byUid as string) || '',
        byName: (data.byName as string) || '',
        at: toDate(data.at),
      };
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

    // App fix 18 (2026-12-16): a usage log never moves equipment that is Pending
    // Approval or Retired (firestore.rules refuse that too), and writes nothing
    // when the status would not change.
    const needsOutOfService = log.overallResult === 'fail' || log.equipmentCondition === 'abnormal';
    if (needsOutOfService || log.documentCheck === 'expired') {
      const eq = await this.getEquipmentById(equipmentId);
      const stored = eq?.status;
      if (stored && stored !== 'pending' && stored !== 'retired') {
        if (needsOutOfService) {
          if (stored !== 'out_of_service') await this.updateStatus(equipmentId, 'out_of_service');
        } else if (stored === 'active') {
          await this.updateStatus(equipmentId, 'overdue');
        }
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
    // App fix 21: a dated event needs a result.
    const issue = calibrationEventIssue(event);
    if (issue) throw new Error(issue);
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
    // App fix 21: the event as it will stand must not be dated without a result.
    const current = await getDoc(eventRef);
    const issue = calibrationEventIssue({ ...(current.exists() ? current.data() : {}), ...clean } as Pick<
      CalibrationEvent,
      'result' | 'calibrationDate' | 'receivedDate'
    >);
    if (issue) throw new Error(issue);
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
    // App fix 23 (2026-12-16): a unique part in the stored name. Thai letters become '_',
    // so two Thai-named files of one type on one day had the same path and the second
    // overwrote the first. The shown name (file.name) is unchanged.
    const unique = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const path = `equipmentControl/${equipmentId}/${docType}/${date}_${unique}_${sanitized}`;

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
    // App fix 23/25: a unique part so two plans with Thai names on one day never share a path.
    const unique = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
    const path = `equipmentControl/_common/cal_plan/${date}_${unique}_${sanitized}`;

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
