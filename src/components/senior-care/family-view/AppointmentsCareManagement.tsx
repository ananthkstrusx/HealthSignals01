import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar, Clock, Pill, Users, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useMedicalTeamMembers } from '@/hooks/useMedicalTeamMembers';
import { useSeniorAppointments } from '@/hooks/useSeniorAppointments';
import { useAuth } from '@/contexts/AuthContext';
import { roleMetadata } from '@/types/roles';

export const AppointmentsCareManagement: React.FC = () => {
  const { user } = useAuth();
  const { appointments, isLoading: loadingAppointments } = useSeniorAppointments(user?.id || null);
  const { teamMembers, isLoading: loadingTeam } = useMedicalTeamMembers();
  const medications = [
    { name: 'Lisinopril', dosage: '10mg', schedule: 'Daily at 8:00 AM', adherence: 95 },
    { name: 'Metformin', dosage: '500mg', schedule: 'Twice daily', adherence: 98 },
    { name: 'Vitamin D', dosage: '1000 IU', schedule: 'Daily', adherence: 100 },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      {/* Appointments */}
      <Card>
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <Calendar className="h-4 w-4 md:h-5 md:w-5" />
            Upcoming Appointments
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            View and manage scheduled visits
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {loadingAppointments ? (
            <div className="text-center py-4 text-sm text-muted-foreground">
              Loading appointments...
            </div>
          ) : appointments.length === 0 ? (
            <div className="text-center py-4 text-sm text-muted-foreground">
              No upcoming appointments scheduled
            </div>
          ) : (
            appointments.map((apt) => (
              <div
                key={apt.id}
                className="p-3 md:p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {apt.appointment_type.toLowerCase().includes('telehealth') || apt.appointment_type.toLowerCase().includes('video') ? (
                        <Video className="h-3 w-3 md:h-4 md:w-4 text-primary flex-shrink-0" />
                      ) : (
                        <Clock className="h-3 w-3 md:h-4 md:w-4 text-primary flex-shrink-0" />
                      )}
                      <span className="text-sm md:text-base font-medium truncate">
                        {apt.provider_name}
                      </span>
                    </div>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      {new Date(apt.appointment_date).toLocaleDateString()} at {apt.appointment_time}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-xs flex-shrink-0">
                    {apt.appointment_type}
                  </Badge>
                </div>
                {apt.video_call_url && (
                  <Button size="sm" className="w-full mt-2 text-xs md:text-sm">
                    <Video className="h-3 w-3 md:h-4 md:w-4 mr-2" />
                    Join Call
                  </Button>
                )}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Medications */}
      <Card>
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <Pill className="h-4 w-4 md:h-5 md:w-5" />
            Medication Adherence
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            Track medication compliance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {medications.map((med, idx) => (
            <div
              key={idx}
              className="p-3 md:p-4 rounded-lg border bg-card"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex-1 min-w-0">
                  <h4 className="text-sm md:text-base font-medium truncate">{med.name}</h4>
                  <p className="text-xs md:text-sm text-muted-foreground">{med.dosage}</p>
                  <p className="text-xs text-muted-foreground mt-1">{med.schedule}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-lg md:text-xl font-bold text-primary">
                    {med.adherence}%
                  </div>
                  <span className="text-xs text-muted-foreground">adherence</span>
                </div>
              </div>
              <div className="w-full bg-secondary rounded-full h-2 mt-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all"
                  style={{ width: `${med.adherence}%` }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Care Team */}
      <Card className="lg:col-span-2">
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <Users className="h-4 w-4 md:h-5 md:w-5" />
            Care Team
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            Connect with healthcare providers
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-4">
            {loadingTeam ? (
              <div className="col-span-full text-center py-4 text-sm text-muted-foreground">
                Loading care team...
              </div>
            ) : teamMembers.length === 0 ? (
              <div className="col-span-full text-center py-4 text-sm text-muted-foreground">
                No care team members found. Contact your administrator to add medical professionals.
              </div>
            ) : (
              teamMembers.map((member) => (
                <div
                  key={member.id}
                  className="p-3 md:p-4 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  <h4 className="text-sm md:text-base font-medium mb-1">{member.full_name}</h4>
                  <p className="text-xs md:text-sm text-muted-foreground mb-2">
                    {roleMetadata[member.role]?.label || member.role}
                  </p>
                  <p className="text-xs text-muted-foreground">{member.contact_email}</p>
                  {member.contact_phone && (
                    <p className="text-xs text-muted-foreground">{member.contact_phone}</p>
                  )}
                  <Button size="sm" variant="outline" className="w-full mt-3 text-xs">
                    Contact
                  </Button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
