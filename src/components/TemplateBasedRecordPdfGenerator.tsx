/**
 * Template-Based Record PDF Generator
 *
 * Print entry point for a CalibrationRecord (Phase 7). Modeled directly on
 * TemplateBasedDocumentsPdfGenerator.tsx — same TemplateSelectorModal +
 * MissingDataWarningModal + preview Modal composition, just backed by
 * `useTemplatePdfWorkflow({ mode: 'record' })` instead of 'documents'.
 *
 * Phase 50C2 (owner decisions P1-P6): a draft is previewed too. Before the
 * template picker opens, the draft as it is on screen (`getDraft`) is
 * evaluated the way commit would evaluate it
 * (calibrationRecordService.buildDraftPreview), and that record is what
 * prints, under a "DRAFT" watermark. Nothing is saved. What commit would
 * still refuse is listed in an amber box above the PDF.
 *
 * Phase 50G2 (owner decisions 2026-10-16): an Approved or Superseded certificate
 * remembers its layout. Its first print locks the chosen template + version
 * (certificateLayoutService) BEFORE the preview is shown; every later print
 * uses the locked version with no picker. Only an Admin changes the layout.
 *
 * Phase 54B (owner decisions 2026-10-20): the same component prints the data record
 * (`document="dataRecord"`): its own template module ('calibrationDataRecords'), its own
 * lock (dataRecordLayoutService), final from Reviewed on, and its own texts. With
 * `document` omitted everything is the certificate, exactly as before.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { TemplateSelectorModal } from './TemplateSelectorModal';
import { MissingDataWarningModal } from './MissingDataWarningModal';
import { Modal, Button } from './common';
import { useTemplatePdfWorkflow } from '../hooks/useTemplatePdfWorkflow';
import { PdfTemplateBuilderModal } from './PdfTemplateBuilderModal';
import { calibrationRecordService } from '../services/calibrationRecordService';
import { certificateLayoutService, dataRecordLayoutService } from '../services/certificateLayoutService';
import { useAuth } from '../contexts/AuthContext';
import {
  pdfTemplateActorOf,
  type CertificateLayout,
  type CertificateLayoutEvent,
  type PdfTemplate,
  type PdfTemplateScope,
} from '../modules/pdf-template-builder/types';
import type { CalibrationRecord } from '../types';
import type { RecordPdfDocument } from '../services/recordTemplatePrintService';

/** Every text and name that differs between the two PDFs of a record (Phase 54B). */
const DOCUMENT_TEXT: Record<
  RecordPdfDocument,
  {
    scope: PdfTemplateScope;
    /** In sentences: "the certificate layout…". */
    word: string;
    layoutLabel: string;
    previewButton: string;
    printButton: string;
    previewTitle: string;
    iframeTitle: string;
    draftHeading: string;
    layoutTestId: string;
    fileName: (record: CalibrationRecord) => string;
    draftFileName: (record: CalibrationRecord) => string;
  }
> = {
  certificate: {
    scope: 'calibrationRecords',
    word: 'certificate',
    layoutLabel: 'Certificate layout',
    previewButton: 'Preview Certificate (Draft)',
    printButton: 'Print Certificate',
    previewTitle: 'Certificate Preview',
    iframeTitle: 'Record Certificate Preview',
    draftHeading: 'Draft preview — not a certificate.',
    layoutTestId: 'certificate-layout',
    fileName: (record) => `${record.recordNumber || record.id}-certificate.pdf`,
    draftFileName: (record) => `${record.id}-draft-preview.pdf`,
  },
  dataRecord: {
    scope: 'calibrationDataRecords',
    word: 'data record',
    layoutLabel: 'Data record layout',
    previewButton: 'Preview Data Record (Draft)',
    printButton: 'Print Data Record',
    previewTitle: 'Data Record Preview',
    iframeTitle: 'Data Record Preview',
    draftHeading: 'Draft preview — not the reviewed data record.',
    layoutTestId: 'data-record-layout',
    fileName: (record) => `${record.recordNumber || record.id}-data-record.pdf`,
    draftFileName: (record) => `${record.id}-draft-data-record.pdf`,
  },
};

const pad = (n: number) => String(n).padStart(2, '0');

/** DD/MM/YYYY HH:mm in local time, as PdfTemplateHistoryModal's formatSavedAt; '' when there is no valid time. */
const formatLayoutTime = (iso?: string): string => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

/** One key per template version: the preview of a final record opens only for the locked one. */
const layoutKey = (templateId: string | undefined, version: number) => `${templateId ?? ''}#${version}`;
const templateKey = (template: PdfTemplate) => layoutKey(template.id, template.metadata?.version ?? 1);

