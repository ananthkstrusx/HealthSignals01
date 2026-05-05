import React, { useState } from 'react';
import { Accordion } from '@/components/ui/accordion';
import { AccordionSection } from '@/components/dashboard/AccordionSection';
import { PatientSelector } from '../caregiver-view/PatientSelector';
import { LiveHealthMetrics } from '../caregiver-view/LiveHealthMetrics';
import { CognitiveNeuroHealth } from '../caregiver-view/CognitiveNeuroHealth';
import { CommunicationHub } from '../caregiver-view/CommunicationHub';
import { MedicationTracker } from './MedicationTracker';
import { IncidentReporting } from './IncidentReporting';
import { ShiftHandoverNotes } from './ShiftHandoverNotes';
import { AddVitalsDialog } from './AddVitalsDialog';
import { SeniorHealthDataManager } from './SeniorHealthDataManager';
import { HealthDataAccordion } from '../shared/HealthDataAccordion';
import { 
  Activity, 
  Heart, 
  Brain, 
  MessageSquare, 
  Pill, 
  AlertTriangle, 
  ClipboardList,
  Database
} from 'lucide-react';

export const NurseViewDashboard: React.FC = () => {
  const [selectedPatientId, setSelectedPatientId] = useState<string>('');
  const [selectedPatientName, setSelectedPatientName] = useState<string | null>(null);

  return (
    <div className="w-full space-y-3 md:space-y-4 lg:space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-teal-50 to-cyan-50 dark:from-teal-950 dark:to-cyan-950 rounded-lg md:rounded-xl p-3 md:p-4 lg:p-6 border border-teal-200 dark:border-teal-800">
        <div className="flex items-center justify-between gap-2 md:gap-3">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="h-9 w-9 md:h-10 md:w-10 lg:h-12 lg:w-12 rounded-full bg-teal-100 dark:bg-teal-900 flex items-center justify-center flex-shrink-0">
              <Activity className="h-4 w-4 md:h-5 md:w-5 lg:h-6 lg:w-6 text-teal-600 dark:text-teal-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-xl md:text-2xl lg:text-3xl font-bold text-slate-800 dark:text-slate-100 truncate">
                Nurse Dashboard
              </h1>
              <p className="text-xs md:text-sm lg:text-base text-slate-600 dark:text-slate-400 truncate">
                Clinical monitoring and care coordination
              </p>
            </div>
          </div>
          <AddVitalsDialog seniorId={selectedPatientId} />
        </div>
      </div>

      {/* Patient Selector - Always visible */}
      <PatientSelector 
        selectedPatientId={selectedPatientId}
        onSelectPatient={(id, name) => {
          setSelectedPatientId(id);
          setSelectedPatientName(name || null);
        }}
      />

      {/* Accordion Sections */}
      <Accordion 
        type="multiple" 
        defaultValue={['live-metrics', 'health-data', 'cognitive-neuro', 'medications']}
        className="space-y-3"
      >
        {/* Live Health Metrics */}
        <AccordionSection
          sectionId="live-metrics"
          title="Real-Time Health Monitoring"
          icon={Activity}
        >
          <LiveHealthMetrics patientId={selectedPatientId} />
        </AccordionSection>

        {/* Health Data (VitalFusion) */}
        <AccordionSection
          sectionId="health-data"
          title="Health Data (VitalFusion)"
          icon={Heart}
        >
          <HealthDataAccordion 
            userId={selectedPatientId} 
            readOnly 
          />
        </AccordionSection>

        {/* Cognitive & Neuro Health */}
        <AccordionSection
          sectionId="cognitive-neuro"
          title="Cognitive & Neuro Health"
          icon={Brain}
        >
          <CognitiveNeuroHealth patientId={selectedPatientId} />
        </AccordionSection>

        {/* Communication Hub */}
        <AccordionSection
          sectionId="communication"
          title="Communication Hub"
          icon={MessageSquare}
        >
          <CommunicationHub patientId={selectedPatientId || null} seniorName={selectedPatientName || undefined} />
        </AccordionSection>

        {/* Health Data Management */}
        <AccordionSection
          sectionId="health-data-manager"
          title="Health Data Management"
          icon={Database}
        >
          <SeniorHealthDataManager 
            seniorId={selectedPatientId} 
            seniorName={selectedPatientName || undefined}
          />
        </AccordionSection>

        {/* Medication Tracker */}
        <AccordionSection
          sectionId="medications"
          title="Medication Management"
          icon={Pill}
        >
          <MedicationTracker seniorId={selectedPatientId} />
        </AccordionSection>

        {/* Incident Reporting */}
        <AccordionSection
          sectionId="incidents"
          title="Incident Reporting"
          icon={AlertTriangle}
        >
          <IncidentReporting seniorId={selectedPatientId} />
        </AccordionSection>

        {/* Shift Handover */}
        <AccordionSection
          sectionId="shift-handover"
          title="Shift Handover Notes"
          icon={ClipboardList}
        >
          <ShiftHandoverNotes />
        </AccordionSection>
      </Accordion>
    </div>
  );
};
