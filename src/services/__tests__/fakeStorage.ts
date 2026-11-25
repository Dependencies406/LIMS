/**
 * fakeStorage.ts
 *
 * Phase 80H2 Task 5a - an in-memory Firebase Storage fake: objects by path,
 * each with its bytes, contentType and customMetadata. It does NOT apply
 * storage.rules.
 *
 * Surface (as the SDK functions templateVerificationService.ts uses):
 *   storageRef(storage, path), uploadBytesResumable(ref, data, metadata)
 *   (awaitable, resolving to { ref, metadata: { size, contentType,
 *   customMetadata } }), deleteObject(ref) (throws for a missing object, as
 *   Firebase does), listAll(ref) -> { items, prefixes } of the objects directly
 *   under the folder.
 * Test hooks: readObject, putObject (an orphan, written directly), paths,
 * clear, failNextUpload, failNextDelete, nextUploadReportsSize, afterNextUpload
 * (Phase 80H2 correction: holds an upload after its bytes are stored, to order
 * two submissions).
 *
 * sharedFakeStorage() returns one fake per test file (vitest isolates the
 * module registry per file), so a `../firebase` mock and a `firebase/storage`
 * mock built in two vi.mock factories use the same objects.
 */

export interface FakeStorageObject {
  bytes: Uint8Array;
  contentType: string | undefined;
  customMetadata: Record<string, string>;
}

export interface FakeStorageRef {
  fullPath: string;
  name: string;
}

interface UploadMetadata {
  contentType?: string;
  customMetadata?: Record<string, string>;
}

async function bytesOf(data: unknown): Promise<Uint8Array> {
  if (data instanceof Uint8Array) return new Uint8Array(data);
  if (data instanceof ArrayBuffer) return new Uint8Array(data.slice(0));
  if (data !== null && typeof data === 'object' && typeof (data as Blob).arrayBuffer === 'function') {
    return new Uint8Array(await (data as Blob).arrayBuffer());
  }
  throw new Error('fakeStorage: upload data is not a Uint8Array, an ArrayBuffer or a Blob.');
}

export function createFakeStorage() {
  const objects = new Map<string, FakeStorageObject>();
  const storage = { __fakeStorage: true };
  let uploadFailure: string | null = null;
  let deleteFailure: string | null = null;
  let reportedSize: number | null = null;
  let afterUpload: (() => Promise<void> | void) | null = null;

  const storageRef = (_storage: unknown, path: string): FakeStorageRef => {
    const fullPath = path.replace(/^\/+|\/+$/g, '');
    return { fullPath, name: fullPath.split('/').pop() ?? '' };
  };

  const uploadBytesResumable = (ref: FakeStorageRef, data: unknown, metadata: UploadMetadata = {}) =>
    (async () => {
      if (uploadFailure !== null) {
        const message = uploadFailure;
        uploadFailure = null;
        throw new Error(message);
      }
      const bytes = await bytesOf(data);
      const stored: FakeStorageObject = {
        bytes,
        contentType: metadata.contentType,
        customMetadata: { ...(metadata.customMetadata ?? {}) },
      };
      objects.set(ref.fullPath, stored);
      const size = reportedSize ?? bytes.length;
      reportedSize = null;
      if (afterUpload !== null) {
        const run = afterUpload;
        afterUpload = null;
        await run();
      }
      return {
        ref,
        bytesTransferred: size,
        totalBytes: size,
        state: 'success',
        metadata: { fullPath: ref.fullPath, name: ref.name, size, contentType: stored.contentType, customMetadata: { ...stored.customMetadata } },
      };
    })();

  const deleteObject = async (ref: FakeStorageRef): Promise<void> => {
    if (deleteFailure !== null) {
      const message = deleteFailure;
      deleteFailure = null;
      throw new Error(message);
    }
    if (!objects.has(ref.fullPath)) {
      throw new Error(`Firebase Storage: Object '${ref.fullPath}' does not exist. (storage/object-not-found)`);
    }
    objects.delete(ref.fullPath);
  };

  const listAll = async (ref: FakeStorageRef): Promise<{ items: FakeStorageRef[]; prefixes: FakeStorageRef[] }> => {
    const prefix = ref.fullPath === '' ? '' : `${ref.fullPath}/`;
    const items: FakeStorageRef[] = [];
    const folders = new Set<string>();
    for (const path of [...objects.keys()].sort()) {
      if (!path.startsWith(prefix)) continue;
      const rest = path.slice(prefix.length);
      if (rest.includes('/')) folders.add(rest.split('/')[0]);
      else items.push(storageRef(storage, path));
    }
    return { items, prefixes: [...folders].sort().map((folder) => storageRef(storage, `${prefix}${folder}`)) };
  };

  return {
    storage,
    storageRef,
    uploadBytesResumable,
    deleteObject,
    listAll,
    /** The stored object, or undefined. */
    readObject: (path: string): FakeStorageObject | undefined => objects.get(path),
    /** Writes an object directly (no service, no rules): an orphan. */
    putObject: (path: string, bytes: Uint8Array, contentType = 'image/png', customMetadata: Record<string, string> = {}): void => {
      objects.set(path, { bytes: new Uint8Array(bytes), contentType, customMetadata: { ...customMetadata } });
    },
    /** Every stored path, sorted. */
    paths: (): string[] => [...objects.keys()].sort(),
    clear: (): void => {
      objects.clear();
      uploadFailure = null;
      deleteFailure = null;
      reportedSize = null;
      afterUpload = null;
    },
    /** The next upload throws `message` (nothing is stored). */
    failNextUpload: (message: string): void => {
      uploadFailure = message;
    },
    /** The next deleteObject throws `message` (the object stays). */
    failNextDelete: (message: string): void => {
      deleteFailure = message;
    },
    /** The next upload stores the bytes but reports `size` in its snapshot. */
    nextUploadReportsSize: (size: number): void => {
      reportedSize = size;
    },
    /** The next upload stores the bytes, then awaits `run` before it resolves (the uploader waits meanwhile). */
    afterNextUpload: (run: () => Promise<void> | void): void => {
      afterUpload = run;
    },
  };
}

export type FakeStorage = ReturnType<typeof createFakeStorage>;

let shared: FakeStorage | null = null;

/** One fake per test file, for the `../firebase` and the `firebase/storage` mocks. */
export function sharedFakeStorage(): FakeStorage {
  if (shared === null) shared = createFakeStorage();
  return shared;
}
