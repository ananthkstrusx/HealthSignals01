import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, RefreshCw, Activity } from "lucide-react";
import { PatientInfoCard } from "./components/PatientInfoCard";
import { CareTeamCard } from "./components/CareTeamCard";
import { QuickActionsPanel } from "./components/QuickActionsPanel";
import { ActionTimeline } from "./components/ActionTimeline";
import { TaskListPanel } from "./components/TaskListPanel";
import VitalsTrendChart from "./components/VitalsTrendChart";
import { LogActionDialog } from "./components/LogActionDialog";
import { MedicationDialog } from "./components/MedicationDialog";
import { ClinicalNoteDialog } from "./components/ClinicalNoteDialog";
import HandoffDialog from "./components/HandoffDialog";
import { 
  fetchPatientAdmission, 
  fetchPatientDevices,
  fetchCareTeam,
  type PatientAdmission,
  type PatientDevice,
  type DutyAssignment 
} from "@/services/monitoring";
import { fetchPatientActions, type PatientAction } from "@/services/monitoring/patientActionsService";
import { fetchPatientTasks, type CareTask } from "@/services/monitoring/careTasksService";
import { fetchPatientNotes, type ClinicalNote } from "@/services/monitoring/clinicalNotesService";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const PatientDashboard = () => {
  const { admissionId } = useParams<{ admissionId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [admission, setAdmission] = useState<PatientAdmission | null>(null);
  const [devices, setDevices] = useState<PatientDevice[]>([]);
  const [careTeam, setCareTeam] = useState<DutyAssignment[]>([]);
  const [actions, setActions] = useState<PatientAction[]>([]);
  const [tasks, setTasks] = useState<CareTask[]>([]);
  const [notes, setNotes] = useState<ClinicalNote[]>([]);
  const [loading, setLoading] = useState(true);

  // Dialog states
  const [logActionOpen, setLogActionOpen] = useState(false);
  const [medicationOpen, setMedicationOpen] = useState(false);
  const [clinicalNoteOpen, setClinicalNoteOpen] = useState(false);
  const [handoffOpen, setHandoffOpen] = useState(false);

  const loadData = async () => {
    if (!admissionId) return;
    
    setLoading(true);
    try {
      const [admissionData, devicesData, teamData, actionsData, tasksData, notesData] = await Promise.all([
        fetchPatientAdmission(admissionId),
        fetchPatientDevices(admissionId),
        fetchCareTeam(admissionId),
        fetchPatientActions(admissionId),
        fetchPatientTasks(admissionId),
        fetchPatientNotes(admissionId),
      ]);

      setAdmission(admissionData);
      setDevices(devicesData);
      setCareTeam(teamData);
      setActions(actionsData);
      setTasks(tasksData);
      setNotes(notesData);
    } catch (error) {
      console.error("Error loading patient data:", error);
      toast({
        title: "Error",
        description: "Failed to load patient data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [admissionId]);

  const handleActionComplete = () => {
    loadData();
  };

  // Mock vitals data for chart
  const vitalReadings = [
    { timestamp: new Date(Date.now() - 4 * 3600000).toISOString(), heart_rate: 72, spo2: 98, respiratory_rate: 16 },
    { timestamp: new Date(Date.now() - 3 * 3600000).toISOString(), heart_rate: 75, spo2: 97, respiratory_rate: 18 },
    { timestamp: new Date(Date.now() - 2 * 3600000).toISOString(), heart_rate: 78, spo2: 96, respiratory_rate: 17 },
    { timestamp: new Date(Date.now() - 1 * 3600000).toISOString(), heart_rate: 74, spo2: 98, respiratory_rate: 16 },
    { timestamp: new Date().toISOString(), heart_rate: 76, spo2: 97, respiratory_rate: 17 },
  ];

  if (loading) {
    return (
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-center h-64">
          <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    );
  }

  if (!admission) {
    return (
      <div className="container mx-auto py-6">
        <div className="text-center">
          <p className="text-muted-foreground">Patient admission not found</p>
          <Button variant="outline" onClick={() => navigate(-1)} className="mt-4">
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Patient Dashboard</h1>
            <p className="text-muted-foreground">
              {admission.admission_type === "inpatient" ? "Inpatient" : "Outpatient"} • 
              Room {admission.room_number || "N/A"}
            </p>
          </div>
        </div>
        <Button variant="outline" onClick={loadData}>
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Patient Info & Care Team */}
        <div className="space-y-6">
          <PatientInfoCard patient={admission} mode={admission.admission_type} />
          <CareTeamCard careTeam={careTeam} mode={admission.admission_type} onHandoff={() => setHandoffOpen(true)} />
        </div>

        {/* Center Column - Vitals & Devices */}
        <div className="space-y-6">
          <VitalsTrendChart readings={vitalReadings} />
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Activity className="h-4 w-4" />
                Assigned Devices ({devices.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {devices.length === 0 ? (
                <p className="text-sm text-muted-foreground">No devices assigned</p>
              ) : (
                <div className="space-y-2">
                  {devices.map((device) => (
                    <div key={device.id} className="flex items-center justify-between p-2 bg-muted/50 rounded">
                      <span className="text-sm">{device.device_info?.model || "Unknown"}</span>
                      <span className={`text-xs px-2 py-1 rounded ${device.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {device.is_active ? "Active" : "Inactive"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Actions & Tasks */}
        <div className="space-y-6">
          <QuickActionsPanel
            mode={admission.admission_type}
            onLogVitals={() => setLogActionOpen(true)}
            onGiveMedication={() => setMedicationOpen(true)}
            onAddNote={() => setClinicalNoteOpen(true)}
            onRaiseAlert={() => toast({ title: "Alert", description: "Alert feature coming soon" })}
            onHandoff={() => setHandoffOpen(true)}
          />
          <TaskListPanel
            tasks={tasks}
            onTaskComplete={handleActionComplete}
          />
          <ActionTimeline
            actions={actions}
            notes={notes}
          />
        </div>
      </div>

      {/* Dialogs */}
      <LogActionDialog
        open={logActionOpen}
        onOpenChange={setLogActionOpen}
        admissionId={admissionId!}
        userId={user?.id || ""}
        onSuccess={handleActionComplete}
      />
      <MedicationDialog
        open={medicationOpen}
        onOpenChange={setMedicationOpen}
        admissionId={admissionId!}
        userId={user?.id || ""}
        onSuccess={handleActionComplete}
      />
      <ClinicalNoteDialog
        open={clinicalNoteOpen}
        onOpenChange={setClinicalNoteOpen}
        admissionId={admissionId!}
        userId={user?.id || ""}
        onSuccess={handleActionComplete}
      />
      <HandoffDialog
        open={handoffOpen}
        onOpenChange={setHandoffOpen}
        patientId={admission.patient_id}
        patientName={`Patient ${admission.patient_id.slice(0, 8)}`}
        pendingTasks={tasks.filter(t => t.status === "pending").map(t => ({
          id: t.id,
          title: t.title,
          priority: t.priority,
        }))}
      />
    </div>
  );
};

export default PatientDashboard;
