/** @vitest-environment jsdom */
/**
 * Phase 68F — Pop-up Lists module in Settings (rulings R33–R37).
 *  1–5  pure helpers in src/services/popupLists.ts
 *  6–7  one list tab: "Found in Register — not in list" with Add / Hide
 *  8–9  the modal: no Found section on Calibration methods; heading + 7 tabs in R34 order
 */
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor, within } from '@testing-library/react';

// ── In-memory stand-in for popupListService ────────────────────────────────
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
vi.mock('../../hooks/useJobs', () => ({
  useJobs: () => ({ jobs: [], loading: false, error: null }),
}));
const unsubscribe = vi.hoisted(() => vi.fn());
vi.mock('../../services/customerInstrumentService', () => ({
  subscribeToAllCustomerInstruments: (cb: (list: unknown[]) => void) => {
    cb([]);
    return unsubscribe;
  },
}));
vi.mock('../CalibrationMethodListSettingsModal', () => ({
  CalibrationMethodListSettingsModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div>Calibration methods body</div> : null,
}));

import { POPUP_LISTS, popupCandidates, findUnlistedValues } from '../../services/popupLists';
import { PopupListTab } from '../PopupListTab';
import { MasterListsManagementModal } from '../MasterListsManagementModal';

const FOUND_HEADING = 'Found in Register — not in list';

function instrument(fields: Partial<Record<string, string>>) {
  return {
    name: '', dossierNo: '', serialNumber: '', assetTag: '', manufacturer: '', model: '',
    type: '', location: '', softwareName: '', softwareVersion: '',
    ...fields,
  };
}

function row(fields: Partial<Record<string, string>>) {
  return { equipmentName: '', manufacturer: '', model: '', ...fields };
}

beforeEach(() => {
  store.lists = {};
  store.hidden = {};
  Object.values(svc).forEach((fn) => fn.mockClear());
});

afterEach(() => {
  cleanup();
});

describe('Phase 68F — findUnlistedValues / popupCandidates (pure)', () => {
  it('1 drops a candidate already in the list, ignoring case and outer spaces', () => {
    expect(findUnlistedValues(['instron ', 'Zwick'], ['Instron'], [])).toEqual(['Zwick']);
  });

  it('2 drops a hidden value, ignoring case and outer spaces', () => {
    expect(findUnlistedValues(['Instron', 'Zwick'], [], ['  ZWICK '])).toEqual(['Instron']);
  });

  it('3 merges spellings that differ only in case / outer spaces; keeps the first, trimmed', () => {
    expect(findUnlistedValues([' Instron', 'INSTRON '], [], [])).toEqual(['Instron']);
  });

  it('4 drops empty / spaces-only candidates and sorts A–Z', () => {
    expect(findUnlistedValues(['Zwick', '', '   ', 'Amsler', 'Instron'], [], [])).toEqual([
      'Amsler',
      'Instron',
      'Zwick',
    ]);
  });

  it('5 manufacturer / model from instruments AND job rows; other lists from instruments only', () => {
    const instruments = [
      instrument({
        name: 'UTM 1', manufacturer: 'Instron', model: '5982', type: 'BT-2TXM',
        softwareName: 'Bluehill', softwareVersion: '4.1',
      }),
    ];
    const rows = [row({ equipmentName: 'Force', manufacturer: 'Zwick', model: 'Z100' })];

    expect(popupCandidates('manufacturers', instruments, rows).sort()).toEqual(['Instron', 'Zwick']);
    expect(popupCandidates('models', instruments, rows).sort()).toEqual(['5982', 'Z100']);
    expect(popupCandidates('equipmentName', instruments, rows)).toEqual(['UTM 1']);
    expect(popupCandidates('equipmentName', instruments, rows)).not.toContain('Force');
    expect(popupCandidates('equipmentType', instruments, rows)).toEqual(['BT-2TXM']);
    expect(popupCandidates('softwareName', instruments, rows)).toEqual(['Bluehill']);
    expect(popupCandidates('softwareVersion', instruments, rows)).toEqual(['4.1']);

    const byKey = Object.fromEntries(POPUP_LISTS.map((l) => [l.key, l]));
    expect(byKey.manufacturers.collection).toBe('manufacturerList');
    expect(byKey.models.collection).toBe('modelList');
    expect(byKey.equipmentName.collection).toBe('equipmentNameList');
    expect(byKey.equipmentType.collection).toBe('equipmentTypeList');
    expect(byKey.softwareName.collection).toBe('softwareNameList');
    expect(byKey.softwareVersion.collection).toBe('softwareVersionList');
    expect(POPUP_LISTS.filter((l) => l.fromJobRows).map((l) => l.key).sort()).toEqual([
      'manufacturers',
      'models',
    ]);
  });
});

