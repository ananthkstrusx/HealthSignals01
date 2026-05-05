import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Video, Calendar, Users, Phone, MessageSquare, FileText, Shield, ChevronRight, X } from 'lucide-react';
import { MedicalServiceMobileLayout, MobileInfoCard } from '@/components/medical-services/MedicalServiceMobileLayout';
import { useAuth } from '@/contexts/AuthContext';
import { ConsultationRecordingsPanel } from '@/components/consultation/teams/ConsultationRecordingsPanel';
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

const TelemedicineServices: React.FC = () => {
  const { user } = useAuth();
  const isProvider = user?.role === 'physician' || user?.role === 'nurse' || user?.role === 'org_admin';
  const [activeTile, setActiveTile] = useState<string | null>(null);

  const tiles: TileConfig[] = [
    {
      id: 'video-consultation',
      title: 'Video Consultation',
      description: 'HD video consultations with Teams integration',
      icon: Video,
      badge: 'Teams',
      content: (
        <div className="space-y-4">
          <MobileInfoCard
            title="HD Video Consultations"
            description="Microsoft Teams integration with automatic recording and transcription"
            icon={Video}
            variant="default"
          >
            <TeamsIntegration />
          </MobileInfoCard>
          
          <ConsultationRecordingsPanel />

          <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
            <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
              <CardTitle className="text-base text-united-navy">Platform Features</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              <div className="flex items-center gap-3">
                <Shield className="h-4 w-4 text-united-gold" />
                <span className="text-sm">HIPAA Compliant</span>
              </div>
              <div className="flex items-center gap-3">
                <FileText className="h-4 w-4 text-united-blue" />
                <span className="text-sm">Automatic Transcription</span>
              </div>
              <div className="flex items-center gap-3">
                <Users className="h-4 w-4 text-united-navy" />
                <span className="text-sm">Multi-participant Support</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      id: 'messaging',
      title: 'Secure Messaging',
      description: 'HIPAA-compliant encrypted messaging',
      icon: MessageSquare,
      badge: 'Encrypted',
      content: (
        <div className="space-y-4">
          <MobileInfoCard
            title="HIPAA-Compliant Messaging"
            description="Secure, encrypted messaging between patients and healthcare providers"
            icon={MessageSquare}
            variant="info"
          >
            <Button className="w-full bg-united-gold hover:bg-united-gold/90 text-white">
              <MessageSquare className="h-4 w-4 mr-2" />
              Open Messages
            </Button>
          </MobileInfoCard>

          <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
            <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
              <CardTitle className="text-base text-united-navy">Message Features</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-4">
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                <span className="text-sm text-muted-foreground">End-to-end encryption</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                <span className="text-sm text-muted-foreground">File sharing (images, documents)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                <span className="text-sm text-muted-foreground">Read receipts</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                <span className="text-sm text-muted-foreground">Message threading</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    },
    {
      id: 'phone-consultation',
      title: 'Phone Consultation',
      description: 'Voice-only consultations for quick calls',
      icon: Phone,
      content: (
        <div className="space-y-4">
          <MobileInfoCard
            title="Traditional Phone Consultations"
            description="Voice-only consultations for patients who prefer phone calls"
            icon={Phone}
            variant="default"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button className="w-full bg-united-gold hover:bg-united-gold/90 text-white">
                <Phone className="h-4 w-4 mr-2" />
                Start Phone Call
              </Button>
              <Button variant="outline" className="w-full border-united-navy text-united-navy hover:bg-united-navy hover:text-white">
                <Calendar className="h-4 w-4 mr-2" />
                Schedule Call
              </Button>
            </div>
          </MobileInfoCard>

          <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
            <CardHeader className="bg-united-blue-muted/10 border-b border-united-blue-light/30">
              <CardTitle className="text-base text-united-navy">Call Features</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 pt-4">
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                <span className="text-sm text-muted-foreground">High-quality voice calls</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                <span className="text-sm text-muted-foreground">Call recording (with consent)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                <span className="text-sm text-muted-foreground">Conference calling</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-united-gold" />
                <span className="text-sm text-muted-foreground">Automated transcription</span>
              </div>
            </CardContent>
          </Card>
        </div>
      )
    }
  ];

  const activeTileConfig = tiles.find(t => t.id === activeTile);

  return (
    <MedicalServiceMobileLayout
      title="Telemedicine Services"
      description={isProvider 
        ? "Provide remote medical consultations through video calls, secure messaging, and phone consultations"
        : "Access your healthcare providers through secure video calls, messaging, and phone consultations"
      }
      icon={Video}
      badges={[
        { label: "HIPAA Compliant", variant: 'default', icon: Shield },
        { label: "HD Video", variant: 'secondary', icon: Video },
        { label: "Secure Messaging", variant: 'outline', icon: MessageSquare }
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

export default TelemedicineServices;
