/**
 * Phase 50G2 — a certificate remembers its layout (certificateLayoutService, and
 * pdfTemplateService.getTemplateAtVersion).
 * - the first final print of an Approved/Superseded record locks template + version, with one 'locked' event;
 * - a later call writes nothing and returns the existing lock; non-final records are refused;
 * - a locked version resolves to its OWN content, never the live template's later content;
 * - an Admin change updates the lock and adds one 'changed' event; events are never changed.
 *
 * `firebase/firestore` is the in-memory fake, with the same two additions as
 * phase50g1PdfTemplateVersions.test.ts (Timestamp class, setDoc merge).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

vi.mock('firebase/firestore', async () => {
  const { createFakeFirestore } = await import('./fakeFirestore');
  const fake = createFakeFirestore();
  class Timestamp {
    constructor(private readonly date: Date) {}
    toDate() { return this.date; }
    static now() { return new Timestamp(new Date()); }
    static fromDate(d: Date) { return new Timestamp(d); }
  }
  const setDoc = async (ref: { path: string }, data: Record<string, unknown>, options?: { merge?: boolean }) => {
    const existing = options?.merge ? fake.store.get(ref.path)?.data ?? {} : {};
    return fake.setDoc(ref as never, { ...existing, ...data });
  };
  return { ...fake, Timestamp, setDoc };
});

vi.mock('../firebase', () => ({ db: {} }));

import * as firestoreMock from 'firebase/firestore';
import { pdfTemplateService } from '../pdfTemplateService';
import { certificateLayoutService } from '../certificateLayoutService';
import type { PdfTemplate } from '../../modules/pdf-template-builder/types';
import type { CalibrationRecord, RecordStatus } from '../../types';

const store = (firestoreMock as unknown as { store: Map<string, { data: Record<string, any>; version: number }> }).store;

const SOMCHAI = { uid: 'u1', name: 'Somchai' };
const ADMIN = { uid: 'a1', name: 'Admin Anan' };

const recordOf = (status: RecordStatus, id = 'rec-1') => ({ id, status }) as CalibrationRecord;

const elementsOf = (content: string) => [{ id: 'e1', type: 'text', x: 10, y: 20, width: 50, height: 8, content }];

function newTemplate(name: string, content: string): Omit<PdfTemplate, 'id'> {
  return {
    name,
    description: '',
    scope: 'calibrationRecords',
    pageSize: 'A4',
    orientation: 'portrait',
    elements: elementsOf(content) as never,
    metadata: { author: 'author-1' },
  };
}

/** A template saved once since version history: currentVersion 2. */
async function templateAtVersion2(name = 'Force certificate'): Promise<PdfTemplate> {
  const id = await pdfTemplateService.createTemplate(newTemplate(name, 'v1 text'));
  await pdfTemplateService.updateTemplate(id, { elements: elementsOf('v2 text') as never }, SOMCHAI);
  return (await pdfTemplateService.getTemplate(id))!;
}

const paths = (prefix: string) => [...store.keys()].filter((p) => p.startsWith(prefix)).sort();
const data = (path: string) => store.get(path)?.data;
const snapshotOf = (prefix: string) =>
  structuredClone(paths(prefix).map((p) => [p, store.get(p)!.data, store.get(p)!.version]));
const textOf = (template: PdfTemplate | null) => (template?.elements[0] as unknown as { content: string })?.content;

let clock = Date.parse('2026-10-16T09:00:00.000Z');
const tick = () => {
  clock += 60_000;
  vi.setSystemTime(clock);
};

beforeEach(() => {
  store.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  tick();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Phase 50G2 — lock at first final print', () => {
  it('1. an approved record: one lock (template, version, who, when) and exactly one locked event', async () => {
    const template = await templateAtVersion2();
    const lock = await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), template, SOMCHAI);

    expect(lock).toEqual({
      recordId: 'rec-1',
      templateId: template.id,
      templateName: 'Force certificate',
      version: 2,
      setAt: new Date(clock).toISOString(),
      setByUid: 'u1',
      setByName: 'Somchai',
    });
    expect(data('certificateLayouts/rec-1')).toEqual(lock);

    const events = paths('certificateLayoutEvents/');
    expect(events).toEqual([`certificateLayoutEvents/rec-1_${clock}_locked`]);
    expect(data(events[0])).toEqual({
      recordId: 'rec-1',
      action: 'locked',
      templateId: template.id,
      templateName: 'Force certificate',
      version: 2,
      at: new Date(clock).toISOString(),
      byUid: 'u1',
      byName: 'Somchai',
    });
    expect(await certificateLayoutService.getLayout('rec-1')).toEqual(lock);
  });

  it('2. a second call writes nothing and returns the first lock, even with another template', async () => {
    const first = await templateAtVersion2('First');
    const other = await templateAtVersion2('Other');
    const lock = await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), first, SOMCHAI);
    const before = snapshotOf('certificateLayout');

    tick();
    const again = await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), other, ADMIN);

    expect(again).toEqual(lock);
    expect(again.templateId).toBe(first.id);
    expect(snapshotOf('certificateLayout')).toEqual(before);
  });

  it('3. a superseded record locks', async () => {
    const template = await templateAtVersion2();
    const lock = await certificateLayoutService.lockOnFirstFinalPrint(recordOf('superseded'), template, SOMCHAI);
    expect(lock.version).toBe(2);
    expect(paths('certificateLayouts/')).toEqual(['certificateLayouts/rec-1']);
    expect(paths('certificateLayoutEvents/')).toHaveLength(1);
  });

  it.each<RecordStatus>(['draft', 'committed', 'reviewed', 'voided'])(
    '4. a %s record is refused and nothing is written',
    async (status) => {
      const template = await templateAtVersion2();
      await expect(
        certificateLayoutService.lockOnFirstFinalPrint(recordOf(status), template, SOMCHAI),
      ).rejects.toThrow('Only an approved or superseded certificate is locked.');
      expect(paths('certificateLayout')).toEqual([]);
    },
  );
});

