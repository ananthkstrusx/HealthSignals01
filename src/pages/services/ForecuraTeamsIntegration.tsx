import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Video, Calendar, Users, Settings, CheckCircle2, Workflow, ChevronRight, X } from 'lucide-react';
import { MedicalServiceMobileLayout } from '@/components/medical-services/MedicalServiceMobileLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import ProviderAvailabilityCalendar from '@/components/appointments/ProviderAvailabilityCalendar';
import PatientAvailabilityBrowser from '@/components/appointments/PatientAvailabilityBrowser';
import { TeamsIntegration } from '@/components/consultation/TeamsIntegration';
import { cn } from '@/lib/utils';

interface TileConfig {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  content: React.ReactNode;
  badge?: string;
}

const ForecuraTeamsIntegration: React.FC = () => {
  const { user } = useAuth();
  const { isMedicalProvider, isAdmin } = useSecurePermissions(user?.id);
  const [activeTile, setActiveTile] = useState<string | null>(null);
  
  // SECURITY FIX: Use server-validated roles instead of client-side checks
  const isProvider = isMedicalProvider() || isAdmin();

  const tiles: TileConfig[] = [
    {
      id: 'overview',
      title: 'Overview',
      description: 'Telehealth integration features and workflow',
      icon: Video,
      badge: 'Info',
      content: (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
              <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
                <CardTitle className="flex items-center gap-2 text-united-navy">
                  <CheckCircle2 className="h-4 w-4 text-united-gold" />
                  Key Features
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                    Real-time provider availability calendar
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                    Automatic Microsoft Teams meeting creation
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                    Two-way calendar sync with Teams
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                    Automated reminders and notifications
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                    EMR integration for session notes
                  </li>
                  <li className="flex items-center gap-2">
                    <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                    Recording and transcription support
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
              <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
                <CardTitle className="flex items-center gap-2 text-united-navy">
                  <Workflow className="h-4 w-4 text-united-blue" />
                  How It Works
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <ol className="space-y-2 text-sm">
                  <li className="flex gap-2">
                    <span className="font-semibold text-united-gold">1.</span>
                    <span>Provider sets availability and consultation types</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-united-gold">2.</span>
                    <span>System syncs availability to Teams calendar</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-united-gold">3.</span>
                    <span>Patient browses and books available slots</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-united-gold">4.</span>
                    <span>Teams meeting auto-created with join link</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-united-gold">5.</span>
                    <span>Automated reminders sent to both parties</span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-semibold text-united-gold">6.</span>
                    <span>Session notes saved to patient EMR</span>
                  </li>
                </ol>
              </CardContent>
            </Card>
          </div>

          <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
            <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
              <CardTitle className="text-united-navy">Integration Modules</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3 border border-united-blue-light rounded-lg hover:border-united-gold transition-colors">
                  <Users className="h-5 w-5 text-united-gold mb-2" />
                  <p className="font-medium text-sm text-united-navy">Clinical Data</p>
                  <p className="text-xs text-muted-foreground">Session notes linked to records</p>
                </div>
                <div className="p-3 border border-united-blue-light rounded-lg hover:border-united-gold transition-colors">
                  <Video className="h-5 w-5 text-united-gold mb-2" />
                  <p className="font-medium text-sm text-united-navy">Diagnostic Data</p>
                  <p className="text-xs text-muted-foreground">Attach test results to consults</p>
                </div>
                <div className="p-3 border border-united-blue-light rounded-lg hover:border-united-gold transition-colors">
                  <Calendar className="h-5 w-5 text-united-gold mb-2" />
                  <p className="font-medium text-sm text-united-navy">Senior Care Hub</p>
                  <p className="text-xs text-muted-foreground">Multi-party family consults</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      ),
    },
    ...(isProvider
      ? [
          {
            id: 'availability',
            title: 'My Availability',
            description: 'Generate and manage appointment slots',
            icon: Calendar,
            badge: 'Provider',
            content: <ProviderAvailabilityCalendar />,
          },
        ]
      : [
          {
            id: 'book',
            title: 'Book Appointment',
            description: 'Browse available slots and book consultations',
            icon: Calendar,
            badge: 'Patient',
            content: <PatientAvailabilityBrowser />,
          },
        ]),
    {
      id: 'teams',
      title: 'Teams Settings',
      description: 'Configure Microsoft Teams integration',
      icon: Settings,
      content: <TeamsIntegration />,
    },
  ];

  const handleTileClick = (tileId: string) => {
    setActiveTile(activeTile === tileId ? null : tileId);
  };

  const activeTileConfig = tiles.find(t => t.id === activeTile);

  return (
    <MedicalServiceMobileLayout
      title="Forecura–Teams Integration"
      description="Comprehensive appointment booking and telehealth consultation platform with Microsoft Teams"
      icon={Video}
      badges={[
        { label: 'Calendar Sync', variant: 'default', icon: Calendar },
        { label: 'Video Consultation', variant: 'secondary', icon: Video },
        { label: 'EMR Integrated', variant: 'outline' },
      ]}
    >
      {/* Tile Navigation */}
      {!activeTile && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tiles.map((tile) => {
            const IconComponent = tile.icon;
            return (
              <Card
                key={tile.id}
                onClick={() => handleTileClick(tile.id)}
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
                      <Badge className="bg-united-gold text-white">{tile.badge}</Badge>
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
            {activeTileConfig.content}
          </div>
        </div>
      )}
    </MedicalServiceMobileLayout>
  );
};

export default ForecuraTeamsIntegration;
