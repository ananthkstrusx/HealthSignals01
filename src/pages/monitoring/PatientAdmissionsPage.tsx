import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  Building2, 
  Stethoscope, 
  Search, 
  Plus, 
  Users,
  BedDouble,
  Clock,
  AlertTriangle
} from "lucide-react";
import { MonitoringModeToggle } from "./components/MonitoringModeToggle";
import { NewAdmissionDialog } from "./components/NewAdmissionDialog";
import { fetchPatientAdmissions, type PatientAdmission } from "@/services/monitoring";
import { useToast } from "@/hooks/use-toast";

const PatientAdmissionsPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [mode, setMode] = useState<"inpatient" | "outpatient">("inpatient");
  const [searchQuery, setSearchQuery] = useState("");
  const [admissions, setAdmissions] = useState<PatientAdmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [newAdmissionOpen, setNewAdmissionOpen] = useState(false);

  useEffect(() => {
    loadAdmissions();
  }, [mode]);

  const loadAdmissions = async () => {
    setLoading(true);
    try {
      const data = await fetchPatientAdmissions(mode);
      setAdmissions(data);
    } catch (error) {
      console.error("Error loading admissions:", error);
      toast({
        title: "Error",
        description: "Failed to load patient admissions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredAdmissions = admissions.filter((admission) => {
    const searchLower = searchQuery.toLowerCase();
    const patientName = admission.patient_profile 
      ? `${admission.patient_profile.first_name} ${admission.patient_profile.last_name}`.toLowerCase()
      : '';
    return (
      admission.patient_id.toLowerCase().includes(searchLower) ||
      patientName.includes(searchLower) ||
      admission.room_number?.toLowerCase().includes(searchLower) ||
      admission.admitting_diagnosis_text?.toLowerCase().includes(searchLower)
    );
  });

  const stats = {
    total: admissions.length,
    critical: admissions.filter(a => a.acuity_level === "critical").length,
    active: admissions.filter(a => a.is_active).length,
  };

  const handlePatientClick = (admission: PatientAdmission) => {
    navigate(`/monitoring/patient/${admission.id}`);
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Patient Admissions</h1>
          <p className="text-muted-foreground">
            Manage and monitor patient admissions across departments
          </p>
        </div>
        <div className="flex items-center gap-3">
          <MonitoringModeToggle mode={mode} onModeChange={setMode} />
          <Button onClick={() => setNewAdmissionOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            New Admission
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">Total Patients</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.critical}</p>
                <p className="text-xs text-muted-foreground">Critical</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-500/10">
                <Clock className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{stats.active}</p>
                <p className="text-xs text-muted-foreground">Active</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-secondary">
                <BedDouble className="h-5 w-5 text-secondary-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {mode === "inpatient" ? "Ward" : "Clinic"}
                </p>
                <p className="text-xs text-muted-foreground">Current View</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search by patient ID, room, or diagnosis..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* Patient List */}
      <Tabs defaultValue="all" className="space-y-4">
        <TabsList>
          <TabsTrigger value="all">All ({filteredAdmissions.length})</TabsTrigger>
          <TabsTrigger value="critical">
            Critical ({filteredAdmissions.filter(a => a.acuity_level === "critical").length})
          </TabsTrigger>
          <TabsTrigger value="active">
            Active ({filteredAdmissions.filter(a => a.is_active).length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <PatientList 
            admissions={filteredAdmissions} 
            loading={loading}
            onPatientClick={handlePatientClick}
            mode={mode}
          />
        </TabsContent>
        <TabsContent value="critical">
          <PatientList 
            admissions={filteredAdmissions.filter(a => a.acuity_level === "critical")} 
            loading={loading}
            onPatientClick={handlePatientClick}
            mode={mode}
          />
        </TabsContent>
        <TabsContent value="active">
          <PatientList 
            admissions={filteredAdmissions.filter(a => a.is_active)} 
            loading={loading}
            onPatientClick={handlePatientClick}
            mode={mode}
          />
        </TabsContent>
      </Tabs>

      {/* New Admission Dialog */}
      <NewAdmissionDialog
        open={newAdmissionOpen}
        onOpenChange={setNewAdmissionOpen}
        mode={mode}
        onAdmissionCreated={loadAdmissions}
      />
    </div>
  );
};

interface PatientListProps {
  admissions: PatientAdmission[];
  loading: boolean;
  onPatientClick: (admission: PatientAdmission) => void;
  mode: "inpatient" | "outpatient";
}

const PatientList = ({ admissions, loading, onPatientClick, mode }: PatientListProps) => {
  if (loading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Loading patients...
        </CardContent>
      </Card>
    );
  }

  if (admissions.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          No patients found. Click "New Admission" to add a patient.
        </CardContent>
      </Card>
    );
  }

  return (
    <ScrollArea className="h-[500px]">
      <div className="space-y-3">
        {admissions.map((admission) => {
          const patientName = admission.patient_profile
            ? `${admission.patient_profile.first_name} ${admission.patient_profile.last_name}`
            : `Patient ${admission.patient_id.slice(0, 8)}`;
          
          return (
            <Card 
              key={admission.id} 
              className="cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => onPatientClick(admission)}
            >
              <CardContent className="py-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="p-2 rounded-full bg-primary/10 flex-shrink-0">
                      {mode === "inpatient" ? (
                        <Building2 className="h-5 w-5 text-primary" />
                      ) : (
                        <Stethoscope className="h-5 w-5 text-primary" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{patientName}</p>
                      <div className="flex flex-wrap items-center gap-1 sm:gap-2 text-sm text-muted-foreground">
                        {mode === "inpatient" ? (
                          <>
                            <span>Room {admission.room_number || "TBD"}</span>
                            <span className="hidden xs:inline">•</span>
                            <span>Bed {admission.bed_number || "TBD"}</span>
                            {admission.ward && (
                              <>
                                <span className="hidden sm:inline">•</span>
                                <span className="hidden sm:inline">{admission.ward}</span>
                              </>
                            )}
                          </>
                        ) : (
                          <>
                            <span>{admission.clinic_name || "General"}</span>
                            {admission.exam_room && (
                              <>
                                <span>•</span>
                                <span>Room {admission.exam_room}</span>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-10 sm:pl-0">
                    <div className="text-left sm:text-right min-w-0 flex-1 sm:flex-initial">
                      <p className="text-sm font-medium truncate max-w-[150px] sm:max-w-[200px]">
                        {admission.admitting_diagnosis_text || admission.chief_complaint || "Pending"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {mode === "inpatient" 
                          ? `Day ${Math.ceil((Date.now() - new Date(admission.admission_date).getTime()) / 86400000)}`
                          : new Date(admission.admission_date).toLocaleDateString()
                        }
                      </p>
                    </div>
                    <div className="flex flex-row sm:flex-col gap-1 flex-shrink-0">
                      <Badge variant={
                        admission.acuity_level === "critical" ? "destructive" :
                        admission.acuity_level === "serious" ? "default" :
                        "secondary"
                      }>
                        {admission.acuity_level || "moderate"}
                      </Badge>
                      <Badge variant={admission.is_active ? "outline" : "secondary"}>
                        {admission.is_active ? "active" : "discharged"}
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </ScrollArea>
  );
};

export default PatientAdmissionsPage;
