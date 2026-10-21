/**
 * Certificate layout lock (Phase 50G2).
 *
 * The first time the certificate of an Approved or Superseded record is generated, the
 * PDF template and its version are locked to that record; every later print uses them.
 * Only an Admin changes the lock. The lock is NOT on the record (the records rules allow
 * no such field on an approved record): it lives in its own collections.
 *
 *   certificateLayouts/<recordId>                       the current lock, one per record
 *   certificateLayoutEvents/<recordId>_<ms>_<action>    history, written once, never changed
 *
 * Every lock and every change is an event carrying its templateId, so the history can be
 * queried by template (Phase 50G3 refuses a version reset for any template ever locked).
 *
 * Phase 54B: the data record has its own lock, the same class with its own settings
 * (dataRecordLayoutService): dataRecordLayouts / dataRecordLayoutEvents, locked at the first
 * print of a Reviewed, Approved or Superseded record. Neither lock ever reads or writes the
 * other's collections, so a certificate lock never decides a data-record print, nor the reverse.
 */

import { collection, doc, getDoc, getDocs, query, runTransaction, where } from 'firebase/firestore';
import { db } from './firebase';
import { pdfTemplateService } from './pdfTemplateService';
import type { CalibrationRecord } from '../types';
import {
  CERTIFICATE_LAYOUTS_COLLECTION,
  CERTIFICATE_LAYOUT_EVENTS_COLLECTION,
  DATA_RECORD_LAYOUTS_COLLECTION,
  DATA_RECORD_LAYOUT_EVENTS_COLLECTION,
  type CertificateLayout,
  type CertificateLayoutEvent,
  type PdfTemplate,
  type PdfTemplateActor,
} from '../modules/pdf-template-builder/types';

/** What one layout lock is (Phase 54B): where it lives, when it locks, and the word its messages use. */
export interface LayoutLockSettings {
  layoutsCollection: string;
  eventsCollection: string;
  /** The statuses whose first print locks the layout. */
  finalStatuses: ReadonlyArray<CalibrationRecord['status']>;
  /** The document in every message: 'certificate' or 'data record'. */
  document: string;
  /** finalStatuses as the refusal message says them, with their article ('an approved or superseded'). */
  finalStatusesText: string;
}

/** Phase 50G2's values, unchanged. */
export const CERTIFICATE_LAYOUT_LOCK: LayoutLockSettings = {
  layoutsCollection: CERTIFICATE_LAYOUTS_COLLECTION,
  eventsCollection: CERTIFICATE_LAYOUT_EVENTS_COLLECTION,
  finalStatuses: ['approved', 'superseded'],
  document: 'certificate',
  finalStatusesText: 'an approved or superseded',
};

/** Phase 54B (owner decision 3): final here means Reviewed, Approved or Superseded. */
export const DATA_RECORD_LAYOUT_LOCK: LayoutLockSettings = {
  layoutsCollection: DATA_RECORD_LAYOUTS_COLLECTION,
  eventsCollection: DATA_RECORD_LAYOUT_EVENTS_COLLECTION,
  finalStatuses: ['reviewed', 'approved', 'superseded'],
  document: 'data record',
  finalStatusesText: 'a reviewed, approved or superseded',
};

export class CertificateLayoutService {
  private readonly settings: LayoutLockSettings;

  constructor(settings: LayoutLockSettings = CERTIFICATE_LAYOUT_LOCK) {
    this.settings = settings;
  }

  private layoutRef(recordId: string) {
    return doc(db, this.settings.layoutsCollection, recordId);
  }

  private eventRef(recordId: string, atMs: number, action: CertificateLayoutEvent['action']) {
    return doc(db, this.settings.eventsCollection, `${recordId}_${atMs}_${action}`);
  }

  /** The template's id; a template without one (never saved) cannot be locked. */
  private templateIdOf(template: PdfTemplate): string {
    if (!template.id) {
      throw new Error(`This template has not been saved, so it cannot be used for a ${this.settings.document}.`);
    }
    return template.id;
  }

  /** The record's current lock, or null when it has none yet. */
  async getLayout(recordId: string): Promise<CertificateLayout | null> {
    const snapshot = await getDoc(this.layoutRef(recordId));
    return snapshot.exists() ? (snapshot.data() as CertificateLayout) : null;
  }

