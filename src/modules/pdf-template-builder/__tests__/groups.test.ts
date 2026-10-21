/**
 * Phase 48E — groups.ts: the editor-only group fields and their pure functions.
 */
import { describe, it, expect } from 'vitest';
import {
  groupElements,
  ungroupElements,
  expandToGroups,
  renameGroup,
  regroupCopies,
  dissolveSmallGroups,
  canGroup,
  canUngroup,
  selectionOnPress,
} from '../groups';
import type { PdfElement } from '../types';

const el = (id: string, extra: Partial<PdfElement> = {}) =>
  ({ id, type: 'rectangle', x: 0, y: 0, width: 10, height: 10, ...extra }) as PdfElement;

const plain = () => [el('a'), el('b'), el('c'), el('d'), el('e')];

/** Deep copy for "the input was not mutated" checks. */
const snapshot = (list: PdfElement[]) => JSON.parse(JSON.stringify(list));

describe('groupElements', () => {
  it('2+ elements get the same new id and "Group 1"', () => {
    const out = groupElements(plain(), ['a', 'c']);
    const [a, , c] = out;
    expect(a.groupId).toBeTruthy();
    expect(c.groupId).toBe(a.groupId);
    expect(a.groupName).toBe('Group 1');
    expect(c.groupName).toBe('Group 1');
    expect(out[1]).not.toHaveProperty('groupId');
    expect(out[3]).not.toHaveProperty('groupName');
  });

  it('the next group on the page is "Group 2", with a different id', () => {
    const once = groupElements(plain(), ['a', 'b']);
    const twice = groupElements(once, ['c', 'd']);
    expect(twice[2].groupName).toBe('Group 2');
    expect(twice[2].groupId).not.toBe(twice[0].groupId);
    expect(twice[0].groupName).toBe('Group 1');
  });

  it('N is the lowest free number: a renamed group frees its number', () => {
    let list = groupElements(plain(), ['a', 'b']);
    list = groupElements(list, ['c', 'd']); // Group 2
    list = renameGroup(list, list[0].groupId!, 'Header');
    list = groupElements(list.concat(el('f')), ['e', 'f']);
    expect(list.find((x) => x.id === 'e')!.groupName).toBe('Group 1');
  });

  it('fewer than 2 elements → no change (the same array)', () => {
    const list = plain();
    expect(groupElements(list, ['a'])).toBe(list);
    expect(groupElements(list, [])).toBe(list);
    expect(groupElements(list, ['a', 'missing'])).toBe(list);
  });

  it('elements that are already exactly one group → no change', () => {
    const list = groupElements(plain(), ['a', 'b']);
    expect(groupElements(list, ['a', 'b'])).toBe(list);
    expect(canGroup(list, ['a', 'b'])).toBe(false);
    expect(canGroup(list, ['a', 'b', 'c'])).toBe(true);
  });

  it('regrouping moves elements out of an old group; a one-member leftover is dissolved', () => {
    const list = groupElements(plain(), ['a', 'b']); // Group 1 = a, b
    const out = groupElements(list, ['b', 'c']);
    const [a, b, c] = out;
    expect(b.groupId).toBe(c.groupId);
    expect(b.groupId).not.toBe(list[0].groupId);
    // a was left alone in Group 1 → both fields removed (keys gone, not undefined)
    expect(a).not.toHaveProperty('groupId');
    expect(a).not.toHaveProperty('groupName');
    // Group 1's number is free again
    expect(b.groupName).toBe('Group 1');
  });

  it('an old group that keeps 2+ members stays as it was', () => {
    const list = groupElements(plain(), ['a', 'b', 'c']); // Group 1
    const out = groupElements(list, ['c', 'd']);
    expect(out[0].groupId).toBe(list[0].groupId);
    expect(out[1].groupId).toBe(list[0].groupId);
    expect(out[0].groupName).toBe('Group 1');
    expect(out[2].groupName).toBe('Group 2');
    expect(out[3].groupId).toBe(out[2].groupId);
  });

  it('keeps every other field, including layerName, and the list order', () => {
    const list = [el('a', { layerName: 'Logo', x: 5 }), el('b', { staticText: 'Hi' })];
    const out = groupElements(list, ['b', 'a']);
    expect(out.map((x) => x.id)).toEqual(['a', 'b']);
    expect(out[0]).toEqual({ ...list[0], groupId: out[0].groupId, groupName: 'Group 1' });
    expect(out[1]).toEqual({ ...list[1], groupId: out[0].groupId, groupName: 'Group 1' });
  });
});

describe('ungroupElements', () => {
  it('clears both fields on ALL members of every touched group', () => {
    let list = groupElements(plain(), ['a', 'b', 'c']);
    list = groupElements(list, ['d', 'e']);
    const out = ungroupElements(list, ['b']);
    for (const id of ['a', 'b', 'c']) {
      const x = out.find((e) => e.id === id)!;
      expect(x).not.toHaveProperty('groupId');
      expect(x).not.toHaveProperty('groupName');
    }
    expect(out[3].groupName).toBe('Group 2');
    expect(out[4].groupId).toBe(list[4].groupId);
  });

  it('nothing grouped in ids → no change (the same array)', () => {
    const list = groupElements(plain(), ['a', 'b']);
    expect(ungroupElements(list, ['c'])).toBe(list);
    expect(canUngroup(list, ['c'])).toBe(false);
    expect(canUngroup(list, ['c', 'a'])).toBe(true);
  });
});

