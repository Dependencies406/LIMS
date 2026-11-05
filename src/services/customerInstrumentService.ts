import {
  auth,
  db,
  storage,
  collection,
  doc,
  query,
  where,
  addDoc,
  updateDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  runTransaction,
  storageRef,
  uploadBytesResumable,
  getDownloadURL,
  deleteObject,
} from './firebase';
import { firestoreToDate } from '../utils/dateUtils';
import { serialKeyOf } from './customerEquipmentHistory';
import { dossierKeyOf, type CustomerInstrument, type InstrumentFields } from './customerInstrumentList';
import {
  photoStoragePath,
  photosAfterDelete,
  photosOf,
  type PhotoKind,
  type PhotoRecord,
} from './customerInstrumentPhotos';

/**
 * The customer instrument register (Phase 68): one document per instrument
 * (customer + Serial No.), auto id. Only single-field equality queries, so no
 * composite index is needed.
 */
export const CUSTOMER_INSTRUMENTS_COLLECTION = 'customerInstruments';

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toInstrument(id: string, data: Record<string, unknown>): CustomerInstrument {
  return {
    id,
    customerCode: str(data.customerCode),
    serialNumber: str(data.serialNumber),
    serialKey: str(data.serialKey),
    name: str(data.name),
    dossierNo: str(data.dossierNo),
    dossierKey: str(data.dossierKey),
    assetTag: str(data.assetTag),
    manufacturer: str(data.manufacturer),
    model: str(data.model),
    type: str(data.type),
    location: str(data.location),
    softwareName: str(data.softwareName),
    softwareVersion: str(data.softwareVersion),
    // A just-saved serverTimestamp() reads as null until the server confirms it.
    createdAt: data.createdAt ? firestoreToDate(data.createdAt) : null,
    createdBy: str(data.createdBy),
    updatedAt: data.updatedAt ? firestoreToDate(data.updatedAt) : null,
    updatedBy: str(data.updatedBy),
    photos: photosOf(data.photos),
  };
}

/** Live list of one customer's stored instruments. Returns the unsubscribe function. */
export function subscribeToCustomerInstruments(
  customerCode: string,
  callback: (instruments: CustomerInstrument[]) => void,
  onError?: (error: Error) => void
): () => void {
  const q = query(
    collection(db, CUSTOMER_INSTRUMENTS_COLLECTION),
    where('customerCode', '==', customerCode)
  );
  return onSnapshot(
    q,
    (snapshot) => callback(snapshot.docs.map((d) => toInstrument(d.id, d.data()))),
    (error) => {
      console.error('Error loading customer instruments:', error);
      onError?.(error);
    }
  );
}

/**
 * Live list of every customer's stored instruments (Phase 68E: the Customers
 * list counts). Returns the unsubscribe function.
 */
export function subscribeToAllCustomerInstruments(
  callback: (instruments: CustomerInstrument[]) => void,
  onError?: (error: Error) => void
): () => void {
  return onSnapshot(
    collection(db, CUSTOMER_INSTRUMENTS_COLLECTION),
    (snapshot) => callback(snapshot.docs.map((d) => toInstrument(d.id, d.data()))),
    (error) => {
      console.error('Error loading all customer instruments:', error);
      onError?.(error);
    }
  );
}

/**
 * An instrument (of any customer) that already uses this Dossier key, or null.
 * `exceptId` skips the instrument being edited, so saving it unchanged is not a clash.
 */
export async function findInstrumentByDossierKey(
  key: string,
  exceptId: string | null = null
): Promise<CustomerInstrument | null> {
  if (!key) return null;
  const snapshot = await getDocs(
    query(collection(db, CUSTOMER_INSTRUMENTS_COLLECTION), where('dossierKey', '==', key))
  );
  const other = snapshot.docs.find((d) => d.id !== exceptId);
  return other ? toInstrument(other.id, other.data()) : null;
}

export interface CustomerInstrumentInput extends InstrumentFields {
  customerCode: string;
}

/**
 * Create (existingId null) or update an instrument. Values are saved trimmed.
 * The Dossier No. clash check is done by the page before calling this.
 * Returns the document id.
 */
