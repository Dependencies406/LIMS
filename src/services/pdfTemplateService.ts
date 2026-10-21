/**
 * PDF Template Service
 * Handles CRUD operations for PDF templates in Firestore
 */

import {
  collection,
  doc,
  setDoc,
  getDoc,
  deleteDoc,
  getDocs,
  query,
  orderBy,
  where,
  Timestamp,
  runTransaction,
  type DocumentData,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { db } from './firebase';
import {
  CERTIFICATE_LAYOUT_EVENTS_COLLECTION,
  DATA_RECORD_LAYOUT_EVENTS_COLLECTION,
  type PdfTemplate,
  type PdfTemplateActor,
  type PdfTemplateVersion,
  type PdfTemplateVersionContent,
} from '../modules/pdf-template-builder/types';

const VERSIONS_COLLECTION = 'pdfTemplateVersions';
const ARCHIVE_COLLECTION = 'pdfTemplateArchive';
// The layout-lock events collections are written by certificateLayoutService, which imports
// this service: their names come from types.ts, never from that service.

const RESET_REFUSED_USED =
  'This template has been used for a certificate or data record, so its versions cannot be reset. Use Duplicate instead.';

/** The fields a version keeps — each only when the document has it. */
const VERSION_CONTENT_KEYS = [
  'name',
  'description',
  'scope',
  'pageSize',
  'orientation',
  'pagePattern',
  'backgroundPdf',
  'elements',
  'pages',
] as const;

const versionContentOf = (data: DocumentData): PdfTemplateVersionContent => {
  const content: Record<string, unknown> = {};
  for (const key of VERSION_CONTENT_KEYS) {
    if (data[key] !== undefined) content[key] = data[key];
  }
  return content as PdfTemplateVersionContent;
};

const toIsoOrEmpty = (value: any): string =>
  value && typeof value.toDate === 'function' ? value.toDate().toISOString() : '';

const withPaginationDefaults = (element: any) => {
  if (!element || typeof element !== 'object') return element;
  const next = { ...element };
  if (next.paginationMode === undefined && next.overflowRole !== undefined) {
    next.paginationMode = next.overflowRole;
  }
  if (next.repeatOnOverflowPages === undefined) {
    next.repeatOnOverflowPages = true;
  }
  return next;
};

/**
 * Recursively remove undefined values from an object
 * Firestore doesn't allow undefined values
 */
const removeUndefined = (obj: any): any => {
  if (obj === null || obj === undefined) {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(item => removeUndefined(item));
  }
  if (typeof obj === 'object' && !(obj instanceof Date) && !(obj instanceof Timestamp) && !(obj instanceof Function)) {
    const cleaned: any = {};
    Object.keys(obj).forEach(key => {
      const value = obj[key];
      if (value !== undefined) {
        cleaned[key] = removeUndefined(value);
      }
    });
    return cleaned;
  }
  return obj;
};

/**
 * Convert stored template data to PdfTemplate. Also used for a saved version's content
 * (Phase 50G2), so a locked certificate layout loads exactly as the live template does.
 */
const templateFromData = (id: string, data: DocumentData): PdfTemplate => {
  const pages = data.pages?.map((p: any) => ({
    ...p,
    orientation: p.orientation ?? data.orientation ?? 'portrait',
    elements: Array.isArray(p.elements) ? p.elements.map(withPaginationDefaults) : [],
  }));
  return {
    id,
    name: data.name,
    description: data.description || '',
    // Undefined when the document has none: an unassigned template stays unassigned.
    scope: data.scope,
    pageSize: data.pageSize || 'A4',
    orientation: data.orientation ?? 'portrait',
    pagePattern: data.pagePattern,
    backgroundPdf: data.backgroundPdf,
    elements: (data.elements || (data.pages?.[0]?.elements || [])).map(withPaginationDefaults),
    pages: pages || undefined,
    metadata: {
      author: data.author,
      createdAt: data.createdAt?.toDate()?.toISOString(),
      updatedAt: data.updatedAt?.toDate()?.toISOString(),
      // A template saved before version history (no currentVersion) is version 1.
      version: data.currentVersion ?? 1,
    },
  };
};

/**
 * Convert Firestore document to PdfTemplate
 */
const documentToTemplate = (doc: DocumentSnapshot<DocumentData>): PdfTemplate => {
  const data = doc.data();
  if (!data) {
    throw new Error('Template document has no data');
  }
  return templateFromData(doc.id, data);
};

/**
 * Convert PdfTemplate to Firestore document data
 */
const templateToDocument = (template: PdfTemplate): DocumentData => {
  const doc: DocumentData = {
    name: template.name,
    description: template.description || '',
    pageSize: template.pageSize,
    orientation: template.orientation ?? 'portrait',
    pagePattern: template.pagePattern,
    elements: template.elements || template.pages?.[0]?.elements || [],
    pages: template.pages,
    author: template.metadata?.author,
    createdAt: template.metadata?.createdAt ? Timestamp.fromDate(new Date(template.metadata.createdAt)) : Timestamp.now(),
    updatedAt: Timestamp.now(),
  };
  
  // Only include backgroundPdf if it's defined (Firestore doesn't allow undefined)
  if (template.backgroundPdf !== undefined) {
    doc.backgroundPdf = template.backgroundPdf;
  }
  if (template.scope !== undefined) {
    doc.scope = template.scope;
  }

  return doc;
};

export class PdfTemplateService {
  private collectionName = 'pdf_templates';
  private builtinsEnsured = false;

  private async ensureBuiltInTemplates(): Promise<void> {
    if (this.builtinsEnsured) return;
    this.builtinsEnsured = true;
    // Built-in templates disabled (user requested: do not auto-seed).
  }

  /**
   * Create a new PDF template
   */
  async createTemplate(
    template: Omit<PdfTemplate, 'id'>
  ): Promise<string> {
    const templateRef = doc(collection(db, this.collectionName));
    const templateData = templateToDocument({
      ...template,
      id: templateRef.id,
      metadata: template.metadata || {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    } as PdfTemplate);

    // Remove any undefined values recursively before saving
    const cleanData = removeUndefined(templateData);

    await setDoc(templateRef, cleanData);
    return templateRef.id;
  }

  /**
   * Get template by ID
   */
  async getTemplate(templateId: string): Promise<PdfTemplate | null> {
    const templateRef = doc(db, this.collectionName, templateId);
    const templateDoc = await getDoc(templateRef);

    if (!templateDoc.exists()) {
      return null;
    }

    return documentToTemplate(templateDoc);
  }

  /**
   * A template exactly as it was at one version (Phase 50G2: a locked certificate layout).
   * The saved version document when there is one; otherwise the live template, but only
   * when it is still at that version (a template never saved since version history is
   * version 1, and its live content IS version 1). Null when neither holds.
   * An archived template still loads, as in getTemplate.
   */
  async getTemplateAtVersion(templateId: string, version: number): Promise<PdfTemplate | null> {
    const versionDoc = await getDoc(this.versionRef(templateId, version));
    if (versionDoc.exists()) {
      const saved = versionDoc.data() as Omit<PdfTemplateVersion, 'id'>;
      return templateFromData(templateId, { ...saved.content, currentVersion: version });
    }
    const live = await this.getTemplate(templateId);
    return live && live.metadata?.version === version ? live : null;
  }

  /**
   * Update an existing template. Every update is a new version (Phase 50G1): in one
   * transaction it writes version n+1 to pdfTemplateVersions and sets the template's
   * currentVersion to n+1. A template saved before version history first gets its
   * stored content written as version 1 (recordedLater). Versions are never changed.
   */
  async updateTemplate(
    templateId: string,
    updates: Partial<Omit<PdfTemplate, 'id' | 'metadata'>>,
    savedBy?: PdfTemplateActor
  ): Promise<void> {
    const templateRef = doc(db, this.collectionName, templateId);
    await runTransaction(db, async (transaction) => {
      const existing = await transaction.get(templateRef);
      if (!existing.exists()) {
        throw new Error(`Template ${templateId} not found`);
      }
      const stored = existing.data() as DocumentData;
      const updateData = this.updateDataFor(updates);

      const current: number = stored.currentVersion ?? 1;
      if (stored.currentVersion === undefined) {
        transaction.set(
          this.versionRef(templateId, 1),
          removeUndefined({
            templateId,
            version: 1,
            content: versionContentOf(stored),
            savedByUid: stored.author ?? '',
            savedByName: '',
            savedAt: toIsoOrEmpty(stored.updatedAt ?? stored.createdAt),
            recordedLater: true,
          })
        );
      }
      const next = current + 1;
      transaction.set(
        this.versionRef(templateId, next),
        removeUndefined({
          templateId,
          version: next,
          content: versionContentOf({ ...stored, ...updateData }),
          savedByUid: savedBy?.uid ?? '',
          savedByName: savedBy?.name ?? '',
          savedAt: new Date().toISOString(),
        })
      );
      // update() replaces each listed top-level field, as the earlier setDoc merge did
      // (none of these fields is a map).
      transaction.update(templateRef, { ...updateData, currentVersion: next });
    });
  }

  private versionRef(templateId: string, version: number) {
    return doc(db, VERSIONS_COLLECTION, `${templateId}_v${version}`);
  }

  /** The template-document fields an update writes: updatedAt plus the defined updates. */
  private updateDataFor(updates: Partial<Omit<PdfTemplate, 'id' | 'metadata'>>): DocumentData {
    const updateData: DocumentData = {
      updatedAt: Timestamp.now(),
    };

    // Only include defined values from updates
    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.scope !== undefined) updateData.scope = updates.scope;
    if (updates.pageSize !== undefined) updateData.pageSize = updates.pageSize;
    if (updates.orientation !== undefined) updateData.orientation = updates.orientation;
    if (updates.pagePattern !== undefined) updateData.pagePattern = updates.pagePattern;
    if (updates.backgroundPdf !== undefined) updateData.backgroundPdf = updates.backgroundPdf;
    if (updates.elements !== undefined) updateData.elements = updates.elements;
    if (updates.pages !== undefined) updateData.pages = updates.pages;

    // Remove any undefined values recursively before saving
    return removeUndefined(updateData);
  }

  /** All saved versions of a template, newest first (sorted here: no extra Firestore index). */
  async getVersions(templateId: string): Promise<PdfTemplateVersion[]> {
    const q = query(collection(db, VERSIONS_COLLECTION), where('templateId', '==', templateId));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({ ...(d.data() as Omit<PdfTemplateVersion, 'id'>), id: d.id }))
      .sort((a, b) => b.version - a.version);
  }

  /**
   * Admin only (enforced by firestore.rules) — Phase 50G3. The template's current content
   * becomes Version 1 (marked reset, by whom) and every other version is removed. Refused,
   * with nothing written, when any certificate layout event has ever named this template
   * (as templateId or fromTemplateId): a certificate may still print from those versions.
   * Phase 54B: the same for any data-record layout event, with the same message.
   * The template document gets currentVersion 1 only; its content and updatedAt stay.
   */
  async resetVersions(templateId: string, by: PdfTemplateActor): Promise<void> {
    const events = collection(db, CERTIFICATE_LAYOUT_EVENTS_COLLECTION);
    const dataRecordEvents = collection(db, DATA_RECORD_LAYOUT_EVENTS_COLLECTION);
    const found = await Promise.all([
      getDocs(query(events, where('templateId', '==', templateId))),
      getDocs(query(events, where('fromTemplateId', '==', templateId))),
      getDocs(query(dataRecordEvents, where('templateId', '==', templateId))),
      getDocs(query(dataRecordEvents, where('fromTemplateId', '==', templateId))),
    ]);
    if (found.some((snapshot) => snapshot.docs.length > 0)) {
      throw new Error(RESET_REFUSED_USED);
    }

    const listed = await this.getVersions(templateId);
    const highestListed = listed.length > 0 ? listed[0].version : undefined;
    const templateRef = doc(db, this.collectionName, templateId);
    const v1Id = `${templateId}_v1`;

    await runTransaction(db, async (transaction) => {
      const existing = await transaction.get(templateRef);
      if (!existing.exists()) {
        throw new Error(`Template ${templateId} not found`);
      }
      const stored = existing.data() as DocumentData;
      if (stored.currentVersion === undefined || stored.currentVersion === 1) {
        throw new Error('This template is already at Version 1.');
      }
      if (stored.currentVersion !== highestListed) {
        throw new Error('This template was just saved by someone else. Close History and try again.');
      }

      // One write per document: _v1 is overwritten, never deleted and re-written.
      for (const version of listed) {
        if (version.id !== v1Id) transaction.delete(doc(db, VERSIONS_COLLECTION, version.id));
      }
      transaction.set(
        this.versionRef(templateId, 1),
        removeUndefined({
          templateId,
          version: 1,
          content: versionContentOf(stored),
          savedByUid: by.uid,
          savedByName: by.name,
          savedAt: new Date().toISOString(),
          reset: true,
        })
      );
      transaction.update(templateRef, { currentVersion: 1 });
    });
  }

  /** Archive instead of delete (Phase 50G1): the template and its versions are not touched. */
  async archiveTemplate(templateId: string, by: PdfTemplateActor): Promise<void> {
    await this.setArchived(templateId, true, by);
  }

  async restoreTemplate(templateId: string, by: PdfTemplateActor): Promise<void> {
    await this.setArchived(templateId, false, by);
  }

  private async setArchived(templateId: string, archived: boolean, by: PdfTemplateActor): Promise<void> {
    await setDoc(doc(db, ARCHIVE_COLLECTION, templateId), {
      archived,
      changedByUid: by.uid,
      changedByName: by.name,
      changedAt: new Date().toISOString(),
    });
  }

  /**
   * Duplicate a template
   */
  async duplicateTemplate(templateId: string): Promise<string> {
    const existing = await this.getTemplate(templateId);
    if (!existing) {
      throw new Error(`Template ${templateId} not found`);
    }

    // Generate a new name (append "Copy" or "Copy (n)" if needed)
    const baseName = `${existing.name} Copy`;
    const allTemplates = await this.getAllTemplates();
    let newName = baseName;
    let counter = 1;
    while (allTemplates.some(t => t.name === newName)) {
      newName = `${existing.name} Copy (${counter})`;
      counter++;
    }

    // Create a new template with the duplicated data
    const duplicatedTemplate: Omit<PdfTemplate, 'id'> = {
      name: newName,
      description: existing.description,
      // A copy of a Job template is a Job template.
      scope: existing.scope,
      pageSize: existing.pageSize,
      pagePattern: existing.pagePattern,
      backgroundPdf: existing.backgroundPdf,
      elements: existing.elements,
      pages: existing.pages,
      metadata: {
        author: existing.metadata?.author,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };

    return await this.createTemplate(duplicatedTemplate);
  }

  /**
   * Delete a template
   */
  async deleteTemplate(templateId: string): Promise<void> {
    const templateRef = doc(db, this.collectionName, templateId);
    await deleteDoc(templateRef);
  }

  /**
   * Get all templates, archived ones included (each with `archived` set); callers filter.
   */
  async getAllTemplates(): Promise<PdfTemplate[]> {
    await this.ensureBuiltInTemplates();
    const q = query(
      collection(db, this.collectionName),
      orderBy('updatedAt', 'desc')
    );

    const [snapshot, archiveSnapshot] = await Promise.all([
      getDocs(q),
      getDocs(query(collection(db, ARCHIVE_COLLECTION))),
    ]);
    const archivedIds = new Set(
      archiveSnapshot.docs.filter((d) => d.data().archived === true).map((d) => d.id)
    );
    return snapshot.docs.map((d) => ({ ...documentToTemplate(d), archived: archivedIds.has(d.id) }));
  }

  /**
   * Get templates by author
   */
  async getTemplatesByAuthor(authorId: string): Promise<PdfTemplate[]> {
    await this.ensureBuiltInTemplates();
    const q = query(
      collection(db, this.collectionName),
      where('author', '==', authorId),
      orderBy('updatedAt', 'desc')
    );

    const snapshot = await getDocs(q);
    return snapshot.docs.map(documentToTemplate);
  }
}

export const pdfTemplateService = new PdfTemplateService();

