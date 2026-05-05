import React, { lazy, Suspense } from 'react';

const ConsentDashboard = lazy(() => import('@/components/consent/ConsentDashboard').then(m => ({ default: m.ConsentDashboard })));

const MonitoringConsentPage: React.FC = () => (
  <div className="container mx-auto py-6 space-y-6">
    <Suspense fallback={<div className="flex justify-center py-12 text-muted-foreground">Loading...</div>}>
      <ConsentDashboard />
    </Suspense>
  </div>
);

export default MonitoringConsentPage;