export async function saveCustomerInstrument(
  input: CustomerInstrumentInput,
  existingId: string | null
): Promise<string> {
  const uid = auth.currentUser?.uid ?? '';
  const data = {
    customerCode: input.customerCode.trim(),
    serialNumber: input.serialNumber.trim(),
    serialKey: serialKeyOf(input.serialNumber),
    name: input.name.trim(),
    dossierNo: input.dossierNo.trim(),
    dossierKey: dossierKeyOf(input.dossierNo),
    assetTag: input.assetTag.trim(),
    manufacturer: input.manufacturer.trim(),
    model: input.model.trim(),
    type: input.type.trim(),
    location: input.location.trim(),
    softwareName: input.softwareName.trim(),
    softwareVersion: input.softwareVersion.trim(),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };

  if (existingId) {
    await updateDoc(doc(db, CUSTOMER_INSTRUMENTS_COLLECTION, existingId), data);
    return existingId;
  }
  const ref = await addDoc(collection(db, CUSTOMER_INSTRUMENTS_COLLECTION), {
    ...data,
    createdAt: serverTimestamp(),
    createdBy: uid,
  });
  return ref.id;
}

/**
 * Add a photo to a stored instrument (Phase 68A): uploads a new file, then
 * appends it to photos[kind] in a transaction. Older photos stay in Storage and
 * in the list (ruling R9); the page shows the newest.
 */
export async function addInstrumentPhoto(instrumentId: string, kind: PhotoKind, blob: Blob): Promise<void> {
  const uid = auth.currentUser?.uid ?? '';
  const storagePath = photoStoragePath(instrumentId, kind, new Date());
  const snapshot = await uploadBytesResumable(storageRef(storage, storagePath), blob, { contentType: 'image/jpeg' });
  const url = await getDownloadURL(snapshot.ref);
  const record: PhotoRecord = { storagePath, url, uploadedAt: new Date().toISOString(), uploadedBy: uid };

  const instrumentRef = doc(db, CUSTOMER_INSTRUMENTS_COLLECTION, instrumentId);
  await runTransaction(db, async (transaction) => {
    const current = await transaction.get(instrumentRef);
    if (!current.exists()) throw new Error(`Instrument ${instrumentId} not found`);
    // Append to the stored lists as they are, so nothing already recorded is dropped.
    const stored = current.data().photos;
    const photos = stored && typeof stored === 'object' ? { ...stored } : photosOf(undefined);
    const list = Array.isArray(photos[kind]) ? photos[kind] : [];
    transaction.update(instrumentRef, {
      photos: { ...photos, [kind]: [...list, record] },
      updatedAt: serverTimestamp(),
      updatedBy: uid,
    });
  });
}

/**
 * Permanently delete the shown photo of one kind (Phase 68D, R24, Admin only).
 * In a transaction on the stored `photos`: that photo leaves the list and the
 * older ones of the kind are marked hidden, so none of them appears; only
 * `photos` is written. Then its Storage object is deleted (already gone counts
 * as deleted). Older photos stay stored. Returns false when no photo was shown.
 */
export async function deleteInstrumentPhoto(instrumentId: string, kind: PhotoKind): Promise<boolean> {
  const instrumentRef = doc(db, CUSTOMER_INSTRUMENTS_COLLECTION, instrumentId);
  const removedPath = await runTransaction(db, async (transaction) => {
    const current = await transaction.get(instrumentRef);
    if (!current.exists()) throw new Error(`Instrument ${instrumentId} not found`);
    const { photos, removed } = photosAfterDelete(current.data().photos, kind);
    if (!removed) return null;
    transaction.update(instrumentRef, { photos });
    return typeof removed.storagePath === 'string' ? removed.storagePath : '';
  });
  if (removedPath === null) return false;
  if (removedPath) {
    try {
      await deleteObject(storageRef(storage, removedPath));
    } catch (err) {
      if ((err as { code?: string })?.code !== 'storage/object-not-found') {
        console.error('Error deleting photo file:', err);
        throw new Error('The photo was removed from the page, but its stored file could not be deleted.');
      }
    }
  }
  return true;
}
