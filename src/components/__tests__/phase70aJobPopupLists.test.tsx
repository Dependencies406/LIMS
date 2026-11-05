/** @vitest-environment jsdom */
/**
 * Phase 70A — Pop-up Lists: Unit, Accessories, SoC requirements, Decision rule
 * (rulings R3, R7, R9, R10 in docs/PHASE_70_STATUS.md).
 *  1–4  pure helpers in src/services/popupLists.ts (jobPopupCandidates, JOB_POPUP_LISTS)
 *  5–7  a job-list tab: "Found in Jobs — not in list", Add / Hide, multi-line box
 *  8    the modal: the 7 tabs of 68F, then the 4 job lists
 *  9–10 "SoC" keeps its capitals in the tab's messages (owner ruling 2026-11-05)
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react';

// ── In-memory stand-in for popupListService (as in the 68F test) ───────────
const store = vi.hoisted(() => ({
  lists: {} as Record<string, string[]>,
  hidden: {} as Record<string, string[]>,
}));

const svc = vi.hoisted(() => ({
  loadPopupList: vi.fn(async (collectionName: string) =>
    (store.lists[collectionName] ?? []).map((name, i) => ({ id: `${collectionName}-${i}`, name }))
  ),
  addPopupItem: vi.fn(async (collectionName: string, name: string) => {
    store.lists[collectionName] = [...(store.lists[collectionName] ?? []), name.trim()];
    return 'new-id';
  }),
  updatePopupItem: vi.fn(async () => {}),
  deletePopupItem: vi.fn(async () => {}),
  loadHiddenValues: vi.fn(async (listKey: string) => store.hidden[listKey] ?? []),
  hidePopupValue: vi.fn(async (listKey: string, value: string) => {
    store.hidden[listKey] = [...(store.hidden[listKey] ?? []), value.trim()];
  }),
}));

vi.mock('../../services/popupListService', () => svc);

vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({ currentUser: { uid: 'admin-uid' }, isAdmin: true }),
}));
const jobsStore = vi.hoisted(() => ({ jobs: [] as unknown[] }));
vi.mock('../../hooks/useJobs', () => ({
  useJobs: () => ({ jobs: jobsStore.jobs, loading: false, error: null }),
}));
vi.mock('../../services/customerInstrumentService', () => ({
  subscribeToAllCustomerInstruments: (cb: (list: unknown[]) => void) => {
    cb([]);
    return () => {};
  },
}));
vi.mock('../CalibrationMethodListSettingsModal', () => ({
  CalibrationMethodListSettingsModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div>Calibration methods body</div> : null,
}));

import {
  POPUP_LISTS,
  JOB_POPUP_LISTS,
  jobPopupCandidates,
  findUnlistedValues,
  itemLabelInSentence,
} from '../../services/popupLists';
import { PopupListTab } from '../PopupListTab';
import { MasterListsManagementModal } from '../MasterListsManagementModal';

const JOBS_HEADING = 'Found in Jobs — not in list';
const REGISTER_HEADING = 'Found in Register — not in list';

/** A job with only the fields jobPopupCandidates reads (plus what the modal's row builder touches). */
function job(fields: Record<string, unknown>) {
  return { id: 'j', jobId: 'J-1', customerCode: 'C1', status: 'Pending', equipment: [], ...fields };
}

function jobList(key: string) {
  const def = JOB_POPUP_LISTS.find((l) => l.key === key);
  if (!def) throw new Error(`no job list ${key}`);
  return def;
}

beforeEach(() => {
  store.lists = {};
  store.hidden = {};
  jobsStore.jobs = [];
  Object.values(svc).forEach((fn) => fn.mockClear());
});

afterEach(() => {
  cleanup();
});

