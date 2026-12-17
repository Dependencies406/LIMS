/**
 * PDF Template Builder — Preview PDF (Phase 89A)
 *
 * Shows the template AS ON SCREEN (the caller passes getCurrentTemplate(), saved or not)
 * rendered with an existing job / staff member / record picked from the database.
 * View only: no download, no print. Read-only: nothing here writes — every call is a
 * read or a render through the module's existing print service:
 *   - jobs:      pdfTemplateRenderer.renderTemplate (same options as TemplateBasedPdfPreviewModal)
 *   - staff:     staffPdfService.generatePdfBlob
 *   - documents: documentsTemplatePrintService.generatePdfBlob
 *   - records:   recordTemplatePrintService.generatePdfBlob — never the layout services
 *                (certificateLayoutService / dataRecordLayoutService), so a preview cannot
 *                lock an Approved record's layout (Phase 50G2).
 *
 * Owner ruling A (2026-12-07): a Draft record is first evaluated the way Commit would
 * evaluate it (calibrationRecordService.buildDraftPreview — reads only), as the record
 * print screen does, so its calculated values are filled in.
 *
 * Phase 89B: "Fill with" offers Sample data [placeholders] in every module (owner B2): the
 * template is rendered with buildPlaceholderContext (fields print `[field name]`, tables
 * 3 rows of `[column name]`) through pdfTemplateRenderer.renderTemplateWithContext. It is
 * chosen automatically, once, when the panel opens with nothing to pick (never for the
 * document index). Jobs are listed by job number, highest first (owner B1).
 *
 * Phase 99B: the three Equipment forms render through equipmentTemplatePrintService.generatePdfBlob:
 *   - equipmentRegister:      every piece of equipment, sorted by Equipment ID (kind 'register');
 *   - equipmentControlRecord: the chosen equipment + equipmentService.getCalibrationEvents (kind 'record');
 *   - equipmentUsageLog:      the chosen equipment + equipmentService.getUsageLogs, all dates (kind 'usageLog').
 * The equipment list is read once (equipmentService.getAllEquipment); every call only reads.
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PdfTemplate } from '../modules/pdf-template-builder/types';
import { scopeLabel, type TemplateModuleScope } from '../modules/pdf-template-builder/templateModules';
import type { CalibrationRecord, Equipment, EquipmentRecord, Job, User } from '../types';
import { templateUsesSingleEquipmentFields } from './TemplateBasedPdfPreviewModal';
import { pdfTemplateRenderer } from '../services/pdfTemplateRenderer';
import { staffPdfService } from '../services/staffPdfService';
import { documentsTemplatePrintService } from '../services/documentsTemplatePrintService';
import { recordTemplatePrintService } from '../services/recordTemplatePrintService';
import { jobService } from '../services/jobService';
import { userService } from '../services/userService';
import { trainingRecordService } from '../services/trainingRecordService';
import { calibrationRecordService } from '../services/calibrationRecordService';
import { equipmentService } from '../services/equipmentControlService';
import { equipmentTemplatePrintService } from '../services/equipmentTemplatePrintService';
import { Button } from './common';

export interface PdfTemplateBuilderPreviewPanelProps {
  /** The template to render, exactly as it is in the builder (unsaved edits included). */
  template: PdfTemplate;
  onClose: () => void;
}

/** Appended to the blob URL: the browser's PDF viewer shows no toolbar (no download / print buttons). */
export const PREVIEW_VIEWER_PARAMS = '#toolbar=0&navpanes=0';

type Loadable<T> = { state: 'idle' | 'loading' } | { state: 'ready'; items: T[] } | { state: 'error'; message: string };

const messageOf = (err: unknown, fallback: string): string => {
  const message = err instanceof Error ? err.message : typeof err === 'string' ? err : '';
  return message.trim() || fallback;
};

