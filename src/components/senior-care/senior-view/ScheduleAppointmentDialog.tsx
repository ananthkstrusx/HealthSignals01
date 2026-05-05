import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon, Video, Phone, MapPin, Loader2 } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { cn } from '@/lib/utils';
import { useSeniorCareTeam } from '@/hooks/useSeniorCareTeam';

interface ScheduleAppointmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSchedule: (data: {
    provider_id: string;
    appointment_date: string;
    appointment_time: string;
    appointment_type: 'video' | 'in-person' | 'phone';
    notes?: string;
  }) => void;
  isScheduling?: boolean;
}

const timeSlots = [
  '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'
];

export const ScheduleAppointmentDialog: React.FC<ScheduleAppointmentDialogProps> = ({
  open,
  onOpenChange,
  onSchedule,
  isScheduling = false
}) => {
  const { careTeam, isLoading: careTeamLoading } = useSeniorCareTeam();
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<Date>();
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [appointmentType, setAppointmentType] = useState<'video' | 'in-person' | 'phone'>('video');
  const [notes, setNotes] = useState('');

  // Filter care team to only show physicians and nurses
  const availableProviders = careTeam.filter(
    member => ['physician', 'nurse'].includes(member.relationship_type)
  );

  const handleSubmit = () => {
    if (!selectedProvider || !selectedDate || !selectedTime) return;

    onSchedule({
      provider_id: selectedProvider,
      appointment_date: format(selectedDate, 'yyyy-MM-dd'),
      appointment_time: selectedTime,
      appointment_type: appointmentType,
      notes: notes || undefined
    });

    // Reset form
    setSelectedProvider('');
    setSelectedDate(undefined);
    setSelectedTime('');
    setAppointmentType('video');
    setNotes('');
  };

  const isFormValid = selectedProvider && selectedDate && selectedTime;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-primary" />
            Schedule New Appointment
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {/* Provider Selection */}
          <div className="space-y-2">
            <Label htmlFor="provider">Select Provider</Label>
            {careTeamLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading providers...
              </div>
            ) : availableProviders.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No providers in your care team yet. Add a physician or nurse first.
              </p>
            ) : (
              <Select value={selectedProvider} onValueChange={setSelectedProvider}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a provider" />
                </SelectTrigger>
                <SelectContent>
                  {availableProviders.map((provider) => (
                    <SelectItem key={provider.id} value={provider.care_provider_id}>
                      {provider.provider_name} ({provider.relationship_type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Appointment Type */}
          <div className="space-y-2">
            <Label>Appointment Type</Label>
            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant={appointmentType === 'video' ? 'default' : 'outline'}
                size="sm"
                className="flex items-center gap-1"
                onClick={() => setAppointmentType('video')}
              >
                <Video className="h-4 w-4" />
                Video
              </Button>
              <Button
                type="button"
                variant={appointmentType === 'phone' ? 'default' : 'outline'}
                size="sm"
                className="flex items-center gap-1"
                onClick={() => setAppointmentType('phone')}
              >
                <Phone className="h-4 w-4" />
                Phone
              </Button>
              <Button
                type="button"
                variant={appointmentType === 'in-person' ? 'default' : 'outline'}
                size="sm"
                className="flex items-center gap-1"
                onClick={() => setAppointmentType('in-person')}
              >
                <MapPin className="h-4 w-4" />
                In-Person
              </Button>
            </div>
          </div>

          {/* Date Selection */}
          <div className="space-y-2">
            <Label>Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, 'PPP') : 'Pick a date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  disabled={(date) => date < new Date() || date > addDays(new Date(), 60)}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Time Selection */}
          <div className="space-y-2">
            <Label htmlFor="time">Time</Label>
            <Select value={selectedTime} onValueChange={setSelectedTime}>
              <SelectTrigger>
                <SelectValue placeholder="Select time" />
              </SelectTrigger>
              <SelectContent>
                {timeSlots.map((time) => (
                  <SelectItem key={time} value={time}>
                    {format(new Date(`2000-01-01T${time}`), 'h:mm a')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any specific concerns or topics to discuss..."
              className="h-20"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit} 
            disabled={!isFormValid || isScheduling}
          >
            {isScheduling ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Scheduling...
              </>
            ) : (
              'Schedule Appointment'
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