describe('expandToGroups', () => {
  it('ids plus every other member of their groups, in list order, no duplicates', () => {
    let list = groupElements(plain(), ['b', 'd']);
    list = groupElements(list, ['c', 'e']);
    expect(expandToGroups(list, ['d'])).toEqual(['b', 'd']);
    expect(expandToGroups(list, ['e', 'a', 'b', 'd'])).toEqual(['a', 'b', 'c', 'd', 'e']);
    expect(expandToGroups(list, ['a'])).toEqual(['a']);
    expect(expandToGroups(list, ['missing'])).toEqual([]);
  });
});

describe('renameGroup', () => {
  it('sets groupName on all members only', () => {
    const list = groupElements(plain(), ['a', 'b']);
    const out = renameGroup(list, list[0].groupId!, '  Header block ');
    expect(out[0].groupName).toBe('Header block');
    expect(out[1].groupName).toBe('Header block');
    expect(out[2]).not.toHaveProperty('groupName');
  });

  it('a blank name keeps the old name (the same array)', () => {
    const list = groupElements(plain(), ['a', 'b']);
    expect(renameGroup(list, list[0].groupId!, '   ')).toBe(list);
    expect(renameGroup(list, list[0].groupId!, '')).toBe(list);
  });

  it('the same name again → no change', () => {
    const list = groupElements(plain(), ['a', 'b']);
    expect(renameGroup(list, list[0].groupId!, 'Group 1')).toBe(list);
  });
});

describe('regroupCopies', () => {
  it('a new id for each copied group, " copy" appended, a lone copy cleared', () => {
    let list = groupElements(plain(), ['a', 'b']); // Group 1
    list = groupElements(list, ['c', 'd']); // Group 2
    // copies of a, b (whole Group 1), c (one member of Group 2) and e (no group)
    const copies = [list[0], list[1], list[2], list[4]].map((x) => ({ ...x, id: `${x.id}2` }));
    const out = regroupCopies(copies);

    expect(out[0].groupId).toBe(out[1].groupId);
    expect(out[0].groupId).not.toBe(list[0].groupId);
    expect(out[0].groupName).toBe('Group 1 copy');
    expect(out[1].groupName).toBe('Group 1 copy');
    expect(out[2]).not.toHaveProperty('groupId');
    expect(out[2]).not.toHaveProperty('groupName');
    expect(out[3]).toEqual(copies[3]);
  });

  it('two copied groups get two different new ids', () => {
    let list = groupElements(plain(), ['a', 'b']);
    list = groupElements(list, ['c', 'd']);
    const out = regroupCopies(list.slice(0, 4));
    const ids = new Set(out.map((x) => x.groupId));
    expect(ids.size).toBe(2);
    expect(ids.has(list[0].groupId)).toBe(false);
    expect(ids.has(list[2].groupId)).toBe(false);
    expect(out[2].groupName).toBe('Group 2 copy');
  });
});

describe('dissolveSmallGroups', () => {
  it('a group with one member left loses both fields; larger groups stay', () => {
    const list = groupElements(plain(), ['a', 'b', 'c']);
    const afterDelete = list.filter((x) => x.id !== 'b' && x.id !== 'c');
    const out = dissolveSmallGroups(afterDelete);
    expect(out[0]).not.toHaveProperty('groupId');
    expect(dissolveSmallGroups(list)).toBe(list);
  });
});

describe('selectionOnPress', () => {
  const grouped = () => groupElements(plain(), ['a', 'b', 'c']); // Group 1 = a, b, c

  it('a plain press on a member selects the whole group', () => {
    expect(selectionOnPress(grouped(), [], 'b', false, null)).toEqual({ selection: ['a', 'b', 'c'], enteredGroupId: null });
  });

  it('a plain press on an ungrouped element selects it alone', () => {
    expect(selectionOnPress(grouped(), ['a', 'b', 'c'], 'd', false, null).selection).toEqual(['d']);
  });

  it('a plain press inside a multi-selection keeps it (so it can drag)', () => {
    expect(selectionOnPress(grouped(), ['d', 'e'], 'e', false, null).selection).toEqual(['d', 'e']);
  });

  it('inside the entered group a press selects one member; outside it leaves the group', () => {
    const list = grouped();
    const g = list[0].groupId!;
    expect(selectionOnPress(list, ['a'], 'b', false, g)).toEqual({ selection: ['b'], enteredGroupId: g });
    expect(selectionOnPress(list, ['a'], 'd', false, g)).toEqual({ selection: ['d'], enteredGroupId: null });
  });

  it('a press on a member that is selected alone (e.g. from Layers) selects the whole group', () => {
    expect(selectionOnPress(grouped(), ['b'], 'b', false, null).selection).toEqual(['a', 'b', 'c']);
  });

  it('Ctrl/Shift toggles the whole group in, then out', () => {
    const list = grouped();
    const added = selectionOnPress(list, ['d'], 'c', true, null).selection;
    expect(added).toEqual(['d', 'a', 'b', 'c']);
    expect(selectionOnPress(list, added, 'a', true, null).selection).toEqual(['d']);
  });
});

describe('inputs are never mutated', () => {
  it('no function changes the list or its elements', () => {
    let base = groupElements(plain(), ['a', 'b']);
    base = groupElements(base, ['c', 'd']);
    const before = snapshot(base);
    groupElements(base, ['b', 'c']);
    ungroupElements(base, ['a']);
    expandToGroups(base, ['a']);
    renameGroup(base, base[0].groupId!, 'New');
    regroupCopies(base);
    dissolveSmallGroups(base.slice(0, 3));
    selectionOnPress(base, ['a'], 'c', true, null);
    expect(base).toEqual(before);
  });
});
