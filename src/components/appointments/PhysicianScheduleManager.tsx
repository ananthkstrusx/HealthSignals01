
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Users, Save } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface PhysicianSchedule {
  id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  break_start_time?: string | null;
  break_end_time?: string | null;
  max_appointments_per_slot: number;
  slot_duration_minutes: number;
  is_available: boolean;
  consultation_type?: string;
  consultation_fee?: number;
  location?: string | null;
  teams_calendar_synced?: boolean;
}

const PhysicianScheduleManager = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [schedules, setSchedules] = useState<PhysicianSchedule[]>([]);
  const [loading, setLoading] = useState(true);

  const daysOfWeek = [
    'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'
  ];

  useEffect(() => {
    if (user?.id) {
      loadSchedules();
    }
  }, [user?.id]);

  const loadSchedules = async () => {
    try {
      const { data, error } = await supabase
        .from('physician_schedules')
        .select('*')
        .eq('physician_id', user?.id)
        .order('day_of_week');

      if (error) throw error;
      setSchedules(data || []);
    } catch (error) {
      console.error('Error loading schedules:', error);
      toast({
        title: 'Error',
        description: 'Failed to load schedules',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const saveSchedule = async (dayOfWeek: number, scheduleData: Partial<PhysicianSchedule>) => {
    try {
      const existingSchedule = schedules.find(s => s.day_of_week === dayOfWeek);
      
      if (existingSchedule) {
        const { error } = await supabase
          .from('physician_schedules')
          .update(scheduleData)
          .eq('id', existingSchedule.id);
        
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('physician_schedules')
          .insert({
            physician_id: user?.id,
            day_of_week: dayOfWeek,
            start_time: scheduleData.start_time || '09:00',
            end_time: scheduleData.end_time || '17:00',
            is_available: scheduleData.is_available || false,
            break_start_time: scheduleData.break_start_time || null,
            break_end_time: scheduleData.break_end_time || null,
            max_appointments_per_slot: scheduleData.max_appointments_per_slot || 1,
            slot_duration_minutes: scheduleData.slot_duration_minutes || 30,
          });
        
        if (error) throw error;
      }

      toast({
        title: 'Success',
        description: 'Schedule updated successfully',
      });
      
      loadSchedules();
    } catch (error) {
      console.error('Error saving schedule:', error);
      toast({
        title: 'Error',
        description: 'Failed to save schedule',
        variant: 'destructive',
      });
    }
  };

  const ScheduleRow = ({ dayIndex }: { dayIndex: number }) => {
    const existingSchedule = schedules.find(s => s.day_of_week === dayIndex);
    const [isAvailable, setIsAvailable] = useState(existingSchedule?.is_available ?? false);
    const [startTime, setStartTime] = useState(existingSchedule?.start_time ?? '09:00');
    const [endTime, setEndTime] = useState(existingSchedule?.end_time ?? '17:00');
    const [breakStart, setBreakStart] = useState(existingSchedule?.break_start_time ?? '');
    const [breakEnd, setBreakEnd] = useState(existingSchedule?.break_end_time ?? '');
    const [maxSlots, setMaxSlots] = useState(existingSchedule?.max_appointments_per_slot ?? 1);
    const [slotDuration, setSlotDuration] = useState(existingSchedule?.slot_duration_minutes ?? 30);
    const [consultationType, setConsultationType] = useState((existingSchedule as any)?.consultation_type ?? 'video');
    const [consultationFee, setConsultationFee] = useState((existingSchedule as any)?.consultation_fee ?? 150);
    const [location, setLocation] = useState((existingSchedule as any)?.location ?? '');

    const handleSave = () => {
      saveSchedule(dayIndex, {
        is_available: isAvailable,
        start_time: startTime,
        end_time: endTime,
        break_start_time: breakStart || null,
        break_end_time: breakEnd || null,
        max_appointments_per_slot: maxSlots,
        slot_duration_minutes: slotDuration,
        consultation_type: consultationType,
        consultation_fee: consultationFee,
        location: location || null,
        teams_calendar_synced: false,
      });
    };

    return (
      <div className="border rounded-lg p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">{daysOfWeek[dayIndex]}</h3>
          <div className="flex items-center space-x-2">
            <Label htmlFor={`available-${dayIndex}`}>Available</Label>
            <input
              id={`available-${dayIndex}`}
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="rounded"
            />
          </div>
        </div>

        {isAvailable && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div>
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
              <div>
                <Label>Break Start</Label>
                <Input
                  type="time"
                  value={breakStart}
                  onChange={(e) => setBreakStart(e.target.value)}
                  placeholder="Optional"
                />
              </div>
              <div>
                <Label>Break End</Label>
                <Input
                  type="time"
                  value={breakEnd}
                  onChange={(e) => setBreakEnd(e.target.value)}
                  placeholder="Optional"
                />
              </div>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <Label>Max Slots</Label>
                <Input
                  type="number"
                  min="1"
                  max="10"
                  value={maxSlots}
                  onChange={(e) => setMaxSlots(parseInt(e.target.value))}
                />
              </div>
              <div>
                <Label>Slot Duration</Label>
                <Select value={slotDuration.toString()} onValueChange={(value) => setSlotDuration(parseInt(value))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">15 min</SelectItem>
                    <SelectItem value="30">30 min</SelectItem>
                    <SelectItem value="45">45 min</SelectItem>
                    <SelectItem value="60">60 min</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Type</Label>
                <Select value={consultationType} onValueChange={setConsultationType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="in_person">In-Person</SelectItem>
                    <SelectItem value="hybrid">Hybrid</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Fee ($)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={consultationFee}
                  onChange={(e) => setConsultationFee(parseFloat(e.target.value))}
                />
              </div>
            </div>
            
            {consultationType !== 'video' && (
              <div>
                <Label>Location</Label>
                <Input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Enter consultation location"
                />
              </div>
            )}
            
            <div className="flex justify-end">
              <Button onClick={handleSave} size="sm">
                <Save className="h-4 w-4 mr-2" />
                Save Schedule
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-8 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p>Loading schedule...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Physician Schedule Management
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {daysOfWeek.map((_, index) => (
          <ScheduleRow key={index} dayIndex={index} />
        ))}
      </CardContent>
    </Card>
  );
};

export default PhysicianScheduleManager;
