import { Suspense } from 'react';
import { HealthLensClinicianLayout } from '@/components/healthlens-clinician/HealthLensClinicianLayout';

const HealthLensClinicianPage = () => (
  <Suspense fallback={<div className="flex items-center justify-center min-h-[60vh]"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>}>
    <HealthLensClinicianLayout />
  </Suspense>
);

export default HealthLensClinicianPage;
