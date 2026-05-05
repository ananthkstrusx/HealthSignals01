
import React, { useState, useEffect } from 'react';
import { useMedications } from '@/hooks/useMedications';
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import DiagnosticHeader from './DiagnosticHeader';
import DiagnosticDataCard from './DiagnosticDataCard';
import MedicationForm from './forms/MedicationForm';
import { useToast } from '@/components/ui/use-toast';

interface MedicationsTabProps {
  userId?: string;
}

const MedicationsTab: React.FC<MedicationsTabProps> = ({ userId }) => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { toast } = useToast();
  
  const {
    isLoading,
    medications,
    addMedication,
    refreshMedications,
  } = useMedications();

  useEffect(() => {
    // Refresh medications data when component mounts
    refreshMedications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Filter medications based on active status
  const filteredMedications = medications.filter(medication => 
    statusFilter === "all" || 
    (statusFilter === "active" && medication.active) ||
    (statusFilter === "inactive" && !medication.active)
  );

  // Debug log
  useEffect(() => {
    console.log("Medications data:", medications);
  }, [medications]);

  const handleAddMedication = async (data: any) => {
    try {
      await addMedication(data);
      setIsAddDialogOpen(false);
      toast({
        title: "Success",
        description: "Medication added successfully",
      });
      // Explicitly refresh medications after adding
      refreshMedications();
    } catch (error) {
      console.error("Error adding medication:", error);
      toast({
        title: "Error",
        description: "Failed to add medication",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DiagnosticHeader 
        title="Medications"
        onAddNew={() => setIsAddDialogOpen(true)}
        addButtonText="Add Medication"
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        statusOptions={[
          { value: "active", label: "Active" },
          { value: "inactive", label: "Inactive" }
        ]}
      />

      {filteredMedications.length === 0 ? (
        <Card className="p-6 text-center text-muted-foreground">
          {medications.length === 0 
            ? "No medications found. Add your first medication!" 
            : "No medications match the current filter."}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredMedications.map((medication) => (
            <DiagnosticDataCard
              key={medication.id}
              title={medication.name}
              date={medication.start_date || undefined}
              status={medication.active ? "Active" : "Inactive"}
              details={[
                { label: "Dosage", value: medication.dosage || "N/A" },
                { label: "Frequency", value: medication.frequency || "N/A" },
                { label: "Start Date", value: medication.start_date ? new Date(medication.start_date).toLocaleDateString() : "N/A" },
                { label: "End Date", value: medication.end_date ? new Date(medication.end_date).toLocaleDateString() : "Ongoing" },
                { label: "Notes", value: medication.notes || "None" }
              ]}
            />
          ))}
        </div>
      )}

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add New Medication</DialogTitle>
          </DialogHeader>
          <MedicationForm 
            onSubmit={handleAddMedication}
            onCancel={() => setIsAddDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MedicationsTab;
