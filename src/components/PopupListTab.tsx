import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../hooks/useToast';
import {
  loadPopupList,
  addPopupItem,
  updatePopupItem,
  deletePopupItem,
  loadHiddenValues,
  hidePopupValue,
  type PopupListItem,
} from '../services/popupListService';
import {
  popupCandidates,
  jobPopupCandidates,
  findUnlistedValues,
  isJobPopupList,
  itemLabelInSentence,
  type PopupListDef,
  type JobPopupListDef,
  type JobPopupSource,
} from '../services/popupLists';
import type { InstrumentFields } from '../services/customerInstrumentList';
import type { CustomerEquipmentRow } from '../services/customerEquipmentHistory';

/**
 * Phase 68F — one tab of the Pop-up Lists screen (R34–R37).
 *
 * Top: the list itself — add / edit / delete names by hand, behaving like
 * ManufacturerListSettingsModal. Below: "Found in Register — not in list" —
 * values already typed in saved instruments (and, for manufacturer / model,
 * in old jobs) that the list does not have yet, each with Add and Hide.
 *
 * Phase 70A — a job list (Unit, Accessories, SoC requirements, Decision rule)
 * finds its values in `jobs` instead: "Found in Jobs — not in list". A
 * multi-line job list adds / edits in a textarea and shows line breaks (R10).
 */
export interface PopupListTabProps {
  list: PopupListDef | JobPopupListDef;
  /** Register lists only. */
  instruments?: ReadonlyArray<Partial<InstrumentFields>>;
  /** Register lists only. */
  rows?: ReadonlyArray<Partial<Pick<CustomerEquipmentRow, 'manufacturer' | 'model'>>>;
  /** Job lists only (Phase 70A). */
  jobs?: ReadonlyArray<JobPopupSource>;
  /** Whether the source (register lists: instruments + job rows; job lists: jobs) has loaded. Default 'ready'. */
  registerState?: 'loading' | 'ready' | 'error';
}

const NO_INSTRUMENTS: ReadonlyArray<Partial<InstrumentFields>> = [];
const NO_ROWS: ReadonlyArray<Partial<Pick<CustomerEquipmentRow, 'manufacturer' | 'model'>>> = [];
const NO_JOBS: ReadonlyArray<JobPopupSource> = [];

