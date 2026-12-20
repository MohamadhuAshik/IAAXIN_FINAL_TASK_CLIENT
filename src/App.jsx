import { useState } from 'react';
import { CrmLayout } from './components/layout/CrmLayout.jsx';
import { BusinessProfilePage } from './pages/BusinessProfilePage.jsx';
import { ComplianceCalendarPage } from './pages/ComplianceCalendarPage.jsx';
import { GstSettingsPage } from './pages/GstSettingsPage.jsx';
import { GstinRegistryPage } from './pages/GstinRegistryPage.jsx';

const ROUTE_META = {
  'gst-settings': { section: 'Settings', label: 'GST Settings' },
  'gstin-registry': { section: 'Settings', label: 'GSTIN Registry' },
  'business-profile': { section: 'Settings', label: 'Business Profile' },
  'compliance-calendar': { section: 'Compliance', label: 'Compliance Calendar' },
};

export default function App() {
  const [activeRoute, setActiveRoute] = useState('gst-settings');
  const meta = ROUTE_META[activeRoute] || ROUTE_META['gst-settings'];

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
      {activeRoute === 'compliance-calendar' && (
        <ComplianceCalendarPage onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
    </CrmLayout>
  );
}
