import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PermissionProvider } from './contexts/PermissionContext';
import { PdfSettingsProvider } from './contexts/PdfSettingsContext';
import { CompanyInfoProvider } from './contexts/CompanyInfoContext';
import { LoginPage } from './components/LoginPage';
import { PublicServiceRequestPage } from './pages/PublicServiceRequestPage';
import { Layout } from './components/Layout';
import { JobsPage } from './pages/JobsPage';
import JobDetailPage from './pages/JobDetailPage';
import { CustomersPage } from './pages/CustomersPage';
import { CustomerDetailPage } from './pages/CustomerDetailPage';
import { CustomerInstrumentPage } from './pages/CustomerInstrumentPage';
import { InstrumentLogEntryPage } from './pages/InstrumentLogEntryPage';
import { InstrumentLogFormPage } from './pages/InstrumentLogFormPage';
import { CustomerFollowUpPage } from './pages/CustomerFollowUpPage';
import { PendingJobsPage } from './pages/PendingJobsPage';
import { StaffPage } from './pages/StaffPage';
import { StaffPerformanceDashboard } from './pages/StaffPerformanceDashboard';
import { DocumentIndexPage } from './pages/DocumentIndexPage';
import { RecycleBinPage } from './pages/RecycleBinPage';
import { SettingsPage } from './pages/SettingsPage';
import { RecorderTemplatesListPage } from './pages/RecorderTemplatesListPage';
import { RecorderTemplateBuilderPage } from './pages/RecorderTemplateBuilderPage';
import { VoidedRecordsPage } from './pages/VoidedRecordsPage';
import RecordEntryPage from './pages/RecordEntryPage';
import { EquipmentDashboardPage } from './pages/equipment/EquipmentDashboardPage';
import { RegistrationWizardPage } from './pages/equipment/RegistrationWizardPage';
import { EquipmentDetailPage } from './pages/equipment/EquipmentDetailPage';
import { UsageLogNewPage } from './pages/equipment/UsageLogNewPage';
import { UsageLogHistoryPage } from './pages/equipment/UsageLogHistoryPage';
import { CalibrationPlanPage } from './pages/equipment/CalibrationPlanPage';
import { RetirementPage } from './pages/equipment/RetirementPage';
import { ToastContainer } from './components/Toast';
import { useToast } from './hooks/useToast';
import './index.css';

// Phase 79B: loaded on demand, so App's import graph stays free of the dossier
// services (and so of services/firebase.ts) and of the built-in Reference Cases.
const TemplateValidationPage = React.lazy(() =>
  import('./pages/TemplateValidationPage').then((module) => ({ default: module.TemplateValidationPage })),
);
// Phase 80I1: the Template Verification page, loaded on demand as the validation page is.
const TemplateVerificationPage = React.lazy(() =>
  import('./pages/TemplateVerificationPage').then((module) => ({ default: module.TemplateVerificationPage })),
);
// Phase 80I2B (V71, V82): the list of templates to verify, the side menu's way in.
const TemplateVerificationListPage = React.lazy(() =>
  import('./pages/TemplateVerificationListPage').then((module) => ({ default: module.TemplateVerificationListPage })),
);

// Protected Route Component
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return currentUser ? <>{children}</> : <Navigate to="/login" replace />;
};

// Admin Protected Route Component
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, loading, isAdmin } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return <Navigate to="/jobs" replace />;
  }

  return <>{children}</>;
};

