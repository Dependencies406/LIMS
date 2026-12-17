import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Customer } from '../types';
import { db, collection, onSnapshot, query, orderBy } from '../services/firebase';
import { firestoreToDate } from '../utils/dateUtils';
import { CustomerModal } from '../components/CustomerModal';
import { useToast } from '../hooks/useToast';
import { ViewToggle } from '../components/common/ViewToggle';
import { useViewPreference } from '../hooks/useViewPreference';
import { CustomerListView } from '../components/customers/CustomerListView';
import { CustomerCardView } from '../components/customers/CustomerCardView';
import { CustomerGridView } from '../components/customers/CustomerGridView';
import { CustomerCalibrationDashboard } from '../components/customers/CustomerCalibrationDashboard';
import { useJobs } from '../hooks/useJobs';
import {
  buildEquipmentRows,
  DUE_SOON_DAYS,
  summarizeMachinesByCustomer,
  type CustomerEquipmentSummary,
} from '../services/customerEquipmentHistory';
import { useAuth } from '../contexts/AuthContext';
import { usePermission } from '../hooks/usePermission';
import { getCompanyInfo } from '../services/companyInfoService';
import { staffDisplayName } from '../utils/jobDashboardStats';
import { buildTitleLines, exportFileName } from '../services/listExport/listWorkbook';
import { buildCustomersWorkbook } from '../services/listExport/customersWorkbook';
import { downloadWorkbook } from '../services/listExport/downloadWorkbook';
import { summarizeInstrumentsByCustomer, type CustomerInstrument } from '../services/customerInstrumentList';
import { subscribeToAllCustomerInstruments } from '../services/customerInstrumentService';

const NO_INSTRUMENTS: CustomerInstrument[] = [];

