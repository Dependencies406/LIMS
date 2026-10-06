/**
 * Job item files (Phase 46D): the form's edits are kept, the files come from
 * the database, and files follow the item's id — never its position.
 */

import { describe, it, expect } from 'vitest';
import { withServerAttachments, withUniqueItemIds, hasItemId } from '../jobItemAttachments';

type File = { id: string; fileName: string };
type Item = { id?: string; name: string; model: string; attachments?: File[] };

const file = (id: string): File => ({ id, fileName: `${id}.pdf` });
const item = (id: string | undefined, over: Partial<Item> = {}): Item => ({
  ...(id === undefined ? {} : { id }),
  name: `Item ${id}`,
  model: 'M1',
  ...over,
});

const deepCopy = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

describe('withServerAttachments', () => {
  it('a local edit plus a newer server file: both kept', () => {
    const local = [item('a', { model: 'EDITED', attachments: [file('f1')] })];
    const server = [item('a', { model: 'M1', attachments: [file('f1'), file('f2')] })];

    expect(withServerAttachments(local, server)).toEqual([
      item('a', { model: 'EDITED', attachments: [file('f1'), file('f2')] }),
    ]);
  });

  it('reordered rows: files follow the id, not the position', () => {
    const local = [item('b'), item('a')];
    const server = [item('a', { attachments: [file('fa')] }), item('b', { attachments: [file('fb')] })];

    const result = withServerAttachments(local, server);
    expect(result.map((r) => r.id)).toEqual(['b', 'a']);
    expect(result[0].attachments).toEqual([file('fb')]);
    expect(result[1].attachments).toEqual([file('fa')]);
  });

  it('an unsaved row keeps its own attachments', () => {
    const local = [item('new', { attachments: [file('own')] }), item('plain')];
    const server = [item('a', { attachments: [file('fa')] })];

    const result = withServerAttachments(local, server);
    expect(result[0].attachments).toEqual([file('own')]);
    expect('attachments' in result[1]).toBe(false);
  });

  it('a server item missing locally (row removed in the browser) stays removed', () => {
    const local = [item('b')];
    const server = [item('a', { attachments: [file('fa')] }), item('b', { attachments: [file('fb')] })];

    expect(withServerAttachments(local, server)).toEqual([item('b', { attachments: [file('fb')] })]);
  });

  it('a file deleted on the server disappears from the local item', () => {
    const local = [item('a', { attachments: [file('gone'), file('kept')] })];
    const server = [item('a', { attachments: [file('kept')] })];
    expect(withServerAttachments(local, server)[0].attachments).toEqual([file('kept')]);
  });

  it('a server item without attachments leaves the key out (never undefined)', () => {
    const local = [item('a', { attachments: [file('stale')] })];
    const result = withServerAttachments(local, [item('a')]);
    expect('attachments' in result[0]).toBe(false);
    expect(Object.values(result[0])).not.toContain(undefined);
  });

  it('every other field stays local, including ones the server lacks', () => {
    const local = [{ ...item('a', { name: 'Local name' }), certificateNumber: 'C-1' }];
    const server = [{ ...item('a', { name: 'Server name', attachments: [file('f')] }), remark: 'server only' }];
    expect(withServerAttachments(local, server)).toEqual([
      { ...item('a', { name: 'Local name', attachments: [file('f')] }), certificateNumber: 'C-1' },
    ]);
  });

  it('a local item without an id keeps its own attachments', () => {
    const local = [item(undefined, { attachments: [file('own')] })];
    expect(withServerAttachments(local, [item('a', { attachments: [file('x')] })])[0].attachments).toEqual([
      file('own'),
    ]);
  });

  it('a duplicated server id: the first one counts', () => {
    const server = [item('a', { attachments: [file('first')] }), item('a', { attachments: [file('second')] })];
    expect(withServerAttachments([item('a')], server)[0].attachments).toEqual([file('first')]);
  });

  it('never mutates its inputs, and returns new item objects', () => {
    const local = [item('a', { attachments: [file('l')] }), item('b')];
    const server = [item('a', { attachments: [file('s')] })];
    const localBefore = deepCopy(local);
    const serverBefore = deepCopy(server);

    const result = withServerAttachments(local, server);

    expect(local).toEqual(localBefore);
    expect(server).toEqual(serverBefore);
    expect(result[0]).not.toBe(local[0]);
    expect(result[1]).not.toBe(local[1]);
  });
});

describe('withUniqueItemIds', () => {
  const counter = () => {
    let n = 0;
    return () => `new_${++n}`;
  };

  it('leaves items with unique ids exactly as they are', () => {
    const items = [item('a'), item('b')];
    const result = withUniqueItemIds(items, counter());
    expect(result[0]).toBe(items[0]);
    expect(result[1]).toBe(items[1]);
  });

  it('gives an item with no id, or a blank id, a new one', () => {
    const result = withUniqueItemIds([item(undefined), item('  '), item('a')], counter());
    expect(result.map((r) => r.id)).toEqual(['new_1', 'new_2', 'a']);
  });

  it('gives a later duplicate a new id and keeps its own files with it', () => {
    const items = [item('a', { attachments: [file('one')] }), item('a', { attachments: [file('two')] })];
    const result = withUniqueItemIds(items, counter());
    expect(result.map((r) => r.id)).toEqual(['a', 'new_1']);
    expect(result[1].attachments).toEqual([file('two')]);
    expect(items[1].id).toBe('a'); // input not mutated
  });

  it('never hands out an id already in the list', () => {
    const ids = ['new_1', 'new_2', 'new_3'];
    let i = 0;
    const result = withUniqueItemIds([item('new_1'), item(undefined)], () => ids[i++]);
    expect(result.map((r) => r.id)).toEqual(['new_1', 'new_2']);
  });

  it('with a duplicate re-identified, files then follow the right item', () => {
    // Two rows saved with the same id; the form re-identifies the second, the
    // user removes the first without saving: the remaining row keeps ITS files.
    const server = [item('a', { attachments: [file('one')] }), item('a', { attachments: [file('two')] })];
    const loaded = withUniqueItemIds(server, counter());
    const afterRemovingFirstRow = loaded.slice(1);
    expect(withServerAttachments(afterRemovingFirstRow, server)[0].attachments).toEqual([file('two')]);
  });
});

describe('hasItemId', () => {
  it('is a non-blank string', () => {
    expect(hasItemId({ id: 'x' })).toBe(true);
    expect(hasItemId({ id: ' ' })).toBe(false);
    expect(hasItemId({ id: 3 })).toBe(false);
    expect(hasItemId({})).toBe(false);
  });
});