describe('Phase 50G2 — a locked version resolves to its own content', () => {
  it('5. KEY: locked at v2, template then saved (v3, live content changed) → the v2 content, not the live one', async () => {
    const template = await templateAtVersion2();
    const lock = await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), template, SOMCHAI);

    await pdfTemplateService.updateTemplate(template.id!, { elements: elementsOf('v3 MOVED') as never }, SOMCHAI);
    const live = await pdfTemplateService.getTemplate(template.id!);
    expect(live?.metadata?.version).toBe(3);
    expect(textOf(live)).toBe('v3 MOVED');

    const resolved = await certificateLayoutService.resolveLockedTemplate(lock);
    expect(textOf(resolved)).toBe('v2 text');
    expect(resolved.id).toBe(template.id);
    expect(resolved.metadata?.version).toBe(2);
    // Loaded the same way as the live template was at v2 (same normalisation).
    expect({ ...resolved, metadata: undefined }).toEqual({ ...template, metadata: undefined });
  });

  it('6. never saved since version history: locks as v1, resolves to the live content; after a save, still the old content', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate('Old certificate', 'original'));
    const template = (await pdfTemplateService.getTemplate(id))!;
    expect(paths('pdfTemplateVersions/')).toEqual([]);

    const lock = await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), template, SOMCHAI);
    expect(lock.version).toBe(1);
    expect(await certificateLayoutService.resolveLockedTemplate(lock)).toEqual(template);

    await pdfTemplateService.updateTemplate(id, { elements: elementsOf('edited') as never }, SOMCHAI);
    const resolved = await certificateLayoutService.resolveLockedTemplate(lock);
    expect(textOf(resolved)).toBe('original');
    expect(resolved.metadata?.version).toBe(1);
    expect(textOf(await pdfTemplateService.getTemplate(id))).toBe('edited');
  });

  it('7. an archived locked template still resolves', async () => {
    const template = await templateAtVersion2();
    const lock = await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), template, SOMCHAI);
    await pdfTemplateService.archiveTemplate(template.id!, SOMCHAI);
    expect(data(`pdfTemplateArchive/${template.id}`)?.archived).toBe(true);

    const resolved = await certificateLayoutService.resolveLockedTemplate(lock);
    expect(textOf(resolved)).toBe('v2 text');
  });

  it('8. a lock whose version can no longer be found → a clear error', async () => {
    const lock = {
      recordId: 'rec-1', templateId: 'gone', templateName: 'Deleted one', version: 4,
      setAt: '', setByUid: 'u1', setByName: 'Somchai',
    };
    await expect(certificateLayoutService.resolveLockedTemplate(lock)).rejects.toThrow(
      'The layout locked to this certificate ("Deleted one" Version 4) no longer exists — it cannot be printed.',
    );
  });

  it('9. getTemplateAtVersion: null when neither the version document nor a matching live version exists', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate('Only v1', 'one'));
    expect(textOf(await pdfTemplateService.getTemplateAtVersion(id, 1))).toBe('one');
    expect(await pdfTemplateService.getTemplateAtVersion(id, 2)).toBeNull();
    expect(await pdfTemplateService.getTemplateAtVersion('no-such-template', 1)).toBeNull();

    const v2 = await templateAtVersion2();
    expect(await pdfTemplateService.getTemplateAtVersion(v2.id!, 3)).toBeNull();
    expect(textOf(await pdfTemplateService.getTemplateAtVersion(v2.id!, 1))).toBe('v1 text');
    expect((await pdfTemplateService.getTemplateAtVersion(v2.id!, 1))?.metadata?.version).toBe(1);
  });
});

