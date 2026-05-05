/**
 * CPHI Dashboard Page — Computational Preventive Health Intelligence
 * Top-level Health Signals module with tile-based navigation
 */

import React, { useState, lazy, Suspense } from 'react';
import { Brain } from 'lucide-react';
import { CPHITileNavigator, CPHITileId } from '@/components/cphi/CPHITileNavigator';

const CPHIPatientDashboard = lazy(() => import('@/components/cphi/CPHIPatientDashboard'));
const CPHIClinicianDashboard = lazy(() => import('@/components/cphi/CPHIClinicianDashboard'));
const CPHIPopulationAnalytics = lazy(() => import('@/components/cphi/CPHIPopulationAnalytics'));
const CPHICommandControl = lazy(() => import('@/components/cphi/CPHICommandControl'));
const ConsentDashboard = lazy(() => import('@/components/consent/ConsentDashboard').then(m => ({ default: m.ConsentDashboard })));

const tileComponents: Record<CPHITileId, React.LazyExoticComponent<React.FC>> = {
  'patient': CPHIPatientDashboard,
  'clinician': CPHIClinicianDashboard,
  'population': CPHIPopulationAnalytics,
  'command-control': CPHICommandControl,
  'consent': ConsentDashboard,
};

const CPHIDashboardPage: React.FC = () => {
  const [selectedTile, setSelectedTile] = useState<CPHITileId | null>('patient');

  const SelectedComponent = selectedTile ? tileComponents[selectedTile] : null;

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-united-navy">
          <Brain className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Preventive Health Intelligence</h1>
          <p className="text-sm text-muted-foreground">
            CPHI · Camera-derived physiological signals → preventive health insights
          </p>
        </div>
      </div>

      {/* Tile Navigator */}
      <CPHITileNavigator
        selectedTile={selectedTile}
        onSelectTile={setSelectedTile}
      />

      {/* Selected Content */}
      {SelectedComponent && (
        <Suspense fallback={<div className="flex justify-center py-12 text-muted-foreground">Loading module...</div>}>
          <SelectedComponent />
        </Suspense>
      )}
    </div>
  );
};

export default CPHIDashboardPage;