const AppContent: React.FC = () => {
  const { toasts, removeToast } = useToast();

  return (
    <>
      <Routes>
        {/* Public Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/request-service" element={<PublicServiceRequestPage />} />

        {/* Protected Routes with Layout */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          {/* Default redirect to jobs */}
          <Route index element={<Navigate to="/jobs" replace />} />
          
          {/* Jobs */}
          <Route path="jobs" element={<JobsPage />} />
          <Route path="jobs/:jobId" element={<JobDetailPage />} />
          {/* Recording sheet — every signed-in user (Phase 56, owner decision 2026-10-22); actions inside are gated by role permissions */}
          <Route path="jobs/:jobId/items/:itemId/record" element={<RecordEntryPage />} />
          {/* Phase 80I1 (V69): Template Verification - every signed-in user; each action is gated by its permission */}
          <Route
            path="recorder-templates/:templateId/verification"
            element={
              <React.Suspense fallback={<div className="p-8 text-sm text-gray-400">Loading…</div>}>
                <TemplateVerificationPage />
              </React.Suspense>
            }
          />
          {/* Phase 80I2B (V71, V82): the Template Verification list - every signed-in user; the menu item shows for prepare / approve */}
          <Route
            path="template-verification"
            element={
              <React.Suspense fallback={<div className="p-8 text-sm text-gray-400">Loading…</div>}>
                <TemplateVerificationListPage />
              </React.Suspense>
            }
          />

          {/* Pending Requests */}
          <Route path="pending-jobs" element={<PendingJobsPage />} />

          {/* Customers */}
          <Route path="customers" element={<CustomersPage />} />
          <Route path="customers/follow-up" element={<CustomerFollowUpPage />} />
          <Route path="customers/:customerCode" element={<CustomerDetailPage />} />
          <Route path="customers/:customerCode/instruments/:serialKey" element={<CustomerInstrumentPage />} />
          {/* Phase 77: the work note page (add / edit a work entry on its own page) */}
          <Route path="customers/:customerCode/instruments/:serialKey/logs/new" element={<InstrumentLogFormPage />} />
          <Route path="customers/:customerCode/instruments/:serialKey/logs/:logId" element={<InstrumentLogEntryPage />} />
          <Route path="customers/:customerCode/instruments/:serialKey/logs/:logId/edit" element={<InstrumentLogFormPage />} />


          {/* Staff (combined Training Records + Performance) */}
          <Route path="staff" element={<StaffPage />} />
          {/* Legacy route – redirect to the new combined Staff page */}
          <Route path="staff-performance" element={<StaffPerformanceDashboard />} />

          {/* Documents */}
          <Route path="documents" element={<DocumentIndexPage />} />

          {/* Recycle Bin */}
          <Route path="recycle-bin" element={<RecycleBinPage />} />


          {/* Equipment Control Module */}
          <Route path="equipment" element={<EquipmentDashboardPage />} />
          <Route path="equipment/new" element={<RegistrationWizardPage />} />
          <Route path="equipment/calibration-plan" element={<CalibrationPlanPage />} />
          <Route path="equipment/:id" element={<EquipmentDetailPage />} />
          <Route path="equipment/:id/usage-log/new" element={<UsageLogNewPage />} />
          <Route path="equipment/:id/usage-log" element={<UsageLogHistoryPage />} />
          <Route path="equipment/:id/retire" element={<RetirementPage />} />

          {/* Settings Page (Admin Only) */}
          <Route
            path="settings"
            element={
              <AdminRoute>
                <SettingsPage />
              </AdminRoute>
            }
          />

          {/* Recorder Templates (Admin Only) */}
          <Route
            path="recorder-templates"
            element={
              <AdminRoute>
                <RecorderTemplatesListPage />
              </AdminRoute>
            }
          />
          <Route
            path="recorder-templates/:templateId"
            element={
              <AdminRoute>
                <RecorderTemplateBuilderPage />
              </AdminRoute>
            }
          />
          <Route
            path="recorder-templates/:templateId/validation"
            element={
              <AdminRoute>
                <React.Suspense fallback={<div className="p-8 text-sm text-gray-400">Loading…</div>}>
                  <TemplateValidationPage />
                </React.Suspense>
              </AdminRoute>
            }
          />

          {/* Voided Records (Admin Only, ADR-016) */}
          <Route
            path="records/voided"
            element={
              <AdminRoute>
                <VoidedRecordsPage />
              </AdminRoute>
            }
          />
        </Route>

        {/* Catch all - redirect to jobs */}
        <Route path="*" element={<Navigate to="/jobs" replace />} />
      </Routes>
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <PermissionProvider>
          <PdfSettingsProvider>
            <CompanyInfoProvider>
              <AppContent />
            </CompanyInfoProvider>
          </PdfSettingsProvider>
        </PermissionProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;

