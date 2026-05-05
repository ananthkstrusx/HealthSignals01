
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Calendar, Clock, Video, Users, Phone, Edit, Trash2, ExternalLink } from 'lucide-react';
import { Appointment } from '@/types/appointments';
import { format } from 'date-fns';
import { VirtualWaitingRoom } from './VirtualWaitingRoom';

interface AppointmentCardProps {
  appointment: Appointment;
  onEdit?: (appointment: Appointment) => void;
  onCancel?: (appointmentId: string) => void;
  onJoin?: (appointment: Appointment) => void;
  showActions?: boolean;
}

export const AppointmentCard: React.FC<AppointmentCardProps> = ({
  appointment,
  onEdit,
  onCancel,
  onJoin,
  showActions = true,
}) => {
  const [showWaitingRoom, setShowWaitingRoom] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'bg-blue-100 text-blue-800';
      case 'confirmed': return 'bg-green-100 text-green-800';
      case 'in_progress': return 'bg-yellow-100 text-yellow-800';
      case 'completed': return 'bg-gray-100 text-gray-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'no_show': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getPlatformIcon = (platform: string) => {
    switch (platform) {
      case 'teams': return <Video className="h-4 w-4" />;
      case 'google_meet': return <Video className="h-4 w-4" />;
      case 'in_person': return <Users className="h-4 w-4" />;
      default: return <Phone className="h-4 w-4" />;
    }
  };

  const isUpcoming = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`) > new Date();
  const canJoin = appointment.status === 'confirmed' || appointment.status === 'in_progress';

  const handleJoinMeeting = () => {
    if (appointment.virtual_waiting_room && appointment.status !== 'in_progress') {
      setShowWaitingRoom(true);
    } else if (appointment.meeting_url) {
      window.open(appointment.meeting_url, '_blank');
      onJoin?.(appointment);
    }
  };

  return (
    <>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Calendar className="h-4 w-4" />
                {appointment.appointment_type.replace('_', ' ').toUpperCase()}
              </CardTitle>
              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {format(new Date(appointment.appointment_date), 'MMM dd, yyyy')}
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {appointment.appointment_time} ({appointment.duration_minutes} min)
                </div>
              </div>
            </div>
            <Badge className={getStatusColor(appointment.status)}>
              {appointment.status.replace('_', ' ')}
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {getPlatformIcon(appointment.meeting_platform)}
              <span className="capitalize">{appointment.meeting_platform.replace('_', ' ')}</span>
            </div>
            
            {appointment.meeting_platform !== 'in_person' && (
              <div className="flex items-center gap-2 text-xs">
                {appointment.auto_record && (
                  <Badge variant="outline">Recording</Badge>
                )}
                {appointment.auto_transcribe && (
                  <Badge variant="outline">Transcription</Badge>
                )}
                {appointment.virtual_waiting_room && (
                  <Badge variant="outline">Waiting Room</Badge>
                )}
              </div>
            )}
          </div>

          {appointment.notes && (
            <p className="text-sm text-muted-foreground bg-gray-50 p-2 rounded">
              {appointment.notes}
            </p>
          )}

          {showActions && (
            <div className="flex gap-2 pt-2">
              {canJoin && appointment.meeting_platform !== 'in_person' && (
                <Button
                  onClick={handleJoinMeeting}
                  className="flex-1"
                  variant={appointment.status === 'in_progress' ? 'default' : 'outline'}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  {appointment.virtual_waiting_room && appointment.status !== 'in_progress' 
                    ? 'Enter Waiting Room' 
                    : 'Join Meeting'
                  }
                </Button>
              )}
              
              {isUpcoming && appointment.status !== 'cancelled' && (
                <>
                  {onEdit && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEdit(appointment)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  )}
                  {onCancel && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onCancel(appointment.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={showWaitingRoom} onOpenChange={setShowWaitingRoom}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Virtual Waiting Room</DialogTitle>
          </DialogHeader>
          <VirtualWaitingRoom
            appointment={appointment}
            onJoinMeeting={() => {
              if (appointment.meeting_url) {
                window.open(appointment.meeting_url, '_blank');
                onJoin?.(appointment);
              }
              setShowWaitingRoom(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </>
  );
};