describe('Phase 70A — jobPopupCandidates / JOB_POPUP_LISTS (pure)', () => {
  it('1 unit / accessories: the field of EVERY equipment item of every job; items without it skipped', () => {
    const jobs = [
      job({
        equipment: [
          { unit: 'kN', accessories: 'Load cell' },
          { unit: 'mm' },
          { accessories: 'Cable' },
          {},
          { unit: null, accessories: 5 },
        ],
      }),
      job({ equipment: [{ unit: ' kN ', accessories: 'Indicator' }] }),
      job({ equipment: undefined }),
      job({ serviceInformation: { decisionRule: 'Not a unit' } }),
    ];
    expect(jobPopupCandidates('unit', jobs as never)).toEqual(['kN', 'mm', ' kN ']);
    expect(jobPopupCandidates('accessories', jobs as never)).toEqual(['Load cell', 'Cable', 'Indicator']);
  });

  it('2 socRequirement / decisionRule: from serviceInformation; jobs without it skipped', () => {
    const jobs = [
      job({
        equipment: [{ unit: 'kN' }],
        serviceInformation: {
          statementOfConformityRequirements: 'ISO 7500-1 Class 1',
          decisionRule: 'Simple acceptance',
        },
      }),
      job({}),
      job({ serviceInformation: { statementOfConformityRequirements: 'ASTM E4' } }),
      job({ serviceInformation: { decisionRule: 'Guard band w = U' } }),
    ];
    expect(jobPopupCandidates('socRequirement', jobs as never)).toEqual(['ISO 7500-1 Class 1', 'ASTM E4']);
    expect(jobPopupCandidates('decisionRule', jobs as never)).toEqual(['Simple acceptance', 'Guard band w = U']);
  });

  it('3 a multi-line value keeps its line breaks; findUnlistedValues still drops it in other capitals / outer spaces', () => {
    const text = 'Line one\nLine two';
    const jobs = [job({ serviceInformation: { decisionRule: text } })];
    const candidates = jobPopupCandidates('decisionRule', jobs as never);
    expect(candidates).toEqual([text]);
    expect(findUnlistedValues(candidates, [], [])).toEqual([text]);
    expect(findUnlistedValues(['  line ONE\nline two \n'], [text], [])).toEqual([]);
    expect(findUnlistedValues(['  LINE one\nLINE TWO'], [], [` ${text}\n`])).toEqual([]);
  });

  it('4 POPUP_LISTS unchanged (six entries); JOB_POPUP_LISTS keys, labels, collections, multi-line', () => {
    expect(POPUP_LISTS).toEqual([
      { key: 'manufacturers', label: 'Manufacturers', itemLabel: 'Manufacturer', collection: 'manufacturerList', field: 'manufacturer', fromJobRows: true },
      { key: 'models', label: 'Models', itemLabel: 'Model', collection: 'modelList', field: 'model', fromJobRows: true },
      { key: 'equipmentName', label: 'Machine/Equipment Name', itemLabel: 'Machine/Equipment Name', collection: 'equipmentNameList', field: 'name', fromJobRows: false },
      { key: 'equipmentType', label: 'Type', itemLabel: 'Type', collection: 'equipmentTypeList', field: 'type', fromJobRows: false },
      { key: 'softwareName', label: 'Software Name', itemLabel: 'Software Name', collection: 'softwareNameList', field: 'softwareName', fromJobRows: false },
      { key: 'softwareVersion', label: 'Software Version', itemLabel: 'Software Version', collection: 'softwareVersionList', field: 'softwareVersion', fromJobRows: false },
    ]);
    expect(JOB_POPUP_LISTS).toEqual([
      { key: 'unit', label: 'Unit', itemLabel: 'Unit', collection: 'unitList', multiline: false },
      { key: 'accessories', label: 'Accessories', itemLabel: 'Accessories', collection: 'accessoriesList', multiline: false },
      { key: 'socRequirement', label: 'SoC requirements', itemLabel: 'SoC requirement', collection: 'socRequirementList', multiline: true },
      { key: 'decisionRule', label: 'Decision rule', itemLabel: 'Decision rule', collection: 'decisionRuleList', multiline: true },
    ]);
  });
});

