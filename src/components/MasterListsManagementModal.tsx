import React, { useEffect, useMemo, useState } from 'react';
import { CalibrationMethodListSettingsModal } from './CalibrationMethodListSettingsModal';
import { PopupListTab } from './PopupListTab';
import { POPUP_LISTS, JOB_POPUP_LISTS, type PopupListKey, type JobPopupListKey } from '../services/popupLists';
import { subscribeToAllCustomerInstruments } from '../services/customerInstrumentService';
import type { CustomerInstrument } from '../services/customerInstrumentList';
import { buildEquipmentRows } from '../services/customerEquipmentHistory';
import { useJobs } from '../hooks/useJobs';

/**
 * Phase 68F — the "Pop-up Lists" screen (R33–R37), opened from Settings.
 * Calibration methods keeps its own screen; the six other tabs are PopupListTab.
 * Manufacturers / Models are the same lists the Job form and Service Request read (R35).
 * Phase 70A — four job lists follow (Unit, Accessories, SoC requirements, Decision rule);
 * their found values come from the jobs already loaded here by useJobs.
 */
export type MasterListsTab = 'methods' | PopupListKey | JobPopupListKey;

export interface MasterListsManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: MasterListsTab;
}

/** Short tab labels on small screens. */
const SHORT_LABELS: Record<MasterListsTab, string> = {
  methods: 'Methods',
  manufacturers: 'Mfr.',
  models: 'Models',
  equipmentName: 'Name',
  equipmentType: 'Type',
  softwareName: 'SW name',
  softwareVersion: 'SW ver.',
  unit: 'Unit',
  accessories: 'Acc.',
  socRequirement: 'SoC',
  decisionRule: 'Rule',
};

const TABS: { key: MasterListsTab; label: string }[] = [
  { key: 'methods', label: 'Calibration methods' },
  ...POPUP_LISTS.map((l) => ({ key: l.key as MasterListsTab, label: l.label })),
  ...JOB_POPUP_LISTS.map((l) => ({ key: l.key as MasterListsTab, label: l.label })),
];

export const MasterListsManagementModal: React.FC<MasterListsManagementModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'methods',
}) => {
  // The register subscriptions live in the inner component, so they run only while the screen is open.
  if (!isOpen) return null;
  return <PopupListsDialog onClose={onClose} initialTab={initialTab} />;
};

const PopupListsDialog: React.FC<{ onClose: () => void; initialTab: MasterListsTab }> = ({
  onClose,
  initialTab,
}) => {
  const [tab, setTab] = useState<MasterListsTab>(initialTab);

  // Register values for "Found in Register — not in list" (R36).
  const { jobs, loading: jobsLoading, error: jobsError } = useJobs();
  const rows = useMemo(() => buildEquipmentRows(jobs, new Date()), [jobs]);
  const [instruments, setInstruments] = useState<CustomerInstrument[]>([]);
  const [instrumentsLoaded, setInstrumentsLoaded] = useState(false);
  const [instrumentsError, setInstrumentsError] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToAllCustomerInstruments(
      (list) => {
        setInstruments(list);
        setInstrumentsLoaded(true);
        setInstrumentsError(false);
      },
      () => setInstrumentsError(true)
    );
    return unsubscribe;
  }, []);

  const registerState: 'loading' | 'ready' | 'error' =
    jobsError || instrumentsError ? 'error' : jobsLoading || !instrumentsLoaded ? 'loading' : 'ready';

  // Job lists (70A) depend on the jobs only; a failed jobs load shows an error, never every value as "not in list".
  const jobsState: 'loading' | 'ready' | 'error' = jobsError ? 'error' : jobsLoading ? 'loading' : 'ready';

  const activeList = POPUP_LISTS.find((l) => l.key === tab);
  const activeJobList = JOB_POPUP_LISTS.find((l) => l.key === tab);

  return (
    <div className="modal" onClick={onClose}>
      <div
        className="modal-content max-w-2xl max-h-[min(92vh,900px)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-20 flex-shrink-0 bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Pop-up Lists</h2>
              <p className="text-sm text-gray-600 mt-1">
                Values offered as pop-ups in forms. Add values found in the Register, or type them in.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex-shrink-0 text-gray-500 hover:text-gray-700 text-2xl leading-none px-1"
              aria-label="Close"
            >
              ×
            </button>
          </div>
          <div
            className="mt-4 flex flex-wrap rounded-lg bg-gray-100 p-1 gap-1"
            role="tablist"
            aria-label="Pop-up Lists"
          >
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                aria-label={t.label}
                onClick={() => setTab(t.key)}
                className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  tab === t.key
                    ? 'bg-white text-gray-900 shadow-sm ring-1 ring-gray-200/80'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <span className="hidden md:inline">{t.label}</span>
                <span className="md:hidden">{SHORT_LABELS[t.key]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto">
          <CalibrationMethodListSettingsModal
            embedded
            isOpen={tab === 'methods'}
            onClose={() => {}}
          />
          {activeList && (
            <PopupListTab
              key={activeList.key}
              list={activeList}
              instruments={instruments}
              rows={rows}
              registerState={registerState}
            />
          )}
          {activeJobList && (
            <PopupListTab
              key={activeJobList.key}
              list={activeJobList}
              jobs={jobs}
              registerState={jobsState}
            />
          )}
        </div>
      </div>
    </div>
  );
};
