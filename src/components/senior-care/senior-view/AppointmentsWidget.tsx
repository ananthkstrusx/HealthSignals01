import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Video, Clock, User, Phone, MapPin, Loader2 } from 'lucide-react';
import { useSeniorAppointments } from '@/hooks/useSeniorAppointments';
import { format, isToday, isTomorrow } from 'date-fns';
import { ScheduleAppointmentDialog } from './ScheduleAppointmentDialog';
import { toast } from 'sonner';

export const AppointmentsWidget: React.FC = () => {
  const { appointments, isLoading, scheduleAppointment } = useSeniorAppointments();
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [isScheduling, setIsScheduling] = useState(false);

  const handleJoinCall = (videoUrl?: string) => {
    if (videoUrl) {
      window.open(videoUrl, '_blank');
    } else {
      toast.info('Video call link will be available closer to your appointment time.');
    }
  };

  const handleScheduleAppointment = async (data: {
    provider_id: string;
    appointment_date: string;
    appointment_time: string;
    appointment_type: 'video' | 'in-person' | 'phone';
    notes?: string;
  }) => {
    setIsScheduling(true);
    try {
      await scheduleAppointment(data);
      setShowScheduleDialog(false);
    } finally {
      setIsScheduling(false);
    }
  };

  const getDateLabel = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isToday(date)) return 'Today';
    if (isTomorrow(date)) return 'Tomorrow';
    return format(date, 'MMM dd, yyyy');
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'video': return <Video className="h-3.5 w-3.5 mr-1" />;
      case 'phone': return <Phone className="h-3.5 w-3.5 mr-1" />;
      case 'in-person': return <MapPin className="h-3.5 w-3.5 mr-1" />;
      default: return null;
    }
  };

  if (isLoading) {
    return (
      <Card className="border-border bg-card shadow-md">
        <CardContent className="p-6 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="border-border bg-card shadow-md hover:shadow-lg transition-shadow">
        <CardHeader className="pb-3">
          <CardTitle className="text-xl font-bold flex items-center gap-2 text-card-foreground">
            <Calendar className="h-6 w-6 text-primary" />
            Upcoming Appointments
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {appointments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No upcoming appointments</p>
            </div>
          ) : (
            appointments.slice(0, 2).map((apt) => (
              <Card key={apt.id} className="bg-primary/5 border-primary/20">
                <CardContent className="p-3">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-bold flex items-center gap-1.5 text-card-foreground">
                          <User className="h-4 w-4 flex-shrink-0" />
                          <span className="truncate">{apt.provider_name}</span>
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">{apt.provider_specialty}</p>
                      </div>
                      <Badge className="bg-primary text-primary-foreground text-xs px-2 py-0.5 flex-shrink-0">
                        {getTypeIcon(apt.appointment_type)}
                        {apt.appointment_type}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1 font-medium">
                        <Calendar className="h-3.5 w-3.5" />
                        {getDateLabel(apt.appointment_date)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {format(new Date(`2000-01-01T${apt.appointment_time}`), 'h:mm a')}
                      </span>
                    </div>

                    {apt.appointment_type === 'video' && (
                      <Button 
                        size="sm" 
                        className="w-full text-sm py-4 bg-primary hover:bg-primary/90 text-primary-foreground"
                        onClick={() => handleJoinCall(apt.video_call_url)}
                      >
                        <Video className="h-4 w-4 mr-1.5" />
                        Join Video Call
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}

          <Button 
            variant="outline" 
            size="sm" 
            className="w-full text-sm hover:bg-accent"
            onClick={() => setShowScheduleDialog(true)}
          >
            <Calendar className="h-4 w-4 mr-1.5" />
            Schedule Appointment
          </Button>
        </CardContent>
      </Card>

      <ScheduleAppointmentDialog
        open={showScheduleDialog}
        onOpenChange={setShowScheduleDialog}
        onSchedule={handleScheduleAppointment}
        isScheduling={isScheduling}
      />
    </>
  );
};
