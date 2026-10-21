/**
 * Template-Based PDF Preview Modal
 * Shows PDF preview using the template-based system with full workflow
 * Implements: Select Template → Check Missing Data → Preview PDF
 */

import React, { useState, useEffect, useCallback } from 'react';
import type { Job } from '../types';
import { Modal, Button, PrinterIcon, DownloadIcon } from './common';
import { TemplateSelectorModal } from './TemplateSelectorModal';
import { MissingDataWarningModal } from './MissingDataWarningModal';
import { PdfTemplateBuilderModal } from './PdfTemplateBuilderModal';
import { useTemplatePdfGeneration } from '../hooks/useTemplatePdfGeneration';
import { pdfDataResolver } from '../services/pdfDataResolver';
import { pdfTemplateRenderer } from '../services/pdfTemplateRenderer';
import { pdfTemplateService } from '../services/pdfTemplateService';
import type { PdfTemplate } from '../modules/pdf-template-builder/types';
import type { MissingDataReport } from '../services/pdfDataResolver';
import {
  buildPdfPreviewFlightKey,
  singleFlightPreviewGeneration,
} from '../utils/pdfPreviewGenerationSingleFlight';

function jobRevisionMs(j: Job): number {
  const u = j.updatedAt;
  if (u instanceof Date) return u.getTime();
  return new Date(u as string | number).getTime();
}

/**
 * True when the template prints ONE instrument (Phase 48C): a field of the
 * chosen item (`equipment.<field>`, `equipment[N].<field>`) or its certificate
 * number / date. `equipment.list` and `equipment.count` cover the whole job.
 * Elements are read the way the renderer reads them: the pages when there are
 * any, otherwise the template's own elements.
 */
export function templateUsesSingleEquipmentFields(template: PdfTemplate): boolean {
  const elements =
    template.pages && template.pages.length > 0
      ? template.pages.flatMap((p) => p.elements || [])
      : template.elements || [];
  return elements.some((el) => {
    const key = (el as { dataSource?: { key?: unknown } }).dataSource?.key;
    if (typeof key !== 'string') return false;
    if (key === 'equipment.list' || key === 'equipment.count') return false;
    return (
      key.startsWith('equipment.') ||
      key.startsWith('equipment[') ||
      key === 'certificate.number' ||
      key === 'certificate.date'
    );
  });
}

/** "Item N – <name> (S/N <serialNumber>)", leaving out the empty parts. */
function instrumentOptionLabel(eq: { name?: unknown; serialNumber?: unknown } | undefined, index: number): string {
  const name = String(eq?.name ?? '').trim();
  const serial = String(eq?.serialNumber ?? '').trim();
  return [`Item ${index + 1}`, name && `– ${name}`, serial && `(S/N ${serial})`].filter(Boolean).join(' ');
}

/** The render error's own message, for the error block (Phase 48C). */
function renderErrorMessage(err: unknown): string {
  const message = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  return message.trim() || 'The PDF could not be generated.';
}

interface TemplateBasedPdfPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  job: Job;
  selectedEquipmentIndex?: number; // Equipment index that user has selected/currently viewing
  /** Pre-linked template ID — if set, the selector is skipped and this template is loaded automatically */
  defaultTemplateId?: string;
  /** Called after the user picks a template so the parent can persist the choice on the job */
  onTemplateSelected?: (templateId: string) => void;
}

