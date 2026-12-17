import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Job, Customer, User } from '../types';
import { db, collection, onSnapshot, query, orderBy } from '../services/firebase';
import { firestoreToDate } from '../utils/dateUtils';
import { JobModal } from '../components/JobModal';
import { useToast } from '../hooks/useToast';
import { ViewToggle } from '../components/common/ViewToggle';
import { StatFilterDropdown } from '../components/common/StatFilterDropdown';
import { useViewPreference } from '../hooks/useViewPreference';
import { JobListView } from '../components/jobs/JobListView';
import { JobCardView } from '../components/jobs/JobCardView';
import { JobGridView } from '../components/jobs/JobGridView';
import { userService } from '../services/userService';
import { certificateNumberConfigService } from '../services/certificateNumberConfigService';
import { JobDashboardView } from '../components/jobs/JobDashboardView';
import { computeJobDashboardStats, staffDisplayName } from '../utils/jobDashboardStats';
import { computeJobTatStats } from '../utils/jobTatStats';
import { useAuth } from '../contexts/AuthContext';
import { getCompanyInfo } from '../services/companyInfoService';
import { exportFileName } from '../services/listExport/listWorkbook';
import { buildJobsWorkbook } from '../services/listExport/jobsWorkbook';
import { downloadWorkbook } from '../services/listExport/downloadWorkbook';

type DashboardType = { id: string; name: string; isActive: boolean };

// Phase 93: "Jobs" (the list, default) | "Overview" (job dashboard), remembered per browser.
type JobsTab = 'jobs' | 'overview';
const JOBS_TAB_STORAGE_KEY = 'lims-jobs-tab';
const readStoredJobsTab = (): JobsTab => {
  try {
    return localStorage.getItem(JOBS_TAB_STORAGE_KEY) === 'overview' ? 'overview' : 'jobs';
  } catch {
    return 'jobs';
  }
};