const eventLine = (event: CertificateLayoutEvent): string => {
  const when = `${formatLayoutTime(event.at)} by ${event.byName}`;
  return event.action === 'changed'
    ? `Changed from ${event.fromTemplateName} v${event.fromVersion} to ${event.templateName} v${event.version} — ${when}`
    : `Locked: ${event.templateName} v${event.version} — ${when}`;
};

const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback);

export interface TemplateBasedRecordPdfGeneratorProps {
  record: CalibrationRecord;
  /**
   * Phase 50C2: for a draft, the draft as it is on screen — the fields Commit
   * would save. Without it, a draft is previewed as stored.
   */
  getDraft?: () => CalibrationRecord;
  trigger?: React.ReactNode;
  onClose?: () => void;
  /** Phase 54B: which PDF of the record. Omitted = the certificate. */
  document?: RecordPdfDocument;
}

export const TemplateBasedRecordPdfGenerator: React.FC<TemplateBasedRecordPdfGeneratorProps> = ({
  record,
  getDraft,
  trigger,
  onClose,
  document = 'certificate',
}) => {
  const isDataRecord = document === 'dataRecord';
  const text = DOCUMENT_TEXT[document];
  // Chosen once per document; only the one in use is ever touched.
  const layoutService = isDataRecord ? dataRecordLayoutService : certificateLayoutService;
  const [showBuilder, setShowBuilder] = useState(false);
  // Phase 50C2: a draft's evaluated preview, and why building one failed.
  const [draftPreview, setDraftPreview] = useState<{ record: CalibrationRecord; issues: string[] } | null>(null);
  const [draftPreviewError, setDraftPreviewError] = useState<string | null>(null);
  const [isPreparingDraft, setIsPreparingDraft] = useState(false);
  const preparingRef = useRef(false);

  // Only while the record is still a draft: once committed, its stored values print.
  const isDraft = record.status === 'draft';
  const printedRecord = isDraft && draftPreview ? draftPreview.record : record;
  // Phase 50G2: an Approved or Superseded certificate prints only with its locked layout.
  // Phase 54B: the data record is signed by the Reviewer, so it is final from Reviewed on.
  const isFinal =
    record.status === 'approved' || record.status === 'superseded' || (isDataRecord && record.status === 'reviewed');

  const { currentUser, isAdmin } = useAuth();
  const [layout, setLayout] = useState<CertificateLayout | null>(null);
  const [layoutEvents, setLayoutEvents] = useState<CertificateLayoutEvent[]>([]);
  // The template version whose lock is confirmed for the preview being generated.
  const [confirmedKey, setConfirmedKey] = useState<string | null>(null);
  const [isLocking, setIsLocking] = useState(false);
  const [layoutError, setLayoutError] = useState<string | null>(null);
  const [layoutNotice, setLayoutNotice] = useState<string | null>(null);
  const [showChangePicker, setShowChangePicker] = useState(false);
  const lockingRef = useRef(false);

  const wf = useTemplatePdfWorkflow({
    mode: 'record',
    record: printedRecord,
    scope: text.scope,
    document: isDataRecord ? 'dataRecord' : undefined,
  });

  /** Reads the lock and its history; returns the lock. Throws on a failed read. */
  const loadLayout = useCallback(async (): Promise<CertificateLayout | null> => {
    const [current, events] = await Promise.all([
      layoutService.getLayout(record.id),
      layoutService.getLayoutEvents(record.id),
    ]);
    setLayout(current);
    setLayoutEvents(events);
    return current;
  }, [record.id, layoutService]);

  useEffect(() => {
    if (!isFinal) return;
    loadLayout().catch((error) =>
      setLayoutError(`The ${text.word} layout could not be loaded: ${messageOf(error, 'unknown error')}`),
    );
  }, [isFinal, loadLayout, text.word]);

  // Phase 50G2: the first final print. Once the PDF exists (and no missing-data warning is
  // waiting), lock the rendered template version; the preview opens only after that.
  const { previewUrl, showMissingDataWarning, showTemplateSelector, selectedTemplate, reset } = wf;
  useEffect(() => {
    if (!isFinal || !previewUrl || showMissingDataWarning || showTemplateSelector || !selectedTemplate) return;
    const key = templateKey(selectedTemplate);
    if (key === confirmedKey || lockingRef.current) return;
    lockingRef.current = true;
    setIsLocking(true);
    void (async () => {
      try {
        if (!currentUser) throw new Error('No signed-in user.');
        const lock = await layoutService.lockOnFirstFinalPrint(
          record,
          selectedTemplate,
          pdfTemplateActorOf(currentUser),
        );
        if (layoutKey(lock.templateId, lock.version) === key) {
          setConfirmedKey(key);
        } else {
          reset();
          setLayoutError(
            `This ${text.word} was just locked to "${lock.templateName}" Version ${lock.version} by ${lock.setByName}. Press ${text.printButton} again.`,
          );
        }
      } catch (error) {
        reset();
        setLayoutError(
          `The ${text.word} layout could not be locked, so the ${text.word} is not shown: ${messageOf(error, 'unknown error')}`,
        );
      } finally {
        lockingRef.current = false;
        setIsLocking(false);
        loadLayout().catch(() => undefined);
      }
    })();
  }, [isFinal, previewUrl, showMissingDataWarning, showTemplateSelector, selectedTemplate, confirmedKey, currentUser, record, reset, loadLayout, layoutService, text]);

  const previewAllowed = !isFinal || (!!selectedTemplate && templateKey(selectedTemplate) === confirmedKey);

  const handleStart = async () => {
    if (isFinal) {
      if (preparingRef.current || lockingRef.current) return;
      preparingRef.current = true;
      setLayoutError(null);
      setLayoutNotice(null);
      setConfirmedKey(null);
      try {
        // Read now, not only at mount: someone may have locked or changed it since.
        const current = await loadLayout();
        if (current) {
          const resolved = await layoutService.resolveLockedTemplate(current);
          setConfirmedKey(layoutKey(current.templateId, current.version));
          void wf.handleTemplateSelect(resolved);
          return;
        }
      } catch (error) {
        setLayoutError(messageOf(error, `The ${text.word} layout could not be read.`));
        return;
      } finally {
        preparingRef.current = false;
      }
      wf.setShowTemplateSelector(true);
      return;
    }
    if (isDraft) {
      if (preparingRef.current) return;
      preparingRef.current = true;
      setIsPreparingDraft(true);
      setDraftPreviewError(null);
      try {
        setDraftPreview(await calibrationRecordService.buildDraftPreview(getDraft ? getDraft() : record));
      } catch (error) {
        // Shown like wf.error below; nothing opens.
        setDraftPreview(null);
        setDraftPreviewError(error instanceof Error ? error.message : 'Failed to prepare the draft preview.');
        return;
      } finally {
        preparingRef.current = false;
        setIsPreparingDraft(false);
      }
    }
    wf.setShowTemplateSelector(true);
  };

  const handleCreateNew = () => {
    setShowBuilder(true);
  };

  // Phase 50G2: Admin only. The certificate (54B: or data record) now uses the chosen template at its CURRENT version.
  const handleChangeLayout = async (template: PdfTemplate) => {
    setShowChangePicker(false);
    setLayoutError(null);
    setLayoutNotice(null);
    if (!layout) return;
    if (!currentUser) {
      setLayoutError(`You must be signed in to change the ${text.word} layout. Nothing was changed.`);
      return;
    }
    const version = template.metadata?.version ?? 1;
    if (templateKey(template) === layoutKey(layout.templateId, layout.version)) {
      setLayoutError(`This ${text.word} already uses "${template.name}" Version ${version}.`);
      return;
    }
    const confirmed = window.confirm(
      `Future prints of this ${text.word} will use "${template.name}" (Version ${version}) instead of "${layout.templateName}" (Version ${layout.version}). Copies already printed are not changed. Continue?`,
    );
    if (!confirmed) return;
    try {
      await layoutService.changeLayout(record, template, pdfTemplateActorOf(currentUser));
      setLayoutNotice('Layout changed.');
    } catch (error) {
      setLayoutError(messageOf(error, `The ${text.word} layout could not be changed.`));
    }
    loadLayout().catch((error) =>
      setLayoutError(`The ${text.word} layout could not be loaded: ${messageOf(error, 'unknown error')}`),
    );
  };

  return (
    <>
      {trigger ? (
        <div onClick={() => void handleStart()} aria-busy={wf.isGenerating || isPreparingDraft || isLocking}>
          {trigger}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => void handleStart()}
          disabled={wf.isGenerating || isPreparingDraft || isLocking}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {wf.isGenerating
            ? 'Generating…'
            : wf.selectedTemplate
              ? `Print (${wf.selectedTemplate.name})`
              : isDraft
                ? text.previewButton
                : text.printButton}
        </button>
      )}

      {isFinal && layout && (
        <div className="text-xs text-gray-500 mt-2 space-y-0.5" data-testid={text.layoutTestId}>
          <div>
            {text.layoutLabel}: {layout.templateName} · Version {layout.version}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowChangePicker(true)}
                className="ml-2 text-blue-600 hover:underline"
              >
                Change layout
              </button>
            )}
          </div>
          {layoutEvents.map((event) => (
            <div key={event.id}>{eventLine(event)}</div>
          ))}
        </div>
      )}

      {isFinal && isAdmin && layout && (
        <TemplateSelectorModal
          isOpen={showChangePicker}
          onClose={() => setShowChangePicker(false)}
          onSelect={(template) => void handleChangeLayout(template)}
          scope={text.scope}
        />
      )}

      <TemplateSelectorModal
        isOpen={wf.showTemplateSelector}
        onClose={() => {
          wf.setShowTemplateSelector(false);
          onClose?.();
        }}
        onSelect={wf.handleTemplateSelect}
        scope={text.scope}
        onCreateNew={handleCreateNew}
      />

      <MissingDataWarningModal
        isOpen={wf.showMissingDataWarning}
        missingData={wf.missingData}
        onContinue={() => void wf.handleContinueWithNA()}
        onCancel={() => {
          wf.setShowMissingDataWarning(false);
          onClose?.();
        }}
      />

      <Modal
        isOpen={!!wf.previewUrl && !wf.showTemplateSelector && !wf.showMissingDataWarning && previewAllowed}
        onClose={() => {
          wf.reset();
          setDraftPreview(null);
          setConfirmedKey(null);
          onClose?.();
        }}
        title={`${text.previewTitle}${wf.selectedTemplate ? ` (${wf.selectedTemplate.name})` : ''}`}
        size="large"
      >
        <div className="space-y-4">
          {isDraft && draftPreview && (
            <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900" role="note">
              <p className="font-semibold">{text.draftHeading}</p>
              {draftPreview.issues.length > 0 && (
                <>
                  <p className="mt-1">Not yet complete:</p>
                  <ul className="mt-1 max-h-32 list-disc space-y-0.5 overflow-y-auto pl-5">
                    {draftPreview.issues.map((issue, index) => (
                      <li key={index}>{issue}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          <div className="bg-gray-100 rounded-lg overflow-hidden" style={{ height: '600px' }}>
            {wf.previewUrl ? (
              <iframe src={wf.previewUrl} className="w-full h-full border-0" title={text.iframeTitle} />
            ) : null}
          </div>
          <div className="flex justify-end gap-2">
            {/* Phase 50G2: a final certificate (54B: or data record) keeps its locked layout; only an Admin changes it. */}
            {!isFinal && (
              <Button variant="secondary" onClick={() => wf.setShowTemplateSelector(true)}>Change Template</Button>
            )}
            <Button variant="secondary" onClick={wf.printPreview}>Print</Button>
            <Button
              variant="primary"
              onClick={() =>
                wf.downloadPreview(isDraft ? text.draftFileName(record) : text.fileName(record))
              }
            >
              Download
            </Button>
          </div>
        </div>
      </Modal>

      {draftPreviewError && (
        <div className="text-xs text-red-600 mt-2" role="alert">
          {draftPreviewError}
        </div>
      )}
      {wf.error && (
        <div className="text-xs text-red-600 mt-2" role="alert">
          {wf.error}
        </div>
      )}
      {layoutError && (
        <div className="text-xs text-red-600 mt-2" role="alert">
          {layoutError}
        </div>
      )}
      {layoutNotice && (
        <div className="text-xs text-green-700 mt-2" role="status">
          {layoutNotice}
        </div>
      )}
      {isLocking && (
        <div className="text-xs text-gray-600 mt-2" aria-live="polite">
          Locking {text.word} layout…
        </div>
      )}
      {wf.infoMessage && (
        <div className="text-xs text-blue-700 mt-2" role="status">
          {wf.infoMessage}
        </div>
      )}
      {isPreparingDraft && (
        <div className="text-xs text-gray-600 mt-2" aria-live="polite">
          Preparing draft preview…
        </div>
      )}
      {wf.isGenerating && (
        <div className="text-xs text-gray-600 mt-2" aria-live="polite">
          Generating {text.word}…
        </div>
      )}

      {/* Template Builder — opens when user clicks "Create New Template" in the selector.
          Mounted only while open: the builder is heavyweight and requires AuthProvider. */}
      {showBuilder && (
        <PdfTemplateBuilderModal
          isOpen={showBuilder}
          onClose={() => setShowBuilder(false)}
          initialScope={text.scope}
          onSave={() => {
            setShowBuilder(false);
            wf.setShowTemplateSelector(true);
          }}
        />
      )}
    </>
  );
};

export default TemplateBasedRecordPdfGenerator;
