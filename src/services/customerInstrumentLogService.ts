import {
  auth,
  db,
  storage,
  collection,
  doc,
  query,
  where,
  addDoc,
  getDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  runTransaction,
  storageRef,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from './firebase';
import {
  attachmentContentType,
  attachmentsWithout,
  attachmentStoragePath,
  cleanLogInput,
  logChanged,
  logFromDoc,
  revisionOf,
  type LogAttachment,
  type LogEntry,
  type LogInput,
} from './customerInstrumentLog';

/**
 * Manual work entries on customer instruments (Phase 68B): one document per
 * entry, auto id, linked by `instrumentId`. Single-field equality query only,
 * so no composite index is needed. Deleting a file or an entry is permanent and
 * Admin only (R22/R23, Phase 68D; the rules refuse anyone else).
 */
export const CUSTOMER_INSTRUMENT_LOGS_COLLECTION = 'customerInstrumentLogs';

/** Live list of one instrument's entries (unsorted; the page merges and sorts). Returns the unsubscribe function. */
export function subscribeToInstrumentLogs(
  instrumentId: string,
  onData: (logs: LogEntry[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(collection(db, CUSTOMER_INSTRUMENT_LOGS_COLLECTION), where('instrumentId', '==', instrumentId));
  return onSnapshot(
    q,
    (snapshot) => onData(snapshot.docs.map((d) => logFromDoc(d.id, d.data()))),
    (error) => {
      console.error('Error loading instrument work entries:', error);
      onError?.(error);
    }
  );
}

/** Live view of one entry (Phase 68D); `null` when it does not exist (any more). Returns the unsubscribe function. */
export function subscribeToInstrumentLog(
  logId: string,
  onData: (entry: LogEntry | null) => void,
  onError?: (error: Error) => void
): () => void {
  return onSnapshot(
    doc(db, CUSTOMER_INSTRUMENT_LOGS_COLLECTION, logId),
    (snapshot) => onData(snapshot.exists() ? logFromDoc(snapshot.id, snapshot.data()) : null),
    (error) => {
      console.error('Error loading instrument work entry:', error);
      onError?.(error);
    }
  );
}

/** Create an entry without files (add them with addLogAttachment). Returns the document id. */
export async function createInstrumentLog(instrumentId: string, customerCode: string, input: LogInput): Promise<string> {
  const uid = auth.currentUser?.uid ?? '';
  const ref = await addDoc(collection(db, CUSTOMER_INSTRUMENT_LOGS_COLLECTION), {
    instrumentId,
    customerCode,
    ...cleanLogInput(input),
    attachments: [],
    revisions: [],
    createdAt: serverTimestamp(),
    createdBy: uid,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  });
  return ref.id;
}

/**
 * Save new values for an entry (ruling R15). When any field changed, the
 * current values are first appended to `revisions` with who saved them and
 * when. No change → nothing is written. Returns whether anything was saved.
 */
export async function updateInstrumentLog(logId: string, input: LogInput): Promise<boolean> {
  const uid = auth.currentUser?.uid ?? '';
  const next = cleanLogInput(input);
  const logRef = doc(db, CUSTOMER_INSTRUMENT_LOGS_COLLECTION, logId);
  return runTransaction(db, async (transaction) => {
    const current = await transaction.get(logRef);
    if (!current.exists()) throw new Error(`Work entry ${logId} not found`);
    const data = current.data();
    const entry = logFromDoc(current.id, data);
    if (!logChanged(entry, next)) return false;
    // Append to the stored list as it is, so nothing already recorded is dropped.
    const stored = Array.isArray(data.revisions) ? data.revisions : [];
    transaction.update(logRef, {
      ...next,
      revisions: [...stored, revisionOf(entry)],
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
    return true;
  });
}

/**
 * Add a file to an entry: uploads it, then appends it to `attachments` in a
 * transaction. updatedAt/updatedBy are left alone: they say who saved the
 * current field values, which the next revision records; the file carries its
 * own uploadedAt/uploadedBy.
 */
export async function addLogAttachment(logId: string, file: File): Promise<void> {
  const uid = auth.currentUser?.uid ?? '';
  const contentType = attachmentContentType(file);
  const path = attachmentStoragePath(logId, file.name, Date.now());
  // The content type is set explicitly: Storage checks it, and a browser may send none for .xlsx/.docx.
  const snapshot = await uploadBytesResumable(storageRef(storage, path), file, { contentType });
  const url = await getDownloadURL(snapshot.ref);
  const record: LogAttachment = {
    name: file.name,
    path,
    url,
    contentType,
    size: file.size,
    uploadedAt: new Date().toISOString(),
    uploadedBy: uid,
  };

  const logRef = doc(db, CUSTOMER_INSTRUMENT_LOGS_COLLECTION, logId);
  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(logRef);
    if (!current.exists()) throw new Error(`Work entry ${logId} not found`);
    const stored = current.data().attachments;
    const list = Array.isArray(stored) ? stored : [];
    transaction.update(logRef, { attachments: [...list, record] });
  });
}

/** Delete a Storage object; one that is already gone counts as deleted. */
async function deleteStoredFile(path: string): Promise<void> {
  try {
    await deleteObject(storageRef(storage, path));
  } catch (err) {
    if ((err as { code?: string })?.code === 'storage/object-not-found') return;
    throw err;
  }
}

/**
 * Permanently delete one file of an entry (R23, Admin only): the Storage object
 * first, then the element with that `path` leaves the stored `attachments`.
 * Writes only `attachments` (like addLogAttachment). If the Storage delete
 * fails, the entry is left untouched.
 */
export async function deleteLogAttachment(logId: string, path: string): Promise<void> {
  if (path) await deleteStoredFile(path);
  const logRef = doc(db, CUSTOMER_INSTRUMENT_LOGS_COLLECTION, logId);
  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(logRef);
    if (!current.exists()) throw new Error(`Work entry ${logId} not found`);
    transaction.update(logRef, { attachments: attachmentsWithout(current.data().attachments, path) });
  });
}

/**
 * Permanently delete an entry with its files and previous versions (R22, Admin
 * only). Files go one by one; if one fails, the entry is kept and the error
 * names that file. Only when every file is gone is the document deleted.
 */
export async function deleteInstrumentLog(logId: string): Promise<void> {
  const logRef = doc(db, CUSTOMER_INSTRUMENT_LOGS_COLLECTION, logId);
  const snapshot = await getDoc(logRef);
  if (!snapshot.exists()) return;
  for (const file of logFromDoc(snapshot.id, snapshot.data()).attachments) {
    try {
      await deleteLogAttachment(logId, file.path);
    } catch (err) {
      console.error('Error deleting work entry file:', err);
      throw new Error(`Could not delete the file "${file.name || file.path}". The entry was not deleted.`);
    }
  }
  await deleteDoc(logRef);
}