  /** The record's layout history, oldest first (sorted here: no extra Firestore index). */
  async getLayoutEvents(recordId: string): Promise<CertificateLayoutEvent[]> {
    const snapshot = await getDocs(query(collection(db, this.settings.eventsCollection), where('recordId', '==', recordId)));
    return snapshot.docs
      .map((d) => ({ ...(d.data() as Omit<CertificateLayoutEvent, 'id'>), id: d.id }))
      .sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }

  /**
   * Locks the record to this template at its current version, the first time only. When a
   * lock already exists nothing is written and the existing lock is returned — the caller
   * compares it with the template it rendered.
   */
  async lockOnFirstFinalPrint(
    record: CalibrationRecord,
    template: PdfTemplate,
    actor: PdfTemplateActor,
  ): Promise<CertificateLayout> {
    return runTransaction(db, async (transaction) => {
      if (!this.settings.finalStatuses.includes(record.status)) {
        throw new Error(`Only ${this.settings.finalStatusesText} ${this.settings.document} is locked.`);
      }
      const ref = this.layoutRef(record.id);
      const existing = await transaction.get(ref);
      if (existing.exists()) return existing.data() as CertificateLayout;

      const now = Date.now();
      const lock: CertificateLayout = {
        recordId: record.id,
        templateId: this.templateIdOf(template),
        templateName: template.name,
        version: template.metadata?.version ?? 1,
        setAt: new Date(now).toISOString(),
        setByUid: actor.uid,
        setByName: actor.name,
      };
      const event: Omit<CertificateLayoutEvent, 'id'> = {
        recordId: record.id,
        action: 'locked',
        templateId: lock.templateId,
        templateName: lock.templateName,
        version: lock.version,
        at: lock.setAt,
        byUid: actor.uid,
        byName: actor.name,
      };
      transaction.set(ref, lock);
      transaction.set(this.eventRef(record.id, now, 'locked'), event);
      return lock;
    });
  }

  /**
   * Admin only (enforced by firestore.rules): the record now uses this template at its
   * CURRENT version. Choosing the locked template again moves it to that template's
   * current version; the same template at the same version is refused.
   */
  async changeLayout(
    record: CalibrationRecord,
    template: PdfTemplate,
    actor: PdfTemplateActor,
  ): Promise<CertificateLayout> {
    return runTransaction(db, async (transaction) => {
      const ref = this.layoutRef(record.id);
      const existing = await transaction.get(ref);
      if (!existing.exists()) {
        throw new Error(`This ${this.settings.document} has no locked layout yet. Print it first.`);
      }
      const previous = existing.data() as CertificateLayout;
      const templateId = this.templateIdOf(template);
      const version = template.metadata?.version ?? 1;
      if (previous.templateId === templateId && previous.version === version) {
        throw new Error(`This ${this.settings.document} already uses "${template.name}" Version ${version}.`);
      }

      const now = Date.now();
      const changes = {
        templateId,
        templateName: template.name,
        version,
        setAt: new Date(now).toISOString(),
        setByUid: actor.uid,
        setByName: actor.name,
      };
      const event: Omit<CertificateLayoutEvent, 'id'> = {
        recordId: record.id,
        action: 'changed',
        templateId,
        templateName: template.name,
        version,
        fromTemplateId: previous.templateId,
        fromTemplateName: previous.templateName,
        fromVersion: previous.version,
        at: changes.setAt,
        byUid: actor.uid,
        byName: actor.name,
      };
      transaction.update(ref, changes);
      transaction.set(this.eventRef(record.id, now, 'changed'), event);
      return { ...previous, ...changes };
    });
  }

  /** The template exactly as locked. Throws when that version can no longer be found. */
  async resolveLockedTemplate(layout: CertificateLayout): Promise<PdfTemplate> {
    const template = await pdfTemplateService.getTemplateAtVersion(layout.templateId, layout.version);
    if (!template) {
      throw new Error(
        `The layout locked to this ${this.settings.document} ("${layout.templateName}" Version ${layout.version}) no longer exists — it cannot be printed.`,
      );
    }
    return template;
  }
}

export const certificateLayoutService = new CertificateLayoutService(CERTIFICATE_LAYOUT_LOCK);

/** Phase 54B: the data record's own lock. */
export const dataRecordLayoutService = new CertificateLayoutService(DATA_RECORD_LAYOUT_LOCK);
