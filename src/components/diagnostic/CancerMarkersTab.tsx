import React, { useState } from 'react';
import { useCancerMarkers } from '@/hooks/useCancerMarkers';
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import DiagnosticHeader from './DiagnosticHeader';
import DiagnosticDataCard from './DiagnosticDataCard';
import CancerMarkerForm from './forms/CancerMarkerForm';
import { CancerMarker } from '@/models/diagnosticTypes';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Edit, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cancerMarkerCategories } from '@/data/laboratoryTestsData';

interface CancerMarkersTabProps {
  userId?: string;
}

const CancerMarkersTab: React.FC<CancerMarkersTabProps> = ({ userId }) => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedMarker, setSelectedMarker] = useState<CancerMarker | null>(null);
  
  const {
    isLoading,
    cancerMarkers,
    addCancerMarker,
    updateCancerMarker,
    deleteCancerMarker,
  } = useCancerMarkers();

  console.log('Cancer markers loaded:', cancerMarkers);

  const handleEditMarker = (marker: CancerMarker) => {
    setSelectedMarker(marker);
    setIsEditDialogOpen(true);
  };

  const handleDeleteMarker = async (marker: CancerMarker) => {
    await deleteCancerMarker(marker.id);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    );
  }

  const markersByCategory = cancerMarkers.reduce((acc, marker) => {
    const category = marker.category || 'Other';
    if (!acc[category]) acc[category] = [];
    acc[category].push(marker);
    return acc;
  }, {} as Record<string, typeof cancerMarkers>);

  return (
    <div className="space-y-6">
      <DiagnosticHeader 
        title="Cancer Markers"
        onAddNew={() => setIsAddDialogOpen(true)}
        addButtonText="Add Cancer Marker"
      />

      {/* Show category information */}
      <Card className="p-4 bg-united-navy/5 dark:bg-united-navy/20">
        <h3 className="font-semibold text-united-navy dark:text-white mb-2">Cancer Marker Categories</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {cancerMarkerCategories.map((category) => (
            <div key={category.name} className="p-3 bg-white dark:bg-gray-900 rounded border">
              <h4 className="font-medium text-sm text-united-navy dark:text-white">{category.name}</h4>
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">{category.description}</p>
              <span className="text-xs text-united-navy/70 dark:text-white/70">{category.markers.length} markers available</span>
            </div>
          ))}
        </div>
      </Card>

      {cancerMarkers.length === 0 ? (
        <Card className="p-6 text-center text-muted-foreground">
          <div className="space-y-2">
            <h3 className="text-lg font-medium">No cancer markers found</h3>
            <p className="text-sm">Add your first cancer marker data to get started!</p>
            <Button 
              onClick={() => setIsAddDialogOpen(true)}
              className="mt-4 bg-united-navy hover:bg-united-navy/90 text-white"
            >
              Add Cancer Marker
            </Button>
          </div>
        </Card>
      ) : (
        Object.entries(markersByCategory).map(([category, markers]) => (
          <div key={category} className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-united-navy dark:text-white">{category}</h3>
              <span className="text-sm text-muted-foreground">{markers.length} markers</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {markers.map((marker) => (
                <DiagnosticDataCard
                  key={marker.id}
                  title={marker.name}
                  date={marker.detection_date || undefined}
                  status={marker.marker_value || undefined}
                  details={[
                    { label: "Value", value: marker.marker_value || "N/A" },
                    { label: "ICD Code", value: marker.icd_code || "N/A" },
                    { label: "Description", value: marker.description || "N/A" },
                    { label: "Notes", value: marker.notes || "None" }
                  ]}
                  actions={
                    <>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleEditMarker(marker)}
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
                            <AlertDialogTitle>Delete Cancer Marker</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to delete this cancer marker? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteMarker(marker)}>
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
        ))
      )}

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Cancer Marker</DialogTitle>
          </DialogHeader>
          <CancerMarkerForm 
            onSubmit={async (data) => {
              console.log('Submitting cancer marker:', data);
              await addCancerMarker(data);
              setIsAddDialogOpen(false);
            }}
            onCancel={() => setIsAddDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Cancer Marker</DialogTitle>
          </DialogHeader>
          {selectedMarker && (
            <CancerMarkerForm 
              initialData={selectedMarker}
              onSubmit={async (data) => {
                await updateCancerMarker({
                  id: selectedMarker.id,
                  user_id: selectedMarker.user_id,
                  ...data
                });
                setIsEditDialogOpen(false);
                setSelectedMarker(null);
              }}
              onCancel={() => {
                setIsEditDialogOpen(false);
                setSelectedMarker(null);
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CancerMarkersTab;
