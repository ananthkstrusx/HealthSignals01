
import React, { useState } from 'react';
import { useRadiology } from '@/hooks/useRadiology';
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import DiagnosticHeader from './DiagnosticHeader';
import DiagnosticDataCard from './DiagnosticDataCard';
import RadiologyTestForm from './forms/RadiologyTestForm';
import { RadiologyTest } from '@/models/diagnosticTypes';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Edit, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface RadiologyTabProps {
  userId?: string;
}

const RadiologyTab: React.FC<RadiologyTabProps> = ({ userId }) => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedTest, setSelectedTest] = useState<RadiologyTest | null>(null);
  
  const {
    isLoading,
    radiologyTests,
    addRadiologyTest,
    updateRadiologyTest,
    deleteRadiologyTest,
  } = useRadiology();

  console.log('Radiology tests loaded:', radiologyTests);

  const handleEditTest = (test: RadiologyTest) => {
    setSelectedTest(test);
    setIsEditDialogOpen(true);
  };

  const handleDeleteTest = async (test: RadiologyTest) => {
    await deleteRadiologyTest(test.id);
  };

  if (isLoading) {
    return (
      <div className="space-y-4 w-full">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full">
      <DiagnosticHeader 
        title="Radiology Tests"
        onAddNew={() => setIsAddDialogOpen(true)}
        addButtonText="Add Radiology Test"
      />

      {radiologyTests.length === 0 ? (
        <Card className="p-6 text-center text-muted-foreground">
          <div className="space-y-2">
            <h3 className="text-lg font-medium">No radiology tests found</h3>
            <p className="text-sm">Add your first radiology test result to get started!</p>
            <Button 
              onClick={() => setIsAddDialogOpen(true)}
              className="mt-4 bg-united-navy hover:bg-united-navy/90 text-white"
            >
              Add Radiology Test
            </Button>
          </div>
        </Card>
      ) : (
        <div className="w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {radiologyTests.map((test) => (
              <DiagnosticDataCard
                key={test.id}
                title={test.test_name}
                date={test.test_date}
                details={[
                  { label: "Referring Physician", value: test.referring_physician || "N/A" },
                  { label: "Results", value: test.results || "N/A" },
                  { label: "Diagnosis", value: test.diagnosis || "N/A" },
                  { label: "ICD Code", value: test.icd_code || "N/A" },
                  ...(test.is_liver_imaging ? [
                    { 
                      label: "Fatty Liver", 
                      value: test.fatty_liver_present ? "Present" : "Not Present",
                      isAbnormal: test.fatty_liver_present
                    },
                    { label: "Fatty Liver Stage", value: test.fatty_liver_stage || "N/A" }
                  ] : []),
                  { label: "Notes", value: test.notes || "None" }
                ]}
                actions={
                  <>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      onClick={() => handleEditTest(test)}
                      className="text-united-navy hover:text-united-navy/80 dark:text-white"
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <Trash className="h-4 w-4 text-destructive" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete Radiology Test</AlertDialogTitle>
                          <AlertDialogDescription>
                            Are you sure you want to delete this radiology test? This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteTest(test)}>
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </>
                }
              />
            ))}
          </div>
        </div>
      )}

      {/* Add New Radiology Test Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Radiology Test</DialogTitle>
          </DialogHeader>
          <RadiologyTestForm 
            onSubmit={async (data) => {
              console.log('Submitting radiology test:', data);
              await addRadiologyTest(data);
              setIsAddDialogOpen(false);
            }}
            onCancel={() => setIsAddDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Radiology Test Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Radiology Test</DialogTitle>
          </DialogHeader>
          {selectedTest && (
            <RadiologyTestForm 
              initialData={selectedTest}
              onSubmit={async (data) => {
                await updateRadiologyTest({
                  id: selectedTest.id,
                  user_id: selectedTest.user_id,
                  ...data
                });
                setIsEditDialogOpen(false);
                setSelectedTest(null);
              }}
              onCancel={() => {
                setIsEditDialogOpen(false);
                setSelectedTest(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RadiologyTab;
