import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, DollarSign, Video, Users, Trash2, RefreshCw } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useProviderAvailability } from '@/hooks/useProviderAvailability';
import { useTeamsIntegration } from '@/hooks/useTeamsIntegration';
import { format } from 'date-fns';

const ProviderAvailabilityCalendar: React.FC = () => {
  const { user } = useAuth();
  const { slots, loading, generateSlots, deleteSlot, fetchAvailability } = useProviderAvailability(user?.id);
  const { syncCalendar, isConnected } = useTeamsIntegration();
  
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('17:00');
  const [breakStart, setBreakStart] = useState('12:00');
  const [breakEnd, setBreakEnd] = useState('13:00');
  const [slotDuration, setSlotDuration] = useState(30);
  const [consultationType, setConsultationType] = useState('video');
  const [consultationFee, setConsultationFee] = useState(150);

  const handleGenerate = async () => {
    if (!user?.id || !startDate || !endDate) return;
    
    await generateSlots(user.id, startDate, endDate, {
      startTime,
      endTime,
      breakStart,
      breakEnd,
      slotDuration,
      consultationType,
      consultationFee,
    });
  };

  const handleSyncTeams = async () => {
    if (!user?.id) return;
    await syncCalendar(user.id);
    await fetchAvailability(undefined, user.id);
  };

  const handleDeleteSlot = async (slotId: string) => {
    if (window.confirm('Are you sure you want to delete this slot?')) {
      await deleteSlot(slotId);
      await fetchAvailability(undefined, user?.id);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
        <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
          <CardTitle className="flex items-center gap-2 text-united-navy">
            <Calendar className="h-5 w-5 text-united-gold" />
            Generate Availability Slots
          </CardTitle>
          <CardDescription>
            Create appointment slots that will be visible to patients
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startDate" className="text-united-navy">Start Date</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                className="border-united-blue-light focus:border-united-gold"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endDate" className="text-united-navy">End Date</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate || new Date().toISOString().split('T')[0]}
                className="border-united-blue-light focus:border-united-gold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label htmlFor="startTime" className="text-united-navy">Start Time</Label>
              <Input
                id="startTime"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="border-united-blue-light focus:border-united-gold"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="endTime" className="text-united-navy">End Time</Label>
              <Input
                id="endTime"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="border-united-blue-light focus:border-united-gold"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="breakStart" className="text-united-navy">Break Start</Label>
              <Input
                id="breakStart"
                type="time"
                value={breakStart}
                onChange={(e) => setBreakStart(e.target.value)}
                className="border-united-blue-light focus:border-united-gold"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="breakEnd" className="text-united-navy">Break End</Label>
              <Input
                id="breakEnd"
                type="time"
                value={breakEnd}
                onChange={(e) => setBreakEnd(e.target.value)}
                className="border-united-blue-light focus:border-united-gold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="slotDuration" className="text-united-navy">Slot Duration</Label>
              <Select value={slotDuration.toString()} onValueChange={(v) => setSlotDuration(parseInt(v))}>
                <SelectTrigger className="border-united-blue-light">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="consultationType" className="text-united-navy">Consultation Type</Label>
              <Select value={consultationType} onValueChange={setConsultationType}>
                <SelectTrigger className="border-united-blue-light">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="video">Video</SelectItem>
                  <SelectItem value="in_person">In-Person</SelectItem>
                  <SelectItem value="hybrid">Hybrid</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="consultationFee" className="text-united-navy">Consultation Fee ($)</Label>
              <Input
                id="consultationFee"
                type="number"
                value={consultationFee}
                onChange={(e) => setConsultationFee(parseFloat(e.target.value))}
                min="0"
                step="0.01"
                className="border-united-blue-light focus:border-united-gold"
              />
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button 
              onClick={handleGenerate} 
              disabled={loading || !startDate || !endDate}
              className="bg-united-gold hover:bg-united-gold/90 text-white"
            >
              {loading ? 'Generating...' : 'Generate Slots'}
            </Button>
            <Button 
              onClick={handleSyncTeams} 
              variant="outline" 
              disabled={loading}
              className="border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Sync with Teams
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
        <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
          <CardTitle className="text-united-navy">Your Available Slots</CardTitle>
          <CardDescription>
            {slots.length} slots available for booking
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-4">
          {loading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-united-gold mx-auto"></div>
            </div>
          ) : slots.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Calendar className="h-12 w-12 mx-auto mb-4 text-united-navy opacity-50" />
              <p className="text-united-navy font-medium">No availability slots created yet</p>
            </div>
          ) : (
            <div className="space-y-2">
              {slots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex items-center justify-between p-3 border border-united-blue-light rounded-lg hover:border-united-gold hover:bg-united-blue-muted/10 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-united-navy" />
                      <span className="font-medium text-united-navy">
                        {format(new Date(slot.slot_date), 'MMM dd, yyyy')}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span>{slot.slot_time} - {slot.slot_end_time}</span>
                    </div>
                    <Badge variant="outline" className="capitalize border-united-blue text-united-blue">
                      <Video className="h-3 w-3 mr-1" />
                      {slot.consultation_type}
                    </Badge>
                    <Badge className="bg-united-gold text-white">
                      <DollarSign className="h-3 w-3" />
                      {slot.consultation_fee}
                    </Badge>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteSlot(slot.id)}
                    className="hover:bg-destructive/10"
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProviderAvailabilityCalendar;
