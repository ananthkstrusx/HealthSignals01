import { Suspense, lazy } from 'react';
import { SeniorCareProvider } from '@/pages/senior-care/context/SeniorCareContext';
import { CircadianRhythmProvider } from '@/contexts/CircadianRhythmContext';

const HealthLensSeniorLayout = lazy(() => import('@/components/healthlens-senior/HealthLensSeniorLayout'));

export default function HealthLensSeniorPage() {
  return (
    <CircadianRhythmProvider>
      <SeniorCareProvider>
        <Suspense fallback={<div className="flex items-center justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>}>
          <HealthLensSeniorLayout />
        </Suspense>
      </SeniorCareProvider>
    </CircadianRhythmProvider>
  );
}
