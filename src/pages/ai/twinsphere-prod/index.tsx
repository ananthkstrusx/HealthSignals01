import { useState, useEffect } from "react";
import { Globe, RefreshCw, User, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { useSecurePermissions } from "@/hooks/useSecurePermissions";
import { TwinContextProvider, useTwinContext } from "../twinsphere/context/TwinContext";
import { PanelNavigator, PanelType } from "../twinsphere/layouts/PanelNavigator";
import { PatientSelector } from "../twinsphere/components/PatientSelector";
import { useTwinSphereModel } from "../twinsphere/hooks/useTwinSphereModel";

// Panel imports from dev
import { OverviewPanel } from "../twinsphere/panels/Overview/OverviewPanel";
import { PredictSimulatePanel } from "../twinsphere/panels/PredictSimulate/PredictSimulatePanel";
import { InsightsPanel } from "../twinsphere/panels/Insights/InsightsPanel";
import { AdminPanel } from "../twinsphere/panels/Admin/AdminPanel";

function TwinSphereProdLayoutContent() {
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
      {/* Header - Production Styling */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-gradient-to-br from-primary to-primary/80">
            <Globe className="h-6 w-6 sm:h-8 sm:w-8 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold">Forecura TwinSphere™</h1>
              <Badge variant="default" className="text-xs px-2 py-0.5 bg-primary">
                <Zap className="w-3 h-3 mr-1" />
                Production
              </Badge>
            </div>
            <p className="text-muted-foreground text-xs sm:text-sm">Patient-specific physiological modeling & predictive analytics</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {model && (
            <>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => refreshAll()}
                className="min-h-[40px]"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                <span className="hidden sm:inline">Refresh</span>
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={() => calibrateModel()} 
                disabled={isCalibrating}
                className="min-h-[40px]"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isCalibrating ? 'animate-spin' : ''}`} />
                {isCalibrating ? "Calibrating..." : "Calibrate"}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Patient Selector for Clinicians */}
      {isClinician && (
        <PatientSelector 
          selectedPatientId={twinState.patientId} 
          onSelectPatient={handlePatientSelect} 
        />
      )}

      {/* No Patient Selected State */}
      {!isClinician && !patientId && (
        <div className="p-6 rounded-lg border bg-card text-center">
          <User className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Your Digital Twin</h3>
          <p className="text-muted-foreground mb-4">Initialize your personalized physiological model</p>
          <Button onClick={() => initializeModel()} disabled={isInitializing}>
            {isInitializing ? "Initializing..." : "Initialize My TwinSphere™"}
          </Button>
        </div>
      )}

      {/* No Model State */}
      {patientId && !model && !modelLoading && (
        <div className="p-6 rounded-lg border bg-card text-center">
          <Globe className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No Model Found</h3>
          <p className="text-muted-foreground mb-4">Initialize a TwinSphere™ model for this patient</p>
          <Button onClick={() => initializeModel()} disabled={isInitializing}>
            {isInitializing ? "Initializing..." : "Initialize TwinSphere™ Model"}
          </Button>
        </div>
      )}

      {/* Main Content with Panel Navigation */}
      {patientId && model && (
        <div className="space-y-4 sm:space-y-6">
          {/* Panel Navigator */}
          <PanelNavigator 
            activePanel={activePanel} 
            onPanelChange={setActivePanel}
            showAdmin={isAdmin}
          />
          
          {/* Active Panel Content */}
          <div className="min-h-[500px]">
            {renderActivePanel()}
          </div>
        </div>
      )}
    </div>
  );
}

export default function TwinSphereProdPage() {
  return (
    <TwinContextProvider>
      <TwinSphereProdLayoutContent />
    </TwinContextProvider>
  );
}
