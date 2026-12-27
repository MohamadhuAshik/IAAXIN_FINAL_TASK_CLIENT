import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { UNAUTHORIZED_EVENT, clearAuthSession, getAuthSession } from './api/authSession.js';
import { CrmLayout } from './components/layout/CrmLayout.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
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
import { GstrAutomationPage } from './pages/GstrAutomationPage.jsx';
import { ItcManagementPage } from './pages/ItcManagementPage.jsx';
import { MonthEndWizardPage } from './pages/MonthEndWizardPage.jsx';
import { NoticesPage } from './pages/NoticesPage.jsx';
import { NotificationsPage } from './pages/NotificationsPage.jsx';
import { ReportsPage } from './pages/ReportsPage.jsx';
import { ReturnHistoryPage } from './pages/ReturnHistoryPage.jsx';
import { TransportersPage } from './pages/TransportersPage.jsx';

const ROUTE_META = {
  dashboard: { path: '/dashboard', section: 'Dashboard', label: 'Compliance Dashboard' },
  documents: { path: '/documents', section: 'Workspace', label: 'GST Documents' },
  'ewb-tracker': { path: '/ewb-tracker', section: 'Workspace', label: 'e-Waybill Tracker' },
  transporters: { path: '/transporters', section: 'Workspace', label: 'Transporters' },
  'month-end': { path: '/month-end', section: 'Workspace', label: 'Month-End Close' },
  approvals: { path: '/approvals', section: 'Workspace', label: 'Approvals Queue' },
  'gst-challans': { path: '/challans', section: 'Workspace', label: 'GST Challans' },
  'compliance-calendar': { path: '/calendar', section: 'Workspace', label: 'Compliance Calendar' },
  'return-history': { path: '/return-history', section: 'Workspace', label: 'Return History' },
  'return-automation': { path: '/return-automation', section: 'Workspace', label: 'GSTR-2B & 3B Studio' },
  'itc-management': { path: '/itc-management', section: 'Workspace', label: 'ITC Management' },
  'gstr1-vs-3b': { path: '/gstr1-vs-3b', section: 'Workspace', label: 'GSTR-1 vs 3B' },
  'duplicate-invoices': { path: '/duplicate-purchases', section: 'Workspace', label: 'Duplicate Purchases' },
  reports: { path: '/reports', section: 'Workspace', label: 'GST Reports' },
  'gst-notices': { path: '/notices', section: 'Workspace', label: 'GST Notices' },
  'gst-notice-guide': { path: '/notice-guide', section: 'Workspace', label: 'Notice Types Guide' },
  notifications: { path: '/notifications', section: 'Workspace', label: 'Notification Centre' },
  'gst-settings': { path: '/settings', section: 'Settings', label: 'GST Settings' },
  'gstin-registry': { path: '/gstins', section: 'Settings', label: 'GSTIN Registry' },
  'business-profile': { path: '/business-profile', section: 'Settings', label: 'Business Profile' },
};

const ROUTE_ALIASES = {
  challans: 'gst-challans',
  calendar: 'compliance-calendar',
  'duplicate-purchases': 'duplicate-invoices',
  notices: 'gst-notices',
  'notice-guide': 'gst-notice-guide',
  settings: 'gst-settings',
  gstins: 'gstin-registry',
};

const PATH_TO_ROUTE = Object.fromEntries(
  Object.entries(ROUTE_META).map(([id, meta]) => [meta.path, id]),
);

function normalizeRouteId(routeId) {
  const mapped = ROUTE_ALIASES[routeId] || routeId;
  return ROUTE_META[mapped] ? mapped : 'dashboard';
}

function readLocationState() {
  const cleanPath = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  let route = 'dashboard';
  if (cleanPath !== '/') {
    const byPath = PATH_TO_ROUTE[cleanPath];
    const bare = cleanPath.slice(1);
    route = byPath || normalizeRouteId(bare);
  }

  let wizardTarget = null;
  if (route === 'month-end') {
    const sp = new URLSearchParams(window.location.search);
    const gstin = sp.get('gstin');
    const period = sp.get('period');
    if (gstin && period) {
      wizardTarget = { gstin, period };
    }
  }
  return { route, wizardTarget };
}

function buildUrl(routeId, searchParams = null) {
  const meta = ROUTE_META[routeId] || ROUTE_META.dashboard;
  const qs = searchParams ? searchParams.toString() : '';
  return qs ? `${meta.path}?${qs}` : meta.path;
}

