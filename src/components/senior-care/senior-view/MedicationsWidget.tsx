import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Pill, Clock, CheckCircle, Plus } from 'lucide-react';
import { useSeniorMedications } from '@/hooks/useSeniorMedications';
import { format } from 'date-fns';

export const MedicationsWidget: React.FC = () => {
  const { medications, todayCompliance, isLoading, recordCompliance } = useSeniorMedications();

  const handleTakeMedication = (medicationId: string) => {
    const now = new Date().toISOString();
    recordCompliance({
      medication_id: medicationId,
      scheduled_time: now,
      notes: 'Confirmed by patient via Senior View'
    });
  };

  const isMedicationTaken = (medId: string) => {
    return todayCompliance.some(c => c.medication_id === medId && c.status === 'taken');
  };

  if (isLoading) {
    return (
      <Card className="border-border bg-card shadow-md">
        <CardContent className="p-6 text-center text-muted-foreground">
          Loading medications...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border bg-card shadow-md hover:shadow-lg transition-shadow">
      <CardHeader className="pb-3">
        <CardTitle className="text-xl font-bold flex items-center gap-2 text-card-foreground">
          <Pill className="h-6 w-6 text-primary" />
          Today's Medications
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {medications.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Pill className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No medications prescribed yet</p>
            <p className="text-xs mt-1">Your care team can add medications for you</p>
          </div>
        ) : (
          medications.map((med) => {
            const taken = isMedicationTaken(med.id);
            return (
              <Card 
                key={med.id} 
                className={taken ? 'bg-success/10 border-success/30' : 'bg-muted/50 border-border'}
              >
                <CardContent className="p-3">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <div className="flex-grow min-w-0 space-y-1.5">
                      <h3 className="text-base font-semibold text-card-foreground">{med.medication_name}</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="text-xs bg-secondary text-secondary-foreground">
                          {med.dosage}
                        </Badge>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {format(new Date(`2000-01-01T${med.scheduled_time}`), 'h:mm a')}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Prescribed by: {med.prescribed_by_name}
                      </p>
                    </div>
                    {taken ? (
                      <div className="flex items-center gap-1.5 text-success font-medium flex-shrink-0">
                        <CheckCircle className="h-5 w-5" />
                        <span className="text-sm">Taken</span>
                      </div>
                    ) : (
                      <Button 
                        size="sm"
                        onClick={() => handleTakeMedication(med.id)}
                        className="w-full sm:w-auto bg-primary hover:bg-primary/90 text-primary-foreground flex-shrink-0"
                      >
                        <CheckCircle className="h-4 w-4 mr-1.5" />
                        Confirm
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </CardContent>
    </Card>
  );
};
