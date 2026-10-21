/** @vitest-environment jsdom */
/**
 * Phase 48E — the builder: group elements.
 * - canvas: a press on a member selects the whole group at mouse-down and the same press drags
 *   every member (one undo step); double-click enters the group (one member at a time); a click
 *   outside leaves it; Ctrl+click toggles the whole group; ungrouped elements as before;
 * - Ctrl+G / Ctrl+Shift+G (and the toolbar buttons), one undo step each, never while typing;
 * - Delete removes a selected group whole; copy+paste, duplicate and duplicate page form a NEW
 *   group (" copy"), the original unchanged;
 * - Layers: a folder row with its members under it, select / rename / filter / collapse.
 *
 * pdfTemplateService and AuthContext are mocked; the Properties panel is a stub.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';

const mocks = vi.hoisted(() => ({
  getTemplate: vi.fn(),
  createTemplate: vi.fn(),
  updateTemplate: vi.fn(),
}));

vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'u1', role: 'admin' } }),
}));

vi.mock('../../services/pdfTemplateService', () => ({
  pdfTemplateService: {
    getTemplate: (...args: unknown[]) => mocks.getTemplate(...args),
    createTemplate: (...args: unknown[]) => mocks.createTemplate(...args),
    updateTemplate: (...args: unknown[]) => mocks.updateTemplate(...args),
  },
}));

vi.mock('../../modules/pdf-template-builder/components/ElementPropertiesPanel', () => ({
  ElementPropertiesPanel: () => <div />,
}));

vi.mock('../PdfComponentScannerModal', () => ({
  PdfComponentScannerModal: () => null,
}));

import { PdfTemplateBuilderModal } from '../PdfTemplateBuilderModal';

const g1 = { groupId: 'g1', groupName: 'Group 1' };

/** a, b, c are "Group 1"; d and e are not grouped. List order a, d, b, c, e. */
function groupedTemplate(): PdfTemplate {
  const elements = [
    { id: 'a', type: 'rectangle', x: 100, y: 100, width: 50, height: 50, ...g1 },
    { id: 'd', type: 'rectangle', x: 100, y: 400, width: 50, height: 50 },
    { id: 'b', type: 'rectangle', x: 200, y: 100, width: 50, height: 50, ...g1 },
    { id: 'c', type: 'text', x: 300, y: 100, width: 100, height: 20, staticText: 'Gamma', ...g1 },
    { id: 'e', type: 'rectangle', x: 300, y: 400, width: 50, height: 50 },
  ] as PdfTemplate['elements'];
  return {
    id: 'tpl1', name: 'Saved layout', description: '', scope: 'global', pageSize: 'A4', orientation: 'portrait',
    elements,
    pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }],
  };
}

/** Three ungrouped elements x, y, z. */
function plainTemplate(): PdfTemplate {
  const elements = [
    { id: 'x', type: 'rectangle', x: 100, y: 100, width: 50, height: 50 },
    { id: 'y', type: 'rectangle', x: 200, y: 100, width: 50, height: 50 },
    { id: 'z', type: 'rectangle', x: 300, y: 100, width: 50, height: 50 },
  ] as PdfTemplate['elements'];
  return { ...groupedTemplate(), elements, pages: [{ id: 'p1', pageNumber: 1, pageSize: 'A4', orientation: 'portrait', elements }] };
}

const undoButton = () => screen.getByTitle('Undo (Ctrl+Z)') as HTMLButtonElement;
const saveButton = () => screen.getByText('Save').closest('button') as HTMLButtonElement;
const row = (container: HTMLElement, id: string) => container.querySelector(`[data-element-id="${id}"]`) as HTMLElement | null;
const rowName = (container: HTMLElement, id: string) => {
  const buttons = row(container, id)!.querySelectorAll('button');
  return buttons[buttons.length - 1] as HTMLButtonElement;
};
const folders = (container: HTMLElement) => [...container.querySelectorAll('[data-group-id]')].filter((n) => n.tagName === 'DIV' && !(n as HTMLElement).dataset.testid) as HTMLElement[];
const folderName = (name: string) => screen.getByText(name, { selector: 'span' }).closest('button') as HTMLButtonElement;
const tabButton = (name: string) =>
  screen.getAllByRole('button').find((b) => b.textContent === name && b.className.includes('capitalize')) ?? null;