export const PopupListTab: React.FC<PopupListTabProps> = ({
  list,
  instruments = NO_INSTRUMENTS,
  rows = NO_ROWS,
  jobs = NO_JOBS,
  registerState = 'ready',
}) => {
  const jobList = isJobPopupList(list) ? list : null;
  const multiline = jobList?.multiline === true;
  const { currentUser } = useAuth();
  const { success, error: showError } = useToast();
  const [items, setItems] = useState<PopupListItem[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [listError, setListError] = useState(false);
  const [hiddenError, setHiddenError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newItemValue, setNewItemValue] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [busyValue, setBusyValue] = useState<string | null>(null);

  const itemLabel = list.itemLabel;
  const itemLower = itemLabelInSentence(itemLabel);

  /** "Name already exists" → "Manufacturer name already exists". */
  const labelled = (message: string | undefined, fallback: string) => {
    if (!message) return fallback;
    return message.startsWith('Name ') ? `${itemLabel} name ${message.slice(5)}` : message;
  };

  const reload = useCallback(async () => {
    const [listResult, hiddenResult] = await Promise.allSettled([
      loadPopupList(list.collection),
      loadHiddenValues(list.key),
    ]);
    if (listResult.status === 'fulfilled') {
      setItems(listResult.value);
      setListError(false);
    } else {
      console.error(`Error loading ${list.collection}:`, listResult.reason);
      setListError(true);
    }
    if (hiddenResult.status === 'fulfilled') {
      setHidden(hiddenResult.value);
      setHiddenError(false);
    } else {
      console.error(`Error loading hidden values for ${list.key}:`, hiddenResult.reason);
      setHiddenError(true);
    }
    setLoading(false);
  }, [list.collection, list.key]);

  useEffect(() => {
    setLoading(true);
    reload();
  }, [reload]);

  const found = useMemo(
    () =>
      findUnlistedValues(
        jobList
          ? jobPopupCandidates(jobList.key, jobs)
          : popupCandidates((list as PopupListDef).key, instruments, rows),
        items.map((i) => i.name),
        hidden
      ),
    [jobList, list, jobs, instruments, rows, items, hidden]
  );

  const handleAdd = async () => {
    if (!newItemValue.trim()) {
      showError(`${itemLabel} name cannot be empty`);
      return;
    }
    try {
      await addPopupItem(list.collection, newItemValue.trim());
      setNewItemValue('');
      setIsAdding(false);
      await reload();
      success(`${itemLabel} item added successfully`);
    } catch (error: any) {
      showError(labelled(error?.message, `Failed to add ${itemLower} item`));
    }
  };

  const handleEdit = (item: PopupListItem) => {
    setEditingId(item.id);
    setEditValue(item.name);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editValue.trim()) {
      showError(`${itemLabel} name cannot be empty`);
      return;
    }
    try {
      await updatePopupItem(list.collection, id, editValue.trim());
      setEditingId(null);
      setEditValue('');
      await reload();
      success(`${itemLabel} item updated successfully`);
    } catch (error: any) {
      showError(labelled(error?.message, `Failed to update ${itemLower} item`));
    }
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditValue('');
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete "${name}"?`)) {
      return;
    }
    try {
      await deletePopupItem(list.collection, id);
      await reload();
      success(`${itemLabel} item deleted successfully`);
    } catch (error: any) {
      showError(labelled(error?.message, `Failed to delete ${itemLower} item`));
    }
  };

  const handleAddFound = async (value: string) => {
    setBusyValue(value);
    try {
      await addPopupItem(list.collection, value);
      success(`"${value}" added to ${list.label}`);
    } catch (error: any) {
      showError(labelled(error?.message, `Failed to add "${value}"`));
    } finally {
      await reload();
      setBusyValue(null);
    }
  };

  const handleHideFound = async (value: string) => {
    if (!window.confirm(`Hide "${value}" permanently? It will not be offered here again.`)) {
      return;
    }
    if (!currentUser?.uid) {
      showError('You must be signed in to hide a value');
      return;
    }
    setBusyValue(value);
    try {
      await hidePopupValue(list.key, value, currentUser.uid);
      success(`"${value}" hidden`);
    } catch (error: any) {
      showError(error?.message || `Failed to hide "${value}"`);
    } finally {
      await reload();
      setBusyValue(null);
    }
  };

  const renderFoundBody = () => {
    if (loading || registerState === 'loading') {
      return <p className="text-sm text-gray-500">Loading…</p>;
    }
    if (listError || hiddenError) {
      return (
        <p className="text-sm text-red-700">
          Could not load the list — found values are not shown.
        </p>
      );
    }
    if (registerState === 'error') {
      return (
        <p className="text-sm text-red-700">
          {jobList
            ? 'Could not load the jobs — found values are not shown.'
            : 'Could not load the Register — found values are not shown.'}
        </p>
      );
    }
    if (found.length === 0) {
      return <p className="text-sm text-gray-500">Nothing found.</p>;
    }
    return (
      <ul className="space-y-2 max-h-[320px] overflow-y-auto">
        {found.map((value) => (
          <li
            key={value}
            className="flex flex-wrap items-center gap-2 p-3 bg-white border border-amber-200 rounded-lg"
          >
            <span
              className={`flex-1 min-w-0 break-words text-sm font-medium text-gray-900${
                multiline ? ' whitespace-pre-line' : ''
              }`}
            >
              {value}
            </span>
            <button
              type="button"
              onClick={() => handleAddFound(value)}
              disabled={busyValue !== null}
              aria-label={`Add "${value}" to list`}
              className="px-3 py-1.5 rounded-lg border border-green-500 bg-green-50 hover:bg-green-100 text-green-700 text-sm font-medium transition-all duration-200 disabled:opacity-50"
            >
              Add to list
            </button>
            <button
              type="button"
              onClick={() => handleHideFound(value)}
              disabled={busyValue !== null}
              aria-label={`Hide "${value}"`}
              className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 text-sm font-medium transition-all duration-200 disabled:opacity-50"
            >
              Hide
            </button>
          </li>
        ))}
      </ul>
    );
  };

  return (
    <div className="p-6">
      {/* Info Message */}
      <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
        <p className="text-sm text-blue-800">
          Manage the list of {itemLower} values offered as pop-ups in forms. Deleting or editing a name here never
          changes instrument or job data.
        </p>
      </div>

      {/* Add New Item */}
      <div className="mb-6">
        {!isAdding ? (
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className="flex items-center space-x-2 px-4 py-2 rounded-lg border border-primary-500 bg-primary-600 hover:bg-primary-700 text-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            <span className="text-sm font-medium">Add {itemLabel}</span>
          </button>
        ) : (
          <div className={`flex ${multiline ? 'items-start' : 'items-center'} space-x-2`}>
            {multiline ? (
              <textarea
                value={newItemValue}
                onChange={(e) => setNewItemValue(e.target.value)}
                onKeyDown={(e) => {
                  // Enter makes a new line (R10); the Save button adds.
                  if (e.key === 'Escape') {
                    setIsAdding(false);
                    setNewItemValue('');
                  }
                }}
                placeholder={`Enter ${itemLower}`}
                rows={4}
                className="input flex-1 resize-y"
                autoFocus
              />
            ) : (
              <input
                type="text"
                value={newItemValue}
                onChange={(e) => setNewItemValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleAdd();
                  } else if (e.key === 'Escape') {
                    setIsAdding(false);
                    setNewItemValue('');
                  }
                }}
                placeholder={`Enter ${itemLower} name`}
                className="input flex-1"
                autoFocus
              />
            )}
            <button
              type="button"
              onClick={handleAdd}
              className="px-4 py-2 rounded-lg border border-green-500 bg-green-600 hover:bg-green-700 text-white transition-all duration-200"
              title="Save"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsAdding(false);
                setNewItemValue('');
              }}
              className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-all duration-200"
              title="Cancel"
            >
              <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}
      </div>

      {/* The list */}
      {loading ? (
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      ) : listError ? (
        <div className="text-center py-8 text-red-700">
          <p className="text-sm">Failed to load the {itemLower} list.</p>
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <p className="text-sm">No {itemLower} items found. Add your first item above.</p>
        </div>
      ) : (
        <div className="space-y-2 max-h-[400px] overflow-y-auto" data-testid="popup-list-items">
          {items.map((item) => (
            <div
              key={item.id}
              className={`flex ${multiline ? 'items-start' : 'items-center'} space-x-2 p-3 bg-white border border-gray-200 rounded-lg hover:border-gray-300 transition-colors`}
            >
              {editingId === item.id ? (
                <>
                  {multiline ? (
                    <textarea
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        // Enter makes a new line (R10); the Save button saves.
                        if (e.key === 'Escape') {
                          handleCancelEdit();
                        }
                      }}
                      rows={4}
                      className="input flex-1 resize-y"
                      autoFocus
                    />
                  ) : (
                    <input
                      type="text"
                      value={editValue}
                      onChange={(e) => setEditValue(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleSaveEdit(item.id);
                        } else if (e.key === 'Escape') {
                          handleCancelEdit();
                        }
                      }}
                      className="input flex-1"
                      autoFocus
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => handleSaveEdit(item.id)}
                    className="px-3 py-1.5 rounded-lg border border-green-500 bg-green-600 hover:bg-green-700 text-white transition-all duration-200"
                    title="Save"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-all duration-200"
                    title="Cancel"
                  >
                    <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </>
              ) : (
                <>
                  <div
                    className={`flex-1 min-w-0 break-words text-sm font-medium text-gray-900${
                      multiline ? ' whitespace-pre-line' : ''
                    }`}
                  >
                    {item.name}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleEdit(item)}
                    className="px-3 py-1.5 rounded-lg border border-blue-500 bg-blue-50 hover:bg-blue-100 text-blue-700 transition-all duration-200"
                    title="Edit"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id, item.name)}
                    className="px-3 py-1.5 rounded-lg border border-red-500 bg-red-50 hover:bg-red-100 text-red-700 transition-all duration-200"
                    title="Delete"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Found in Register / Jobs — not in list (68F R36 / R37; 70A R7) */}
      <section className="mt-8 pt-6 border-t border-gray-200" data-testid="popup-found-section">
        <h3 className="text-base font-semibold text-gray-900">
          {jobList ? 'Found in Jobs — not in list' : 'Found in Register — not in list'}
        </h3>
        <p className="text-xs text-gray-500 mt-1 mb-3">
          {jobList
            ? `${itemLabel} values typed in jobs that this list does not have yet.`
            : (list as PopupListDef).fromJobRows
              ? `${itemLabel} values typed in saved instruments or old jobs that this list does not have yet.`
              : `${itemLabel} values typed in saved instruments that this list does not have yet.`}
        </p>
        {renderFoundBody()}
      </section>
    </div>
  );
};