describe('Phase 68F — PopupListTab', () => {
  const typeList = POPUP_LISTS.find((l) => l.key === 'equipmentType')!;

  it('6 shows a found value; Add writes to THIS tab\'s collection; after reload it is in the list, not in Found', async () => {
    store.lists.equipmentTypeList = ['AAA'];
    render(
      <PopupListTab
        list={typeList}
        instruments={[instrument({ type: 'BT-2TXM' }), instrument({ type: 'aaa ' })]}
        rows={[]}
      />
    );
    const found = await screen.findByTestId('popup-found-section');
    expect(within(found).getByText(FOUND_HEADING)).toBeTruthy();
    // 'aaa ' is already listed as 'AAA' → not offered.
    expect(within(found).queryByText('aaa')).toBeNull();
    const value = await within(found).findByText('BT-2TXM');
    expect(value).toBeTruthy();

    fireEvent.click(within(found).getByRole('button', { name: 'Add "BT-2TXM" to list' }));

    await waitFor(() => expect(svc.addPopupItem).toHaveBeenCalledWith('equipmentTypeList', 'BT-2TXM'));
    await waitFor(() => expect(within(screen.getByTestId('popup-list-items')).getByText('BT-2TXM')).toBeTruthy());
    await waitFor(() => expect(within(screen.getByTestId('popup-found-section')).queryByText('BT-2TXM')).toBeNull());
    expect(within(screen.getByTestId('popup-found-section')).getByText('Nothing found.')).toBeTruthy();
  });

  it('7 Hide asks first; confirm → hidePopupValue(listKey, value) and it disappears; cancel → nothing', async () => {
    render(<PopupListTab list={typeList} instruments={[instrument({ type: 'BT-2TXM' })]} rows={[]} />);
    const found = await screen.findByTestId('popup-found-section');
    await within(found).findByText('BT-2TXM');

    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValueOnce(false);
    fireEvent.click(within(found).getByRole('button', { name: 'Hide "BT-2TXM"' }));
    expect(confirmSpy).toHaveBeenCalledWith(
      'Hide "BT-2TXM" permanently? It will not be offered here again.'
    );
    expect(svc.hidePopupValue).not.toHaveBeenCalled();
    expect(within(found).getByText('BT-2TXM')).toBeTruthy();

    confirmSpy.mockReturnValueOnce(true);
    fireEvent.click(within(found).getByRole('button', { name: 'Hide "BT-2TXM"' }));
    await waitFor(() => expect(svc.hidePopupValue).toHaveBeenCalledWith('equipmentType', 'BT-2TXM', 'admin-uid'));
    await waitFor(() => expect(within(screen.getByTestId('popup-found-section')).queryByText('BT-2TXM')).toBeNull());
    expect(svc.addPopupItem).not.toHaveBeenCalled();
    confirmSpy.mockRestore();
  });
});

describe('Phase 68F — MasterListsManagementModal as "Pop-up Lists"', () => {
  it('8 Calibration methods tab has no Found section', async () => {
    render(<MasterListsManagementModal isOpen onClose={() => {}} />);
    expect(screen.getByText('Calibration methods body')).toBeTruthy();
    expect(screen.queryByText(FOUND_HEADING)).toBeNull();
    expect(screen.queryByTestId('popup-found-section')).toBeNull();

    // A list tab does have it (control for the assertion above).
    fireEvent.click(screen.getByRole('tab', { name: 'Type' }));
    expect(await screen.findByTestId('popup-found-section')).toBeTruthy();
  });

  it('9 heading reads "Pop-up Lists" and the 11 tabs are in R34 order', () => {
    render(<MasterListsManagementModal isOpen onClose={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Pop-up Lists' })).toBeTruthy();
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
  });
});
