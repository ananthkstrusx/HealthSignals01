
import React, { useState } from 'react';
import { useDiagnosticData } from '@/hooks/useDiagnosticData';
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import DiagnosticHeader from './DiagnosticHeader';
import DiagnosticDataCard from './DiagnosticDataCard';
import ComorbidityForm from './forms/ComorbidityForm';

interface ComorbiditiesTabProps {
  userId?: string;
}

const ComorbiditiesTab: React.FC<ComorbiditiesTabProps> = ({ userId }) => {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  const {
    isLoading,
    comorbidities,
    addComorbidity,
  } = useDiagnosticData();

  // Filter comorbidities based on status
  const filteredComorbidities = comorbidities.filter(item => 
    statusFilter === "all" || item.status.toLowerCase() === statusFilter
  );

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

  const comorbidityByCategory = filteredComorbidities.reduce((acc, item) => {
    const category = item.category || 'Other';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {} as Record<string, typeof comorbidities>);

  return (
    <div className="space-y-6">
      <DiagnosticHeader 
        title="Comorbidities"
        onAddNew={() => setIsAddDialogOpen(true)}
        addButtonText="Add Comorbidity"
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        statusOptions={[
          { value: "diagnosed", label: "Diagnosed" },
          { value: "resolved", label: "Resolved" },
          { value: "active", label: "Active" }
        ]}
      />

      {filteredComorbidities.length === 0 ? (
        <Card className="p-6 text-center text-muted-foreground">
          {comorbidities.length === 0 
            ? "No comorbidities found. Add your first comorbidity!" 
            : "No comorbidities match the current filter."}
        </Card>
      ) : (
        Object.entries(comorbidityByCategory).map(([category, items]) => (
          <div key={category} className="space-y-4">
            <h3 className="text-lg font-semibold">{category}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => (
                <DiagnosticDataCard
                  key={item.id}
                  title={item.name}
                  date={item.diagnosed_on || undefined}
                  status={item.status}
                  details={[
                    { label: "ICD-10", value: item.icd10 || "N/A" },
                    { label: "Diagnosed On", value: item.diagnosed_on ? new Date(item.diagnosed_on).toLocaleDateString() : "N/A" },
                    { label: "Notes", value: item.notes || "None" }
                  ]}
                />
              ))}
            </div>
          </div>
        ))
      )}

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>Add New Comorbidity</DialogTitle>
          </DialogHeader>
          <ComorbidityForm 
            onSubmit={async (data) => {
              await addComorbidity(data);
              setIsAddDialogOpen(false);
            }}
            onCancel={() => setIsAddDialogOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ComorbiditiesTab;