describe('Phase 50G2 — Admin changes the layout', () => {
  it('10. another template: the lock moves, one changed event with from/to, the locked event untouched', async () => {
    const first = await templateAtVersion2('First');
    const second = await templateAtVersion2('Second');
    await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), first, SOMCHAI);
    const lockedEventPath = paths('certificateLayoutEvents/')[0];
    const lockedEvent = structuredClone(data(lockedEventPath));
    const lockedEventVersion = store.get(lockedEventPath)!.version;

    tick();
    const changed = await certificateLayoutService.changeLayout(recordOf('approved'), second, ADMIN);
    expect(changed).toEqual({
      recordId: 'rec-1',
      templateId: second.id,
      templateName: 'Second',
      version: 2,
      setAt: new Date(clock).toISOString(),
      setByUid: 'a1',
      setByName: 'Admin Anan',
    });
    expect(data('certificateLayouts/rec-1')).toEqual(changed);

    const events = await certificateLayoutService.getLayoutEvents('rec-1');
    expect(events.map((e) => e.action)).toEqual(['locked', 'changed']);
    expect(events[1]).toEqual({
      id: `rec-1_${clock}_changed`,
      recordId: 'rec-1',
      action: 'changed',
      templateId: second.id,
      templateName: 'Second',
      version: 2,
      fromTemplateId: first.id,
      fromTemplateName: 'First',
      fromVersion: 2,
      at: new Date(clock).toISOString(),
      byUid: 'a1',
      byName: 'Admin Anan',
    });
    expect(data(lockedEventPath)).toEqual(lockedEvent);
    expect(store.get(lockedEventPath)!.version).toBe(lockedEventVersion);
  });

  it('11. the same template again moves it to its current version', async () => {
    const id = await pdfTemplateService.createTemplate(newTemplate('Cert', 'one'));
    await certificateLayoutService.lockOnFirstFinalPrint(
      recordOf('approved'), (await pdfTemplateService.getTemplate(id))!, SOMCHAI);
    await pdfTemplateService.updateTemplate(id, { elements: elementsOf('two') as never }, SOMCHAI);

    tick();
    const changed = await certificateLayoutService.changeLayout(
      recordOf('approved'), (await pdfTemplateService.getTemplate(id))!, ADMIN);
    expect(changed.version).toBe(2);
    const events = await certificateLayoutService.getLayoutEvents('rec-1');
    expect(events[1]).toMatchObject({ templateId: id, version: 2, fromTemplateId: id, fromVersion: 1 });
    expect(textOf(await certificateLayoutService.resolveLockedTemplate(changed))).toBe('two');
  });

  it('12. the same template at the same version is refused; nothing is written', async () => {
    const template = await templateAtVersion2('Same');
    await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), template, SOMCHAI);
    const before = snapshotOf('certificateLayout');
    tick();
    await expect(certificateLayoutService.changeLayout(recordOf('approved'), template, ADMIN)).rejects.toThrow(
      'This certificate already uses "Same" Version 2.',
    );
    expect(snapshotOf('certificateLayout')).toEqual(before);
  });

  it('13. no lock yet → refused; nothing is written', async () => {
    const template = await templateAtVersion2();
    await expect(certificateLayoutService.changeLayout(recordOf('approved'), template, ADMIN)).rejects.toThrow(
      'This certificate has no locked layout yet. Print it first.',
    );
    expect(paths('certificateLayout')).toEqual([]);
  });

  it('14. events are never updated: each change adds one, earlier ones stay as they were', async () => {
    const a = await templateAtVersion2('A');
    const b = await templateAtVersion2('B');
    await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved'), a, SOMCHAI);
    const history: ReturnType<typeof snapshotOf>[] = [snapshotOf('certificateLayoutEvents/')];
    for (const next of [b, a, b]) {
      tick();
      await certificateLayoutService.changeLayout(recordOf('approved'), next, ADMIN);
      const now = snapshotOf('certificateLayoutEvents/');
      const previous = history[history.length - 1];
      expect(now).toHaveLength(previous.length + 1);
      expect(now.slice(0, previous.length)).toEqual(previous);
      history.push(now);
    }
    const events = await certificateLayoutService.getLayoutEvents('rec-1');
    expect(events.map((e) => `${e.action}:${e.templateName}`)).toEqual([
      'locked:A', 'changed:B', 'changed:A', 'changed:B',
    ]);
  });

  it('15. getLayoutEvents returns only that record, oldest first', async () => {
    const template = await templateAtVersion2();
    const other = await templateAtVersion2('Other');
    await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved', 'rec-2'), template, SOMCHAI);
    tick();
    await certificateLayoutService.lockOnFirstFinalPrint(recordOf('approved', 'rec-1'), template, SOMCHAI);
    tick();
    await certificateLayoutService.changeLayout(recordOf('approved', 'rec-1'), other, ADMIN);

    const events = await certificateLayoutService.getLayoutEvents('rec-1');
    expect(events.map((e) => e.action)).toEqual(['locked', 'changed']);
    expect(events.every((e) => e.recordId === 'rec-1')).toBe(true);
    expect(await certificateLayoutService.getLayout('rec-3')).toBeNull();
    expect(await certificateLayoutService.getLayoutEvents('rec-3')).toEqual([]);
  });
});
