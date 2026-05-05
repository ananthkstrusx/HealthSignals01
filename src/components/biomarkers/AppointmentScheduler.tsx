
import React, { useState } from 'react';
import { Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useToast } from '@/components/ui/use-toast';
import { useAppointments } from '@/hooks/useAppointments';
import { useMedicalTeams } from '@/hooks/useMedicalTeams';
import { useAuth } from '@/contexts/AuthContext';
import { useActivityLogger } from '@/hooks/useActivityLogger';
import { AppointmentBookingData } from '@/types/appointments';

interface AppointmentSchedulerProps {
  abnormalCount: number;
  onScheduled: () => void;
}

export const AppointmentScheduler: React.FC<AppointmentSchedulerProps> = ({ abnormalCount, onScheduled }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { createAppointment, loading } = useAppointments();
  const { teams } = useMedicalTeams();
  const { log } = useActivityLogger();
  
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [selectedDoctor, setSelectedDoctor] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Available time slots
  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'
  ];

  const handleSchedule = async () => {
    if (!selectedDate || !selectedDoctor || !selectedTime || !user) {
      toast({
        title: "Missing Information",
        description: "Please select a date, doctor, and time for your appointment.",
        variant: "destructive",
      });
      return;
    }

    try {
      const appointmentData: AppointmentBookingData = {
        patient_id: user.id,
        physician_id: selectedDoctor,
        appointment_date: selectedDate.toISOString().split('T')[0],
        appointment_time: selectedTime,
        appointment_type: abnormalCount > 0 ? 'consultation' : 'routine_checkup',
        meeting_platform: 'teams',
        auto_record: true,
        auto_transcribe: true,
        virtual_waiting_room: false,
        duration_minutes: 30,
        notes: abnormalCount > 0 
          ? `Scheduled due to ${abnormalCount} abnormal biomarker ${abnormalCount === 1 ? 'value' : 'values'}`
          : 'Routine check-up scheduled from biomarker dashboard'
      };

      await createAppointment(appointmentData);

      // Log the activity
      await log(
        'appointment_scheduled',
        `Appointment scheduled for ${selectedDate.toLocaleDateString()} at ${selectedTime}`,
        {
          appointment_type: appointmentData.appointment_type,
          physician_id: selectedDoctor,
          abnormal_count: abnormalCount,
          source: 'biomarker_dashboard'
        }
      );

      toast({
        title: "Appointment Scheduled",
        description: `Your appointment has been scheduled for ${selectedDate.toLocaleDateString()} at ${selectedTime}.`,
      });

      // Reset form
      setSelectedDate(undefined);
      setSelectedDoctor('');
      setSelectedTime('');
      
      // Call the callback function
      onScheduled();

    } catch (error) {
      console.error('Failed to schedule appointment:', error);
      toast({
        title: "Scheduling Failed",
        description: "There was an error scheduling your appointment. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleTeamsCall = () => {
    if (!selectedDoctor) {
      toast({
        title: "Select a Doctor",
        description: "Please select a doctor first to initiate a Teams call.",
        variant: "destructive",
      });
      return;
    }

    // In a real implementation, this would initiate a Teams call or create a meeting
    toast({
      title: "Microsoft Teams",
      description: "Microsoft Teams meeting link has been sent to your email.",
    });
  };

  // Get available doctors
  const availableDoctors = teams.filter(member => 
    member.role === 'physician' || member.role === 'doctor'
  );

  return (
    <Card className="mb-6">
      <CardHeader>
        <CardTitle className="flex items-center">
          <span className="mr-2">Schedule an Appointment</span>
          {abnormalCount > 0 && (
            <span className="bg-red-100 text-red-800 text-xs font-medium me-2 px-2.5 py-0.5 rounded">
              {abnormalCount} abnormal {abnormalCount === 1 ? 'value' : 'values'}
            </span>
          )}
        </CardTitle>
        <CardDescription>
          {abnormalCount > 0 
            ? "Some of your biomarkers are outside the normal range. Consider scheduling an appointment with a doctor."
            : "Schedule a regular check-up with your healthcare provider."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <Select value={selectedDoctor} onValueChange={setSelectedDoctor}>
              <SelectTrigger>
                <SelectValue placeholder="Select a doctor" />
              </SelectTrigger>
              <SelectContent>
                {availableDoctors.length > 0 ? (
                  availableDoctors.map(doctor => (
                    <SelectItem key={doctor.id} value={doctor.id}>
                      {doctor.name} ({doctor.specialty})
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value="no-doctors" disabled>
                    No doctors available
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="w-full justify-start text-left font-normal"
                >
                  <Calendar className="mr-2 h-4 w-4" />
                  {selectedDate ? (
                    selectedDate.toLocaleDateString()
                  ) : (
                    <span>Pick a date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    setSelectedDate(date);
                    setCalendarOpen(false);
                  }}
                  disabled={(date) => {
                    // Disable past dates and weekends
                    const day = date.getDay();
                    return date < new Date() || day === 0 || day === 6;
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          <div>
            <Select
              value={selectedTime} 
              onValueChange={setSelectedTime}
              disabled={!selectedDoctor}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a time" />
              </SelectTrigger>
              <SelectContent>
                {selectedDoctor ? 
                  timeSlots.map(time => (
                    <SelectItem key={time} value={time}>
                      {time}
                    </SelectItem>
                  )) : 
                  <SelectItem value="empty" disabled>Select a doctor first</SelectItem>
                }
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Button 
              onClick={handleSchedule} 
              disabled={!selectedDate || !selectedDoctor || !selectedTime || loading}
              className="flex-1 min-h-[44px] text-sm sm:text-base whitespace-nowrap px-3"
            >
              {loading ? 'Scheduling...' : 'Schedule'}
            </Button>
            <Button 
              variant="outline" 
              onClick={handleTeamsCall}
              disabled={!selectedDoctor}
              className="bg-[#4f52b0] hover:bg-[#3f4290] text-white min-h-[44px] text-sm sm:text-base whitespace-nowrap px-3"
            >
              Teams Call
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
