import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { Customer } from '../types';
import { customerService } from '../services/customerService';
import { serialKeyOf } from '../services/customerEquipmentHistory';
import type { CustomerInstrument } from '../services/customerInstrumentList';
import { subscribeToCustomerInstruments } from '../services/customerInstrumentService';
import { performerName, type LogEntry } from '../services/customerInstrumentLog';
import { subscribeToInstrumentLog } from '../services/customerInstrumentLogService';
import { InstrumentLogForm } from '../components/customers/InstrumentLogForm';
import { useLeaveGuard } from '../components/LeaveGuard';
import { setFlash } from '../utils/flashMessage';

/**
 * Phase 77 — the work note page: add a work entry (logs/new) or edit one
 * (logs/:logId/edit) on its own page, away from the instrument page (D1).
 * Asks before leaving with unsaved work (D3).
 */
export const InstrumentLogFormPage: React.FC = () => {
  const { customerCode = '', serialKey = '', logId = '' } = useParams<{
    customerCode: string;
    serialKey: string;
    logId: string;
  }>();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const isEdit = logId !== '';

  const instrumentLink = `/customers/${encodeURIComponent(customerCode)}/instruments/${encodeURIComponent(serialKey)}`;
  const detailsLink = `${instrumentLink}/logs/${encodeURIComponent(logId)}`;
  // New → back to the instrument page; Edit → back to the entry's Details page (D4).
  const backTo = isEdit ? detailsLink : instrumentLink;

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [instruments, setInstruments] = useState<CustomerInstrument[] | null>(null); // null = loading
  // Edit: the FIRST loaded value only; undefined = loading, null = does not exist.
  const [entry, setEntry] = useState<LogEntry | null | undefined>(undefined);
  const [dirty, setDirty] = useState(false);

  const requestLeave = useLeaveGuard(dirty, () => navigate(backTo));

  useEffect(() => {
    let cancelled = false;
    setCustomerLoading(true);
    customerService
      .getCustomerByCode(customerCode)
      .then((c) => !cancelled && setCustomer(c))
      .catch(() => !cancelled && setCustomer(null))
      .finally(() => !cancelled && setCustomerLoading(false));
    return () => {
      cancelled = true;
    };
  }, [customerCode]);

  useEffect(() => {
    setInstruments(null);
    return subscribeToCustomerInstruments(customerCode, setInstruments, () => setInstruments([]));
  }, [customerCode]);

  useEffect(() => {
    if (!isEdit) return;
    setEntry(undefined);
    let loaded = false;
    // Later snapshots must not refill the form while the user is typing.
    return subscribeToInstrumentLog(
      logId,
      (value) => {
        if (loaded) return;
        loaded = true;
        setEntry(value);
      },
      () => {
        if (loaded) return;
        loaded = true;
        setEntry(null);
      }
    );
  }, [isEdit, logId]);

  const instrument = useMemo(
    () =>
      (instruments ?? []).find(
        (i) => i.customerCode === customerCode && (i.serialKey || serialKeyOf(i.serialNumber)) === serialKey
      ) ?? null,
    [instruments, customerCode, serialKey]
  );

  const leaveTo = (path: string) => () => navigate(path);

  const backLink = (label: string) => (
    <Link
      to={backTo}
      className="text-sm text-primary-600 hover:underline"
      onClick={(e) => {
        e.preventDefault();
        requestLeave(leaveTo(backTo));
      }}
    >
      ← {label}
    </Link>
  );

  if (customerLoading || instruments === null || (isEdit && entry === undefined)) {
    return (
      <div className="flex-1 flex justify-center items-center h-64">
        <div className="text-gray-500">Loading work note...</div>
      </div>
    );
  }

  if (isEdit && !entry) {
    return (
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-700 mb-4">This work entry no longer exists.</p>
          <Link to={instrumentLink} className="btn btn-primary">
            ← Back to instrument
          </Link>
        </div>
      </div>
    );
  }

  if (!isEdit && !instrument) {
    // Entries exist only for a saved instrument (R17).
    return (
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto px-4 py-16 text-center">
          <p className="text-gray-700 mb-4">Save the instrument data first to add work entries.</p>
          <Link to={instrumentLink} className="btn btn-primary">
            ← Back to instrument
          </Link>
        </div>
      </div>
    );
  }

  const header = {
    customerLabel: customer?.name || customerCode,
    instrumentName: instrument?.name ?? '',
    serialNumber: instrument?.serialNumber ?? '',
  };

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {backLink(isEdit ? 'Back to work entry' : 'Back to instrument')}
        <div className="mt-3">
          <InstrumentLogForm
            entry={isEdit ? entry ?? null : null}
            instrument={!isEdit && instrument ? { id: instrument.id, customerCode: instrument.customerCode } : null}
            performedBy={isEdit && entry ? entry.performedBy : performerName(currentUser)}
            header={header}
            onDirtyChange={setDirty}
            onCancel={() => requestLeave(leaveTo(backTo))}
            onDone={({ message }) => {
              setFlash(message, backTo);
              requestLeave(leaveTo(backTo), { withoutAsking: true });
            }}
          />
        </div>
      </div>
    </div>
  );
};
