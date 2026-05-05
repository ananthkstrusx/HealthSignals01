import { useState } from 'react';
import { ArrowLeft, Stethoscope } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ClinicianPatientList, type ConsentedPatient } from './ClinicianPatientList';
import { ClinicianPatientHeader } from './ClinicianPatientHeader';
import { ClinicianRiskSnapshotStrip } from './ClinicianRiskSnapshotStrip';
import { ClinicianSummaryCard } from './ClinicianSummaryCard';
import { ClinicianTileNavigator, type ClinicianTileId } from './ClinicianTileNavigator';
import { ClinicianTilePanels } from './ClinicianTilePanels';
import { ClinicianAlertsActions } from './ClinicianAlertsActions';
import { ClinicianOthersPanel } from './ClinicianOthersPanel';
import { useHealthLensClinicianData } from '@/hooks/useHealthLensClinicianData';

type View = 'patient-list' | 'dashboard' | 'others';

export function HealthLensClinicianLayout() {
  const [view, setView] = useState<View>('patient-list');
  const [selectedPatient, setSelectedPatient] = useState<ConsentedPatient | null>(null);
  const [selectedTile, setSelectedTile] = useState<ClinicianTileId | null>(null);
  const data = useHealthLensClinicianData(selectedPatient?.id ?? null);

  const handleSelectPatient = (patient: ConsentedPatient) => {
    setSelectedPatient(patient);
    setSelectedTile(null);
    setView('dashboard');
  };

  const handleBack = () => {
    if (view === 'others') {
      setView('dashboard');
    } else {
      setView('patient-list');
      setSelectedPatient(null);
      setSelectedTile(null);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        {view !== 'patient-list' && (
          <Button variant="ghost" size="icon" onClick={handleBack} className="shrink-0">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        )}
        <div className="flex items-center gap-2">
          <Stethoscope className="h-5 w-5 text-[hsl(var(--united-gold))]" />
          <h1 className="text-lg font-bold text-foreground">
            {view === 'patient-list' ? 'HealthLens — Clinician View' : view === 'others' ? 'Clinical Actions' : selectedPatient?.fullName || 'Patient Dashboard'}
          </h1>
        </div>
      </div>

      {/* Patient List */}
      {view === 'patient-list' && (
        <ClinicianPatientList onSelectPatient={handleSelectPatient} />
      )}

      {/* Dashboard */}
      {view === 'dashboard' && selectedPatient && !data.loading && (
        <div className="space-y-4">
          <ClinicianPatientHeader patient={selectedPatient} data={data} />
          <ClinicianRiskSnapshotStrip data={data} />
          <ClinicianSummaryCard data={data} />
          <ClinicianTileNavigator
            selected={selectedTile}
            onSelect={setSelectedTile}
            onOpenOthers={() => setView('others')}
          />
          {selectedTile && <ClinicianTilePanels tileId={selectedTile} data={data} />}
          <ClinicianAlertsActions data={data} patientName={selectedPatient.fullName} />
        </div>
      )}

      {view === 'dashboard' && data.loading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      )}

      {/* Others Panel */}
      {view === 'others' && selectedPatient && (
        <ClinicianOthersPanel patient={selectedPatient} />
      )}
    </div>
  );
}