/** The canvas box of the element drawn at (x, y). */
function box(container: HTMLElement, x: number, y: number): HTMLElement {
  const found = [...container.querySelectorAll<HTMLElement>('.canvas-content > div.cursor-move')]
    .find((d) => d.style.left === `${x}px` && d.style.top === `${y}px`);
  if (!found) throw new Error(`no canvas box at ${x},${y}`);
  return found;
}
const pos = (el: HTMLElement) => [el.style.left, el.style.top];

/** Ids whose Layers row is highlighted as selected, sorted. */
const selected = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>('[data-element-id]')]
    .filter((r) => r.style.backgroundColor === 'rgb(27, 79, 138)')
    .map((r) => r.dataset.elementId)
    .sort();

/** A real click: press, release, click. */
function click(el: HTMLElement, opts: Record<string, unknown> = {}) {
  fireEvent.mouseDown(el, { clientX: 0, clientY: 0, ...opts });
  fireEvent.mouseUp(el, opts);
  fireEvent.click(el, opts);
}
function doubleClick(el: HTMLElement) {
  click(el);
  click(el);
  fireEvent.doubleClick(el);
}
function drag(el: HTMLElement, dx: number, dy: number) {
  fireEvent.mouseDown(el, { clientX: 110, clientY: 110 });
  fireEvent.mouseMove(window, { clientX: 110 + dx / 2, clientY: 110 + dy / 2 });
  fireEvent.mouseMove(window, { clientX: 110 + dx, clientY: 110 + dy });
  fireEvent.mouseUp(window);
}

async function open(t: PdfTemplate = groupedTemplate()) {
  mocks.getTemplate.mockResolvedValue(t);
  const utils = render(<PdfTemplateBuilderModal isOpen onClose={vi.fn()} templateId="tpl1" />);
  await screen.findByDisplayValue('Saved layout');
  await act(async () => {});
  return utils;
}

async function savedPages(): Promise<NonNullable<PdfTemplate['pages']>> {
  mocks.updateTemplate.mockReset();
  mocks.updateTemplate.mockResolvedValue(undefined);
  fireEvent.click(saveButton());
  await waitFor(() => expect(mocks.updateTemplate).toHaveBeenCalledTimes(1));
  return (mocks.updateTemplate.mock.calls[0][1] as PdfTemplate).pages!;
}
const savedElements = async () => (await savedPages())[0].elements as any[];

