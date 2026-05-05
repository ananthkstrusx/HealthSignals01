import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Activity, Check, Edit, AlertTriangle, Wifi, WifiOff, RefreshCw, Tablet, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { NCESummaryWidget } from "@/components/nce/NCESummaryWidget";
import type { NCEInput } from "@/services/nce/nceTypes";
import { supabase } from "@/integrations/supabase/client";

// Services
import { 
  fetchDevices, 
  fetchObservations, 
  fetchValidations, 
  submitClinicianEvent, 
  type MonitoringDevice, 
  type DeviceObservation, 
  type ValidationRecord 
} from "@/services/monitoringService";
import { 
  fetchPatientAdmissions, 
  fetchCareTeam,
  fetchPatientDevices,
  type PatientAdmission, 
  type DutyAssignment,
  type AdmissionType 
} from "@/services/monitoring/patientMonitoringService";
import { 
  fetchPatientTasks, 
  completeTask,
  type CareTask 
} from "@/services/monitoring/careTasksService";
import { 
  fetchPatientActions, 
  type PatientAction 
} from "@/services/monitoring/patientActionsService";
import { 
  fetchPatientNotes, 
  type ClinicalNote 
} from "@/services/monitoring/clinicalNotesService";

// Components
import { MonitoringModeToggle } from "./components/MonitoringModeToggle";
import { PatientSelector } from "./components/PatientSelector";
import { PatientInfoCard } from "./components/PatientInfoCard";
import { CareTeamCard } from "./components/CareTeamCard";
import { QuickActionsPanel } from "./components/QuickActionsPanel";
import { TaskListPanel } from "./components/TaskListPanel";
import { ActionTimeline } from "./components/ActionTimeline";
import VitalsTrendChart from "./components/VitalsTrendChart";
import ClinicianConfirmDialog from "./components/ClinicianConfirmDialog";
import { LogActionDialog } from "./components/LogActionDialog";
import { MedicationDialog } from "./components/MedicationDialog";
import { ClinicalNoteDialog } from "./components/ClinicalNoteDialog";
import HandoffDialog from "./components/HandoffDialog";
import { NewAdmissionDialog } from "./components/NewAdmissionDialog";

