import { useState } from 'react';
import { CrmLayout } from './components/layout/CrmLayout.jsx';
import { ApprovalsPage } from './pages/ApprovalsPage.jsx';
import { BusinessProfilePage } from './pages/BusinessProfilePage.jsx';
import { ComplianceCalendarPage } from './pages/ComplianceCalendarPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { DocumentsPage } from './pages/DocumentsPage.jsx';
import { DuplicateInvoicesPage } from './pages/DuplicateInvoicesPage.jsx';
import { EwbTrackerPage } from './pages/EwbTrackerPage.jsx';
import { GstNoticeGuidePage } from './pages/GstNoticeGuidePage.jsx';
import { GstChallansPage } from './pages/GstChallansPage.jsx';
import { GstSettingsPage } from './pages/GstSettingsPage.jsx';
import { GstinRegistryPage } from './pages/GstinRegistryPage.jsx';
import { Gstr1Vs3bPage } from './pages/Gstr1Vs3bPage.jsx';
import { MonthEndWizardPage } from './pages/MonthEndWizardPage.jsx';
import { NoticesPage } from './pages/NoticesPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { ReturnHistoryPage } from './pages/ReturnHistoryPage.jsx';
import { TransportersPage } from './pages/TransportersPage.jsx';

const ROUTE_META = {
  'gst-settings': { section: 'Settings', label: 'GST Settings' },
  'gstin-registry': { section: 'Settings', label: 'GSTIN Registry' },
  'business-profile': { section: 'Settings', label: 'Business Profile' },
  dashboard: { section: 'Reports', label: 'Compliance Dashboard' },
  documents: { section: 'Compliance', label: 'GST Documents' },
  'ewb-tracker': { section: 'Compliance', label: 'e-Waybill Tracker' },
  transporters: { section: 'Compliance', label: 'Transporters' },
  'month-end': { section: 'Compliance', label: 'Month-End Close' },
  approvals: { section: 'Compliance', label: 'Approvals Queue' },
  'gst-challans': { section: 'Compliance', label: 'GST Challans' },
  'compliance-calendar': { section: 'Compliance', label: 'Compliance Calendar' },
  'return-history': { section: 'Compliance', label: 'Return History' },
  'gstr1-vs-3b': { section: 'Compliance', label: 'GSTR-1 vs 3B' },
  'duplicate-invoices': { section: 'Compliance', label: 'Duplicate Purchases' },
  reports: { section: 'Reports', label: 'GST Reports' },
  'gst-notices': { section: 'Compliance', label: 'GST Notices' },
  'gst-notice-guide': { section: 'Compliance', label: 'Notice Types Guide' },
  notifications: { section: 'Compliance', label: 'Notification Centre' },
};

export default function App() {
  const [activeRoute, setActiveRoute] = useState('gst-settings');
  const [wizardTarget, setWizardTarget] = useState(null);
  const meta = ROUTE_META[activeRoute] || ROUTE_META['gst-settings'];

  const openMonthEndWizard = (target = null) => {
    setWizardTarget(target);
    setActiveRoute('month-end');
  };

  return (
    <CrmLayout
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      breadcrumbSection={meta.section}
      breadcrumbLabel={meta.label}
    >
      {activeRoute === 'gst-settings' && (
        <GstSettingsPage onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
      {activeRoute === 'gstin-registry' && <GstinRegistryPage />}
      {activeRoute === 'business-profile' && (
        <BusinessProfilePage onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
      {activeRoute === 'dashboard' && (
        <DashboardPage onNavigate={setActiveRoute} onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
      {activeRoute === 'documents' && (
        <DocumentsPage
          onOpenRegistry={() => setActiveRoute('gstin-registry')}
          onOpenSettings={() => setActiveRoute('gst-settings')}
        />
      )}
      {activeRoute === 'ewb-tracker' && <EwbTrackerPage />}
      {activeRoute === 'transporters' && <TransportersPage />}
      {activeRoute === 'month-end' && (
        <MonthEndWizardPage
          key={wizardTarget ? `${wizardTarget.gstin}-${wizardTarget.period}` : 'default'}
          initialTarget={wizardTarget}
          onNavigate={setActiveRoute}
          onOpenRegistry={() => setActiveRoute('gstin-registry')}
        />
      )}
      {activeRoute === 'approvals' && <ApprovalsPage onOpenWizard={openMonthEndWizard} />}
      {activeRoute === 'gst-challans' && (
        <GstChallansPage onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
      {activeRoute === 'compliance-calendar' && (
        <ComplianceCalendarPage onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
      {activeRoute === 'return-history' && <ReturnHistoryPage />}
      {activeRoute === 'gstr1-vs-3b' && (
        <Gstr1Vs3bPage onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
      {activeRoute === 'duplicate-invoices' && (
        <DuplicateInvoicesPage onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
      {activeRoute === 'reports' && (
        <ReportsPage onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
      {activeRoute === 'gst-notices' && (
        <NoticesPage onOpenGuide={() => setActiveRoute('gst-notice-guide')} />
      )}
      {activeRoute === 'gst-notice-guide' && (
        <GstNoticeGuidePage onNavigate={setActiveRoute} />
      )}
      {activeRoute === 'notifications' && (
        <NotificationsPage onNavigate={setActiveRoute} />
      )}
    </CrmLayout>
  );
}