beforeEach(() => {
  mocks.getTemplate.mockReset();
  mocks.createTemplate.mockReset();
  mocks.updateTemplate.mockReset();
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  // jsdom has no scrollIntoView; the builder's select effect calls it one frame later
  (Element.prototype as any).scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('Phase 48E — selecting a group on the canvas', () => {
  it('mouse-down on a member, then drag → every member moves by the same amount, as one undo step', async () => {
    const { container } = await open();
    const [a, b, c, d] = [box(container, 100, 100), box(container, 200, 100), box(container, 300, 100), box(container, 100, 400)];
    drag(b, 30, 40);
    expect(pos(a)).toEqual(['130px', '140px']);
    expect(pos(b)).toEqual(['230px', '140px']);
    expect(pos(c)).toEqual(['330px', '140px']);
    expect(pos(d)).toEqual(['100px', '400px']);
    expect(selected(container)).toEqual(['a', 'b', 'c']);

    fireEvent.click(undoButton());
    expect(pos(a)).toEqual(['100px', '100px']);
    expect(pos(b)).toEqual(['200px', '100px']);
    expect(pos(c)).toEqual(['300px', '100px']);
    expect(undoButton().disabled).toBe(true);
  });

  it('a plain click on a member selects all members, and the group gets an outline', async () => {
    const { container } = await open();
    click(box(container, 300, 100));
    expect(selected(container)).toEqual(['a', 'b', 'c']);
    const outline = container.querySelector('[data-testid="group-outline"]') as HTMLElement;
    expect(outline).toBeTruthy();
    expect(outline.style.border).toContain('solid');
    // The outline is the members' bounding box (+4 each side): 100..400 × 100..150
    expect([outline.style.left, outline.style.top, outline.style.width, outline.style.height]).toEqual(['96px', '96px', '308px', '58px']);
    expect(undoButton().disabled).toBe(true);
  });

  it('double-click enters the group: one member at a time; a click outside leaves it', async () => {
    const { container } = await open();
    doubleClick(box(container, 100, 100));
    expect(selected(container)).toEqual(['a']);
    expect((container.querySelector('[data-testid="group-outline"]') as HTMLElement).style.border).toContain('dashed');

    click(box(container, 200, 100));
    expect(selected(container)).toEqual(['b']);

    click(box(container, 100, 400)); // d, outside the group
    expect(selected(container)).toEqual(['d']);
    expect(container.querySelector('[data-testid="group-outline"]')).toBeNull();

    click(box(container, 200, 100));
    expect(selected(container)).toEqual(['a', 'b', 'c']);
  });

  it('clicking empty canvas clears the selection and leaves the group', async () => {
    const { container } = await open();
    doubleClick(box(container, 100, 100));
    fireEvent.click(container.querySelector('.canvas-content > .canvas-background') as HTMLElement);
    expect(selected(container)).toEqual([]);
    click(box(container, 100, 100));
    expect(selected(container)).toEqual(['a', 'b', 'c']);
  });

  it('inside the entered group a drag moves only that member', async () => {
    const { container } = await open();
    doubleClick(box(container, 100, 100));
    const [a, b] = [box(container, 100, 100), box(container, 200, 100)];
    drag(b, 10, 0);
    expect(pos(b)).toEqual(['210px', '100px']);
    expect(pos(a)).toEqual(['100px', '100px']);
  });

  it('Ctrl+click toggles the whole group in, then out', async () => {
    const { container } = await open();
    click(box(container, 100, 400)); // d
    click(box(container, 200, 100), { ctrlKey: true });
    expect(selected(container)).toEqual(['a', 'b', 'c', 'd']);
    click(box(container, 300, 100), { ctrlKey: true });
    expect(selected(container)).toEqual(['d']);
  });

  it('an ungrouped element: click selects it; press+drag of another selects and moves it alone', async () => {
    const { container } = await open();
    click(box(container, 100, 400));
    expect(selected(container)).toEqual(['d']);
    const [d, e, a] = [box(container, 100, 400), box(container, 300, 400), box(container, 100, 100)];
    fireEvent.mouseDown(e, { clientX: 110, clientY: 110 });
    expect(selected(container)).toEqual(['e']); // selected at mouse-down
    fireEvent.mouseMove(window, { clientX: 130, clientY: 120 });
    fireEvent.mouseUp(window);
    expect(pos(e)).toEqual(['320px', '410px']);
    expect(pos(d)).toEqual(['100px', '400px']);
    expect(pos(a)).toEqual(['100px', '100px']);
    fireEvent.click(undoButton());
    expect(pos(e)).toEqual(['300px', '400px']);
    expect(undoButton().disabled).toBe(true);
  });
});

describe('Phase 48E — group and ungroup', () => {
  it('Ctrl+G with 3 selected → grouped as "Group 1"; one undo restores the ungrouped state', async () => {
    const { container } = await open(plainTemplate());
    fireEvent.keyDown(window, { key: 'a', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'g', ctrlKey: true });
    expect(folders(container)).toHaveLength(1);
    expect(screen.getByText('Group 1')).toBeTruthy();
    for (const id of ['x', 'y', 'z']) expect(folders(container)[0].contains(row(container, id))).toBe(true);

    fireEvent.click(undoButton());
    expect(folders(container)).toHaveLength(0);
    expect(undoButton().disabled).toBe(true);
    const elements = await savedElements();
    expect(elements).toEqual(plainTemplate().pages![0].elements);
  });

  it('the saved members carry the same groupId and groupName, nothing else changed', async () => {
    await open(plainTemplate());
    fireEvent.keyDown(window, { key: 'a', ctrlKey: true });
    fireEvent.click(screen.getByTitle('Group (Ctrl+G)'));
    const elements = await savedElements();
    const groupId = elements[0].groupId;
    expect(groupId).toBeTruthy();
    plainTemplate().pages![0].elements.forEach((orig, i) => {
      expect(elements[i]).toEqual({ ...orig, groupId, groupName: 'Group 1' });
    });
  });

  it('the Group button needs 2+ elements; Ungroup needs a grouped one', async () => {
    const { container } = await open();
    const groupBtn = () => screen.getByTitle('Group (Ctrl+G)') as HTMLButtonElement;
    const ungroupBtn = () => screen.getByTitle('Ungroup (Ctrl+Shift+G)') as HTMLButtonElement;
    expect(groupBtn().disabled).toBe(true);
    expect(ungroupBtn().disabled).toBe(true);
    click(box(container, 100, 400)); // d alone
    expect(groupBtn().disabled).toBe(true);
    click(box(container, 100, 100)); // the whole Group 1: already one group
    expect(groupBtn().disabled).toBe(true);
    expect(ungroupBtn().disabled).toBe(false);
    click(box(container, 100, 400), { ctrlKey: true }); // + d
    expect(groupBtn().disabled).toBe(false);
  });

  it('Ctrl+Shift+G ungroups: both fields gone from every member', async () => {
    const { container } = await open();
    click(box(container, 100, 100));
    fireEvent.keyDown(window, { key: 'G', ctrlKey: true, shiftKey: true });
    expect(folders(container)).toHaveLength(0);
    const elements = await savedElements();
    for (const el of elements) {
      expect(el).not.toHaveProperty('groupId');
      expect(el).not.toHaveProperty('groupName');
    }
  });

  it('Ctrl+G while typing in an input does nothing', async () => {
    const { container } = await open(plainTemplate());
    fireEvent.keyDown(window, { key: 'a', ctrlKey: true });
    const search = screen.getByLabelText('Search layers');
    search.focus();
    fireEvent.keyDown(search, { key: 'g', ctrlKey: true });
    expect(folders(container)).toHaveLength(0);
    expect(undoButton().disabled).toBe(true);
  });
});

describe('Phase 48E — delete and copies', () => {
  it('Delete with a group selected removes all its members', async () => {
    const { container } = await open();
    click(box(container, 200, 100));
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(screen.getByText('Layers (2)')).toBeTruthy();
    expect(row(container, 'd')).toBeTruthy();
    expect(row(container, 'e')).toBeTruthy();
    fireEvent.click(undoButton());
    expect(screen.getByText('Layers (5)')).toBeTruthy();
  });

  it('deleting one member (entered group) keeps a 2-member group; down to 1 dissolves it', async () => {
    const { container } = await open();
    doubleClick(box(container, 100, 100));
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(folders(container)).toHaveLength(1);
    fireEvent.click(rowName(container, 'b'));
    fireEvent.keyDown(window, { key: 'Delete' });
    expect(folders(container)).toHaveLength(0);
    const elements = await savedElements();
    expect(elements.find((e) => e.id === 'c')).not.toHaveProperty('groupId');
  });

  it('copy + paste of a group → a NEW group "Group 1 copy"; the original is unchanged', async () => {
    const { container } = await open();
    click(box(container, 100, 100));
    fireEvent.keyDown(window, { key: 'c', ctrlKey: true });
    fireEvent.keyDown(window, { key: 'v', ctrlKey: true });
    expect(screen.getByText('Layers (8)')).toBeTruthy();
    expect(screen.getByText('Group 1 copy')).toBeTruthy();

    // Moving the copy does not move the original (the pasted copies are selected)
    drag(box(container, 210, 110), 50, 0);
    expect(pos(box(container, 100, 100))).toEqual(['100px', '100px']);

    const elements = await savedElements();
    expect(elements.slice(0, 5)).toEqual(groupedTemplate().pages![0].elements);
    const copies = elements.slice(5);
    expect(new Set(copies.map((e) => e.groupId)).size).toBe(1);
    expect(copies[0].groupId).not.toBe('g1');
    expect(copies.every((e) => e.groupName === 'Group 1 copy')).toBe(true);
    expect(copies.map((e) => e.x)).toEqual([160, 260, 360]);
  });

  it('duplicate of a group → a NEW group "Group 1 copy"; the original is unchanged', async () => {
    const { container } = await open();
    click(box(container, 100, 100));
    fireEvent.click(screen.getByTitle('Duplicate (Ctrl+D)'));
    expect(folders(container)).toHaveLength(2);
    const elements = await savedElements();
    expect(elements.slice(0, 5)).toEqual(groupedTemplate().pages![0].elements);
    const copies = elements.slice(5);
    expect(copies).toHaveLength(3);
    expect(new Set(copies.map((e) => e.groupId)).size).toBe(1);
    expect(copies[0].groupId).not.toBe('g1');
    expect(copies.every((e) => e.groupName === 'Group 1 copy')).toBe(true);
  });

  it('a copied single member of a group is not grouped', async () => {
    const { container } = await open();
    fireEvent.click(rowName(container, 'b')); // Layers selects one member only
    fireEvent.keyDown(window, { key: 'd', ctrlKey: true });
    const elements = await savedElements();
    expect(elements).toHaveLength(6);
    expect(elements[5]).not.toHaveProperty('groupId');
    expect(elements[5]).not.toHaveProperty('groupName');
  });

  it('duplicate page → its group has a new id; the original page is unchanged', async () => {
    await open();
    fireEvent.click(tabButton('Pages')!);
    fireEvent.click(screen.getByText('Duplicate'));
    const pages = await savedPages();
    expect(pages).toHaveLength(2);
    expect(pages[0].elements).toEqual(groupedTemplate().pages![0].elements);
    const members = (pages[1].elements as any[]).filter((e) => e.groupId);
    expect(members).toHaveLength(3);
    expect(new Set(members.map((e) => e.groupId)).size).toBe(1);
    expect(members[0].groupId).not.toBe('g1');
    expect(members[0].groupName).toBe('Group 1 copy');
  });
});

describe('Phase 48E — groups in Layers', () => {
  it('a folder row where the top-most member is, with the members indented under it', async () => {
    const { container } = await open();
    const list = container.querySelector('[data-group-id="g1"]')!.parentElement!;
    const top = [...list.children].map((n) => (n as HTMLElement).dataset.groupId ?? (n as HTMLElement).dataset.elementId);
    expect(top).toEqual(['e', 'g1', 'd']);
    const folder = folders(container)[0];
    expect(folder.textContent).toContain('📁');
    expect(folder.textContent).toContain('Group 1');
    for (const id of ['a', 'b', 'c']) {
      expect(folder.contains(row(container, id))).toBe(true);
      expect(row(container, id)!.style.marginLeft).toBe('14px');
    }
    expect(row(container, 'd')!.style.marginLeft).toBe('');
    // Members top-most first; the index numbers stay those of the full list (counted from the top)
    expect([...folder.querySelectorAll<HTMLElement>('[data-element-id]')].map((r) => r.dataset.elementId)).toEqual(['c', 'b', 'a']);
    expect(row(container, 'b')!.textContent).toContain('3');
    expect(screen.getByText('Layers (5)')).toBeTruthy();
  });

  it('clicking the folder selects all; clicking a member row selects that one only', async () => {
    const { container } = await open();
    fireEvent.click(folderName('Group 1'));
    expect(selected(container)).toEqual(['a', 'b', 'c']);
    fireEvent.click(rowName(container, 'b'));
    expect(selected(container)).toEqual(['b']);
  });

  it('rename the folder → every member has the new groupName; one undo restores', async () => {
    const renameTo = (value: string) => {
      fireEvent.doubleClick(folderName('Group 1'));
      const input = screen.getByLabelText('Group name') as HTMLInputElement;
      expect(document.activeElement).toBe(input);
      fireEvent.change(input, { target: { value } });
      fireEvent.keyDown(input, { key: 'Enter' });
    };
    await open();
    renameTo('Header block');
    expect(screen.getByText('Header block')).toBeTruthy();
    fireEvent.click(undoButton());
    expect(screen.getByText('Group 1')).toBeTruthy();
    expect(undoButton().disabled).toBe(true);

    renameTo('Header block');
    const elements = await savedElements();
    expect(elements.filter((e) => e.groupId === 'g1').map((e) => e.groupName)).toEqual(['Header block', 'Header block', 'Header block']);
    expect(elements.filter((e) => !e.groupId).every((e) => !('groupName' in e))).toBe(true);
  });

  it('a blank folder name keeps the old name; Escape cancels', async () => {
    await open();
    fireEvent.doubleClick(folderName('Group 1'));
    fireEvent.change(screen.getByLabelText('Group name'), { target: { value: '   ' } });
    fireEvent.keyDown(screen.getByLabelText('Group name'), { key: 'Enter' });
    expect(screen.getByText('Group 1')).toBeTruthy();
    fireEvent.doubleClick(folderName('Group 1'));
    fireEvent.change(screen.getByLabelText('Group name'), { target: { value: 'Not kept' } });
    fireEvent.keyDown(screen.getByLabelText('Group name'), { key: 'Escape' });
    expect(screen.getByText('Group 1')).toBeTruthy();
    expect(undoButton().disabled).toBe(true);
  });

  it('the filter matches a group name: the group shows with all its members', async () => {
    const { container } = await open();
    fireEvent.change(screen.getByLabelText('Search layers'), { target: { value: 'group 1' } });
    expect(folders(container)).toHaveLength(1);
    for (const id of ['a', 'b', 'c']) expect(row(container, id)).toBeTruthy();
    expect(row(container, 'd')).toBeNull();
    expect(row(container, 'e')).toBeNull();
    expect(screen.getByText('Layers (5)')).toBeTruthy();

    // A member name match shows the folder with that member
    fireEvent.change(screen.getByLabelText('Search layers'), { target: { value: 'gamma' } });
    expect(folders(container)).toHaveLength(1);
    expect(row(container, 'c')).toBeTruthy();
    expect(row(container, 'a')).toBeNull();
  });

  it('collapse hides the members; expand shows them again', async () => {
    const { container } = await open();
    fireEvent.click(screen.getByLabelText('Collapse group'));
    expect(folders(container)).toHaveLength(1);
    for (const id of ['a', 'b', 'c']) expect(row(container, id)).toBeNull();
    expect(row(container, 'd')).toBeTruthy();
    expect(screen.getByText('Layers (5)')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('Expand group'));
    for (const id of ['a', 'b', 'c']) expect(row(container, id)).toBeTruthy();
  });

  it('the folder row has no reorder arrows; member rows keep theirs', async () => {
    const { container } = await open();
    // The folder's own row is its first child; the member rows follow
    expect(folders(container)[0].firstElementChild!.querySelector('[title="Bring forward"]')).toBeNull();
    expect(screen.getAllByTitle('Bring forward')).toHaveLength(5);
    // Bringing member b forward swaps it with c, the next element in the stacking order
    fireEvent.click(row(container, 'b')!.querySelector('[title="Bring forward"]') as HTMLElement);
    const elements = await savedElements();
    expect(elements.map((e) => e.id)).toEqual(['a', 'd', 'c', 'b', 'e']);
  });
});
