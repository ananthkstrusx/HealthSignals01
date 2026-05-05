import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Pill, Clock, CheckCircle2, AlertCircle, Calendar } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useSeniorMedications } from '@/hooks/useSeniorMedications';
import { format } from 'date-fns';

interface MedicationTrackerProps {
  seniorId?: string;
}

const getStatusColor = (status: 'taken' | 'missed' | 'pending') => {
  switch (status) {
    case 'taken':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-emerald-300';
    case 'pending':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 border-blue-300';
    case 'missed':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300 border-rose-300';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

const getStatusIcon = (status: 'taken' | 'missed' | 'pending') => {
  switch (status) {
    case 'taken':
      return <CheckCircle2 className="h-3 w-3 md:h-4 md:w-4" />;
    case 'pending':
      return <Clock className="h-3 w-3 md:h-4 md:w-4" />;
    case 'missed':
      return <AlertCircle className="h-3 w-3 md:h-4 md:w-4" />;
    default:
      return null;
  }
};

export const MedicationTracker: React.FC<MedicationTrackerProps> = ({ seniorId }) => {
  const { medications, todayCompliance, isLoading, recordCompliance } = useSeniorMedications(seniorId);

  const getMedicationStatus = (medId: string, scheduledTime: string): 'taken' | 'missed' | 'pending' => {
    const compliance = todayCompliance.find(c => c.medication_id === medId);
    if (compliance) {
      return compliance.status as 'taken' | 'missed' | 'pending';
    }
    
    const now = new Date();
    const [hours, minutes] = scheduledTime.split(':');
    const schedTime = new Date(now);
    schedTime.setHours(parseInt(hours), parseInt(minutes), 0);
    
    if (now > schedTime) {
      return 'missed';
    }
    return 'pending';
  };

  const handleAdminister = async (medicationId: string, scheduledTime: string) => {
    const today = format(new Date(), 'yyyy-MM-dd');
    recordCompliance({
      medication_id: medicationId,
      scheduled_time: `${today}T${scheduledTime}:00`,
    });
  };

  if (isLoading) {
    return (
      <Card className="border-teal-200 dark:border-teal-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pill className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            Medication Schedule
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading medications...</p>
        </CardContent>
      </Card>
    );
  }

  if (!seniorId) {
    return (
      <Card className="border-teal-200 dark:border-teal-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pill className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            Medication Schedule
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Please select a patient to view their medication schedule</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-teal-200 dark:border-teal-800">
      <CardHeader className="pb-3 md:pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Pill className="h-4 w-4 md:h-5 md:w-5 text-teal-600 dark:text-teal-400 flex-shrink-0" />
            <CardTitle className="text-base md:text-lg truncate">Medication Schedule</CardTitle>
          </div>
          <Button variant="ghost" size="sm" className="h-7 px-2 md:h-8 md:px-3 flex-shrink-0">
            <Calendar className="h-3 w-3 md:h-4 md:w-4" />
            <span className="hidden sm:inline ml-1 text-xs md:text-sm">View All</span>
          </Button>
        </div>
        <p className="text-xs md:text-sm text-muted-foreground mt-1">
          Today's medication schedule for selected patient
        </p>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[250px] md:h-[300px] lg:h-[350px] pr-2 md:pr-4">
          {medications.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No medications scheduled for today
            </p>
          ) : (
            <div className="space-y-2 md:space-y-3">
              {medications.map((med) => {
                const status = getMedicationStatus(med.id, med.scheduled_time);
                return (
                  <div
                    key={med.id}
                    className="flex flex-col sm:flex-row sm:items-start gap-2 md:gap-3 p-2 md:p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:shadow-sm transition-all"
                  >
                    <div className="flex-1 min-w-0 space-y-1 md:space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm md:text-base text-slate-800 dark:text-slate-200 truncate">
                            {med.medication_name} - {med.dosage}
                          </p>
                          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400">
                            {med.frequency}
                          </p>
                        </div>
                        <Badge variant="outline" className={`${getStatusColor(status)} flex items-center gap-1 flex-shrink-0 text-xs`}>
                          {getStatusIcon(status)}
                          <span className="capitalize">{status}</span>
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs md:text-sm text-slate-500">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3 flex-shrink-0" />
                          <span>{med.scheduled_time}</span>
                        </div>
                        {med.notes && (
                          <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-full">
                            • {med.notes}
                          </span>
                        )}
                      </div>
                    </div>
                    {status === 'pending' && (
                      <Button 
                        size="sm" 
                        className="w-full sm:w-auto h-8 text-xs flex-shrink-0"
                        onClick={() => handleAdminister(med.id, med.scheduled_time)}
                      >
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        Administer
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};
