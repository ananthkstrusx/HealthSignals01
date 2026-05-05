import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ArrowRightLeft, AlertTriangle, Clock, Pill, FileText, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useMedicalTeamMembers } from "@/hooks/useMedicalTeamMembers";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface HandoffDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patientId: string;
  patientName: string;
  admissionId?: string;
  pendingTasks?: Array<{ id: string; title: string; priority: string }>;
  activeMedications?: Array<{ id: string; name: string; nextDue?: string }>;
  criticalNotes?: Array<{ id: string; content: string }>;
}

const HandoffDialog = ({
  open,
  onOpenChange,
  patientId,
  patientName,
  admissionId,
  pendingTasks = [],
  activeMedications = [],
  criticalNotes = [],
}: HandoffDialogProps) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { teamMembers, isLoading: isLoadingStaff } = useMedicalTeamMembers();
  
  const [receivingStaff, setReceivingStaff] = useState("");
  const [handoffNotes, setHandoffNotes] = useState("");
  const [selectedTasks, setSelectedTasks] = useState<string[]>(pendingTasks.map(t => t.id));
  const [selectedMeds, setSelectedMeds] = useState<string[]>(activeMedications.map(m => m.id));
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset selections when dialog opens
  useEffect(() => {
    if (open) {
      setSelectedTasks(pendingTasks.map(t => t.id));
      setSelectedMeds(activeMedications.map(m => m.id));
      setReceivingStaff("");
      setHandoffNotes("");
    }
  }, [open, pendingTasks, activeMedications]);

  const handleSubmit = async () => {
    if (!receivingStaff) {
      toast({
        title: "Error",
        description: "Please select receiving staff member",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Get current user's name
      const { data: currentUserProfile } = await supabase
        .from('profiles')
        .select('first_name, last_name, contact_email')
        .eq('id', user?.id)
        .single();
      
      const currentUserName = currentUserProfile
        ? `${currentUserProfile.first_name || ''} ${currentUserProfile.last_name || ''}`.trim() || currentUserProfile.contact_email
        : 'Unknown';

      // Get receiving staff name
      const receivingStaffMember = teamMembers.find(m => m.id === receivingStaff);
      const receivingStaffName = receivingStaffMember?.full_name || 'Unknown';

      // Create handoff record
      const { error: handoffError } = await supabase
        .from('monitoring_patient_actions')
        .insert({
          patient_admission_id: admissionId,
          action_type: 'handoff',
          action_category: 'administrative',
          title: `Patient handoff to ${receivingStaffName}`,
          description: handoffNotes || `Patient ${patientName} handed off from ${currentUserName} to ${receivingStaffName}`,
          priority: 'normal',
          status: 'completed',
          performed_by: user?.id,
          completed_time: new Date().toISOString(),
          metadata: {
            receiving_staff_id: receivingStaff,
            receiving_staff_name: receivingStaffName,
            handed_over_by: user?.id,
            handed_over_by_name: currentUserName,
            tasks_transferred: selectedTasks,
            medications_active: selectedMeds,
            critical_notes_count: criticalNotes.length,
          }
        });

      if (handoffError) throw handoffError;
      
      toast({
        title: "Handoff Completed",
        description: `Patient ${patientName} handed off to ${receivingStaffName}`,
      });
      onOpenChange(false);
    } catch (error) {
      console.error("Error completing handoff:", error);
      toast({
        title: "Error",
        description: "Failed to complete handoff",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleTask = (taskId: string) => {
    setSelectedTasks(prev => 
      prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]
    );
  };

  const toggleMed = (medId: string) => {
    setSelectedMeds(prev => 
      prev.includes(medId) ? prev.filter(id => id !== medId) : [...prev, medId]
    );
  };

  // Filter to show only nurses and physicians as valid handoff recipients
  const eligibleStaff = teamMembers.filter(m => 
    ['physician', 'nurse', 'pa_admin', 'medical_provider'].includes(m.role) && m.id !== user?.id
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Patient Handoff - {patientName}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-2">
          <div className="space-y-6 py-4">
            {/* Receiving Staff */}
            <div className="space-y-2">
              <Label>Hand Off To *</Label>
              <Select value={receivingStaff} onValueChange={setReceivingStaff}>
                <SelectTrigger>
                  <SelectValue placeholder={isLoadingStaff ? "Loading staff..." : "Select receiving staff"} />
                </SelectTrigger>
                <SelectContent>
                  {isLoadingStaff ? (
                    <div className="flex items-center justify-center p-4">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Loading...
                    </div>
                  ) : eligibleStaff.length === 0 ? (
                    <div className="p-4 text-center text-muted-foreground">
                      No eligible staff members found
                    </div>
                  ) : (
                    eligibleStaff.map((staff) => (
                      <SelectItem key={staff.id} value={staff.id}>
                        {staff.full_name} ({staff.role})
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Pending Tasks */}
            {pendingTasks.length > 0 && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Clock className="h-4 w-4" />
                  Pending Tasks to Transfer
                </Label>
                <div className="space-y-2 bg-muted/50 rounded-lg p-3">
                  {pendingTasks.map((task) => (
                    <div key={task.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedTasks.includes(task.id)}
                        onCheckedChange={() => toggleTask(task.id)}
                      />
                      <span className="text-sm flex-1">{task.title}</span>
                      <Badge variant={task.priority === "high" ? "destructive" : "secondary"}>
                        {task.priority}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Active Medications */}
            {activeMedications.length > 0 && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Pill className="h-4 w-4" />
                  Active Medication Orders
                </Label>
                <div className="space-y-2 bg-muted/50 rounded-lg p-3">
                  {activeMedications.map((med) => (
                    <div key={med.id} className="flex items-center gap-2">
                      <Checkbox
                        checked={selectedMeds.includes(med.id)}
                        onCheckedChange={() => toggleMed(med.id)}
                      />
                      <span className="text-sm flex-1">{med.name}</span>
                      {med.nextDue && (
                        <span className="text-xs text-muted-foreground">
                          Next: {med.nextDue}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Critical Notes */}
            {criticalNotes.length > 0 && (
              <div className="space-y-2">
                <Label className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  Critical Notes
                </Label>
                <div className="space-y-2">
                  {criticalNotes.map((note) => (
                    <div 
                      key={note.id} 
                      className="text-sm p-2 bg-destructive/10 border border-destructive/20 rounded"
                    >
                      {note.content}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Handoff Notes */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Handoff Notes
              </Label>
              <Textarea
                placeholder="Include any important observations, concerns, or instructions for the receiving staff..."
                value={handoffNotes}
                onChange={(e) => setHandoffNotes(e.target.value)}
                rows={4}
              />
            </div>
          </div>
        </div>

        <DialogFooter className="flex-shrink-0 pt-4 border-t">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting || !receivingStaff}>
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Processing...
              </>
            ) : (
              "Complete Handoff"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default HandoffDialog;