import { useState } from 'react';
import { CrmLayout } from './components/layout/CrmLayout.jsx';
import { BusinessProfilePage } from './pages/BusinessProfilePage.jsx';
import { GstSettingsPage } from './pages/GstSettingsPage.jsx';
import { GstinRegistryPage } from './pages/GstinRegistryPage.jsx';

const ROUTE_LABELS = {
  'gst-settings': 'GST Settings',
  'gstin-registry': 'GSTIN Registry',
  'business-profile': 'Business Profile',
};

export default function App() {
  const [activeRoute, setActiveRoute] = useState('gst-settings');

  return (
    <CrmLayout
      activeRoute={activeRoute}
      onNavigate={setActiveRoute}
      breadcrumbLabel={ROUTE_LABELS[activeRoute] || 'GST Settings'}
    >
      {activeRoute === 'gst-settings' && (
        <GstSettingsPage onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
      {activeRoute === 'gstin-registry' && <GstinRegistryPage />}
      {activeRoute === 'business-profile' && (
        <BusinessProfilePage onOpenRegistry={() => setActiveRoute('gstin-registry')} />
      )}
    </CrmLayout>
  );
}
