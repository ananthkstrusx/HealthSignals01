
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Clock, Users, Video, CheckCircle } from 'lucide-react';
import { Appointment } from '@/types/appointments';

interface VirtualWaitingRoomProps {
  appointment: Appointment;
  onJoinMeeting: () => void;
}

export const VirtualWaitingRoom: React.FC<VirtualWaitingRoomProps> = ({
  appointment,
  onJoinMeeting,
}) => {
  const [waitTime, setWaitTime] = useState(0);
  const [patientJoined, setPatientJoined] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setWaitTime(prev => prev + 1);
    }, 1000);

    // Simulate patient joining after a short delay
    const joinTimer = setTimeout(() => {
      setPatientJoined(true);
    }, 3000);

    return () => {
      clearInterval(timer);
      clearTimeout(joinTimer);
    };
  }, []);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const appointmentTime = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);

  return (
    <div className="space-y-4">
      <div className="text-center space-y-2">
        <Users className="h-12 w-12 text-blue-600 mx-auto" />
        <h3 className="text-lg font-semibold">Virtual Waiting Room</h3>
        <p className="text-sm text-muted-foreground">
          Appointment scheduled for {appointmentTime.toLocaleTimeString()}
        </p>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-gray-600" />
            <span className="text-sm">Waiting time</span>
          </div>
          <Badge variant="outline">{formatTime(waitTime)}</Badge>
        </div>

        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-gray-600" />
            <span className="text-sm">Patient status</span>
          </div>
          <Badge variant={patientJoined ? "default" : "secondary"}>
            {patientJoined ? (
              <>
                <CheckCircle className="h-3 w-3 mr-1" />
                Ready
              </>
            ) : (
              'Joining...'
            )}
          </Badge>
        </div>

        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-2">
            <Video className="h-4 w-4 text-gray-600" />
            <span className="text-sm">Platform</span>
          </div>
          <Badge variant="outline">
            {appointment.meeting_platform === 'teams' ? 'Microsoft Teams' : 'Google Meet'}
          </Badge>
        </div>
      </div>

      <div className="text-center">
        <Button 
          onClick={onJoinMeeting}
          disabled={!patientJoined}
          className="w-full"
        >
          <Video className="h-4 w-4 mr-2" />
          {patientJoined ? 'Join Consultation' : 'Waiting for patient...'}
        </Button>
        
        {!patientJoined && (
          <p className="text-xs text-muted-foreground mt-2">
            You can join once the patient has entered the waiting room
          </p>
        )}
      </div>
    </div>
  );
};
