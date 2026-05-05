/**
 * Care / Appointments Drilldown Panel
 * 
 * Data Sources (HDM-only):
 * - healthdata.appointments
 * - healthdata.medications
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Calendar, Pill, Clock, User, MapPin, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CarePanelProps {
  appointments: Array<{
    id: string;
    date: string;
    provider: string;
    type: string;
    status: 'scheduled' | 'completed' | 'cancelled';
  }>;
  medications: Array<{
    id: string;
    name: string;
    dosage: string;
    frequency: string;
    start_date: string;
  }>;
}

const STATUS_CONFIG = {
  scheduled: { 
    label: 'Scheduled', 
    icon: Clock, 
    color: 'text-blue-600',
    bg: 'bg-blue-100 dark:bg-blue-900/30'
  },
  completed: { 
    label: 'Completed', 
    icon: CheckCircle, 
    color: 'text-green-600',
    bg: 'bg-green-100 dark:bg-green-900/30'
  },
  cancelled: { 
    label: 'Cancelled', 
    icon: XCircle, 
    color: 'text-red-600',
    bg: 'bg-red-100 dark:bg-red-900/30'
  },
};

export function CarePanel({ appointments, medications }: CarePanelProps) {
  // Separate upcoming and past appointments
  const now = new Date();
  const upcomingAppointments = appointments.filter(
    a => new Date(a.date) >= now && a.status === 'scheduled'
  );
  const pastAppointments = appointments.filter(
    a => new Date(a.date) < now || a.status !== 'scheduled'
  );

  return (
    <div className="space-y-4">
      {/* Preamble */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-1">📅 Care Management</h3>
          <p className="text-xs text-muted-foreground">
            Track appointments and medications from Health Data Management. 
            Medication data informs TwinSphere™ simulations and drug interaction analysis.
          </p>
        </CardContent>
      </Card>

      <Tabs defaultValue="appointments" className="w-full">
        <TabsList className="grid w-full grid-cols-2 h-auto">
          <TabsTrigger value="appointments" className="text-xs sm:text-sm py-2">
            <Calendar className="w-3 h-3 mr-1.5" />
            Appointments
          </TabsTrigger>
          <TabsTrigger value="medications" className="text-xs sm:text-sm py-2">
            <Pill className="w-3 h-3 mr-1.5" />
            Medications
          </TabsTrigger>
        </TabsList>

        <TabsContent value="appointments" className="mt-4 space-y-4">
          {/* Upcoming Appointments */}
          {upcomingAppointments.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Clock className="w-4 h-4 text-blue-600" />
                  Upcoming Appointments
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {upcomingAppointments.map((apt) => (
                  <AppointmentCard key={apt.id} appointment={apt} />
                ))}
              </CardContent>
            </Card>
          )}

          {/* Past Appointments */}
          {pastAppointments.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">Past Appointments</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {pastAppointments.slice(0, 5).map((apt) => (
                  <AppointmentCard key={apt.id} appointment={apt} />
                ))}
              </CardContent>
            </Card>
          )}

          {appointments.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center">
                <Calendar className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
                <h3 className="font-medium mb-1">No Appointments</h3>
                <p className="text-sm text-muted-foreground">
                  Schedule an appointment with your healthcare provider
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="medications" className="mt-4 space-y-4">
          {medications.length > 0 ? (
            <div className="space-y-3">
              {medications.map((med) => (
                <Card key={med.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                        <Pill className="w-5 h-5 text-purple-600" />
                      </div>
                      <div className="flex-1">
                        <h4 className="font-medium text-sm">{med.name}</h4>
                        <div className="flex flex-wrap gap-2 mt-1">
                          {med.dosage && (
                            <Badge variant="outline" className="text-[10px]">
                              {med.dosage}
                            </Badge>
                          )}
                          {med.frequency && (
                            <Badge variant="outline" className="text-[10px]">
                              {med.frequency}
                            </Badge>
                          )}
                        </div>
                        {med.start_date && (
                          <p className="text-xs text-muted-foreground mt-2">
                            Started: {new Date(med.start_date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <Pill className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
                <h3 className="font-medium mb-1">No Medications</h3>
                <p className="text-sm text-muted-foreground">
                  Add medications to track and inform health predictions
                </p>
              </CardContent>
            </Card>
          )}

          {/* Medication Reminder */}
          {medications.length > 0 && (
            <Card className="border-purple-200 bg-purple-50 dark:bg-purple-950/30">
              <CardContent className="p-4 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-medium text-sm text-purple-700 dark:text-purple-400">
                    TwinSphere™ Integration
                  </h4>
                  <p className="text-xs text-purple-600/80">
                    Your medications are used in TwinSphere™ simulations to predict 
                    physiological responses to dosage changes.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* Data Source */}
      <div className="flex items-center justify-center">
        <Badge variant="outline" className="text-[10px]">Source: Health Data Management</Badge>
      </div>
    </div>
  );
}

function AppointmentCard({ appointment }: { appointment: CarePanelProps['appointments'][0] }) {
  const config = STATUS_CONFIG[appointment.status];
  const StatusIcon = config.icon;
  const appointmentDate = new Date(appointment.date);
  
  return (
    <div className={cn("p-3 rounded-lg border", config.bg)}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="font-medium text-sm">{appointment.type}</span>
            <Badge variant="outline" className={cn("text-[10px]", config.color)}>
              <StatusIcon className="w-3 h-3 mr-1" />
              {config.label}
            </Badge>
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <User className="w-3 h-3" />
              {appointment.provider}
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {appointmentDate.toLocaleDateString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