const BedsideLiveView = () => {
  const { user } = useAuth();
  const userId = user?.id || '';

  // Mode and patient selection
  const [mode, setMode] = useState<AdmissionType>("inpatient");
  const [admissions, setAdmissions] = useState<PatientAdmission[]>([]);
  const [selectedAdmissionId, setSelectedAdmissionId] = useState<string>("");
  const selectedAdmission = admissions.find(a => a.id === selectedAdmissionId);

  // Patient-related data
  const [careTeam, setCareTeam] = useState<DutyAssignment[]>([]);
  const [tasks, setTasks] = useState<CareTask[]>([]);
  const [actions, setActions] = useState<PatientAction[]>([]);
  const [notes, setNotes] = useState<ClinicalNote[]>([]);
  const [vitalReadings, setVitalReadings] = useState<any[]>([]);

  // Device-related data
  const [devices, setDevices] = useState<MonitoringDevice[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<string>("");
  const [observations, setObservations] = useState<DeviceObservation[]>([]);
  const [pendingValidations, setPendingValidations] = useState<ValidationRecord[]>([]);

  // Loading states
  const [isLoading, setIsLoading] = useState(false);
  const [isLoadingPatientData, setIsLoadingPatientData] = useState(false);

  // Dialog states
  const [selectedValidation, setSelectedValidation] = useState<ValidationRecord | null>(null);
  const [validationDialogOpen, setValidationDialogOpen] = useState(false);
  const [logActionDialogOpen, setLogActionDialogOpen] = useState(false);
  const [medicationDialogOpen, setMedicationDialogOpen] = useState(false);
  const [clinicalNoteDialogOpen, setClinicalNoteDialogOpen] = useState(false);
  const [handoffDialogOpen, setHandoffDialogOpen] = useState(false);
  const [newAdmissionDialogOpen, setNewAdmissionDialogOpen] = useState(false);

  // Load admissions when mode changes
  useEffect(() => {
    loadAdmissions();
  }, [mode]);

  // Load patient-specific data when admission is selected
  useEffect(() => {
    if (selectedAdmissionId) {
      loadPatientData();
    }
  }, [selectedAdmissionId]);

  // Load devices
  useEffect(() => {
    loadDevices();
  }, []);

  // Load device observations when device is selected
  useEffect(() => {
    if (selectedDevice) {
      loadObservations();
      loadPendingValidations();
    }
  }, [selectedDevice]);

  const loadAdmissions = async () => {
    setIsLoading(true);
    try {
      const data = await fetchPatientAdmissions(mode, true);
      setAdmissions(data);
      if (data.length > 0 && !selectedAdmissionId) {
        setSelectedAdmissionId(data[0].id);
      }
    } catch (error) {
      console.error("Error loading admissions:", error);
      toast.error("Failed to load patient admissions");
    } finally {
      setIsLoading(false);
    }
  };

  const loadPatientData = async () => {
    if (!selectedAdmissionId) return;
    setIsLoadingPatientData(true);
    try {
      const [teamData, tasksData, actionsData, notesData] = await Promise.all([
        fetchCareTeam(selectedAdmissionId),
        fetchPatientTasks(selectedAdmissionId, { status: ['pending', 'overdue'] }),
        fetchPatientActions(selectedAdmissionId),
        fetchPatientNotes(selectedAdmissionId),
      ]);

      setCareTeam(teamData);
      setTasks(tasksData);
      setActions(actionsData);
      setNotes(notesData);

      // Fetch real device observations for this patient if devices are assigned
      try {
        const patientDevices = await fetchPatientDevices(selectedAdmissionId);
        if (patientDevices.length > 0) {
          // Get observations from assigned devices
          const deviceIds = patientDevices.map(d => d.device_id);
          const observationsPromises = deviceIds.map(deviceId => 
            fetchObservations({ device_id: deviceId, limit: 10 })
          );
          const allObservations = await Promise.all(observationsPromises);
          const flatObservations = allObservations.flat();
          
          // Transform observations to vital readings format
          const realReadings = flatObservations
            .sort((a, b) => new Date(b.device_timestamp).getTime() - new Date(a.device_timestamp).getTime())
            .slice(0, 20)
            .reduce((acc: any[], obs) => {
              // Group observations by timestamp (within 1 minute)
              const timestamp = new Date(obs.device_timestamp).toISOString().slice(0, 16);
              let existing = acc.find(r => r.timestamp.slice(0, 16) === timestamp);
              
              if (!existing) {
                existing = { timestamp: obs.device_timestamp };
                acc.push(existing);
              }
              
              // Map observation types to vital reading fields
              const obsType = (obs.observation_code || obs.observation_type || '').toLowerCase();
              if (obsType.includes('heart') || obsType.includes('hr') || obsType.includes('pulse')) {
                existing.heart_rate = obs.value;
              } else if (obsType.includes('spo2') || obsType.includes('oxygen')) {
                existing.spo2 = obs.value;
              } else if (obsType.includes('resp') || obsType.includes('rr')) {
                existing.respiratory_rate = obs.value;
              } else if (obsType.includes('temp')) {
                existing.temperature = obs.value;
              } else if (obsType.includes('bp') || obsType.includes('systolic')) {
                existing.blood_pressure_systolic = obs.value;
              } else if (obsType.includes('diastolic')) {
                existing.blood_pressure_diastolic = obs.value;
              }
              
              return acc;
            }, []);
          
          setVitalReadings(realReadings);
        } else {
          // No devices assigned - show empty state
          setVitalReadings([]);
        }
      } catch (obsError) {
        console.error("Error loading vital readings:", obsError);
        setVitalReadings([]);
      }
    } catch (error) {
      console.error("Error loading patient data:", error);
    } finally {
      setIsLoadingPatientData(false);
    }
  };

  const loadDevices = async () => {
    try {
      const data = await fetchDevices();
      setDevices(data);
      if (data.length > 0 && !selectedDevice) {
        setSelectedDevice(data[0].id);
      }
    } catch (error) {
      console.error("Error loading devices:", error);
      toast.error("Failed to load devices");
    }
  };

  const loadObservations = async () => {
    if (!selectedDevice) return;
    setIsLoading(true);
    try {
      const data = await fetchObservations({ device_id: selectedDevice, limit: 20 });
      setObservations(data);
    } catch (error) {
      console.error("Error loading observations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadPendingValidations = async () => {
    try {
      const { validations } = await fetchValidations({ status: "pending", limit: 10 });
      setPendingValidations(validations);
    } catch (error) {
      console.error("Error loading validations:", error);
    }
  };

  const handleValidationAction = (validation: ValidationRecord) => {
    setSelectedValidation(validation);
    setValidationDialogOpen(true);
  };

  const handleConfirmAction = async (eventType: 'confirm' | 'override' | 'flag' | 'reject', data: any) => {
    if (!selectedValidation) return;
    
    try {
      await submitClinicianEvent({
        validation_record_id: selectedValidation.id,
        event_type: eventType,
        ...data,
      });
      toast.success(`Validation ${eventType}ed successfully`);
      loadPendingValidations();
      setValidationDialogOpen(false);
    } catch (error) {
      console.error("Error submitting event:", error);
      toast.error("Failed to submit validation action");
    }
  };

  const handleTaskComplete = async (taskId: string) => {
    try {
      await completeTask(taskId, userId);
      toast.success("Task completed");
      loadPatientData();
    } catch (error) {
      console.error("Error completing task:", error);
      toast.error("Failed to complete task");
    }
  };

  const handleRaiseAlert = async () => {
    if (!selectedAdmission) {
      toast.error("Please select a patient first");
      return;
    }
    
    try {
      const { error } = await supabase
        .from('monitoring_alerts')
        .insert({
          alert_type: 'manual_escalation',
          severity: 'warning',
          message: `Manual alert raised for patient ${patientName}`,
          patient_admission_id: selectedAdmissionId,
        });
      
      if (error) throw error;
      toast.success("Alert raised successfully - care team notified");
    } catch (error) {
      console.error("Error raising alert:", error);
      toast.error("Failed to raise alert");
    }
  };

  const handleContact = (staffId: string) => {
    const staffMember = careTeam.find(ct => ct.staff_id === staffId);
    const profile = staffMember?.staff_profile;
    if (profile) {
      // Show contact info in toast since profile type doesn't include contact info
      const name = `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Staff member';
      toast.info(`Contact ${name} through the messaging system`);
    } else {
      toast.info("No contact information available for this staff member");
    }
  };

  const refreshAll = () => {
    loadAdmissions();
    if (selectedAdmissionId) loadPatientData();
    if (selectedDevice) {
      loadObservations();
      loadPendingValidations();
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-green-500';
      case 'offline': return 'bg-destructive';
      case 'maintenance': return 'bg-yellow-500';
      default: return 'bg-muted-foreground';
    }
  };

  const patientName = selectedAdmission?.patient_profile 
    ? `${selectedAdmission.patient_profile.first_name} ${selectedAdmission.patient_profile.last_name}`
    : 'Unknown Patient';

  const pendingMedicationTasks = tasks.filter(t => t.task_type === 'medication_due').length;

  return (
    <div className="space-y-6">
      {/* Header with Mode Toggle */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <Tablet className="h-6 w-6 text-primary" />
          <div>
            <h2 className="text-xl font-semibold">Bedside Live View</h2>
            <p className="text-sm text-muted-foreground">Real-time patient monitoring station</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <MonitoringModeToggle mode={mode} onModeChange={setMode} />
          <Button variant="outline" size="sm" onClick={refreshAll} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Patient Selector */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-end">
            <div className="flex-1 w-full">
              <PatientSelector
                patients={admissions}
                selectedPatientId={selectedAdmissionId}
                onPatientSelect={setSelectedAdmissionId}
                mode={mode}
                isLoading={isLoading}
              />
            </div>
            <Button onClick={() => setNewAdmissionDialogOpen(true)}>
              <UserPlus className="h-4 w-4 mr-2" />
              {mode === "inpatient" ? "New Admission" : "New Visit"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {selectedAdmission ? (
        <>
          {/* Patient Info Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <PatientInfoCard 
              patient={selectedAdmission} 
              mode={mode} 
            />
            <CareTeamCard
              careTeam={careTeam}
              mode={mode}
              onContact={handleContact}
              onHandoff={() => setHandoffDialogOpen(true)}
              isLoading={isLoadingPatientData}
            />
            <QuickActionsPanel
              mode={mode}
              onLogVitals={() => setLogActionDialogOpen(true)}
              onGiveMedication={() => setMedicationDialogOpen(true)}
              onAddNote={() => setClinicalNoteDialogOpen(true)}
              onRaiseAlert={handleRaiseAlert}
              onHandoff={() => setHandoffDialogOpen(true)}
              pendingMedications={pendingMedicationTasks}
              pendingTasks={tasks.length}
            />
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* NCE Intelligence - Center Insert */}
            <div className="lg:col-span-1">
              <NCESummaryWidget
                input={{
                  userId: selectedAdmissionId || 'bedside-patient',
                  timestamp: new Date().toISOString(),
                  physio: {
                    heartRate: observations.find(o => o.observation_type === 'heart_rate')?.value ? Number(observations.find(o => o.observation_type === 'heart_rate')?.value) : undefined,
                    spO2: observations.find(o => o.observation_type === 'spo2')?.value ? Number(observations.find(o => o.observation_type === 'spo2')?.value) : undefined,
                  },
                } as NCEInput}
                compact
                showLink
              />
            </div>

          {/* Main Content Grid (continued) */}
          <div className="lg:col-span-2 grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Device & Validations */}
            <div className="space-y-6">
              {/* Device Selector & Readings */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    Device Readings
                  </CardTitle>
                  <CardDescription>Select bedside monitor type</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Select value={selectedDevice} onValueChange={setSelectedDevice}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select monitor type" />
                    </SelectTrigger>
                    <SelectContent className="bg-background border">
                      {/* Preset device types */}
                      <SelectItem value="philips_mx800">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          Philips IntelliVue MX800
                        </div>
                      </SelectItem>
                      <SelectItem value="ge_carescape">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          GE CARESCAPE B650
                        </div>
                      </SelectItem>
                      <SelectItem value="mindray_n22">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          Mindray BeneView N22
                        </div>
                      </SelectItem>
                      <SelectItem value="nihon_kohden">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          Nihon Kohden BSM-6000
                        </div>
                      </SelectItem>
                      <SelectItem value="drager_infinity">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          Dräger Infinity Delta
                        </div>
                      </SelectItem>
                      <SelectItem value="masimo_root">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          Masimo Root
                        </div>
                      </SelectItem>
                      <SelectItem value="spacelabs_xprezzon">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-green-500" />
                          Spacelabs Xprezzon
                        </div>
                      </SelectItem>
                      <SelectItem value="other">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-muted-foreground" />
                          Other / Manual Entry
                        </div>
                      </SelectItem>
                      {/* Registered devices from database */}
                      {devices.length > 0 && (
                        <>
                          <div className="px-2 py-1 text-xs text-muted-foreground border-t mt-1 pt-2">
                            Registered Devices
                          </div>
                          {devices.map((device) => (
                            <SelectItem key={device.id} value={device.id}>
                              <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full ${getStatusColor(device.status)}`} />
                                {device.manufacturer} {device.model}
                                {device.location?.bed && ` - ${device.location.bed}`}
                              </div>
                            </SelectItem>
                          ))}
                        </>
                      )}
                    </SelectContent>
                  </Select>

                  <div className="space-y-2 max-h-[300px] overflow-y-auto">
                    {observations.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">No observations available</p>
                    ) : (
                      observations.map((obs) => (
                        <div key={obs.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                          <div>
                            <p className="font-medium">{obs.observation_code || obs.observation_type}</p>
                            <p className="text-xs text-muted-foreground">
                              {new Date(obs.device_timestamp).toLocaleTimeString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="text-xl font-bold">{obs.value} <span className="text-sm font-normal">{obs.unit}</span></p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Pending Validations */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">Pending Validations</CardTitle>
                  <CardDescription>AI predictions awaiting review</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 max-h-[300px] overflow-y-auto">
                    {pendingValidations.length === 0 ? (
                      <p className="text-muted-foreground text-center py-8">No pending validations</p>
                    ) : (
                      pendingValidations.map((validation) => (
                        <div key={validation.id} className="p-3 rounded-lg border space-y-2">
                          <div className="flex items-center justify-between">
                            <Badge variant="outline">{validation.biomarker_name}</Badge>
                            <Badge variant={validation.within_threshold ? "default" : "destructive"}>
                              {validation.within_threshold ? "Within" : "Outside"}
                            </Badge>
                          </div>
                          
                          <div className="grid grid-cols-3 gap-2 text-sm">
                            <div>
                              <p className="text-xs text-muted-foreground">AI</p>
                              <p className="font-semibold">{validation.screening_value.toFixed(1)}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Device</p>
                              <p className="font-semibold">{validation.device_value.toFixed(1)}</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Diff</p>
                              <p className={`font-semibold ${Math.abs(validation.difference) > (validation.threshold_value || 5) ? 'text-destructive' : 'text-green-600'}`}>
                                {validation.difference > 0 ? '+' : ''}{validation.difference.toFixed(1)}
                              </p>
                            </div>
                          </div>

                          <div className="flex gap-2 justify-end pt-2">
                            <Button size="sm" variant="outline" onClick={() => handleValidationAction(validation)}>
                              <AlertTriangle className="h-3 w-3 mr-1" />
                              Flag
                            </Button>
                            <Button size="sm" variant="outline" onClick={() => handleValidationAction(validation)}>
                              <Edit className="h-3 w-3 mr-1" />
                              Override
                            </Button>
                            <Button size="sm" onClick={() => handleValidationAction(validation)}>
                              <Check className="h-3 w-3 mr-1" />
                              Confirm
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Right Column - Vitals, Tasks, Timeline */}
            <div className="space-y-6">
              {/* Vitals Trend */}
              <VitalsTrendChart readings={vitalReadings} />

              {/* Pending Tasks */}
              <TaskListPanel
                tasks={tasks}
                onTaskComplete={handleTaskComplete}
                onTaskClick={(task) => console.log('Task clicked:', task)}
                onAddTask={() => setLogActionDialogOpen(true)}
                isLoading={isLoadingPatientData}
                maxDisplay={5}
              />

              {/* Recent Actions & Notes Timeline */}
              <ActionTimeline
                actions={actions}
                notes={notes}
                isLoading={isLoadingPatientData}
              />
            </div>
          </div>
          </div>
        </>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-muted-foreground">
            <Tablet className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg">No patient selected</p>
            <p className="text-sm">Select a patient from the dropdown above to view bedside monitoring</p>
          </CardContent>
        </Card>
      )}

      {/* Dialogs */}
      <ClinicianConfirmDialog
        open={validationDialogOpen}
        onOpenChange={setValidationDialogOpen}
        validation={selectedValidation}
        onConfirm={handleConfirmAction}
      />

      {selectedAdmissionId && (
        <>
          <LogActionDialog
            open={logActionDialogOpen}
            onOpenChange={setLogActionDialogOpen}
            admissionId={selectedAdmissionId}
            userId={userId}
            onSuccess={loadPatientData}
          />

          <MedicationDialog
            open={medicationDialogOpen}
            onOpenChange={setMedicationDialogOpen}
            admissionId={selectedAdmissionId}
            userId={userId}
            onSuccess={loadPatientData}
          />

          <ClinicalNoteDialog
            open={clinicalNoteDialogOpen}
            onOpenChange={setClinicalNoteDialogOpen}
            admissionId={selectedAdmissionId}
            userId={userId}
            onSuccess={loadPatientData}
          />

          <HandoffDialog
            open={handoffDialogOpen}
            onOpenChange={setHandoffDialogOpen}
            patientId={selectedAdmission?.patient_id || ''}
            patientName={patientName}
            pendingTasks={tasks.map(t => ({ id: t.id, title: t.title, priority: t.priority }))}
          />
        </>
      )}

      {/* New Admission Dialog - always available */}
      <NewAdmissionDialog
        open={newAdmissionDialogOpen}
        onOpenChange={setNewAdmissionDialogOpen}
        mode={mode}
        onAdmissionCreated={loadAdmissions}
      />
    </div>
  );
};

export default BedsideLiveView;
