import React, { useState } from 'react';
import { Accordion } from '@/components/ui/accordion';
import { AccordionSection } from '@/components/dashboard/AccordionSection';
import { PatientSelector } from './PatientSelector';
import { LiveHealthMetrics } from './LiveHealthMetrics';
import { CognitiveNeuroHealth } from './CognitiveNeuroHealth';
import { AppointmentsTasksWidget } from './AppointmentsTasksWidget';
import { CommunicationHub } from './CommunicationHub';
import { CareNotesWidget } from './CareNotesWidget';
import { SeniorManagementDialog } from './SeniorManagementDialog';
import { BulkSeniorUpload } from './BulkSeniorUpload';
import { EnrolledSeniorsList } from '../admin/EnrolledSeniorsList';
import { HealthDataAccordion } from '../shared/HealthDataAccordion';
import { 
  Stethoscope, 
  Users, 
  Activity, 
  Heart, 
  Brain, 
  MessageSquare, 
  Calendar, 
  FileText 
} from 'lucide-react';

export const CaregiverViewDashboard: React.FC = () => {
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [selectedPatientName, setSelectedPatientName] = useState<string | null>(null);

  return (
    <div className="w-full space-y-4 md:space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950 dark:to-indigo-950 rounded-xl p-4 md:p-6 border border-blue-200 dark:border-blue-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 md:h-12 md:w-12 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
              <Stethoscope className="h-5 w-5 md:h-6 md:w-6 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl md:text-3xl font-bold text-slate-800 dark:text-slate-100 truncate">
                Caregiver Dashboard
              </h1>
              <p className="text-sm md:text-base text-slate-600 dark:text-slate-400 truncate">
                Monitor and support your patients
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <SeniorManagementDialog />
            <BulkSeniorUpload />
          </div>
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
        defaultValue={['enrolled-seniors', 'live-metrics', 'health-data', 'cognitive-neuro']}
        className="space-y-3"
      >
        {/* Enrolled Seniors */}
        <AccordionSection
          sectionId="enrolled-seniors"
          title="Enrolled Seniors"
          icon={Users}
        >
          <EnrolledSeniorsList />
        </AccordionSection>

        {/* Live Health Metrics */}
        <AccordionSection
          sectionId="live-metrics"
          title="Real-Time Health Metrics"
          icon={Activity}
        >
          <LiveHealthMetrics patientId={selectedPatientId} />
        </AccordionSection>

        {/* Health Data (VitalFusion) */}
        <AccordionSection
          sectionId="health-data"
          title="Health Data (AcuVital One)"
          icon={Heart}
        >
          <HealthDataAccordion 
            patientId={selectedPatientId} 
            readOnly 
            useCaregiverVitals 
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
          <CommunicationHub patientId={selectedPatientId} seniorName={selectedPatientName || undefined} />
        </AccordionSection>

        {/* Appointments & Tasks */}
        <AccordionSection
          sectionId="appointments"
          title="Appointments & Tasks"
          icon={Calendar}
        >
          <AppointmentsTasksWidget patientId={selectedPatientId} />
        </AccordionSection>

        {/* Care Notes */}
        <AccordionSection
          sectionId="care-notes"
          title="Care Notes"
          icon={FileText}
        >
          <CareNotesWidget patientId={selectedPatientId} />
        </AccordionSection>
      </Accordion>
    </div>
  );
};
