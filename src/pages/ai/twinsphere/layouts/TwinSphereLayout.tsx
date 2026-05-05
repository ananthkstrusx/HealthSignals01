import { useState, useEffect } from "react";
import { Globe, RefreshCw, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { useSecurePermissions } from "@/hooks/useSecurePermissions";
import { TwinContextProvider, useTwinContext } from "../context/TwinContext";
import { PanelNavigator, PanelType } from "./PanelNavigator";
import { PatientSelector } from "../components/PatientSelector";
import { useTwinSphereModel } from "../hooks/useTwinSphereModel";
import { CircadianRhythmProvider } from "@/contexts/CircadianRhythmContext";

// Panel imports
import { OverviewPanel } from "../panels/Overview/OverviewPanel";
import { PredictSimulatePanel } from "../panels/PredictSimulate/PredictSimulatePanel";
import { InsightsPanel } from "../panels/Insights/InsightsPanel";
import { AdminPanel } from "../panels/Admin/AdminPanel";

function TwinSphereLayoutContent() {
  const { user } = useAuth();
  const { roles } = useSecurePermissions(user?.id);
  const { twinState, setPatientId, setIsClinician, refreshAll } = useTwinContext();
  const [activePanel, setActivePanel] = useState<PanelType>('overview');
  
  const isClinician = roles?.some(r => 
    ['physician', 'nurse', 'pa_admin', 'org_admin', 'super_user', 'medical_provider'].includes(r)
  );
  
  const isAdmin = roles?.some(r => ['org_admin', 'super_user'].includes(r));

  // Set initial patient ID
  useEffect(() => {
    if (!isClinician && user?.id) {
      setPatientId(user.id);
    }
    setIsClinician(isClinician);
  }, [user?.id, isClinician, setPatientId, setIsClinician]);

  const patientId = twinState.patientId || undefined;
  
  const { 
    model, 
    isLoading: modelLoading, 
    initializeModel, 
    calibrateModel, 
    isInitializing, 
    isCalibrating 
  } = useTwinSphereModel(patientId);

  const handlePatientSelect = (id: string | null) => {
    setPatientId(id);
  };

  const renderActivePanel = () => {
    switch (activePanel) {
      case 'overview':
        return <OverviewPanel />;
      case 'predict':
        return <PredictSimulatePanel />;
      case 'insights':
        return <InsightsPanel />;
      case 'admin':
        return isAdmin ? <AdminPanel /> : null;
      default:
        return <OverviewPanel />;
    }
  };

  return (
    <div className="container mx-auto py-4 sm:py-6 px-3 sm:px-6 space-y-4 sm:space-y-6">
      {/* Simple Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600">
            <Globe className="h-5 w-5 sm:h-6 sm:w-6 text-white" />
          </div>
          <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">
            Forecura TwinSphere™ Dashboard
          </h1>
        </div>
        
        {/* Refresh always visible for any user with a patientId */}
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => refreshAll()}
            className="min-h-[36px] rounded-xl"
          >
            <RefreshCw className="h-4 w-4 sm:mr-2" />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>

      {/* Patient Selector for Clinicians - compact */}
      {isClinician && (
        <PatientSelector 
          selectedPatientId={twinState.patientId} 
          onSelectPatient={handlePatientSelect} 
        />
      )}

      {/* No Patient Selected State */}
      {!isClinician && !patientId && (
        <div className="p-6 rounded-2xl border bg-gradient-to-br from-slate-50/80 to-white dark:from-slate-900/80 dark:to-slate-950 text-center">
          <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Your Digital Twin</h3>
          <p className="text-muted-foreground mb-4">Initialize your personalized physiological model</p>
          <Button onClick={() => initializeModel()} disabled={isInitializing} className="rounded-xl">
            {isInitializing ? "Initializing..." : "Initialize My TwinSphere™"}
          </Button>
        </div>
      )}

      {/* No Model State */}
      {patientId && !model && !modelLoading && (
        <div className="p-6 rounded-2xl border bg-gradient-to-br from-slate-50/80 to-white dark:from-slate-900/80 dark:to-slate-950 text-center">
          <Globe className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Model Found</h3>
          <p className="text-muted-foreground mb-4">Initialize a TwinSphere™ model for this patient</p>
          <Button onClick={() => initializeModel()} disabled={isInitializing} className="rounded-xl">
            {isInitializing ? "Initializing..." : "Initialize TwinSphere™ Model"}
          </Button>
        </div>
      )}

      {/* Main Content with Panel Navigation */}
      {patientId && model && (
        <>
          <PanelNavigator 
            activePanel={activePanel} 
            onPanelChange={setActivePanel}
            showAdmin={isAdmin}
          />
          {renderActivePanel()}
        </>
      )}
    </div>
  );
}

export function TwinSphereLayout() {
  return (
    <CircadianRhythmProvider>
      <TwinContextProvider>
        <TwinSphereLayoutContent />
      </TwinContextProvider>
    </CircadianRhythmProvider>
  );
}
