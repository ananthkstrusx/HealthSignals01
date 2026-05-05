import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, UserPlus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

interface Profile {
  id: string;
  first_name: string;
  last_name: string;
  contact_email: string;
  date_of_birth?: string;
}

interface NewAdmissionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "inpatient" | "outpatient";
  onAdmissionCreated: () => void;
}

export function NewAdmissionDialog({
  open,
  onOpenChange,
  mode,
  onAdmissionCreated,
}: NewAdmissionDialogProps) {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Profile[]>([]);
  const [isLoadingPatients, setIsLoadingPatients] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Form state
  const [selectedPatientId, setSelectedPatientId] = useState<string>("");
  const [roomNumber, setRoomNumber] = useState("");
  const [bedNumber, setBedNumber] = useState("");
  const [ward, setWard] = useState("");
  const [unitType, setUnitType] = useState("");
  const [clinicName, setClinicName] = useState("");
  const [examRoom, setExamRoom] = useState("");
  const [visitReason, setVisitReason] = useState("");
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [admittingDiagnosis, setAdmittingDiagnosis] = useState("");
  const [acuityLevel, setAcuityLevel] = useState("moderate");
  const [codeStatus, setCodeStatus] = useState("full_code");

  // Fetch patients from organization
  useEffect(() => {
    if (open) {
      fetchPatients();
    }
  }, [open]);

  const fetchPatients = async () => {
    setIsLoadingPatients(true);
    try {
      // First get the user's organization
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user?.id)
        .single();

      if (!userProfile?.organization_id) {
        toast.error("No organization found");
        return;
      }

      // Fetch all patients in the organization (users with patient role or all profiles)
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email, date_of_birth')
        .eq('organization_id', userProfile.organization_id)
        .order('last_name');

      if (error) throw error;
      setPatients(data || []);
    } catch (error) {
      console.error("Error fetching patients:", error);
      toast.error("Failed to load patients");
    } finally {
      setIsLoadingPatients(false);
    }
  };

  const resetForm = () => {
    setSelectedPatientId("");
    setRoomNumber("");
    setBedNumber("");
    setWard("");
    setUnitType("");
    setClinicName("");
    setExamRoom("");
    setVisitReason("");
    setChiefComplaint("");
    setAdmittingDiagnosis("");
    setAcuityLevel("moderate");
    setCodeStatus("full_code");
  };

  const handleSubmit = async () => {
    if (!selectedPatientId) {
      toast.error("Please select a patient");
      return;
    }

    setIsSubmitting(true);
    try {
      // Get organization ID
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user?.id)
        .single();

      const admissionData: any = {
        patient_id: selectedPatientId,
        organization_id: userProfile?.organization_id,
        admission_type: mode,
        admission_date: new Date().toISOString(),
        is_active: true,
        created_by: user?.id,
        chief_complaint: chiefComplaint || null,
        admitting_diagnosis_text: admittingDiagnosis || null,
        acuity_level: acuityLevel,
        code_status: codeStatus,
      };

      // Add mode-specific fields
      if (mode === "inpatient") {
        admissionData.room_number = roomNumber || null;
        admissionData.bed_number = bedNumber || null;
        admissionData.ward = ward || null;
        admissionData.unit_type = unitType || null;
      } else {
        admissionData.clinic_name = clinicName || null;
        admissionData.exam_room = examRoom || null;
        admissionData.visit_reason = visitReason || null;
        admissionData.visit_type = "scheduled";
        admissionData.appointment_time = new Date().toISOString();
      }

      const { error } = await supabase
        .from('monitoring_patient_admissions')
        .insert(admissionData);

      if (error) throw error;

      toast.success(`Patient ${mode === "inpatient" ? "admitted" : "checked in"} successfully`);
      resetForm();
      onOpenChange(false);
      onAdmissionCreated();
    } catch (error: any) {
      console.error("Error creating admission:", error);
      toast.error(error.message || "Failed to create admission");
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedPatient = patients.find(p => p.id === selectedPatientId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            {mode === "inpatient" ? "New Admission" : "New Visit"}
          </DialogTitle>
          <DialogDescription>
            {mode === "inpatient" 
              ? "Admit a patient to the ward"
              : "Check in a patient for an outpatient visit"}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2 space-y-4 py-4">
          {/* Patient Selection */}
          <div className="space-y-2">
            <Label htmlFor="patient">Select Patient *</Label>
            <Select value={selectedPatientId} onValueChange={setSelectedPatientId}>
              <SelectTrigger>
                <SelectValue placeholder={isLoadingPatients ? "Loading..." : "Select a patient"} />
              </SelectTrigger>
              <SelectContent>
                {patients.map((patient) => (
                  <SelectItem key={patient.id} value={patient.id}>
                    {patient.first_name} {patient.last_name} ({patient.contact_email})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {selectedPatient && (
              <p className="text-xs text-muted-foreground">
                Selected: {selectedPatient.first_name} {selectedPatient.last_name}
              </p>
            )}
          </div>

          {/* Mode-specific fields */}
          {mode === "inpatient" ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="ward">Ward</Label>
                  <Select value={ward} onValueChange={setWard}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select ward" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="medical">Medical</SelectItem>
                      <SelectItem value="surgical">Surgical</SelectItem>
                      <SelectItem value="icu">ICU</SelectItem>
                      <SelectItem value="ccu">CCU</SelectItem>
                      <SelectItem value="pediatric">Pediatric</SelectItem>
                      <SelectItem value="maternity">Maternity</SelectItem>
                      <SelectItem value="orthopedic">Orthopedic</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="unitType">Unit Type</Label>
                  <Select value={unitType} onValueChange={setUnitType}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General Ward</SelectItem>
                      <SelectItem value="semi_private">Semi-Private</SelectItem>
                      <SelectItem value="private">Private</SelectItem>
                      <SelectItem value="isolation">Isolation</SelectItem>
                      <SelectItem value="critical">Critical Care</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="room">Room Number</Label>
                  <Input
                    id="room"
                    placeholder="e.g., 302"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="bed">Bed</Label>
                  <Input
                    id="bed"
                    placeholder="e.g., A"
                    value={bedNumber}
                    onChange={(e) => setBedNumber(e.target.value)}
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="clinic">Clinic</Label>
                  <Select value={clinicName} onValueChange={setClinicName}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select clinic" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General Medicine</SelectItem>
                      <SelectItem value="cardiology">Cardiology</SelectItem>
                      <SelectItem value="neurology">Neurology</SelectItem>
                      <SelectItem value="orthopedics">Orthopedics</SelectItem>
                      <SelectItem value="dermatology">Dermatology</SelectItem>
                      <SelectItem value="ent">ENT</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="examRoom">Exam Room</Label>
                  <Input
                    id="examRoom"
                    placeholder="e.g., Room 5"
                    value={examRoom}
                    onChange={(e) => setExamRoom(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="visitReason">Visit Reason</Label>
                <Input
                  id="visitReason"
                  placeholder="Reason for visit"
                  value={visitReason}
                  onChange={(e) => setVisitReason(e.target.value)}
                />
              </div>
            </>
          )}

          {/* Common fields */}
          <div className="space-y-2">
            <Label htmlFor="chiefComplaint">Chief Complaint</Label>
            <Textarea
              id="chiefComplaint"
              placeholder="Patient's main complaint or reason for admission"
              value={chiefComplaint}
              onChange={(e) => setChiefComplaint(e.target.value)}
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="diagnosis">Admitting Diagnosis</Label>
            <Input
              id="diagnosis"
              placeholder="Primary diagnosis"
              value={admittingDiagnosis}
              onChange={(e) => setAdmittingDiagnosis(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="acuity">Acuity Level</Label>
              <Select value={acuityLevel} onValueChange={setAcuityLevel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="moderate">Moderate</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="codeStatus">Code Status</Label>
              <Select value={codeStatus} onValueChange={setCodeStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="full_code">Full Code</SelectItem>
                  <SelectItem value="dnr">DNR</SelectItem>
                  <SelectItem value="dni">DNI</SelectItem>
                  <SelectItem value="comfort_care">Comfort Care</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter className="flex-shrink-0 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || !selectedPatientId}>
            {isSubmitting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {mode === "inpatient" ? "Admit Patient" : "Check In"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
