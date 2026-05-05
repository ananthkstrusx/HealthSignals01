
import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Filter, ClipboardList, FileText, Calendar as CalendarIcon2, AlertCircle, Scissors, Syringe, Stethoscope } from 'lucide-react';
import { format } from 'date-fns';
import { useClinicalData } from '@/hooks/useClinicalData';
import { DataSource } from '@/components/clinical-data/data-models';
import { HealthMobileLayout } from '@/components/health/HealthMobileLayout';
import { MobileHealthTabs } from '@/components/health/MobileHealthTabs';

// Import tabs
import DiagnosesTab from '@/components/clinical-data/tabs/DiagnosesTab';
import AllergiesTab from '@/components/clinical-data/tabs/AllergiesTab';
import ProceduresTab from '@/components/clinical-data/tabs/ProceduresTab';
import ImmunizationsTab from '@/components/clinical-data/tabs/ImmunizationsTab';
import EncountersTab from '@/components/clinical-data/tabs/EncountersTab';
import ClinicalNotesTab from '@/components/clinical-data/tabs/ClinicalNotesTab';
import ClinicalDocumentsTab from '@/components/clinical-data/tabs/ClinicalDocumentsTab';

const ClinicalData: React.FC = () => {
  const { user } = useAuth();
  const { 
    dataSource, 
    setDataSource,
    selectedDate, 
    setSelectedDate,
    diagnoses,
    allergies,
    procedures,
    immunizations,
    encounters,
    clinicalNotes,
    clinicalDocuments,
    isLoading,
    error,
    filterBySource,
    refreshData
  } = useClinicalData();

  // Fix the type error by using a type assertion
  const handleSourceChange = (source: string) => {
    setDataSource(source as DataSource);
  };

  if (!user) {
    return (
      <HealthMobileLayout
        title="Clinical Data"
        description="Access your complete medical history and clinical information"
        icon={ClipboardList}
      >
        <Card>
          <CardContent className="p-6">
            <div className="text-center py-10">
              <h2 className="text-lg font-semibold">User Authentication Required</h2>
              <p className="text-muted-foreground">Please sign in to access clinical data.</p>
            </div>
          </CardContent>
        </Card>
      </HealthMobileLayout>
    );
  }

  const filterControls = (
    <div className="flex flex-col sm:flex-row gap-3 sm:gap-2">
      {/* Filter by source */}
      <div className="flex items-center space-x-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <select 
          value={dataSource}
          onChange={(e) => handleSourceChange(e.target.value)}
          className="border rounded px-2 py-1 text-sm"
        >
          <option value="patient">Patient</option>
          <option value="provider">Provider</option>
          <option value="insurance">Insurance</option>
          <option value="ehr">EHR</option>
          <option value="wearable">Wearable</option>
          <option value="fhir">FHIR</option>
        </select>
      </div>
      
      {/* Date filter */}
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="justify-start text-left font-normal text-sm">
            <CalendarIcon className="mr-2 h-4 w-4" />
            {selectedDate ? (
              format(selectedDate, "PPP")
            ) : (
              <span>All dates</span>
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selectedDate || undefined}
            onSelect={(date) => setSelectedDate(date)}
            initialFocus
          />
          <div className="p-2 border-t">
            <Button 
              onClick={() => setSelectedDate(null)} 
              size="sm" 
              variant="ghost"
              className="w-full"
            >
              Clear
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );

  const tabs = [
    {
      value: 'encounters',
      label: 'Encounters',
      icon: Stethoscope,
      content: <EncountersTab encounters={encounters} />
    },
    {
      value: 'clinical-notes',
      label: 'Clinical Notes',
      icon: FileText,
      content: <ClinicalNotesTab clinicalNotes={clinicalNotes} />
    },
    {
      value: 'documents',
      label: 'Documents',
      icon: FileText,
      content: <ClinicalDocumentsTab documents={clinicalDocuments || []} />
    },
    {
      value: 'diagnoses',
      label: 'Diagnoses',
      icon: ClipboardList,
      content: <DiagnosesTab diagnoses={diagnoses} />
    },
    {
      value: 'allergies',
      label: 'Allergies',
      icon: AlertCircle,
      content: <AllergiesTab allergies={allergies} />
    },
    {
      value: 'procedures',
      label: 'Procedures',
      icon: Scissors,
      content: <ProceduresTab procedures={procedures} />
    },
    {
      value: 'immunizations',
      label: 'Immunizations',
      icon: Syringe,
      content: <ImmunizationsTab immunizations={immunizations} />
    }
  ];

  return (
    <HealthMobileLayout
      title="Clinical Data"
      description="Comprehensive medical history, conditions, and clinical documentation"
      icon={ClipboardList}
      badges={[
        { label: 'HIPAA Compliant', variant: 'secondary' },
        { label: `${dataSource.toUpperCase()} Source`, variant: 'outline' }
      ]}
      headerActions={filterControls}
    >
      <MobileHealthTabs tabs={tabs} defaultValue="encounters" />
    </HealthMobileLayout>
  );
};

export default ClinicalData;