export default function App() {
  const queryClient = useQueryClient();
  const [authSession, setAuthSessionState] = useState(() => getAuthSession());
  const [initialState] = useState(() => readLocationState());
  const [activeRoute, setActiveRoute] = useState(initialState.route);
  const [wizardTarget, setWizardTarget] = useState(initialState.wizardTarget);

  useEffect(() => {
    const onUnauthorized = () => {
      clearAuthSession();
      queryClient.clear();
      setAuthSessionState(null);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [queryClient]);

  const handleLoginSuccess = useCallback(
    (nextSession) => {
      queryClient.clear();
      setAuthSessionState(nextSession);
    },
    [queryClient],
  );

  const handleLogout = useCallback(() => {
    clearAuthSession();
    queryClient.clear();
    setAuthSessionState(null);
  }, [queryClient]);

  useEffect(() => {
    if (!authSession?.token) return;
    const expectedPath = ROUTE_META[activeRoute]?.path || '/dashboard';
    const currentClean = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
    if (currentClean === '/' || currentClean !== expectedPath) {
      window.history.replaceState(null, '', `${expectedPath}${window.location.search}`);
    }
  }, [activeRoute, authSession?.token]);

  useEffect(() => {
    const onPopState = () => {
      const next = readLocationState();
      setActiveRoute(next.route);
      setWizardTarget(next.wizardTarget);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((targetRoute, opts = {}) => {
    const routeId = normalizeRouteId(targetRoute);
    const url = buildUrl(routeId, opts.params || null);
    if (window.location.pathname + window.location.search !== url) {
      window.history.pushState(null, '', url);
    }
    if (routeId !== 'month-end') {
      setWizardTarget(null);
    } else if (opts.wizardTarget !== undefined) {
      setWizardTarget(opts.wizardTarget);
    }
    setActiveRoute(routeId);
  }, []);

  const openMonthEndWizard = useCallback(
    (target = null) => {
      const params =
        target?.gstin && target?.period
          ? new URLSearchParams({ gstin: target.gstin, period: target.period })
          : null;
      navigate('month-end', { params, wizardTarget: target });
    },
    [navigate],
  );

  if (!authSession?.token) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  const meta = ROUTE_META[activeRoute] || ROUTE_META.dashboard;

  return (
    <CrmLayout
      activeRoute={activeRoute}
      onNavigate={navigate}
      breadcrumbSection={meta.section}
      breadcrumbLabel={meta.label}
      user={authSession.user}
      onLogout={handleLogout}
    >
      {activeRoute === 'gst-settings' && (
        <GstSettingsPage onOpenRegistry={() => navigate('gstin-registry')} />
      )}
      {activeRoute === 'gstin-registry' && <GstinRegistryPage />}
      {activeRoute === 'business-profile' && (
        <BusinessProfilePage onOpenRegistry={() => navigate('gstin-registry')} />
      )}
      {activeRoute === 'dashboard' && (
        <DashboardPage onNavigate={navigate} onOpenRegistry={() => navigate('gstin-registry')} />
      )}
      {activeRoute === 'documents' && (
        <DocumentsPage
          onOpenRegistry={() => navigate('gstin-registry')}
          onOpenSettings={() => navigate('gst-settings')}
        />
      )}
      {activeRoute === 'ewb-tracker' && <EwbTrackerPage />}
      {activeRoute === 'transporters' && <TransportersPage />}
      {activeRoute === 'month-end' && (
        <MonthEndWizardPage
          key={wizardTarget ? `${wizardTarget.gstin}-${wizardTarget.period}` : 'default'}
          initialTarget={wizardTarget}
          onNavigate={navigate}
          onOpenRegistry={() => navigate('gstin-registry')}
        />
      )}
      {activeRoute === 'approvals' && <ApprovalsPage onOpenWizard={openMonthEndWizard} />}
      {activeRoute === 'gst-challans' && (
        <GstChallansPage onOpenRegistry={() => navigate('gstin-registry')} />
      )}
      {activeRoute === 'compliance-calendar' && (
        <ComplianceCalendarPage onOpenRegistry={() => navigate('gstin-registry')} />
      )}
      {activeRoute === 'return-history' && <ReturnHistoryPage />}
      {activeRoute === 'return-automation' && (
        <GstrAutomationPage onNavigate={navigate} onOpenRegistry={() => navigate('gstin-registry')} />
      )}
      {activeRoute === 'itc-management' && (
        <ItcManagementPage onOpenRegistry={() => navigate('gstin-registry')} />
      )}
      {activeRoute === 'gstr1-vs-3b' && (
        <Gstr1Vs3bPage onOpenRegistry={() => navigate('gstin-registry')} />
      )}
      {activeRoute === 'duplicate-invoices' && (
        <DuplicateInvoicesPage onOpenRegistry={() => navigate('gstin-registry')} />
      )}
      {activeRoute === 'reports' && (
        <ReportsPage onOpenRegistry={() => navigate('gstin-registry')} />
      )}
      {activeRoute === 'gst-notices' && (
        <NoticesPage onOpenGuide={() => navigate('gst-notice-guide')} />
      )}
      {activeRoute === 'gst-notice-guide' && (
        <GstNoticeGuidePage onNavigate={navigate} />
      )}
      {activeRoute === 'notifications' && (
        <NotificationsPage onNavigate={navigate} />
      )}
    </CrmLayout>
  );
}