export const TemplateBasedPdfPreviewModal: React.FC<TemplateBasedPdfPreviewModalProps> = ({
  isOpen,
  onClose,
  job,
  selectedEquipmentIndex,
  defaultTemplateId,
  onTemplateSelected,
}) => {
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [showMissingDataWarning, setShowMissingDataWarning] = useState(false);
  const [showBuilder, setShowBuilder] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [localMissingData, setLocalMissingData] = useState<MissingDataReport[]>([]);
  /**
   * True while the default (linked) template is being auto-fetched on modal open.
   * Prevents the user from clicking "Generate Preview" and triggering the selector
   * before the auto-fetch completes, which would cause it to flash open and close.
   */
  const [isLoadingDefaultTemplate, setIsLoadingDefaultTemplate] = useState(false);
  /**
   * The instrument chosen in the "Instrument" select (Phase 48C). Starts as the
   * `selectedEquipmentIndex` prop; undefined means none was chosen.
   */
  const [chosenEquipmentIndex, setChosenEquipmentIndex] = useState<number | undefined>(selectedEquipmentIndex);
  /** Why the last render failed, shown with Retry (Phase 48C). */
  const [renderError, setRenderError] = useState<string | null>(null);
  const iframeRef = React.useRef<HTMLIFrameElement>(null);
  /** Stable ref to handleTemplateSelect so the "open" effect doesn't need it as a dep */
  const handleTemplateSelectRef = React.useRef<((tpl: PdfTemplate) => Promise<void>) | null>(null);
  /** Bumps on modal close and before each auto-generation so late async work does not commit after unmount / remount. */
  const previewGenerationEpochRef = React.useRef(0);
  /** Last prepare+validate from template selection (or full preview path); avoids duplicate work before renderTemplate. */
  const validationCacheRef = React.useRef<{
    jobId: string;
    templateId: string;
    equipmentIndex: number | undefined;
    jobUpdatedAtMs: number;
    missing: MissingDataReport[];
  } | null>(null);

  const {
    selectedTemplate,
    missingData,
    isGenerating,
    error,
    selectTemplate,
    reset,
  } = useTemplatePdfGeneration();

  const equipmentCount = job.equipment?.length ?? 0;
  /** The select is offered for a one-per-instrument template on a job with 2+ instruments. */
  const offersInstrumentChoice = (template: PdfTemplate | null): boolean =>
    !!template && equipmentCount > 1 && templateUsesSingleEquipmentFields(template);
  /**
   * The index the template is rendered for. With the select shown it is the
   * chosen item (item 1 until one is chosen); otherwise the prop, as before.
   */
  const equipmentIndexFor = (template: PdfTemplate | null): number | undefined =>
    offersInstrumentChoice(template) ? chosenEquipmentIndex ?? 0 : chosenEquipmentIndex;
  const showInstrumentSelect = offersInstrumentChoice(selectedTemplate);
  const effectiveEquipmentIndex = equipmentIndexFor(selectedTemplate);

  /**
   * Drops the shown preview so the next one is generated for the template and
   * instrument now chosen (Phase 48C). The epoch bump keeps a render still in
   * flight for the old choice from being shown.
   */
  const discardPreview = () => {
    previewGenerationEpochRef.current += 1;
    validationCacheRef.current = null;
    setRenderError(null);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  };

  // When modal opens: if there's a linked template ID, auto-load it; otherwise show the selector
  useEffect(() => {
    if (!isOpen || selectedTemplate) return;

    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });

    if (defaultTemplateId) {
      // Silently fetch the linked template and select it — no selector shown.
      // Set isLoadingDefaultTemplate so the UI shows a spinner instead of the
      // "No preview available / Generate Preview" state, preventing the user from
      // clicking "Generate Preview" while the fetch is in-flight (which would open
      // the selector only for it to be immediately closed by the arriving fetch result).
      setIsLoadingDefaultTemplate(true);
      pdfTemplateService.getTemplate(defaultTemplateId).then((tpl) => {
        setIsLoadingDefaultTemplate(false);
        if (tpl && handleTemplateSelectRef.current) {
          void handleTemplateSelectRef.current(tpl);
        } else {
          // Template no longer exists — fall back to showing the selector
          setShowTemplateSelector(true);
        }
      }).catch(() => {
        setIsLoadingDefaultTemplate(false);
        setShowTemplateSelector(true);
      });
    } else {
      setShowTemplateSelector(true);
    }
  }, [isOpen, defaultTemplateId, selectedTemplate]);

  // Clean up when modal closes
  useEffect(() => {
    if (!isOpen) {
      previewGenerationEpochRef.current += 1;
      validationCacheRef.current = null;
      reset();
      setShowTemplateSelector(false);
      setShowMissingDataWarning(false);
      setIsLoadingDefaultTemplate(false);
      setRenderError(null);
      // Back to the initial instrument (item 1 unless the prop names another).
      setChosenEquipmentIndex(selectedEquipmentIndex);
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return null;
      });
    }
  }, [isOpen, reset, selectedEquipmentIndex]);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleTemplateSelect = async (template: PdfTemplate) => {
    // A different template: the preview and Download must not keep the old one (Phase 48C).
    discardPreview();
    selectTemplate(template);
    const equipmentIndex = equipmentIndexFor(template);

    // Notify parent so it can persist the template choice on the job
    if (template.id && onTemplateSelected) {
      onTemplateSelected(template.id);
    }

    // Check for missing data with the selected template
    // Prepare job data with company info from settings for accurate validation
    const jobData = await pdfTemplateRenderer.prepareJobDataForPdf(job);
    // Pass the instrument's index for context-aware validation
    const missing = pdfDataResolver.validateTemplate(template, jobData, equipmentIndex);
    const tid = template.id ?? template.name;
    validationCacheRef.current = {
      jobId: job.id,
      templateId: tid,
      equipmentIndex,
      jobUpdatedAtMs: jobRevisionMs(job),
      missing,
    };
    setLocalMissingData(missing);

    // Close template selector
    setShowTemplateSelector(false);

    if (missing.length > 0) {
      // Show warning modal - rendering will happen after user confirms
      setShowMissingDataWarning(true);
      return;
    }

    // No missing data - let the useEffect handle rendering to avoid duplicate calls
  };
  // Always keep ref pointing to the latest version (read by the "open" effect)
  handleTemplateSelectRef.current = handleTemplateSelect;

  /** The PDF, or why it failed (Phase 48C: the reason is shown, not only logged). */
  const generateAndShowPreview = useCallback(
    async (continueWithNA: boolean): Promise<{ blob: Blob | null; error: string | null }> => {
      if (!selectedTemplate) {
        return { blob: null, error: null };
      }

      const key = buildPdfPreviewFlightKey(
        job.id,
        selectedTemplate.id ?? selectedTemplate.name,
        effectiveEquipmentIndex,
        continueWithNA
      );

      return singleFlightPreviewGeneration(key, async () => {
        try {
          const result = await pdfTemplateRenderer.renderTemplate(selectedTemplate, job, {
            showMissingDataAsNA: continueWithNA,
            missingDataLabel: '-',
            selectedEquipmentIndex: effectiveEquipmentIndex,
          });

          const pdfBlob = result.pdf.output('blob') as Blob;
          setLocalMissingData(result.missingData);
          return { blob: pdfBlob, error: null };
        } catch (err) {
          console.error('[PDF Preview] Error generating PDF:', err);
          return { blob: null, error: renderErrorMessage(err) };
        }
      });
    },
    [selectedTemplate, job, effectiveEquipmentIndex]
  );

  const handleGeneratePreview = useCallback(
    async (options?: { forceRevalidate?: boolean; generationEpoch?: number }) => {
      if (!selectedTemplate) {
        setShowTemplateSelector(true);
        return;
      }

      setRenderError(null);
      const tid = selectedTemplate.id ?? selectedTemplate.name;
      const rev = jobRevisionMs(job);

      let missing: MissingDataReport[];
      const cache = validationCacheRef.current;
      if (
        !options?.forceRevalidate &&
        cache &&
        cache.jobId === job.id &&
        cache.templateId === tid &&
        cache.equipmentIndex === effectiveEquipmentIndex &&
        cache.jobUpdatedAtMs === rev
      ) {
        missing = cache.missing;
      } else {
        const jobData = await pdfTemplateRenderer.prepareJobDataForPdf(job);
        missing = pdfDataResolver.validateTemplate(selectedTemplate, jobData, effectiveEquipmentIndex);
        validationCacheRef.current = {
          jobId: job.id,
          templateId: tid,
          equipmentIndex: effectiveEquipmentIndex,
          jobUpdatedAtMs: rev,
          missing,
        };
      }

      setLocalMissingData(missing);

      if (missing.length > 0) {
        setShowMissingDataWarning(true);
        return;
      }

      const { blob: pdfBlob, error: failure } = await generateAndShowPreview(false);

      if (
        options?.generationEpoch !== undefined &&
        options.generationEpoch !== previewGenerationEpochRef.current
      ) {
        return;
      }

      if (pdfBlob) {
        setPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(pdfBlob);
        });
      } else if (failure) {
        setRenderError(failure);
      }
    },
    [selectedTemplate, job, effectiveEquipmentIndex, generateAndShowPreview]
  );

  /**
   * Auto-generate after template pick with no missing data.
   * React 18 StrictMode (see main.tsx) double-mounts in dev; component refs reset on remount,
   * so dedupe must not rely only on useRef — use module single-flight + generation epoch.
   */
  useEffect(() => {
    const shouldSkip =
      !isOpen ||
      !selectedTemplate ||
      previewUrl ||
      isGenerating ||
      showTemplateSelector ||
      showMissingDataWarning ||
      // A failed render waits for Retry, or for another template or instrument.
      renderError;

    if (shouldSkip) return;

    const epoch = ++previewGenerationEpochRef.current;
    void handleGeneratePreview({ generationEpoch: epoch });
  }, [
    isOpen,
    selectedTemplate,
    previewUrl,
    isGenerating,
    showTemplateSelector,
    showMissingDataWarning,
    renderError,
    handleGeneratePreview,
  ]);

  const handleContinueWithNA = async () => {
    const epoch = ++previewGenerationEpochRef.current;
    setRenderError(null);
    const { blob: pdfBlob, error: failure } = await generateAndShowPreview(true);

    if (epoch !== previewGenerationEpochRef.current) {
      return;
    }

    // Close the warning modal only after generation finishes.
    // This prevents backdrop click races where the main preview modal unmounts
    // before the iframe/previewUrl is set.
    setShowMissingDataWarning(false);

    if (pdfBlob) {
      setPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(pdfBlob);
      });
    } else if (failure) {
      setRenderError(failure);
    }
  };

  /**
   * Retry. After a failed render, clearing the error lets the auto-generation
   * effect render again (with fresh validation) — calling handleGeneratePreview
   * here as well would race it.
   */
  const handleRetry = () => {
    if (renderError && !previewUrl) {
      validationCacheRef.current = null;
      setRenderError(null);
      return;
    }
    void handleGeneratePreview({ forceRevalidate: true });
  };

  /** Another instrument: discard this preview; a new one is generated for it. */
  const handleInstrumentChange = (index: number) => {
    if (index === effectiveEquipmentIndex) return;
    discardPreview();
    setChosenEquipmentIndex(index);
  };

  const handleDownload = () => {
    if (previewUrl) {
      const a = document.createElement('a');
      a.href = previewUrl;
      const itemSuffix = showInstrumentSelect ? `-item${(effectiveEquipmentIndex ?? 0) + 1}` : '';
      a.download = `job-${job.jobId}-${new Date().toISOString().split('T')[0]}${itemSuffix}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  const handlePrint = () => {
    if (!previewUrl) return;

    const iframe = iframeRef.current;
    const w = iframe?.contentWindow;
    if (w) {
      w.focus();
      w.print();
      return;
    }

    // Fallback: open in a new tab and let the user print from there.
    window.open(previewUrl, '_blank', 'noopener,noreferrer');
  };

  const handleCancel = () => {
    reset();
    setShowTemplateSelector(false);
    setShowMissingDataWarning(false);
    onClose();
  };

  const handleClose = () => {
    if (showTemplateSelector || showMissingDataWarning) {
      // Don't close main modal if sub-modals are open
      return;
    }
    onClose();
  };

  /** The hook's error, or why this preview's render failed. */
  const shownError = renderError || error;

  return (
    <>
      <Modal
        isOpen={isOpen && !showTemplateSelector && !showMissingDataWarning}
        onClose={handleClose}
        title={`PDF Preview - ${job.jobId}${selectedTemplate ? ` (${selectedTemplate.name})` : ''}`}
        size="large"
      >
        <div className="space-y-4">
          {/* Preview Area */}
          <div className="bg-gray-100 rounded-lg overflow-auto p-2" style={{ height: '600px' }}>
            {(isGenerating || isLoadingDefaultTemplate) && (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-4"></div>
                  <p className="text-sm text-gray-600">
                    {isLoadingDefaultTemplate ? 'Loading template…' : 'Generating preview…'}
                  </p>
                </div>
              </div>
            )}

            {shownError && !isLoadingDefaultTemplate && (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <div className="text-red-600 mb-2">⚠️</div>
                  <p className="text-red-600">{shownError}</p>
                  <Button
                    variant="primary"
                    onClick={handleRetry}
                    className="mt-4"
                  >
                    Retry
                  </Button>
                </div>
              </div>
            )}

            {!isGenerating && !isLoadingDefaultTemplate && !shownError && previewUrl && (
              <iframe
                ref={iframeRef}
                src={previewUrl}
                className="w-full h-full border-0 bg-white rounded"
                title="PDF Preview"
              />
            )}

            {!isGenerating && !isLoadingDefaultTemplate && !shownError && !previewUrl && (
              <div className="flex items-center justify-center h-full">
                <div className="text-center">
                  <p className="text-gray-600 mb-4">No preview available</p>
                  <Button
                    variant="primary"
                    onClick={() => void handleGeneratePreview({ forceRevalidate: true })}
                  >
                    Generate Preview
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-between items-center pt-4 border-t">
            <div className="text-sm text-gray-600">
              Preview for: <span className="font-semibold">{job.title}</span>
              {selectedTemplate && (
                <> using template: <span className="font-semibold">{selectedTemplate.name}</span></>
              )}
            </div>
            
            <div className="flex gap-2">
              {showInstrumentSelect && (
                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <span>Instrument</span>
                  <select
                    className="h-9 max-w-xs rounded-md border border-gray-300 bg-white px-2 text-sm"
                    value={effectiveEquipmentIndex ?? 0}
                    onChange={(e) => handleInstrumentChange(Number(e.target.value))}
                    disabled={isGenerating || isLoadingDefaultTemplate}
                  >
                    {(job.equipment ?? []).map((eq, i) => (
                      <option key={i} value={i}>
                        {instrumentOptionLabel(eq, i)}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <Button variant="secondary" onClick={handleClose}>
                Close
              </Button>
              {selectedTemplate && (
                <Button
                  variant="secondary"
                  onClick={() => setShowTemplateSelector(true)}
                  disabled={isGenerating || isLoadingDefaultTemplate}
                >
                  Change Template
                </Button>
              )}
              <Button
                variant="secondary"
                icon={<PrinterIcon />}
                onClick={handlePrint}
                disabled={!previewUrl || isGenerating || isLoadingDefaultTemplate}
              >
                Print
              </Button>
              <Button
                variant="primary"
                icon={<DownloadIcon />}
                onClick={handleDownload}
                disabled={!previewUrl || isGenerating || isLoadingDefaultTemplate}
              >
                Download PDF
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Template Selector Modal (scoped to jobs + global) */}
      <TemplateSelectorModal
        isOpen={showTemplateSelector}
        onClose={() => {
          setShowTemplateSelector(false);
          if (!selectedTemplate) {
            // If no template was ever selected, close the main modal
            onClose();
          }
        }}
        onSelect={handleTemplateSelect}
        scope="jobs"
        onCreateNew={() => {
          setShowTemplateSelector(false);
          setShowBuilder(true);
        }}
      />

      {/* Template Builder — lets users create a new jobs-scoped template inline.
          Mounted only while open: the builder is heavyweight and requires AuthProvider. */}
      {showBuilder && (
        <PdfTemplateBuilderModal
          isOpen={showBuilder}
          onClose={() => setShowBuilder(false)}
          initialScope="jobs"
          onSave={() => {
            setShowBuilder(false);
            setShowTemplateSelector(true);
          }}
        />
      )}

      {/* Missing Data Warning Modal */}
      <MissingDataWarningModal
        isOpen={showMissingDataWarning}
        missingData={localMissingData.length > 0 ? localMissingData : missingData}
        onContinue={handleContinueWithNA}
        onCancel={handleCancel}
      />
    </>
  );
};
