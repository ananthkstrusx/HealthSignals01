import { Suspense, lazy } from 'react';
import { SeniorCareProvider } from '@/pages/senior-care/context/SeniorCareContext';
import { CircadianRhythmProvider } from '@/contexts/CircadianRhythmContext';

const HealthLensFamilyLayout = lazy(() => import('@/components/healthlens-family/HealthLensFamilyLayout'));

export default function HealthLensFamilyPage() {
  return (
    <CircadianRhythmProvider>
      <SeniorCareProvider>
        <Suspense fallback={<div className="flex items-center justify-center py-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>}>
          <HealthLensFamilyLayout />
        </Suspense>
      </SeniorCareProvider>
    </CircadianRhythmProvider>
  );
}
