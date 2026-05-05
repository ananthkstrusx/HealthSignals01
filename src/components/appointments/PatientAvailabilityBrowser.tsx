import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, DollarSign, Video, Users, Check } from 'lucide-react';
import { useProviderAvailability } from '@/hooks/useProviderAvailability';
import { useMedicalTeams } from '@/hooks/useMedicalTeams';
import { useAppointments } from '@/hooks/useAppointments';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';

const PatientAvailabilityBrowser: React.FC = () => {
  const { user } = useAuth();
  const { teams } = useMedicalTeams();
  const { slots, loading: slotsLoading, fetchAvailability } = useProviderAvailability();
  const { createAppointment, loading: bookingLoading } = useAppointments();
  
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedProvider, setSelectedProvider] = useState('');
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);

  useEffect(() => {
    fetchAvailability(selectedDate, selectedProvider);
  }, [selectedDate, selectedProvider, fetchAvailability]);

  const physicians = teams.filter(t => t.role === 'physician');

  const handleBookSlot = async (slot: any) => {
    if (!user?.id) return;

    try {
      await createAppointment({
        patient_id: user.id,
        physician_id: slot.provider_id,
        appointment_date: slot.slot_date,
        appointment_time: slot.slot_time,
        appointment_type: 'consultation',
        meeting_platform: slot.consultation_type === 'video' ? 'teams' : 'in_person',
        auto_record: true,
        auto_transcribe: true,
        virtual_waiting_room: false,
        duration_minutes: calculateDuration(slot.slot_time, slot.slot_end_time),
      });

      setSelectedSlot(slot.id);
      fetchAvailability(selectedDate, selectedProvider);
    } catch (error) {
      console.error('Error booking appointment:', error);
    }
  };

  const calculateDuration = (start: string, end: string): number => {
    const [startH, startM] = start.split(':').map(Number);
    const [endH, endM] = end.split(':').map(Number);
    return (endH * 60 + endM) - (startH * 60 + startM);
  };

  const groupedSlots = slots.reduce((acc, slot) => {
    const date = slot.slot_date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(slot);
    return acc;
  }, {} as Record<string, typeof slots>);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Find Available Appointments
          </CardTitle>
          <CardDescription>
            Browse and book available consultation slots with our medical team
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Select Date</Label>
              <Input
                id="date"
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="provider">Preferred Provider</Label>
              <Select value={selectedProvider || 'all'} onValueChange={(value) => setSelectedProvider(value === 'all' ? '' : value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Any available provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any available provider</SelectItem>
                  {physicians.map((physician) => (
                    <SelectItem key={physician.id} value={physician.id}>
                      {physician.name} - {physician.specialty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        {slotsLoading ? (
          <Card>
            <CardContent className="py-12 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading available slots...</p>
            </CardContent>
          </Card>
        ) : Object.keys(groupedSlots).length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">
                No available slots found. Please try a different date or provider.
              </p>
            </CardContent>
          </Card>
        ) : (
          Object.entries(groupedSlots).map(([date, dateSlots]) => (
            <Card key={date}>
              <CardHeader>
                <CardTitle className="text-lg">
                  {format(new Date(date), 'EEEE, MMMM dd, yyyy')}
                </CardTitle>
                <CardDescription>
                  {dateSlots.length} slots available
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {dateSlots.map((slot) => {
                    const physician = physicians.find(p => p.id === slot.provider_id);
                    return (
                      <div
                        key={slot.id}
                        className="border rounded-lg p-4 space-y-3 hover:border-primary transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Clock className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">
                              {slot.slot_time} - {slot.slot_end_time}
                            </span>
                          </div>
                          <Badge variant="outline" className="capitalize">
                            <Video className="h-3 w-3 mr-1" />
                            {slot.consultation_type}
                          </Badge>
                        </div>

                        {physician && (
                          <div className="text-sm">
                            <p className="font-medium">{physician.name}</p>
                            <p className="text-muted-foreground">{physician.specialty}</p>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-2 border-t">
                          <div className="flex items-center gap-1 text-lg font-semibold">
                            <DollarSign className="h-4 w-4" />
                            {slot.consultation_fee}
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleBookSlot(slot)}
                            disabled={bookingLoading || selectedSlot === slot.id}
                          >
                            {selectedSlot === slot.id ? (
                              <>
                                <Check className="h-4 w-4 mr-1" />
                                Booked
                              </>
                            ) : (
                              'Book Now'
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};

export default PatientAvailabilityBrowser;
