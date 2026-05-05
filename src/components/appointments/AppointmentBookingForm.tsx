
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Calendar, Clock, Video, Users, Mic, MicOff } from 'lucide-react';
import { AppointmentBookingData } from '@/types/appointments';
import { useMedicalTeams } from '@/hooks/useMedicalTeams';
import { useAuth } from '@/contexts/AuthContext';

interface AppointmentBookingFormProps {
  onSubmit: (data: AppointmentBookingData) => void;
  loading?: boolean;
  onCancel?: () => void;
}

export const AppointmentBookingForm: React.FC<AppointmentBookingFormProps> = ({
  onSubmit,
  loading = false,
  onCancel,
}) => {
  const { user } = useAuth();
  const { teams } = useMedicalTeams();
  const [formData, setFormData] = useState<AppointmentBookingData>({
    patient_id: user?.id || '',
    appointment_date: '',
    appointment_time: '',
    appointment_type: 'consultation',
    meeting_platform: 'teams',
    auto_record: true,
    auto_transcribe: true,
    virtual_waiting_room: false,
    duration_minutes: 30,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  const timeSlots = [
    '09:00', '09:30', '10:00', '10:30', '11:00', '11:30',
    '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Book Appointment
        </CardTitle>
        <CardDescription>
          Schedule a consultation with our medical team
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="appointment_date">Appointment Date</Label>
              <Input
                id="appointment_date"
                type="date"
                value={formData.appointment_date}
                onChange={(e) => setFormData({ ...formData, appointment_date: e.target.value })}
                min={new Date().toISOString().split('T')[0]}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="appointment_time">Time Slot</Label>
              <Select
                value={formData.appointment_time}
                onValueChange={(value) => setFormData({ ...formData, appointment_time: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select time" />
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map((time) => (
                    <SelectItem key={time} value={time}>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        {time}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="appointment_type">Appointment Type</Label>
              <Select
                value={formData.appointment_type}
                onValueChange={(value: any) => setFormData({ ...formData, appointment_type: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="consultation">Consultation</SelectItem>
                  <SelectItem value="follow_up">Follow-up</SelectItem>
                  <SelectItem value="routine_checkup">Routine Checkup</SelectItem>
                  <SelectItem value="emergency">Emergency</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="physician_id">Preferred Physician</Label>
              <Select
                value={formData.physician_id || 'any_available'}
                onValueChange={(value) => setFormData({ ...formData, physician_id: value === 'any_available' ? undefined : value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Any available physician" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="any_available">Any available physician</SelectItem>
                  {teams.filter(team => team.role === 'physician').map((physician) => (
                    <SelectItem key={physician.id} value={physician.id}>
                      {physician.name} - {physician.specialty}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="meeting_platform">Video Platform</Label>
            <Select
              value={formData.meeting_platform}
              onValueChange={(value: any) => setFormData({ ...formData, meeting_platform: value })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="teams">
                  <div className="flex items-center gap-2">
                    <Video className="h-4 w-4" />
                    Microsoft Teams
                  </div>
                </SelectItem>
                <SelectItem value="google_meet">
                  <div className="flex items-center gap-2">
                    <Video className="h-4 w-4" />
                    Google Meet
                  </div>
                </SelectItem>
                <SelectItem value="in_person">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    In-Person
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="duration">Duration (minutes)</Label>
            <Select
              value={formData.duration_minutes.toString()}
              onValueChange={(value) => setFormData({ ...formData, duration_minutes: parseInt(value) })}
            >
              <SelectTrigger>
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

          {formData.meeting_platform !== 'in_person' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Mic className="h-4 w-4" />
                    Auto-Record Session
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically record the consultation for medical records
                  </p>
                </div>
                <Switch
                  checked={Boolean(formData.auto_record)}
                  onCheckedChange={(checked) => setFormData({ ...formData, auto_record: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <MicOff className="h-4 w-4" />
                    Auto-Transcribe
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Generate automatic transcription of the consultation
                  </p>
                </div>
                <Switch
                  checked={Boolean(formData.auto_transcribe)}
                  onCheckedChange={(checked) => setFormData({ ...formData, auto_transcribe: checked })}
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label className="flex items-center gap-2">
                    <Users className="h-4 w-4" />
                    Virtual Waiting Room
                  </Label>
                  <p className="text-sm text-muted-foreground">
                    Enable waiting room controlled by medical team
                  </p>
                </div>
                <Switch
                  checked={Boolean(formData.virtual_waiting_room)}
                  onCheckedChange={(checked) => setFormData({ ...formData, virtual_waiting_room: checked })}
                />
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              placeholder="Any specific concerns or information for the physician..."
              value={formData.notes || ''}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={3}
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Booking...' : 'Book Appointment'}
            </Button>
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