describe('Phase 70A — PopupListTab for a job list', () => {
  it('5 Unit tab: "Found in Jobs — not in list" shows a unit typed in a job; Add writes to unitList', async () => {
    store.lists.unitList = ['mm'];
    render(
      <PopupListTab
        list={jobList('unit')}
        jobs={[job({ equipment: [{ unit: 'kN' }, { unit: 'MM ' }] })] as never}
      />
    );
    const found = await screen.findByTestId('popup-found-section');
    expect(within(found).getByText(JOBS_HEADING)).toBeTruthy();
    expect(within(found).queryByText(REGISTER_HEADING)).toBeNull();
    expect(within(found).getByText('Unit values typed in jobs that this list does not have yet.')).toBeTruthy();
    await within(found).findByText('kN');
    // 'MM ' is already listed as 'mm' → not offered.
    expect(within(found).queryByText('MM')).toBeNull();
    expect(svc.loadPopupList).toHaveBeenCalledWith('unitList');
    expect(svc.loadHiddenValues).toHaveBeenCalledWith('unit');

    fireEvent.click(within(found).getByRole('button', { name: 'Add "kN" to list' }));

    await waitFor(() => expect(svc.addPopupItem).toHaveBeenCalledWith('unitList', 'kN'));
    await waitFor(() => expect(within(screen.getByTestId('popup-list-items')).getByText('kN')).toBeTruthy());
    await waitFor(() => expect(within(screen.getByTestId('popup-found-section')).queryByText('kN')).toBeNull());
  });

  it('6 Hide on the Unit tab asks first; confirm → hidePopupValue("unit", value, uid)', async () => {
    render(<PopupListTab list={jobList('unit')} jobs={[job({ equipment: [{ unit: 'kN' }] })] as never} />);
    const found = await screen.findByTestId('popup-found-section');
    await within(found).findByText('kN');

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    fireEvent.click(within(found).getByRole('button', { name: 'Hide "kN"' }));
    expect(confirmSpy).toHaveBeenCalledWith('Hide "kN" permanently? It will not be offered here again.');
    expect(svc.hidePopupValue).not.toHaveBeenCalled();

    confirmSpy.mockReturnValueOnce(true);
    fireEvent.click(within(found).getByRole('button', { name: 'Hide "kN"' }));
    await waitFor(() => expect(svc.hidePopupValue).toHaveBeenCalledWith('unit', 'kN', 'admin-uid'));
    await waitFor(() => expect(within(screen.getByTestId('popup-found-section')).queryByText('kN')).toBeNull());
    expect(svc.addPopupItem).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });

  it('7 SoC requirements: add / edit boxes are textareas, Enter does not save; line breaks shown as typed', async () => {
    const listed = 'Class 1\nClass 0.5';
    const typedInJob = 'ISO 7500-1\nClass 1 or better';
    store.lists.socRequirementList = [listed];
    render(
      <PopupListTab
        list={jobList('socRequirement')}
        jobs={[job({ serviceInformation: { statementOfConformityRequirements: typedInJob } })] as never}
      />
    );

    // List item keeps its line break and is shown with whitespace-pre-line.
    const items = await screen.findByTestId('popup-list-items');
    const name = within(items).getByText(listed, { normalizer: (s) => s });
    expect(name.textContent).toBe(listed);
    expect(name.className).toContain('whitespace-pre-line');

    // Found value keeps its line break too.
    const found = screen.getByTestId('popup-found-section');
    const foundValue = await within(found).findByText(typedInJob, { normalizer: (s) => s });
    expect(foundValue.textContent).toContain('\n');
    expect(foundValue.className).toContain('whitespace-pre-line');

    // Add box: a textarea; Enter does not add; the Save button does.
    fireEvent.click(screen.getByRole('button', { name: 'Add SoC requirement' }));
    const box = screen.getByRole('textbox');
    expect(box.tagName).toBe('TEXTAREA');
    fireEvent.change(box, { target: { value: 'Line A' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(svc.addPopupItem).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toBe(box);
    fireEvent.change(box, { target: { value: 'Line A\nLine B' } });
    fireEvent.click(screen.getByTitle('Save'));
    await waitFor(() => expect(svc.addPopupItem).toHaveBeenCalledWith('socRequirementList', 'Line A\nLine B'));

    // Edit box: a textarea; Enter does not save; Escape cancels.
    const row = within(await screen.findByTestId('popup-list-items')).getByText(listed, { normalizer: (s) => s })
      .parentElement as HTMLElement;
    fireEvent.click(within(row).getByTitle('Edit'));
    const editBox = within(row).getByRole('textbox');
    expect(editBox.tagName).toBe('TEXTAREA');
    expect((editBox as HTMLTextAreaElement).value).toBe(listed);
    fireEvent.keyDown(editBox, { key: 'Enter' });
    expect(svc.updatePopupItem).not.toHaveBeenCalled();
    fireEvent.keyDown(editBox, { key: 'Escape' });
    expect(within(row).queryByRole('textbox')).toBeNull();

    // Control: a single-line job list (Unit) keeps <input> and Enter adds.
    cleanup();
    render(<PopupListTab list={jobList('unit')} jobs={[]} />);
    await screen.findByTestId('popup-found-section');
    fireEvent.click(screen.getByRole('button', { name: 'Add Unit' }));
    const input = screen.getByRole('textbox');
    expect(input.tagName).toBe('INPUT');
    fireEvent.change(input, { target: { value: 'N' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(svc.addPopupItem).toHaveBeenCalledWith('unitList', 'N'));
  });
});

describe('Phase 70A — "SoC" keeps its capitals in messages (owner ruling 2026-11-05)', () => {
  it('9 itemLabelInSentence keeps SoC; every other label is lower-cased exactly as before', () => {
    expect(itemLabelInSentence('SoC requirement')).toBe('SoC requirement');
    for (const l of [...POPUP_LISTS, ...JOB_POPUP_LISTS].filter((d) => d.key !== 'socRequirement')) {
      expect(itemLabelInSentence(l.itemLabel)).toBe(l.itemLabel.toLowerCase());
    }
  });

  it('10 SoC tab texts read "SoC requirement", never "soc requirement"', async () => {
    render(<PopupListTab list={jobList('socRequirement')} jobs={[]} />);
    expect(await screen.findByText('No SoC requirement items found. Add your first item above.')).toBeTruthy();
    expect(
      screen.getByText(/^Manage the list of SoC requirement values offered as pop-ups in forms\./)
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Add SoC requirement' }));
    expect(screen.getByPlaceholderText('Enter SoC requirement')).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/soc requirement/);
  });
});

describe('Phase 70A — MasterListsManagementModal with the job lists', () => {
  it('8 shows 11 tabs: the 7 of 68F in order, then Unit, Accessories, SoC requirements, Decision rule', async () => {
    jobsStore.jobs = [job({ equipment: [{ unit: 'kN', accessories: 'Load cell' }] })];
    render(<MasterListsManagementModal isOpen onClose={() => {}} />);
    expect(screen.getAllByRole('tab').map((t) => t.getAttribute('aria-label'))).toEqual([
      'Calibration methods',
      'Manufacturers',
      'Models',
      'Machine/Equipment Name',
      'Type',
      'Software Name',
      'Software Version',
      'Unit',
      'Accessories',
      'SoC requirements',
      'Decision rule',
    ]);

    // The Unit tab reads the jobs from useJobs (no second subscription).
    fireEvent.click(screen.getByRole('tab', { name: 'Unit' }));
    const found = await screen.findByTestId('popup-found-section');
    expect(within(found).getByText(JOBS_HEADING)).toBeTruthy();
    expect(await within(found).findByText('kN')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Accessories' }));
    await waitFor(() => expect(svc.loadPopupList).toHaveBeenCalledWith('accessoriesList'));
    expect(await within(screen.getByTestId('popup-found-section')).findByText('Load cell')).toBeTruthy();
  });
});
