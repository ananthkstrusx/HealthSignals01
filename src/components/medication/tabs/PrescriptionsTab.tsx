
import React, { useState } from 'react';
import { usePrescriptions } from '@/hooks/usePrescriptions';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Plus } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import PrescriptionsTable from '../tables/PrescriptionsTable';
import PrescriptionForm from '../forms/PrescriptionForm';
import { Prescription } from '@/models/medicationTypes';

const PrescriptionsTab: React.FC = () => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  
  const {
    isLoading,
    prescriptions,
    addPrescription,
    updatePrescription,
    deletePrescription,
  } = usePrescriptions();

  const handleAddPrescription = async (data: any) => {
    setIsSubmitting(true);
    try {
      await addPrescription(data);
      setIsAddDialogOpen(false);
    } catch (error) {
      console.error("Error adding prescription:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditPrescription = async (data: any) => {
    if (!selectedPrescription) return;
    
    setIsSubmitting(true);
    try {
      await updatePrescription(selectedPrescription.id, data);
      setIsEditDialogOpen(false);
      setSelectedPrescription(null);
    } catch (error) {
      console.error("Error updating prescription:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePrescription = async (prescriptionId: string) => {
    if (confirm('Are you sure you want to delete this prescription?')) {
      await deletePrescription(prescriptionId);
    }
  };

  const handleViewPrescription = (prescription: Prescription) => {
    setSelectedPrescription(prescription);
    setIsEditDialogOpen(true);
  };

  const handleEditClick = (prescription: Prescription) => {
    setSelectedPrescription(prescription);
    setIsEditDialogOpen(true);
  };

  if (isLoading) {
    return <div className="p-4">Loading prescriptions...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold text-united-navy dark:text-white">E-Prescriptions</h2>
        <Button onClick={() => setIsAddDialogOpen(true)} className="bg-united-navy hover:bg-united-navy/90 text-white">
          <Plus className="mr-2 h-4 w-4" />
          Add Prescription
        </Button>
      </div>

      {prescriptions.length === 0 ? (
        <Card className="p-6 text-center text-muted-foreground">
          No prescriptions found. Add your first prescription!
        </Card>
      ) : (
        <PrescriptionsTable
          prescriptions={prescriptions}
          onEdit={handleEditClick}
          onDelete={handleDeletePrescription}
          onView={handleViewPrescription}
        />
      )}

      {/* Add Prescription Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Prescription</DialogTitle>
          </DialogHeader>
          <PrescriptionForm 
            onSubmit={handleAddPrescription}
            onCancel={() => setIsAddDialogOpen(false)}
            isSubmitting={isSubmitting}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Prescription Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedPrescription ? 'Edit Prescription' : 'View Prescription'}
            </DialogTitle>
          </DialogHeader>
          {selectedPrescription && (
            <PrescriptionForm 
              onSubmit={handleEditPrescription}
              onCancel={() => {
                setIsEditDialogOpen(false);
                setSelectedPrescription(null);
              }}
              initialData={selectedPrescription}
              isSubmitting={isSubmitting}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PrescriptionsTab;
