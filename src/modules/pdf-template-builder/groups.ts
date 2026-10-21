/**
 * Element groups (Phase 48E) — editor-only.
 *
 * Every member of a group carries the same `groupId` and `groupName`. One level only (no
 * groups inside groups), one page only. The renderer and pdfDataResolver never read these
 * fields, so a group never changes a PDF.
 *
 * Pure functions: none mutates its input. When nothing applies, the input array itself is
 * returned, so a caller can tell "no change" apart and skip an empty undo step.
 */
import type { PdfElement } from './types';

function newGroupId(): string {
  return `group-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/** The element without `groupId` / `groupName` (keys removed, not set to undefined). */
function withoutGroup(el: PdfElement): PdfElement {
  const { groupId: _id, groupName: _name, ...rest } = el;
  return rest as PdfElement;
}

/** Ids of the members of `groupId`, in list order. */
export function groupMemberIds(elements: PdfElement[], groupId: string): string[] {
  return elements.filter((el) => el.groupId === groupId).map((el) => el.id);
}

/** Members of any group left with fewer than 2 lose both fields. */
export function dissolveSmallGroups(elements: PdfElement[]): PdfElement[] {
  const counts = new Map<string, number>();
  for (const el of elements) {
    if (el.groupId) counts.set(el.groupId, (counts.get(el.groupId) ?? 0) + 1);
  }
  if (![...counts.values()].some((n) => n < 2)) return elements;
  return elements.map((el) => (el.groupId && (counts.get(el.groupId) ?? 0) < 2 ? withoutGroup(el) : el));
}

/**
 * True when `ids` (2 or more on this list) are not already exactly one whole group,
 * i.e. `groupElements` would change something.
 */
export function canGroup(elements: PdfElement[], ids: string[]): boolean {
  const idSet = new Set(ids);
  const picked = elements.filter((el) => idSet.has(el.id));
  if (picked.length < 2) return false;
  const first = picked[0].groupId;
  const alreadyOneGroup = !!first
    && picked.every((el) => el.groupId === first)
    && groupMemberIds(elements, first).length === picked.length;
  return !alreadyOneGroup;
}

/** True when any of `ids` is in a group. */
export function canUngroup(elements: PdfElement[], ids: string[]): boolean {
  const idSet = new Set(ids);
  return elements.some((el) => idSet.has(el.id) && !!el.groupId);
}

/**
 * Join `ids` (2 or more) into a new group named "Group N", N = the lowest number not used
 * on this list. Elements already in another group move into the new one; a group left with
 * fewer than 2 members is dissolved.
 */
export function groupElements(elements: PdfElement[], ids: string[]): PdfElement[] {
  if (!canGroup(elements, ids)) return elements;
  const idSet = new Set(ids);
  const groupId = newGroupId();

  // Members leave their old groups first, so a leftover of 1 is dissolved and its name is free
  const others = dissolveSmallGroups(elements.filter((el) => !idSet.has(el.id)));
  const used = new Set<number>();
  for (const el of others) {
    const m = /^Group (\d+)$/.exec(el.groupName ?? '');
    if (m) used.add(Number(m[1]));
  }
  let n = 1;
  while (used.has(n)) n += 1;
  const groupName = `Group ${n}`;

  const otherById = new Map(others.map((el) => [el.id, el]));
  return elements.map((el) => (idSet.has(el.id) ? { ...el, groupId, groupName } : otherById.get(el.id)!));
}

/** Every group touched by `ids` loses both fields on all its members. */
export function ungroupElements(elements: PdfElement[], ids: string[]): PdfElement[] {
  const idSet = new Set(ids);
  const groups = new Set(elements.filter((el) => idSet.has(el.id) && el.groupId).map((el) => el.groupId as string));
  if (groups.size === 0) return elements;
  return elements.map((el) => (el.groupId && groups.has(el.groupId) ? withoutGroup(el) : el));
}

/** `ids` plus every other member of their groups, in list order, no duplicates. */
export function expandToGroups(elements: PdfElement[], ids: string[]): string[] {
  const idSet = new Set(ids);
  const groups = new Set(elements.filter((el) => idSet.has(el.id) && el.groupId).map((el) => el.groupId as string));
  return elements
    .filter((el) => idSet.has(el.id) || (!!el.groupId && groups.has(el.groupId)))
    .map((el) => el.id);
}

/** Set `groupName` on all members. A blank name keeps the old name. */
export function renameGroup(elements: PdfElement[], groupId: string, name: string): PdfElement[] {
  const trimmed = name.trim();
  if (!trimmed) return elements;
  if (!elements.some((el) => el.groupId === groupId && el.groupName !== trimmed)) return elements;
  return elements.map((el) => (el.groupId === groupId ? { ...el, groupName: trimmed } : el));
}

/**
 * Copies (paste, duplicate, duplicate page) never join the original group: copies that came
 * from one group get ONE new groupId together and " copy" appended to the name. A copy whose
 * group has only one member in the copied set loses both fields.
 */
export function regroupCopies(copies: PdfElement[]): PdfElement[] {
  const counts = new Map<string, number>();
  for (const el of copies) {
    if (el.groupId) counts.set(el.groupId, (counts.get(el.groupId) ?? 0) + 1);
  }
  const newIds = new Map<string, string>();
  for (const [oldId, n] of counts) {
    if (n >= 2) newIds.set(oldId, newGroupId());
  }
  return copies.map((el) => {
    if (!el.groupId) return el;
    const groupId = newIds.get(el.groupId);
    if (!groupId) return withoutGroup(el);
    return { ...el, groupId, groupName: `${el.groupName ?? 'Group'} copy` };
  });
}

/** What one press (or click) selects: the element, or its whole group unless that group is entered. */
export function pressUnit(elements: PdfElement[], pressedId: string, enteredGroupId: string | null): string[] {
  const el = elements.find((e) => e.id === pressedId);
  if (!el) return [];
  if (el.groupId && el.groupId !== enteredGroupId) return groupMemberIds(elements, el.groupId);
  return [pressedId];
}

export interface PressSelection {
  selection: string[];
  /** The entered group after this press: kept only when the press is inside it. */
  enteredGroupId: string | null;
}

/**
 * Canvas mouse-down on `pressedId`:
 * - a press outside the entered group leaves it;
 * - multi (Ctrl/Shift) toggles the whole unit in or out;
 * - plain: an element already selected with its whole unit keeps the selection (so the press
 *   can drag a multi-selection, as before); otherwise the unit becomes the selection.
 */
export function selectionOnPress(
  elements: PdfElement[],
  selected: string[],
  pressedId: string,
  multi: boolean,
  enteredGroupId: string | null,
): PressSelection {
  const el = elements.find((e) => e.id === pressedId);
  if (!el) return { selection: selected, enteredGroupId };
  const entered = el.groupId && el.groupId === enteredGroupId ? enteredGroupId : null;
  const unit = pressUnit(elements, pressedId, entered);
  const selectedSet = new Set(selected);
  const allIn = unit.every((id) => selectedSet.has(id));

  if (multi) {
    if (allIn) {
      const unitSet = new Set(unit);
      return { selection: selected.filter((id) => !unitSet.has(id)), enteredGroupId: entered };
    }
    return { selection: [...selected, ...unit.filter((id) => !selectedSet.has(id))], enteredGroupId: entered };
  }
  if (allIn) return { selection: selected, enteredGroupId: entered };
  return { selection: unit, enteredGroupId: entered };
}