export const JobsPage: React.FC = () => {
  const navigate = useNavigate();
  const { success, error: showError } = useToast();
  const { currentUser } = useAuth();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [showJobModal, setShowJobModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [exporting, setExporting] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  
  // View preferences with localStorage persistence
  const [jobsView, setJobsView] = useViewPreference('lims-jobs-view', 'card');

  // Phase 93: tab switch + Overview data (users / equipment types loaded once, on first Overview open)
  const [activeTab, setActiveTab] = useState<JobsTab>(readStoredJobsTab);
  const [dashboardUsers, setDashboardUsers] = useState<User[]>([]);
  const [dashboardTypes, setDashboardTypes] = useState<DashboardType[]>([]);
  const dashboardLoadStarted = useRef(false);
  // Phase 97A: the one users / equipment-types load, shared by the Overview and the Excel export.
  const dashboardLoad = useRef<{ users: Promise<User[]>; types: Promise<DashboardType[]> } | null>(null);

  const selectTab = (tab: JobsTab) => {
    setActiveTab(tab);
    try {
      localStorage.setItem(JOBS_TAB_STORAGE_KEY, tab);
    } catch {
      // storage unavailable: the tab still switches, it is just not remembered
    }
  };

  // Starts the users / equipment-types load once (dashboardLoadStarted guard) and returns
  // its two promises, so the export can wait for a load the Overview already started.
  const startDashboardLoad = useCallback(() => {
    if (!dashboardLoadStarted.current || !dashboardLoad.current) {
      dashboardLoadStarted.current = true;
      const users = userService.getAllUsers();
      const types = certificateNumberConfigService
        .getAllConfigs()
        .then((configs) => configs.map(({ id, name, isActive }) => ({ id, name, isActive })));
      users.then(setDashboardUsers, (err) => console.error('Error loading users for the Overview:', err));
      types.then(setDashboardTypes, (err) => console.error('Error loading equipment types for the Overview:', err));
      dashboardLoad.current = { users, types };
    }
    return dashboardLoad.current;
  }, []);

  useEffect(() => {
    if (activeTab !== 'overview' || dashboardLoadStarted.current) return;
    const { users, types } = startDashboardLoad();
    users.catch(() => showError('Failed to load staff names for the Overview'));
    types.catch(() => showError('Failed to load equipment types for the Overview'));
  }, [activeTab, showError, startDashboardLoad]);

  // Load jobs from Firebase
  useEffect(() => {
    const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const jobsData = snapshot.docs
        .filter((d) => !d.data().isDeleted)
        .map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data(),
          createdAt: firestoreToDate(docSnap.data().createdAt),
          updatedAt: firestoreToDate(docSnap.data().updatedAt),
        })) as Job[];
      setJobs(jobsData);
      setLoading(false);
    }, (err) => {
      console.error('Error loading jobs:', err);
      showError('Failed to load jobs');
      setLoading(false);
    });

    return unsubscribe;
  }, [showError]);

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
      // App fix 11: a customer in the Recycle Bin is not offered.
      })).filter((c) => !(c as { isDeleted?: boolean }).isDeleted) as Customer[];
      setCustomers(customersData);
    }, (err) => {
      console.error('Error loading customers:', err);
      showError('Failed to load customers');
    });

    return unsubscribe;
  }, [showError]);

  const handleCreateJob = () => {
    setShowJobModal(true);
  };

  const handleEditJob = (job: Job) => {
    navigate(`/jobs/${job.id}`);
  };

  // Phase 97A: one Excel file — Jobs and Items = the jobs on screen (search / status filter / order);
  // Summary = the Overview numbers from ALL jobs (same calls and inputs as the Overview below).
  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      // Users and equipment types: wait for the shared load; a failure means no file.
      let users: User[];
      let equipmentTypes: DashboardType[];
      try {
        const load = startDashboardLoad();
        [users, equipmentTypes] = await Promise.all([load.users, load.types]);
      } catch (err) {
        console.error('Error loading staff names / equipment types for the export:', err);
        showError('Export failed: could not load staff names or equipment types');
        return;
      }

      let companyName = '';
      try {
        companyName = (await getCompanyInfo())?.companyName ?? '';
      } catch {
        companyName = ''; // no company name in the title; the export still goes ahead
      }

      const exportedAt = new Date();
      const dashboard = computeJobDashboardStats({
        jobs,
        customers,
        users,
        equipmentTypes,
        today: new Date(),
      });
      const tat = computeJobTatStats({ jobs, users });

      const exportedBy = currentUser ? staffDisplayName(currentUser) : '';
      const filterParts: string[] = [];
      if (searchTerm !== '') filterParts.push(`Search "${searchTerm}"`);
      if (statusFilter !== 'all') filterParts.push(`Status ${statusFilter}`);

      const workbook = buildJobsWorkbook({
        jobs: filteredJobs,
        customers,
        users,
        equipmentTypes,
        dashboard,
        tat,
        title: { companyName, listName: 'Jobs', exportedAt, exportedBy, filterText: filterParts.join(' · ') },
        summaryTitle: { companyName, listName: 'Jobs summary', exportedAt, exportedBy },
      });
      await downloadWorkbook(workbook, exportFileName('Jobs', exportedAt));
      success('Jobs exported to Excel');
    } catch (err) {
      console.error('Error exporting jobs:', err);
      showError('Failed to export jobs');
    } finally {
      setExporting(false);
    }
  };

  // Filter jobs and sort by Job ID numeric suffix descending (e.g. SCS-CAL-26011 first)
  const filteredJobs = jobs
    .filter(job => {
      const matchesSearch =
        job.jobId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.customerCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        // Staff search by company name (Phase 46D)
        (job.customerName || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || job.status === statusFilter;

      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const numA = parseInt(a.jobId.match(/(\d+)$/)?.[1] ?? '0', 10);
      const numB = parseInt(b.jobId.match(/(\d+)$/)?.[1] ?? '0', 10);
      return numB - numA;
    });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return 'bg-green-100 text-green-800';
      case 'In Progress': return 'bg-blue-100 text-blue-800';
      case 'Pending': return 'bg-yellow-100 text-yellow-800';
      case 'Halt': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getCustomerName = (customerCode: string): string => {
    const customer = customers.find(c => c.customerCode === customerCode);
    return customer?.name || customerCode;
  };

  // Calculate statistics
  const stats = {
    total: jobs.length,
    pending: jobs.filter(j => j.status === 'Pending').length,
    inProgress: jobs.filter(j => j.status === 'In Progress').length,
    completed: jobs.filter(j => j.status === 'Completed').length,
    halt: jobs.filter(j => j.status === 'Halt').length,
  };

  // Phase 93: Overview numbers, from ALL jobs (ignores the search box and the status filter)
  const dashboardStats = useMemo(
    () =>
      activeTab === 'overview'
        ? computeJobDashboardStats({
            jobs,
            customers,
            users: dashboardUsers,
            equipmentTypes: dashboardTypes,
            today: new Date(),
          })
        : null,
    [activeTab, jobs, customers, dashboardUsers, dashboardTypes]
  );

  // Phase 94: turnaround time for the Overview, from ALL jobs
  const tatStats = useMemo(
    () => (activeTab === 'overview' ? computeJobTatStats({ jobs, users: dashboardUsers }) : undefined),
    [activeTab, jobs, dashboardUsers]
  );

  return (
    <div className="flex-1 overflow-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Tab switch (Phase 93) */}
        <div className="mb-4 inline-flex rounded-lg border border-gray-300 bg-white p-1" role="tablist" aria-label="Jobs page view">
          {(['jobs', 'overview'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => selectTab(tab)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                activeTab === tab ? 'bg-primary-600 text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {tab === 'jobs' ? 'Jobs' : 'Overview'}
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex flex-wrap gap-4 flex-1">
            {activeTab === 'jobs' && (<>
            {/* Animated Search Box */}
            <div className="relative">
              {!isSearchExpanded ? (
                <button
                  onClick={() => setIsSearchExpanded(true)}
                  className="flex items-center justify-center w-10 h-10 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-all duration-200 hover:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                  title="Search jobs..."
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
                    placeholder="Search jobs..."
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
              currentView={jobsView}
              onViewChange={setJobsView}
            />
            </>)}
          </div>

          <div className="flex gap-2">
            {/* Export (Phase 97A: one Excel file — Jobs, Items, Summary) */}
            <button
              onClick={handleExport}
              disabled={exporting}
              className="btn btn-secondary whitespace-nowrap disabled:opacity-50"
            >
              📥 Export Excel
            </button>

            {/* Create Job Button */}
            <button onClick={handleCreateJob} className="btn btn-primary whitespace-nowrap">
              + Create Job
            </button>
          </div>
        </div>

        {activeTab === 'overview' && dashboardStats ? (
          <JobDashboardView stats={dashboardStats} loading={loading} tat={tatStats} />
        ) : (<>
        {/* Status filter (dropdown replaces stat cards on all screen sizes) */}
        <div className="mb-6">
          <StatFilterDropdown
            id="jobs-status-filter"
            label="Filter by status"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All jobs', count: stats.total },
              { value: 'Pending', label: 'Pending', count: stats.pending },
              { value: 'In Progress', label: 'In progress', count: stats.inProgress },
              { value: 'Completed', label: 'Completed', count: stats.completed },
              { value: 'Halt', label: 'Halt', count: stats.halt },
            ]}
          />
        </div>

        {/* Jobs List */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-gray-500">Loading jobs...</div>
          </div>
        ) : filteredJobs.length === 0 ? (
          <div className="card p-12 text-center">
            <p className="text-gray-500">No jobs found</p>
          </div>
        ) : (
          <>
            {jobsView === 'list' && (
              <JobListView
                jobs={filteredJobs}
                onEdit={handleEditJob}
                getStatusColor={getStatusColor}
                getCustomerName={getCustomerName}
              />
            )}
            {jobsView === 'card' && (
              <JobCardView
                jobs={filteredJobs}
                onEdit={handleEditJob}
                getStatusColor={getStatusColor}
                getCustomerName={getCustomerName}
              />
            )}
            {jobsView === 'grid' && (
              <JobGridView
                jobs={filteredJobs}
                onEdit={handleEditJob}
                getStatusColor={getStatusColor}
                getCustomerName={getCustomerName}
              />
            )}
          </>
        )}
        </>)}

        {/* Job Modal */}
        {showJobModal && (
          <JobModal
            job={null}
            customers={customers}
            onClose={() => setShowJobModal(false)}
            onSuccess={() => {
              success('Job created successfully');
            }}
          />
        )}

      </div>
    </div>
  );
};

