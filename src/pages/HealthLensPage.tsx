import { Suspense } from 'react';
import { HealthLensLayout } from '@/components/healthlens/HealthLensLayout';

const HealthLensPage = () => {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-[60vh]"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>}>
      <HealthLensLayout />
    </Suspense>
  );
};

export default HealthLensPage;
