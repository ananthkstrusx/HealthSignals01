import { lazy, Suspense, useState } from "react";
import { Monitor, Activity, AlertTriangle, Server, Heart } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { MonitoringTileNavigator } from "./components/MonitoringTileNavigator";

// Lazy-load each module page
const RiskOverview = lazy(() => import("./PatientDashboard"));
const DigitalTwinPage = lazy(() => import("./DigitalTwinPage"));
const InsightsPage = lazy(() => import("./InsightsPage"));
const PatientAdmissionsPage = lazy(() => import("./PatientAdmissionsPage"));
const BedsideLiveView = lazy(() => import("./BedsideLiveView"));
const ValidationDashboard = lazy(() => import("./ValidationDashboard"));
const DeviceRegistry = lazy(() => import("./DeviceRegistry"));
const AlertsMonitoring = lazy(() => import("./AlertsMonitoring"));
const IntegrationHubPage = lazy(() => import("./IntegrationHubPage"));
const EMSTelemetryPage = lazy(() => import("./EMSTelemetryPage"));
const NurseStationPage = lazy(() => import("./NurseStationPage"));
const CommandCenterPage = lazy(() => import("./CommandCenterPage"));
const ECGAnalysisPage = lazy(() => import("./ECGAnalysisPage"));
const CareTeamPage = lazy(() => import("./CareTeamPage"));
const DeviceCatalogPage = lazy(() => import("./DeviceCatalogPage"));
const NCEMonitoringPanel = lazy(() => import("./NCEMonitoringPanel"));

const tileContentMap: Record<string, React.LazyExoticComponent<React.ComponentType<any>>> = {
  'overview': RiskOverview,
  'digital-twin': DigitalTwinPage,
  'insights': InsightsPage,
  'admissions': PatientAdmissionsPage,
  'bedside': BedsideLiveView,
  'validation': ValidationDashboard,
  'devices': DeviceRegistry,
  'alerts': AlertsMonitoring,
  'integration-hub': IntegrationHubPage,
  'ems': EMSTelemetryPage,
  'nurse-station': NurseStationPage,
  'command-center': CommandCenterPage,
  'ecg': ECGAnalysisPage,
  'care-team': CareTeamPage,
  'device-catalog': DeviceCatalogPage,
  'neurocognitive': NCEMonitoringPanel,
};

const ForecuraMonitoringPage = () => {
  const [activeTile, setActiveTile] = useState<string | null>(null);

  const ActiveContent = activeTile ? tileContentMap[activeTile] : null;

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Monitor className="h-8 w-8 text-united-navy dark:text-united-gold" />
        <div>
          <h1 className="text-3xl font-bold text-united-navy dark:text-white">Forecura Monitoring</h1>
          <p className="text-muted-foreground">
            Real-time device monitoring, validation, and ML feedback management
          </p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="border-united-navy/20">
          <CardContent className="p-4 flex items-center gap-3">
            <Heart className="h-5 w-5 text-united-navy dark:text-united-gold" />
            <div>
              <p className="text-2xl font-bold text-foreground">—</p>
              <p className="text-xs text-muted-foreground">Active Patients</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-united-navy/20">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="h-5 w-5 text-united-gold" />
            <div>
              <p className="text-2xl font-bold text-foreground">—</p>
              <p className="text-xs text-muted-foreground">Active Alerts</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-united-navy/20">
          <CardContent className="p-4 flex items-center gap-3">
            <Server className="h-5 w-5 text-muted-foreground" />
            <div>
              <p className="text-2xl font-bold text-foreground">—</p>
              <p className="text-xs text-muted-foreground">Devices Online</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-united-navy/20">
          <CardContent className="p-4 flex items-center gap-3">
            <Activity className="h-5 w-5 text-united-navy dark:text-united-gold" />
            <div>
              <p className="text-2xl font-bold text-foreground">—</p>
              <p className="text-xs text-muted-foreground">AI Health</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tile Navigator */}
      <MonitoringTileNavigator activeTile={activeTile} onSelect={setActiveTile} />

      {/* Inline Content Area */}
      {ActiveContent && (
        <div className="mt-6">
          <Suspense fallback={
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              Loading module…
            </div>
          }>
            <ActiveContent />
          </Suspense>
        </div>
      )}
    </div>
  );
};

export default ForecuraMonitoringPage;
