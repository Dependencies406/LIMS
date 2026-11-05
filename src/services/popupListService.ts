/**
 * Phase 68F — Firestore access for the Pop-up Lists (R33–R37).
 *
 * List documents have the SAME shape, sort and case-insensitive duplicate
 * check as manufacturerListService.ts: `{ name, createdAt, updatedAt }`.
 * The collection name is passed in (see POPUP_LISTS in popupLists.ts), so the
 * Manufacturers / Models tabs read and write the very collections the Job
 * form and Service Request use (R35).
 *
 * One difference from manufacturerListService: loadPopupList THROWS on a read
 * failure instead of returning []. An empty list on failure would make every
 * register value look "not in list" and would let the duplicate check pass.
 *
 * Hidden values (R37) live in 'popupListHidden': one document per hide,
 * `{ listKey, value, hiddenAt, hiddenBy }`. Never updated, never deleted.
 *
 * Editing or deleting a list name never touches instrument or job data.
 */
import { db, doc, collection, query, where, getDocs, addDoc, deleteDoc, updateDoc } from './firebase';
import type { PopupListKey, JobPopupListKey } from './popupLists';

export const POPUP_LIST_HIDDEN_COLLECTION = 'popupListHidden';

export interface PopupListItem {
  id: string;
  name: string;
  createdAt?: Date;
  updatedAt?: Date;
}

/** All names in one list, sorted A–Z. Throws if the read fails. */
export const loadPopupList = async (collectionName: string): Promise<PopupListItem[]> => {
  const snapshot = await getDocs(query(collection(db, collectionName)));
  const items: PopupListItem[] = [];
  snapshot.forEach((d) => {
    const data = d.data();
    items.push({
      id: d.id,
      name: data.name,
      createdAt: data.createdAt?.toDate?.(),
      updatedAt: data.updatedAt?.toDate?.(),
    });
  });
  return items.sort((a, b) => String(a.name ?? '').localeCompare(String(b.name ?? '')));
};

/** Adds a name. Refuses empty names and names already in the list (ignoring case). */
export const addPopupItem = async (collectionName: string, name: string): Promise<string> => {
  const normalizedName = (name ?? '').trim();
  if (!normalizedName) {
    throw new Error('Name cannot be empty');
  }
  const existingItems = await loadPopupList(collectionName);
  if (existingItems.some((item) => String(item.name ?? '').toLowerCase() === normalizedName.toLowerCase())) {
    throw new Error('Name already exists');
  }
  const docRef = await addDoc(collection(db, collectionName), {
    name: normalizedName,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return docRef.id;
};

/** Renames one entry. Refuses empty names and a name another entry already has (ignoring case). */
export const updatePopupItem = async (collectionName: string, id: string, name: string): Promise<void> => {
  const normalizedName = (name ?? '').trim();
  if (!normalizedName) {
    throw new Error('Name cannot be empty');
  }
  const existingItems = await loadPopupList(collectionName);
  const duplicate = existingItems.find(
    (item) => item.id !== id && String(item.name ?? '').toLowerCase() === normalizedName.toLowerCase()
  );
  if (duplicate) {
    throw new Error('Name already exists');
  }
  await updateDoc(doc(db, collectionName, id), {
    name: normalizedName,
    updatedAt: new Date(),
  });
};

/** Removes one entry from the list. Instrument and job data are not touched. */
export const deletePopupItem = async (collectionName: string, id: string): Promise<void> => {
  await deleteDoc(doc(db, collectionName, id));
};

/** Values hidden from one list's "Found in Register" section. Throws if the read fails. */
export const loadHiddenValues = async (listKey: PopupListKey | JobPopupListKey): Promise<string[]> => {
  const snapshot = await getDocs(
    query(collection(db, POPUP_LIST_HIDDEN_COLLECTION), where('listKey', '==', listKey))
  );
  const values: string[] = [];
  snapshot.forEach((d) => {
    const value = d.data().value;
    if (typeof value === 'string') values.push(value);
  });
  return values;
};

/** Hides a found value permanently (R37). One new document; nothing is updated or deleted. */
export const hidePopupValue = async (
  listKey: PopupListKey | JobPopupListKey,
  value: string,
  uid: string
): Promise<void> => {
  const trimmed = (value ?? '').trim();
  if (!trimmed) {
    throw new Error('Value cannot be empty');
  }
  if (!uid) {
    throw new Error('Not signed in');
  }
  await addDoc(collection(db, POPUP_LIST_HIDDEN_COLLECTION), {
    listKey,
    value: trimmed,
    hiddenAt: new Date(),
    hiddenBy: uid,
  });
};
