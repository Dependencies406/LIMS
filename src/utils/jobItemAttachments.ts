/**
 * Job item files — keep the browser's edits, take the files from the database
 * (Phase 46D). Pure: no Firebase, no React.
 *
 * An item's files (`attachments`) are written straight to the job by
 * equipmentFileService — upload, delete and rename each save at once. The
 * job form keeps its own copy of every item, which goes stale as soon as a
 * file changes. So whenever the form's items meet the database's items —
 * after a refresh, or in the transaction that saves them — every field of an
 * item comes from the form EXCEPT its files, which come from the database.
 *
 * Items are matched by their stable `id` (ADR-002 Phase 2), never by
 * position: rows can be added, removed or reordered in the form before a save,
 * and the saved list drops rows with neither a name nor a model.
 */

/** The fields this module reads. Everything else on an item is passed through. */
export interface ItemWithFiles {
  id?: unknown;
  attachments?: unknown;
}

/** Same rule as hasStableId in ./equipmentIdBackfill: a non-blank string. */
export function hasItemId(item: ItemWithFiles): item is ItemWithFiles & { id: string } {
  return typeof item.id === 'string' && item.id.trim().length > 0;
}

/**
 * The form's items, each with its `attachments` taken from the database item
 * that has the same id.
 *
 * - Every other field stays as it is in the form.
 * - A form item whose id is not in the database (a row not saved yet) keeps
 *   its own attachments — normally none.
 * - A database item that is not in the form (a row removed in the form) is
 *   not brought back.
 * - A database item without `attachments` gives the form item none: the key
 *   is left out rather than set to `undefined`, which Firestore rejects.
 * - If the database lists one id twice, the first one counts.
 *
 * Neither input is mutated; every item in the result is a new object.
 */
export function withServerAttachments<T extends ItemWithFiles>(
  localItems: readonly T[],
  serverItems: readonly ItemWithFiles[]
): T[] {
  const serverById = new Map<string, ItemWithFiles>();
  for (const item of serverItems) {
    if (item && hasItemId(item) && !serverById.has(item.id)) serverById.set(item.id, item);
  }

  return localItems.map((local) => {
    const server = hasItemId(local) ? serverById.get(local.id) : undefined;
    if (!server) return { ...local };

    const { attachments: _staleFiles, ...fields } = local;
    return (server.attachments === undefined
      ? fields
      : { ...fields, attachments: server.attachments }) as T;
  });
}

/**
 * The items, with a new id for every item that has none, or whose id an
 * earlier item in the list already has.
 *
 * Files follow the id, so two items sharing one would share — and on a save,
 * swap or lose — each other's files. Giving the later duplicate a new id keeps
 * its own files with it; the database learns the new id at the next save.
 *
 * @param newId Makes a new id, in the format new rows use.
 */
export function withUniqueItemIds<T extends ItemWithFiles>(items: readonly T[], newId: () => string): T[] {
  const seen = new Set<string>();
  return items.map((item) => {
    if (hasItemId(item) && !seen.has(item.id)) {
      seen.add(item.id);
      return item;
    }
    let id = newId();
    while (seen.has(id)) id = newId();
    seen.add(id);
    return { ...item, id };
  });
}
