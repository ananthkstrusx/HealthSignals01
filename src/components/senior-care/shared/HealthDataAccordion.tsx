import React from 'react';
import { Accordion } from '@/components/ui/accordion';
import { AccordionSection } from '@/components/dashboard/AccordionSection';
import { Heart, Droplet, Zap, Brain, Activity, BarChart3 } from 'lucide-react';
import VitalSignsTab from '@/components/healthData/tabs/VitalSignsTab';
import MetabolicTab from '@/components/healthData/tabs/MetabolicTab';
import ElectrolytesTab from '@/components/healthData/tabs/ElectrolytesTab';
import NeuroRiskTab from '@/components/healthData/tabs/NeuroRiskTab';
import CognitiveTab from '@/components/healthData/tabs/CognitiveTab';
import CompositeScoresTab from '@/components/healthData/tabs/CompositeScoresTab';
import { VitalSignsAccordion } from '../caregiver-view/VitalSignsAccordion';

interface HealthDataAccordionProps {
  userId?: string | null;
  patientId?: string | null;
  readOnly?: boolean;
  defaultExpanded?: string[];
  useCaregiverVitals?: boolean;
}

export const HealthDataAccordion: React.FC<HealthDataAccordionProps> = ({
  userId,
  patientId,
  readOnly = false,
  defaultExpanded = ['vitals'],
  useCaregiverVitals = false,
}) => {
  const effectiveId = userId || patientId || undefined;

  return (
    <Accordion type="multiple" defaultValue={defaultExpanded} className="space-y-2">
      <AccordionSection
        sectionId="vitals"
        title="Vital Signs"
        icon={Heart}
      >
        {useCaregiverVitals ? (
          <VitalSignsAccordion patientId={patientId || null} />
        ) : (
          <VitalSignsTab userId={effectiveId} readOnly={readOnly} />
        )}
      </AccordionSection>

      <AccordionSection
        sectionId="metabolic"
        title="Metabolic Health"
        icon={Droplet}
      >
        <MetabolicTab userId={effectiveId} readOnly={readOnly} />
      </AccordionSection>

      <AccordionSection
        sectionId="electrolytes"
        title="Electrolytes"
        icon={Zap}
      >
        <ElectrolytesTab userId={effectiveId} readOnly={readOnly} />
      </AccordionSection>

      <AccordionSection
        sectionId="neuro"
        title="Neuro-Risk Assessment"
        icon={Brain}
      >
        <NeuroRiskTab userId={effectiveId} readOnly={readOnly} />
      </AccordionSection>

      <AccordionSection
        sectionId="cognitive"
        title="Cognitive Health"
        icon={Activity}
      >
        <CognitiveTab userId={effectiveId} readOnly={readOnly} />
      </AccordionSection>

      <AccordionSection
        sectionId="composite"
        title="Composite Scores"
        icon={BarChart3}
      >
        <CompositeScoresTab userId={effectiveId} readOnly={readOnly} />
      </AccordionSection>
    </Accordion>
  );
};

export default HealthDataAccordion;
