
import React, { memo,  useState  } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Video, Clock, Phone, PlayCircle, Videotape, ChevronRight, X } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useAppointments } from '@/hooks/useAppointments';
import { TeamsIntegration } from '@/components/consultation/TeamsIntegration';
import { GoogleMeetIntegration } from '@/components/consultation/GoogleMeetIntegration';
import { ConsultationRecordingsCard } from '@/components/consultation/ConsultationRecordingsCard';
import { Appointment } from '@/types/appointments';
import { format } from 'date-fns';
import { MedicalServiceMobileLayout, MobileInfoCard } from '@/components/medical-services/MedicalServiceMobileLayout';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { cn } from '@/lib/utils';

interface TileConfig {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  badge?: string;
  badgeVariant?: 'default' | 'secondary';
}

const VideoTeleconsultation = () => {
  const { user } = useAuth();
  const { appointments, loading, updateAppointment } = useAppointments();
  const { isMedicalProvider, isAdmin } = useSecurePermissions(user?.id);
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [activeTile, setActiveTile] = useState<string | null>(null);

  const isPhysician = isMedicalProvider() || isAdmin();

  // Filter appointments for teleconsultation
  const teleconsultationAppointments = appointments.filter(apt => 
    apt.meeting_platform === 'teams' || apt.meeting_platform === 'google_meet'
  );

  const upcomingAppointments = teleconsultationAppointments.filter(apt => 
    new Date(`${apt.appointment_date}T${apt.appointment_time}`) > new Date() &&
    apt.status !== 'cancelled'
  );

  const todayAppointments = upcomingAppointments.filter(apt => {
    const today = new Date().toISOString().split('T')[0];
    return apt.appointment_date === today;
  });

  const handleInitiateCall = async (appointment: Appointment) => {
    if (!isPhysician) return;
    
    try {
      await updateAppointment(appointment.id, {
        status: 'in_progress'
      });
      setSelectedAppointment(appointment);
    } catch (error) {
      console.error('Failed to initiate call:', error);
    }
  };

  const AppointmentCard = ({ appointment }: { appointment: Appointment }) => {
    const appointmentTime = new Date(`${appointment.appointment_date}T${appointment.appointment_time}`);
    const now = new Date();
    const canStart = now >= appointmentTime && appointment.status === 'confirmed';

    return (
      <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10 hover:border-united-gold transition-colors">
        <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-lg flex items-center gap-2 text-united-navy">
                <Video className="h-5 w-5 text-united-gold" />
                {appointment.appointment_type.replace('_', ' ').toUpperCase()}
              </CardTitle>
              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                <div className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {format(appointmentTime, 'MMM dd, yyyy')}
                </div>
                <div className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {appointment.appointment_time} ({appointment.duration_minutes} min)
                </div>
                <div className="flex items-center gap-1">
                  <Video className="h-3 w-3" />
                  {appointment.meeting_platform === 'teams' ? 'Microsoft Teams' : 'Google Meet'}
                </div>
              </div>
            </div>
            <Badge 
              className={cn(
                appointment.status === 'in_progress' 
                  ? 'bg-united-gold text-white' 
                  : 'bg-united-blue/10 text-united-navy border-united-blue-light'
              )}
            >
              {appointment.status.replace('_', ' ')}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {appointment.notes && (
            <p className="text-sm text-muted-foreground mb-4 bg-united-blue-muted/10 p-3 rounded border border-united-blue-light/30">
              {appointment.notes}
            </p>
          )}
          
          <div className="flex items-center gap-2">
            {isPhysician && canStart && (
              <Button 
                onClick={() => handleInitiateCall(appointment)}
                className="flex items-center gap-2 bg-united-gold hover:bg-united-gold/90 text-white"
              >
                <PlayCircle className="h-4 w-4" />
                Initiate Consultation
              </Button>
            )}
            
            {appointment.status === 'in_progress' && (
              <Button 
                variant="outline"
                onClick={() => setSelectedAppointment(appointment)}
                className="border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
              >
                <Video className="h-4 w-4 mr-2" />
                Join Active Session
              </Button>
            )}

            {!isPhysician && appointment.status === 'confirmed' && (
              <Badge variant="outline" className="border-united-gold text-united-gold">
                Waiting for physician to start
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  // Define tiles
  const tiles: TileConfig[] = [
    {
      id: 'today',
      title: "Today's Sessions",
      description: 'View and manage today\'s teleconsultations',
      icon: Calendar,
      badge: todayAppointments.length.toString(),
      badgeVariant: 'default'
    },
    {
      id: 'upcoming',
      title: 'Upcoming Sessions',
      description: 'View scheduled future consultations',
      icon: Clock,
      badge: upcomingAppointments.length.toString(),
      badgeVariant: 'secondary'
    },
    {
      id: 'recordings',
      title: 'Recordings',
      description: 'Access consultation recordings and transcripts',
      icon: Videotape
    }
  ];

  // Render tile content
  const renderTileContent = () => {
    switch (activeTile) {
      case 'today':
        return (
          <div className="space-y-4">
            {todayAppointments.length === 0 ? (
              <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
                <CardContent className="pt-6">
                  <div className="text-center py-8">
                    <Calendar className="h-12 w-12 text-united-blue mx-auto mb-4" />
                    <h3 className="text-lg font-medium mb-2 text-united-navy">No teleconsultations today</h3>
                    <p className="text-muted-foreground">
                      {isPhysician 
                        ? 'No virtual appointments scheduled for today.'
                        : 'You have no virtual consultations scheduled for today.'
                      }
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                <MobileInfoCard
                  title="Today's Schedule"
                  description={isPhysician 
                    ? 'You can initiate consultations 5 minutes before the scheduled time.'
                    : 'Your physician will initiate the consultation at the scheduled time.'
                  }
                  icon={Phone}
                  variant="info"
                />
                {todayAppointments.map(appointment => (
                  <AppointmentCard key={appointment.id} appointment={appointment} />
                ))}
              </div>
            )}
          </div>
        );
      
      case 'upcoming':
        return (
          <div className="space-y-4">
            {upcomingAppointments.length === 0 ? (
              <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
                <CardContent className="pt-6">
                  <div className="text-center py-8">
                    <Video className="h-12 w-12 text-united-blue mx-auto mb-4" />
                    <h3 className="text-lg font-medium mb-2 text-united-navy">No upcoming teleconsultations</h3>
                    <p className="text-muted-foreground">
                      Schedule virtual appointments from the main appointments page.
                    </p>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {upcomingAppointments.map(appointment => (
                  <AppointmentCard key={appointment.id} appointment={appointment} />
                ))}
              </div>
            )}
          </div>
        );
      
      case 'recordings':
        return <ConsultationRecordingsCard />;
      
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 p-4">
        <div className="animate-pulse">
          <div className="h-8 bg-united-blue-muted/40 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 bg-united-blue-muted/30 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const activeTileConfig = tiles.find(t => t.id === activeTile);

  return (
    <MedicalServiceMobileLayout
      title="Video Teleconsultation"
      description={isPhysician 
        ? 'Manage virtual consultations with integrated recording and transcription'
        : 'Access your virtual consultations and recordings'
      }
      icon={Video}
      badges={[
        { label: `${todayAppointments.length} Today`, variant: 'default', icon: Calendar },
        { label: "Teams & Meet", variant: 'secondary', icon: Video },
        { label: "Auto Recording", variant: 'outline', icon: Videotape }
      ]}
    >
      {/* Active Consultation Session */}
      {selectedAppointment && (
        <MobileInfoCard
          title="Active Consultation Session"
          description="Virtual consultation session is now active"
          icon={Video}
          variant="info"
        >
          {selectedAppointment.meeting_platform === 'teams' ? (
            <TeamsIntegration
              appointmentId={selectedAppointment.id}
              meetingUrl={selectedAppointment.meeting_url}
              autoRecord={selectedAppointment.auto_record}
              autoTranscribe={selectedAppointment.auto_transcribe}
            />
          ) : (
            <GoogleMeetIntegration
              appointmentId={selectedAppointment.id}
              meetingUrl={selectedAppointment.meeting_url}
              autoRecord={selectedAppointment.auto_record}
              autoTranscribe={selectedAppointment.auto_transcribe}
            />
          )}
        </MobileInfoCard>
      )}

      {/* Tile Navigation */}
      {!activeTile && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {tiles.map((tile) => {
            const IconComponent = tile.icon;
            return (
              <Card
                key={tile.id}
                onClick={() => setActiveTile(tile.id)}
                className={cn(
                  "cursor-pointer transition-all duration-200 hover:shadow-lg",
                  "border-united-blue-light hover:border-united-gold",
                  "bg-gradient-to-br from-background to-united-blue-muted/10"
                )}
              >
                <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-united-navy/10">
                        <IconComponent className="h-5 w-5 text-united-gold" />
                      </div>
                      <CardTitle className="text-lg text-united-navy">{tile.title}</CardTitle>
                    </div>
                    {tile.badge && (
                      <Badge 
                        className={cn(
                          tile.badgeVariant === 'default' 
                            ? "bg-united-gold text-white" 
                            : "bg-united-blue/10 text-united-navy border-united-blue-light"
                        )}
                      >
                        {tile.badge}
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <p className="text-sm text-muted-foreground mb-4">{tile.description}</p>
                  <div className="flex items-center justify-end text-united-blue">
                    <span className="text-sm font-medium">Open</span>
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Active Tile Content */}
      {activeTile && activeTileConfig && (
        <div className="space-y-4">
          {/* Tile Header with Back Button */}
          <Card className="border-united-blue-light bg-gradient-to-br from-united-blue-muted/20 to-background">
            <CardHeader className="bg-united-navy/5 border-b border-united-blue-light/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-united-navy/10">
                    <activeTileConfig.icon className="h-5 w-5 text-united-gold" />
                  </div>
                  <div>
                    <CardTitle className="text-united-navy">{activeTileConfig.title}</CardTitle>
                    <CardDescription>{activeTileConfig.description}</CardDescription>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActiveTile(null)}
                  className="border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
                >
                  <X className="h-4 w-4 mr-1" />
                  Close
                </Button>
              </div>
            </CardHeader>
          </Card>

          {/* Content Area */}
          <div className="min-h-[300px]">
            {renderTileContent()}
          </div>
        </div>
      )}
    </MedicalServiceMobileLayout>
  );
};

export default VideoTeleconsultation;
