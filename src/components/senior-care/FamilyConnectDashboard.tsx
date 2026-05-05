import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Video, Phone, MessageSquare, Calendar, Users, Send, Clock } from 'lucide-react';
import { TeamsIntegration } from '@/components/consultation/TeamsIntegration';
import { PatientJoinCallCard } from '@/components/consultation/teams/PatientJoinCallCard';
import { ConsultationRecordingsPanel } from '@/components/consultation/teams/ConsultationRecordingsPanel';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

export function FamilyConnectDashboard() {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  
  // Mock data - in production, fetch from appointments
  const upcomingConsultation = {
    id: '1',
    meetingUrl: 'https://teams.microsoft.com/l/meetup-join/example',
    physicianName: 'Dr. Smith',
    scheduledTime: new Date(Date.now() + 3600000).toISOString(), // 1 hour from now
    isRecordingEnabled: true,
  };
  
  const [appointments, setAppointments] = useState([
    { id: 1, type: 'Doctor Visit', date: '2025-01-25 10:00 AM', provider: 'Dr. Smith', status: 'upcoming' },
    { id: 2, type: 'Family Check-in', date: '2025-01-26 3:00 PM', provider: 'Sarah (Daughter)', status: 'upcoming' },
  ]);

  const handleSendMessage = () => {
    if (!message.trim()) {
      toast.error('Please enter a message');
      return;
    }
    toast.success('Message sent to care team');
    setMessage('');
  };

  const handleJoinCall = (appointmentId: number) => {
    toast.info('Joining video call...');
    // Integration with Teams or video platform
  };

  return (
    <div className="space-y-6">
      {/* Active Consultation - Patient View */}
      {upcomingConsultation && (
        <PatientJoinCallCard
          meetingUrl={upcomingConsultation.meetingUrl}
          physicianName={upcomingConsultation.physicianName}
          scheduledTime={upcomingConsultation.scheduledTime}
          isRecordingEnabled={upcomingConsultation.isRecordingEnabled}
        />
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="cursor-pointer hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Video className="h-5 w-5 text-primary" />
              Video Call
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Start instant video consultation
            </p>
            <Button className="w-full gap-2">
              <Video className="h-4 w-4" />
              Start Call
            </Button>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Phone className="h-5 w-5 text-primary" />
              Voice Call
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Quick voice consultation
            </p>
            <Button variant="outline" className="w-full gap-2">
              <Phone className="h-4 w-4" />
              Call Now
            </Button>
          </CardContent>
        </Card>

        <Card className="cursor-pointer hover:shadow-lg transition-shadow">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5 text-primary" />
              Messaging
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              Send secure message
            </p>
            <Button variant="outline" className="w-full gap-2">
              <MessageSquare className="h-4 w-4" />
              New Message
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Teams Integration */}
      <Card>
        <CardHeader>
          <CardTitle>Microsoft Teams Integration</CardTitle>
          <CardDescription>Direct video consultation with healthcare providers</CardDescription>
        </CardHeader>
        <CardContent>
          <TeamsIntegration />
        </CardContent>
      </Card>

      {/* Past Consultation Recordings */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="h-5 w-5" />
            Past Consultations
          </CardTitle>
          <CardDescription>View recordings and transcriptions of previous consultations</CardDescription>
        </CardHeader>
        <CardContent>
          <ConsultationRecordingsPanel />
        </CardContent>
      </Card>

      {/* Upcoming Appointments */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Upcoming Appointments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {appointments.map((apt) => (
              <div key={apt.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex-1">
                  <p className="font-semibold">{apt.type}</p>
                  <p className="text-sm text-muted-foreground">{apt.date}</p>
                  <p className="text-sm text-muted-foreground">with {apt.provider}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge>{apt.status}</Badge>
                  <Button size="sm" onClick={() => handleJoinCall(apt.id)}>
                    Join
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Care Team Chat */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Care Team Chat
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="h-64 overflow-y-auto border rounded-lg p-4 space-y-3">
              <div className="bg-muted p-3 rounded-lg max-w-[80%]">
                <p className="text-sm font-semibold">Dr. Smith</p>
                <p className="text-sm">How are you feeling today?</p>
                <p className="text-xs text-muted-foreground mt-1">2 hours ago</p>
              </div>
              <div className="bg-primary/10 p-3 rounded-lg max-w-[80%] ml-auto">
                <p className="text-sm font-semibold">You</p>
                <p className="text-sm">Feeling much better, thank you!</p>
                <p className="text-xs text-muted-foreground mt-1">1 hour ago</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Textarea
                placeholder="Type your message..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="flex-1"
                rows={2}
              />
              <Button onClick={handleSendMessage} className="gap-2">
                <Send className="h-4 w-4" />
                Send
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
