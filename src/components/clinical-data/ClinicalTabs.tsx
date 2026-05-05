
import React from 'react';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { 
  ClipboardList, 
  AlertCircle, 
  Scissors, 
  Syringe, 
  Calendar, 
  FileText,
} from "lucide-react";

// Import tab components
import DiagnosesTab from "./tabs/DiagnosesTab";
import AllergiesTab from "./tabs/AllergiesTab";
import ProceduresTab from "./tabs/ProceduresTab";
import ImmunizationsTab from "./tabs/ImmunizationsTab";
import EncountersTab from "./tabs/EncountersTab";
import ClinicalNotesTab from "./tabs/ClinicalNotesTab";
import { Encounter, ClinicalNote } from './data-models';

interface ClinicalTabsProps {
  activeTab: string;
  setActiveTab: (value: string) => void;
  diagnoses: any[];
  allergies: any[];
  procedures: any[];
  immunizations: any[];
  encounters: Encounter[];
  clinicalNotes: ClinicalNote[];
  filterBySource: (items: any[]) => any[];
}

const ClinicalTabs: React.FC<ClinicalTabsProps> = ({ 
  activeTab, 
  setActiveTab, 
  diagnoses, 
  allergies, 
  procedures,
  immunizations,
  encounters,
  clinicalNotes,
  filterBySource 
}) => {
  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
      <TabsList className="grid grid-cols-3 md:grid-cols-6 mb-4">
        <TabsTrigger value="diagnoses" className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4" />
          <span className="hidden sm:inline">Diagnoses</span>
        </TabsTrigger>
        <TabsTrigger value="allergies" className="flex items-center gap-2">
          <AlertCircle className="h-4 w-4" />
          <span className="hidden sm:inline">Allergies</span>
        </TabsTrigger>
        <TabsTrigger value="procedures" className="flex items-center gap-2">
          <Scissors className="h-4 w-4" />
          <span className="hidden sm:inline">Procedures</span>
        </TabsTrigger>
        <TabsTrigger value="immunizations" className="flex items-center gap-2">
          <Syringe className="h-4 w-4" />
          <span className="hidden sm:inline">Immunizations</span>
        </TabsTrigger>
        <TabsTrigger value="encounters" className="flex items-center gap-2">
          <Calendar className="h-4 w-4" />
          <span className="hidden sm:inline">Encounters</span>
        </TabsTrigger>
        <TabsTrigger value="notes" className="flex items-center gap-2">
          <FileText className="h-4 w-4" />
          <span className="hidden sm:inline">Clinical Notes</span>
        </TabsTrigger>
      </TabsList>

      <TabsContent value="diagnoses" className="space-y-4">
        <DiagnosesTab diagnoses={filterBySource(diagnoses)} />
      </TabsContent>

      <TabsContent value="allergies" className="space-y-4">
        <AllergiesTab allergies={filterBySource(allergies)} />
      </TabsContent>

      <TabsContent value="procedures" className="space-y-4">
        <ProceduresTab procedures={filterBySource(procedures)} />
      </TabsContent>

      <TabsContent value="immunizations" className="space-y-4">
        <ImmunizationsTab immunizations={filterBySource(immunizations)} />
      </TabsContent>

      <TabsContent value="encounters" className="space-y-4">
        <EncountersTab encounters={filterBySource(encounters)} />
      </TabsContent>

      <TabsContent value="notes" className="space-y-4">
        <ClinicalNotesTab clinicalNotes={filterBySource(clinicalNotes)} />
      </TabsContent>
    </Tabs>
  );
};

export default ClinicalTabs;