/** A Date from a Date, an ISO string or a Firestore Timestamp-like value; null when there is none. */
function toDate(value: unknown): Date | null {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof (value as { toDate?: unknown }).toDate === 'function') return (value as { toDate: () => Date }).toDate();
  const d = new Date(value as string | number);
  return Number.isNaN(d.getTime()) ? null : d;
}

const timeOf = (value: unknown): number => toDate(value)?.getTime() ?? 0;

const pad = (n: number) => String(n).padStart(2, '0');
const formatDate = (value: unknown): string => {
  const d = toDate(value);
  return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : '';
};

/** "<job number> — <customer>". */
const jobLabel = (job: Job): string =>
  [job.jobId || job.id, job.customerName || job.customerCode].filter(Boolean).join(' — ');

/** "Item N – <name> (S/N <serial>)", leaving out the empty parts. */
const itemLabel = (eq: Partial<Equipment> | undefined, index: number): string => {
  const name = String(eq?.name ?? '').trim();
  const serial = String(eq?.serialNumber ?? '').trim();
  return [`Item ${index + 1}`, name && `– ${name}`, serial && `(S/N ${serial})`].filter(Boolean).join(' ');
};

const userLabel = (u: User): string => {
  const name = `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim() || u.displayName || u.email;
  return u.isActive === false ? `${name} (inactive)` : name;
};

/** The record's own date: committed, else created. */
const recordDate = (r: CalibrationRecord): unknown => r.committedAt ?? r.createdAt;

/** "<certificate number> · <status> · <date>". */
const recordLabel = (r: CalibrationRecord): string => {
  const number = r.contextSnapshot?.item?.certificateNumber || r.recordNumber || 'No certificate number';
  return [number, r.status, formatDate(recordDate(r))].filter(Boolean).join(' · ');
};

/** Phase 99B: "<Equipment ID> — <name>". */
const equipmentLabel = (e: EquipmentRecord): string => [e.id, e.name].filter(Boolean).join(' — ');

/** Phase 99B: "Preview of:" for the register. */
const REGISTER_LABEL = 'Equipment register';

const EMPTY_TEXT = {
  jobs: 'No jobs to preview with yet.',
  staff: 'No staff to preview with yet.',
  records: 'No records to preview with yet.',
  equipment: 'No equipment to preview with yet.',
} as const;

const selectClass = 'h-8 max-w-xs rounded border border-gray-300 bg-white px-2 text-sm text-gray-900';

type FillWith = 'existing' | 'sample';

/** "Preview of:" for a sample render; also the Fill with option's text. */
const SAMPLE_LABEL = 'Sample data [placeholders]';

export const PdfTemplateBuilderPreviewPanel: React.FC<PdfTemplateBuilderPreviewPanelProps> = ({ template, onClose }) => {
  const scope = template.scope as TemplateModuleScope;
  const isRecordScope = scope === 'calibrationRecords' || scope === 'calibrationDataRecords';
  const needsJobs = scope === 'jobs' || isRecordScope;
  // Phase 99B: the three Equipment forms.
  const isEquipmentScope =
    scope === 'equipmentRegister' || scope === 'equipmentControlRecord' || scope === 'equipmentUsageLog';

  const [jobs, setJobs] = useState<Loadable<Job>>({ state: 'idle' });
  const [users, setUsers] = useState<Loadable<User>>({ state: 'idle' });
  const [records, setRecords] = useState<Loadable<CalibrationRecord>>({ state: 'idle' });
  const [labEquipment, setLabEquipment] = useState<Loadable<EquipmentRecord>>({ state: 'idle' });
  const [labEquipmentId, setLabEquipmentId] = useState('');

  const [jobSearch, setJobSearch] = useState('');
  const [jobId, setJobId] = useState('');
  const [equipmentIndex, setEquipmentIndex] = useState(0);
  const [itemId, setItemId] = useState('');
  const [recordId, setRecordId] = useState('');
  const [userUid, setUserUid] = useState('');

  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [shownFor, setShownFor] = useState('');
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  /** What Commit would still refuse for a previewed draft (shown above the PDF, as on the record screen). */
  const [draftIssues, setDraftIssues] = useState<string[]>([]);

  const pdfUrlRef = useRef<string | null>(null);
  const renderEpochRef = useRef(0);
  const mountedRef = useRef(true);

  // Phase 89B: existing data or sample data [placeholders]. The automatic choice is made
  // once, when the pick lists first show there is nothing to pick; after that (or once the
  // user changes the select) it never flips by itself. The document index never auto-selects.
  const [fillWith, setFillWith] = useState<FillWith>('existing');
  const [autoMessage, setAutoMessage] = useState<string | null>(null);
  const autoChoiceRef = useRef<'pending' | 'done'>(scope === 'documents' ? 'done' : 'pending');
  /** Records: "<default job id>|<its first item id>", the records that decide the automatic choice. */
  const defaultRecordKeyRef = useRef('');
  const chooseAutomatically = (sample: boolean, message?: string) => {
    if (autoChoiceRef.current !== 'pending') return;
    autoChoiceRef.current = 'done';
    if (sample) {
      setFillWith('sample');
      setAutoMessage(message ?? null);
    }
  };

  // Revoke the last PDF on close.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      renderEpochRef.current += 1;
      if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current);
      pdfUrlRef.current = null;
    };
  }, []);

  // The builder listens for Delete / Ctrl+Z / Ctrl+V … on window. While this panel is open
  // those keys must not change the template behind it: stop them before they get there.
  // Escape closes the panel.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      e.stopPropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  // Load the pick lists once (read only).
  useEffect(() => {
    let cancelled = false;
    if (needsJobs) {
      setJobs({ state: 'loading' });
      jobService
        .getAllJobs(false)
        .then((all) => {
          if (cancelled) return;
          // Owner B1: by job number, highest first (SCS-CAL-26054 above 26053 …).
          const items = [...all].sort((a, b) =>
            (b.jobId || b.id).localeCompare(a.jobId || a.id, undefined, { numeric: true, sensitivity: 'base' }));
          setJobs({ state: 'ready', items });
          if (items[0]) setJobId(items[0].id);
          const firstItem = items[0]?.equipment?.[0];
          if (items.length === 0) chooseAutomatically(true, EMPTY_TEXT.jobs);
          else if (scope === 'jobs') chooseAutomatically(false);
          else if (!firstItem?.id) chooseAutomatically(true, EMPTY_TEXT.records);
          else defaultRecordKeyRef.current = `${items[0].id}|${firstItem.id}`;
        })
        .catch((err) => {
          if (cancelled) return;
          setJobs({ state: 'error', message: messageOf(err, 'Failed to load jobs.') });
          chooseAutomatically(false);
        });
    }
    if (scope === 'staff') {
      setUsers({ state: 'loading' });
      userService
        .getAllUsers()
        .then((all) => {
          if (cancelled) return;
          const items = [...all].sort((a, b) => userLabel(a).localeCompare(userLabel(b)));
          setUsers({ state: 'ready', items });
          if (items[0]) setUserUid(items[0].uid);
          chooseAutomatically(items.length === 0, EMPTY_TEXT.staff);
        })
        .catch((err) => {
          if (cancelled) return;
          setUsers({ state: 'error', message: messageOf(err, 'Failed to load staff.') });
          chooseAutomatically(false);
        });
    }
    if (isEquipmentScope) {
      // Phase 99B: read once, by Equipment ID ascending (the job list's localeCompare options).
      setLabEquipment({ state: 'loading' });
      equipmentService
        .getAllEquipment()
        .then((all) => {
          if (cancelled) return;
          const items = [...all].sort((a, b) =>
            a.id.localeCompare(b.id, undefined, { numeric: true, sensitivity: 'base' }));
          setLabEquipment({ state: 'ready', items });
          if (items[0]) setLabEquipmentId(items[0].id);
          chooseAutomatically(items.length === 0, EMPTY_TEXT.equipment);
        })
        .catch((err) => {
          if (cancelled) return;
          setLabEquipment({ state: 'error', message: messageOf(err, 'Failed to load equipment.') });
          chooseAutomatically(false);
        });
    }
    return () => {
      cancelled = true;
    };
  }, [needsJobs, scope, isEquipmentScope]);

  const jobList = jobs.state === 'ready' ? jobs.items : [];
  const job = jobList.find((j) => j.id === jobId) ?? null;
  const equipment = job?.equipment ?? [];

  /** Jobs matching the search (job number or customer); the chosen job always stays in the list. */
  const shownJobs = useMemo(() => {
    const q = jobSearch.trim().toLowerCase();
    if (!q) return jobList;
    return jobList.filter(
      (j) =>
        j.id === jobId ||
        [j.jobId, j.customerName, j.customerCode].some((v) => String(v ?? '').toLowerCase().includes(q)),
    );
  }, [jobList, jobSearch, jobId]);

  // Jobs: the instrument choice, as TemplateBasedPdfPreviewModal offers it.
  const offersInstrumentChoice = scope === 'jobs' && equipment.length > 1 && templateUsesSingleEquipmentFields(template);
  const selectedEquipmentIndex = offersInstrumentChoice ? equipmentIndex : undefined;

  // Records: a new job → its first item.
  useEffect(() => {
    if (!isRecordScope) return;
    setItemId(equipment[0]?.id ?? '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecordScope, jobId]);

  // Records: the chosen item's records, voided left out, newest first (read only).
  useEffect(() => {
    if (!isRecordScope) return;
    setRecordId('');
    // Phase 92: no job → the records are not shown; stay 'idle' so the first render after the
    // jobs load says "Loading records…", not a passing "No records" (Fill with not chosen yet).
    if (!job) {
      setRecords({ state: 'idle' });
      return;
    }
    // Phase 92: a new job's first item is set by the effect above one render later; until then
    // show "Loading records…", not a passing "No records" (Fill with has not been chosen yet).
    if (!itemId && equipment[0]?.id) {
      setRecords({ state: 'loading' });
      return;
    }
    if (!itemId) {
      setRecords({ state: 'ready', items: [] });
      return;
    }
    let cancelled = false;
    setRecords({ state: 'loading' });
    calibrationRecordService
      .getRecordsForItem(job.id, itemId)
      .then((all) => {
        if (cancelled) return;
        const items = all
          .filter((r) => r.status !== 'voided')
          .sort((a, b) => timeOf(recordDate(b)) - timeOf(recordDate(a)));
        setRecords({ state: 'ready', items });
        if (items[0]) setRecordId(items[0].id);
        // Only the default job's first item decides; any other means the user already chose.
        if (`${job.id}|${itemId}` === defaultRecordKeyRef.current) {
          chooseAutomatically(items.length === 0, EMPTY_TEXT.records);
        } else {
          chooseAutomatically(false);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setRecords({ state: 'error', message: messageOf(err, 'Failed to load records.') });
        chooseAutomatically(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecordScope, job?.id, itemId]);

  const userList = users.state === 'ready' ? users.items : [];
  const user = userList.find((u) => u.uid === userUid) ?? null;
  const recordList = records.state === 'ready' ? records.items : [];
  const record = recordList.find((r) => r.id === recordId) ?? null;
  const labEquipmentList = labEquipment.state === 'ready' ? labEquipment.items : [];
  const chosenEquipment = labEquipmentList.find((e) => e.id === labEquipmentId) ?? null;

  const canPreview =
    !rendering &&
    (fillWith === 'sample' ||
      scope === 'documents' ||
      (scope === 'jobs' && !!job) ||
      (scope === 'staff' && !!user) ||
      (isRecordScope && !!record) ||
      (scope === 'equipmentRegister' && labEquipmentList.length > 0) ||
      ((scope === 'equipmentControlRecord' || scope === 'equipmentUsageLog') && !!chosenEquipment));

  const showPdf = useCallback((blob: Blob, label: string) => {
    const url = URL.createObjectURL(blob);
    if (pdfUrlRef.current) URL.revokeObjectURL(pdfUrlRef.current);
    pdfUrlRef.current = url;
    setPdfUrl(url);
    setShownFor(label);
  }, []);

  const handlePreview = async () => {
    if (!canPreview) return;
    const epoch = ++renderEpochRef.current;
    setRendering(true);
    setRenderError(null);
    setDraftIssues([]);
    try {
      let blob: Blob;
      let label: string;
      let issues: string[] = [];
      if (fillWith === 'sample') {
        // Loaded on first use: the sample context reads the template only (and the real company).
        const { buildPlaceholderContext } = await import('../modules/pdf-template-builder/previewPlaceholders');
        const { context } = await buildPlaceholderContext(template);
        const result = await pdfTemplateRenderer.renderTemplateWithContext(template, context, {
          showMissingDataAsNA: true,
          missingDataLabel: '-',
        });
        blob = result.pdf.output('blob') as Blob;
        label = SAMPLE_LABEL;
      } else if (scope === 'jobs' && job) {
        const result = await pdfTemplateRenderer.renderTemplate(template, job, {
          showMissingDataAsNA: true,
          missingDataLabel: '-',
          selectedEquipmentIndex,
        });
        blob = result.pdf.output('blob') as Blob;
        label = offersInstrumentChoice
          ? `${jobLabel(job)}, ${itemLabel(equipment[equipmentIndex], equipmentIndex)}`
          : jobLabel(job);
      } else if (scope === 'staff' && user) {
        const trainingRecords = await trainingRecordService.getRecordsForStaff(user.uid);
        ({ blob } = await staffPdfService.generatePdfBlob(template, user, trainingRecords, { continueWithNA: true }));
        label = userLabel(user);
      } else if (scope === 'documents') {
        ({ blob } = await documentsTemplatePrintService.generatePdfBlob(template, { continueWithNA: true }));
        label = 'Document index';
      } else if (isRecordScope && record) {
        let printed = record;
        if (record.status === 'draft') {
          const preview = await calibrationRecordService.buildDraftPreview(record);
          printed = preview.record;
          issues = preview.issues;
        }
        ({ blob } = await recordTemplatePrintService.generatePdfBlob(template, printed, {
          continueWithNA: true,
          document: scope === 'calibrationDataRecords' ? 'dataRecord' : 'certificate',
        }));
        label = recordLabel(record);
      } else if (scope === 'equipmentRegister' && labEquipmentList.length > 0) {
        ({ blob } = await equipmentTemplatePrintService.generatePdfBlob(
          template, { kind: 'register', equipment: labEquipmentList }, { continueWithNA: true }));
        label = REGISTER_LABEL;
      } else if (scope === 'equipmentControlRecord' && chosenEquipment) {
        const calibrationEvents = await equipmentService.getCalibrationEvents(chosenEquipment.id);
        ({ blob } = await equipmentTemplatePrintService.generatePdfBlob(
          template, { kind: 'record', equipment: chosenEquipment, calibrationEvents }, { continueWithNA: true }));
        label = equipmentLabel(chosenEquipment);
      } else if (scope === 'equipmentUsageLog' && chosenEquipment) {
        // No dates: the period prints "All dates".
        const logs = await equipmentService.getUsageLogs(chosenEquipment.id);
        ({ blob } = await equipmentTemplatePrintService.generatePdfBlob(
          template, { kind: 'usageLog', equipment: chosenEquipment, logs }, { continueWithNA: true }));
        label = equipmentLabel(chosenEquipment);
      } else {
        return;
      }
      if (!mountedRef.current || epoch !== renderEpochRef.current) return;
      showPdf(blob, label);
      setDraftIssues(issues);
    } catch (err) {
      if (!mountedRef.current || epoch !== renderEpochRef.current) return;
      console.error('[PDF Template Builder] Preview failed:', err);
      setRenderError(messageOf(err, 'The PDF could not be generated.'));
    } finally {
      if (mountedRef.current && epoch === renderEpochRef.current) setRendering(false);
    }
  };

  // ── Pickers ──────────────────────────────────────────────────────────────────

  const loadingText = (text: string) => <span className="text-sm text-gray-600">{text}</span>;
  const errorText = (message: string) => (
    <span role="alert" className="text-sm text-red-700">{message}</span>
  );
  const emptyText = (text: string) => <span className="text-sm text-gray-700">{text}</span>;

  const jobPicker = () => {
    if (jobs.state === 'loading' || jobs.state === 'idle') return loadingText('Loading jobs…');
    if (jobs.state === 'error') return errorText(jobs.message);
    if (jobList.length === 0) return emptyText(EMPTY_TEXT.jobs);
    return (
      <>
        <input
          type="search"
          value={jobSearch}
          onChange={(e) => setJobSearch(e.target.value)}
          placeholder="Search job number or customer"
          aria-label="Search jobs"
          className="h-8 w-56 rounded border border-gray-300 px-2 text-sm text-gray-900"
        />
        <label className="flex items-center gap-1 text-sm text-gray-700">
          Job
          <select
            aria-label="Job"
            className={selectClass}
            value={jobId}
            onChange={(e) => {
              setJobId(e.target.value);
              setEquipmentIndex(0);
            }}
          >
            {shownJobs.map((j) => (
              <option key={j.id} value={j.id}>{jobLabel(j)}</option>
            ))}
          </select>
        </label>
      </>
    );
  };

  const pickers = () => {
    if (scope === 'documents') {
      return <span className="text-sm text-gray-700">The document index is printed as it is now.</span>;
    }
    if (scope === 'staff') {
      if (users.state === 'loading' || users.state === 'idle') return loadingText('Loading staff…');
      if (users.state === 'error') return errorText(users.message);
      if (userList.length === 0) return emptyText(EMPTY_TEXT.staff);
      return (
        <label className="flex items-center gap-1 text-sm text-gray-700">
          Staff
          <select aria-label="Staff" className={selectClass} value={userUid} onChange={(e) => setUserUid(e.target.value)}>
            {userList.map((u) => (
              <option key={u.uid} value={u.uid}>{userLabel(u)}</option>
            ))}
          </select>
        </label>
      );
    }
    if (scope === 'jobs') {
      return (
        <>
          {jobPicker()}
          {offersInstrumentChoice && (
            <label className="flex items-center gap-1 text-sm text-gray-700">
              Instrument
              <select
                aria-label="Instrument"
                className={selectClass}
                value={equipmentIndex}
                onChange={(e) => setEquipmentIndex(Number(e.target.value))}
              >
                {equipment.map((eq, i) => (
                  <option key={eq.id ?? i} value={i}>{itemLabel(eq, i)}</option>
                ))}
              </select>
            </label>
          )}
        </>
      );
    }
    if (isEquipmentScope) {
      // Phase 99B: the register prints every piece of equipment; the other two pick one.
      if (labEquipment.state === 'loading' || labEquipment.state === 'idle') return loadingText('Loading equipment…');
      if (labEquipment.state === 'error') return errorText(labEquipment.message);
      if (labEquipmentList.length === 0) return emptyText(EMPTY_TEXT.equipment);
      if (scope === 'equipmentRegister') {
        return <span className="text-sm text-gray-700">All equipment, sorted by Equipment ID.</span>;
      }
      return (
        <label className="flex items-center gap-1 text-sm text-gray-700">
          Equipment
          <select
            aria-label="Equipment"
            className={selectClass}
            value={labEquipmentId}
            onChange={(e) => setLabEquipmentId(e.target.value)}
          >
            {labEquipmentList.map((eq) => (
              <option key={eq.id} value={eq.id}>{equipmentLabel(eq)}</option>
            ))}
          </select>
        </label>
      );
    }
    // Records: job → item → record.
    return (
      <>
        {jobPicker()}
        {jobs.state === 'ready' && job && (
          equipment.length === 0 ? (
            emptyText(EMPTY_TEXT.records)
          ) : (
            <>
              <label className="flex items-center gap-1 text-sm text-gray-700">
                Item
                <select aria-label="Item" className={selectClass} value={itemId} onChange={(e) => setItemId(e.target.value)}>
                  {equipment.map((eq, i) => (
                    <option key={eq.id ?? i} value={eq.id}>{itemLabel(eq, i)}</option>
                  ))}
                </select>
              </label>
              {records.state === 'loading' || records.state === 'idle'
                ? loadingText('Loading records…')
                : records.state === 'error'
                  ? errorText(records.message)
                  : recordList.length === 0
                    ? emptyText(EMPTY_TEXT.records)
                    : (
                      <label className="flex items-center gap-1 text-sm text-gray-700">
                        Record
                        <select aria-label="Record" className={selectClass} value={recordId} onChange={(e) => setRecordId(e.target.value)}>
                          {recordList.map((r) => (
                            <option key={r.id} value={r.id}>{recordLabel(r)}</option>
                          ))}
                        </select>
                      </label>
                    )}
            </>
          )
        )}
      </>
    );
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ zIndex: 70, backgroundColor: 'rgba(0,0,0,0.6)', fontFamily: 'inherit' }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Preview PDF"
        className="bg-white rounded-lg shadow-xl flex flex-col"
        style={{ width: '95vw', height: '92vh' }}
      >
        <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-gray-900 truncate">
              Preview PDF — {template.name?.trim() || 'Untitled Template'}
            </h3>
            <p className="text-xs text-gray-600">
              {scopeLabel(scope)} · the template as it is on screen (unsaved changes included). Nothing is saved.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={onClose}>Close</Button>
        </div>

        <div className="px-4 py-2 border-b border-gray-200 flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1 text-sm text-gray-700">
            Fill with
            <select
              aria-label="Fill with"
              className={selectClass}
              value={fillWith}
              onChange={(e) => {
                autoChoiceRef.current = 'done';
                setFillWith(e.target.value as FillWith);
              }}
            >
              <option value="existing">Existing data</option>
              <option value="sample">{SAMPLE_LABEL}</option>
            </select>
          </label>
          {fillWith === 'existing' ? pickers() : autoMessage && emptyText(autoMessage)}
          <Button variant="primary" size="sm" onClick={() => void handlePreview()} disabled={!canPreview} loading={rendering}>
            Preview
          </Button>
        </div>

        {draftIssues.length > 0 && !renderError && (
          <div className="mx-4 mt-2 rounded border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <p className="font-semibold">Draft — Commit would still refuse this record:</p>
            <ul className="list-disc pl-5">
              {draftIssues.map((issue, i) => (
                <li key={i}>{issue}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex-1 min-h-0 p-2 bg-gray-100 m-2 rounded">
          {rendering ? (
            <div className="h-full flex items-center justify-center">
              <p role="status" className="text-sm text-gray-600">Generating preview…</p>
            </div>
          ) : renderError ? (
            <div className="h-full flex items-center justify-center">
              <p role="alert" className="text-sm text-red-700 max-w-xl text-center break-words">{renderError}</p>
            </div>
          ) : pdfUrl ? (
            <div className="h-full flex flex-col">
              <p className="text-xs text-gray-600 mb-1">Preview of: {shownFor}</p>
              <iframe
                src={`${pdfUrl}${PREVIEW_VIEWER_PARAMS}`}
                title="PDF template preview"
                className="w-full flex-1 border-0 bg-white rounded"
              />
            </div>
          ) : (
            <div className="h-full flex items-center justify-center">
              <p className="text-sm text-gray-600">Choose what to fill the template with, then press Preview.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
