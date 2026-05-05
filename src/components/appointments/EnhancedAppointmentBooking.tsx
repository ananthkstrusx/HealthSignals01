import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useTeamsIntegration } from '@/hooks/useTeamsIntegration';
import { supabase } from '@/integrations/supabase/client';
import { Calendar, Clock, Video, FileText } from 'lucide-react';

interface EnhancedAppointmentBookingProps {
  patientId?: string;
  onBookingComplete?: (appointment: any) => void;
}

export const EnhancedAppointmentBooking: React.FC<EnhancedAppointmentBookingProps> = ({
  patientId,
  onBookingComplete,
}) => {
  const { toast } = useToast();
  const { createTeamsMeeting, loading: teamsLoading } = useTeamsIntegration();
  const [loading, setLoading] = useState(false);
  const [providers, setProviders] = useState<any[]>([]);
  const [createTeamsMeet, setCreateTeamsMeet] = useState(true);
  const [enableRecording, setEnableRecording] = useState(true);
  const [enableTranscription, setEnableTranscription] = useState(true);
  
  const [formData, setFormData] = useState({
    providerId: '',
    date: '',
    time: '',
    reason: '',
    notes: '',
  });

  useEffect(() => {
    loadProviders();
  }, []);

  const loadProviders = async () => {
    try {
      // @ts-ignore - Types will be regenerated after migration
      const { data, error } = await supabase
        .from('medical_team_members')
        .select('id, name, role, specialization')
        .in('role', ['physician', 'physician_assistant'])
        .order('name');

      if (error) throw error;
      setProviders(data || []);
    } catch (error) {
      console.error('Error loading providers:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.providerId || !formData.date || !formData.time || !formData.reason) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all required fields',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const appointmentDateTime = `${formData.date}T${formData.time}:00`;
      const provider = providers.find(p => p.id === formData.providerId);

      // Create appointment
      const { data: appointment, error: appointmentError } = await supabase
        .from('appointments')
        .insert({
          patient_id: patientId || user.id,
          physician_id: formData.providerId,
          appointment_date: formData.date,
          appointment_time: formData.time,
          appointment_type: formData.reason,
          notes: formData.notes,
          status: 'scheduled',
          created_by: user.id,
          auto_record: enableRecording,
          auto_transcribe: enableTranscription,
          is_synced_to_teams: createTeamsMeet,
        })
        .select()
        .single();

      if (appointmentError) throw appointmentError;

      // Create Teams meeting if requested
      if (createTeamsMeet && appointment) {
        const endDateTime = new Date(new Date(appointmentDateTime).getTime() + 60 * 60 * 1000).toISOString();
        
        await createTeamsMeeting(
          appointment.id,
          `Appointment: ${formData.reason}`,
          appointmentDateTime,
          endDateTime,
          user.email || undefined
        );
      }

      toast({
        title: 'Success',
        description: 'Appointment booked successfully' + (createTeamsMeet ? ' with Teams meeting' : ''),
      });

      onBookingComplete?.(appointment);

      // Reset form
      setFormData({
        providerId: '',
        date: '',
        time: '',
        reason: '',
        notes: '',
      });
    } catch (error) {
      console.error('Error booking appointment:', error);
      toast({
        title: 'Error',
        description: 'Failed to book appointment',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Book Appointment
        </CardTitle>
        <CardDescription>
          Schedule an appointment with your healthcare provider
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="provider">Provider *</Label>
            <Select value={formData.providerId} onValueChange={(value) => setFormData({ ...formData, providerId: value })}>
              <SelectTrigger id="provider">
                <SelectValue placeholder="Select a provider" />
              </SelectTrigger>
              <SelectContent>
                {providers.map((provider) => (
                  <SelectItem key={provider.id} value={provider.id}>
                    {provider.name} - {provider.specialization}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date *</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="time">Time *</Label>
              <Input
                id="time"
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason">Reason for Visit *</Label>
            <Input
              id="reason"
              placeholder="e.g., Annual checkup, Follow-up"
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any symptoms or concerns you'd like to discuss"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
            />
          </div>

          <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Video className="h-4 w-4" />
                <Label htmlFor="teams-meeting" className="text-sm">Create Teams Meeting</Label>
              </div>
              <Switch
                id="teams-meeting"
                checked={createTeamsMeet}
                onCheckedChange={setCreateTeamsMeet}
              />
            </div>

            {createTeamsMeet && (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Video className="h-4 w-4" />
                    <Label htmlFor="recording" className="text-sm">Enable Recording</Label>
                  </div>
                  <Switch
                    id="recording"
                    checked={enableRecording}
                    onCheckedChange={setEnableRecording}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <Label htmlFor="transcription" className="text-sm">Enable Transcription</Label>
                  </div>
                  <Switch
                    id="transcription"
                    checked={enableTranscription}
                    onCheckedChange={setEnableTranscription}
                  />
                </div>
              </>
            )}
          </div>

          <Button type="submit" disabled={loading || teamsLoading} className="w-full">
            {loading ? 'Booking...' : 'Book Appointment'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};