export const CustomersPage: React.FC = () => {
  const { success, error: showError } = useToast();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  // App fix 10: the Create / Edit / Export buttons follow the Roles screen.
  const { hasPermission: canCreateCustomer } = usePermission('customers.create');
  const { hasPermission: canEditCustomer } = usePermission('customers.edit');
  const { hasPermission: canExportCustomers } = usePermission('customers.export');
  const [exporting, setExporting] = useState(false);
  const { jobs, loading: jobsLoading, error: jobsError } = useJobs();
  const equipmentRows = useMemo(() => buildEquipmentRows(jobs, new Date(), { completedOnly: true }), [jobs]);

  // Phase 68E (R31): stored instruments with no calibration yet count in
  // Instruments. Until the list arrives, or if it fails, the counts are the
  // job-only counts exactly as before.
  const [allInstruments, setAllInstruments] = useState<CustomerInstrument[] | null>(null);
  useEffect(
    () =>
      subscribeToAllCustomerInstruments(
        (list) => setAllInstruments(list),
        () => setAllInstruments(null)
      ),
    []
  );

  const countsByCustomer = useMemo(
    () =>
      new Map<string, CustomerEquipmentSummary>(
        (allInstruments
          ? summarizeInstrumentsByCustomer(equipmentRows, allInstruments)
          : summarizeMachinesByCustomer(equipmentRows)
        ).map((s) => [s.customerCode, s])
      ),
    [equipmentRows, allInstruments]
  );
  // On a jobs load error, pass no counts at all rather than misleading zeros.
  const calibrationProps = {
    calibrationCounts: jobsError ? undefined : countsByCustomer,
    calibrationLoading: jobsLoading,
  };

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showCustomerModal, setShowCustomerModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  
  // View preferences with localStorage persistence
  const [customersView, setCustomersView] = useViewPreference('lims-customers-view', 'card');

  // Load customers from Firebase
  useEffect(() => {
    const q = query(collection(db, 'customers'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const customersData = snapshot.docs.map(doc => ({
        id: doc.id,
        customerCode: doc.id,
        ...doc.data(),
        createdAt: firestoreToDate(doc.data().createdAt),
        updatedAt: firestoreToDate(doc.data().updatedAt),
      // App fix 11: a customer in the Recycle Bin is not listed.
      })).filter((c) => !(c as { isDeleted?: boolean }).isDeleted) as Customer[];
      setCustomers(customersData);
      setLoading(false);
    }, (err) => {
      console.error('Error loading customers:', err);
      showError('Failed to load customers');
      setLoading(false);
    });

    return unsubscribe;
  }, [showError]);

  const handleCreateCustomer = () => {
    setSelectedCustomer(null);
    setShowCustomerModal(true);
  };

  const handleEditCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setShowCustomerModal(true);
  };

  const handleOpenCustomer = (customer: Customer) => {
    navigate(`/customers/${encodeURIComponent(customer.customerCode)}`);
  };

  // Phase 97A: formatted Excel of the customers on screen (current search, list order).
  const handleExportCustomers = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      let companyName = '';
      try {
        companyName = (await getCompanyInfo())?.companyName ?? '';
      } catch {
        companyName = ''; // no company name in the title; the export still goes ahead
      }
      const exportedAt = new Date();
      // Counts as the list shows them; none while jobs are loading or failed (no misleading zeros).
      const counts = jobsError || jobsLoading ? undefined : countsByCustomer;
      const workbook = buildCustomersWorkbook({
        customers: filteredCustomers,
        counts,
        dueSoonDays: DUE_SOON_DAYS,
        title: buildTitleLines({
          companyName,
          listName: 'Customers',
          exportedAt,
          exportedBy: currentUser ? staffDisplayName(currentUser) : '',
          filterText: searchTerm !== '' ? `Search "${searchTerm}"` : '',
          rowCount: filteredCustomers.length,
        }),
      });
      await downloadWorkbook(workbook, exportFileName('Customers', exportedAt));
      success('Customers exported to Excel');
    } catch (err) {
      console.error('Error exporting customers:', err);
      showError('Failed to export customers');
    } finally {
      setExporting(false);
    }
  };

  // Filter customers
  const filteredCustomers = customers.filter(customer => {
    return (
      customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      customer.customerCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (customer.contact || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex flex-wrap gap-4 flex-1">
            {/* Animated Search Box */}
            <div className="relative">
              {!isSearchExpanded ? (
                <button
                  onClick={() => setIsSearchExpanded(true)}
                  className="flex items-center justify-center w-10 h-10 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-all duration-200 hover:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  title="Search customers..."
                >
                  <svg
                    className="w-5 h-5 text-gray-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </button>
              ) : (
                <div className="flex items-center space-x-2 animate-in slide-in-from-left-2 duration-200">
                  <input
                    type="text"
                    placeholder="Search customers..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="input max-w-md transition-all duration-200"
                    autoFocus
                    onBlur={() => {
                      if (!searchTerm.trim()) {
                        setIsSearchExpanded(false);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        setSearchTerm('');
                        setIsSearchExpanded(false);
                      }
                    }}
                  />
                  <button
                    onClick={() => {
                      setSearchTerm('');
                      setIsSearchExpanded(false);
                    }}
                    className="flex items-center justify-center w-8 h-8 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-all duration-200 hover:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                    title="Clear search"
                  >
                    <svg
                      className="w-4 h-4 text-gray-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>

            {/* View Toggle */}
            <ViewToggle
              currentView={customersView}
              onViewChange={setCustomersView}
            />
          </div>

          <div className="flex gap-2">
            {/* Follow-up Button */}
            <button
              onClick={() => navigate('/customers/follow-up')}
              className="btn btn-secondary whitespace-nowrap"
            >
              Follow-up
            </button>

            {/* Export Button */}
            {canExportCustomers && (
              <button
                onClick={handleExportCustomers}
                disabled={exporting}
                className="btn btn-secondary whitespace-nowrap disabled:opacity-50"
              >
                📥 Export Excel
              </button>
            )}

            {/* Create Customer Button */}
            {canCreateCustomer && (
              <button onClick={handleCreateCustomer} className="btn btn-primary whitespace-nowrap">
                + Create Customer
              </button>
            )}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="card p-4">
            <div className="text-sm font-medium text-gray-700 mb-3">Customers</div>
            <div className="flex gap-8">
              <div>
                <div className="text-xs text-gray-500">Total</div>
                <div className="text-xl font-semibold text-gray-900">{customers.length}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500">Active</div>
                <div className="text-xl font-semibold text-green-600">
                  {customers.filter(c => c.isActive !== false).length}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500">New this month</div>
                <div className="text-xl font-semibold text-blue-600">
                  {customers.filter(c => {
                    const monthAgo = new Date();
                    monthAgo.setMonth(monthAgo.getMonth() - 1);
                    return c.createdAt >= monthAgo;
                  }).length}
                </div>
              </div>
            </div>
          </div>

          {/* Recalibration counts (derived live from jobs; ignores the search box) */}
          {jobsLoading ? (
            <div className="card p-4 text-gray-500">Loading calibration overview...</div>
          ) : jobsError ? (
            <div className="card p-4 text-red-600">Calibration overview unavailable: {jobsError}</div>
          ) : (
            <CustomerCalibrationDashboard rows={equipmentRows} instruments={allInstruments ?? NO_INSTRUMENTS} />
          )}
        </div>

        {/* Customers List */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-gray-500">Loading customers...</div>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-gray-500">No customers found</p>
          </div>
        ) : (
          <>
            {customersView === 'list' && (
              <CustomerListView
                customers={filteredCustomers}
                onCustomerClick={handleOpenCustomer}
                onEdit={canEditCustomer ? handleEditCustomer : undefined}
                {...calibrationProps}
              />
            )}
            {customersView === 'card' && (
              <CustomerCardView
                customers={filteredCustomers}
                onCustomerClick={handleOpenCustomer}
                onEdit={canEditCustomer ? handleEditCustomer : undefined}
                {...calibrationProps}
              />
            )}
            {customersView === 'grid' && (
              <CustomerGridView
                customers={filteredCustomers}
                onCustomerClick={handleOpenCustomer}
                onEdit={canEditCustomer ? handleEditCustomer : undefined}
                {...calibrationProps}
              />
            )}
          </>
        )}

        {/* Customer Modal */}
        {showCustomerModal && (
          <CustomerModal
            customer={selectedCustomer}
            onClose={() => setShowCustomerModal(false)}
            onSuccess={() => {
              setShowCustomerModal(false);
              success(selectedCustomer ? 'Customer updated successfully' : 'Customer created successfully');
            }}
          />
        )}
      </div>
    </div>
  );
};

