
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Settings, 
  AlertTriangle, 
  CheckCircle,
  User,
  Stethoscope,
  Target,
  Activity,
  ChevronRight,
  X
} from 'lucide-react';
import ThresholdConfigurationTab from '@/components/threshold-management/ThresholdConfigurationTab';
import ThresholdAlertsTab from '@/components/threshold-management/ThresholdAlertsTab';
import ThresholdApprovalTab from '@/components/threshold-management/ThresholdApprovalTab';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { MedicalServiceMobileLayout, MobileInfoCard } from '@/components/medical-services/MedicalServiceMobileLayout';
import { cn } from '@/lib/utils';

interface TileConfig {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  content: React.ReactNode;
  badge?: string;
}

const ThresholdManagement: React.FC = () => {
  const { user } = useAuth();
  const [activeTile, setActiveTile] = useState<string | null>(null);

  // SECURITY FIX: Use server-validated permissions
  const { isMedicalProvider, isAdmin } = useSecurePermissions(user?.id);
  
  const isPatient = !isMedicalProvider() && !isAdmin();
  const isHealthProvider = isMedicalProvider() || isAdmin();

  console.log('ThresholdManagement - Is health provider:', isHealthProvider);
  console.log('ThresholdManagement - Is patient:', isPatient);

  const tiles: TileConfig[] = [
    {
      id: "configuration",
      title: isPatient ? "My Thresholds" : "Manage Thresholds",
      description: isPatient 
        ? "View your personalized health thresholds" 
        : "Configure patient monitoring thresholds",
      icon: Settings,
      content: <ThresholdConfigurationTab />,
      badge: "Active"
    },
    {
      id: "alerts",
      title: isPatient ? "My Alerts" : "Patient Alerts",
      description: isPatient 
        ? "Track your health metric alerts" 
        : "Monitor patient threshold breaches",
      icon: AlertTriangle,
      content: <ThresholdAlertsTab />
    },
    ...(isHealthProvider ? [{
      id: "approval",
      title: "Pending Approvals",
      description: "Review and approve threshold requests",
      icon: CheckCircle,
      content: <ThresholdApprovalTab />,
      badge: "Provider"
    }] : [])
  ];

  const handleTileClick = (tileId: string) => {
    setActiveTile(activeTile === tileId ? null : tileId);
  };

  const activeTileConfig = tiles.find(t => t.id === activeTile);

  return (
    <MedicalServiceMobileLayout
      title={isPatient ? 'My Health Monitoring' : 'Medical Threshold Management'}
      description={isPatient 
        ? 'View medical thresholds set by your healthcare providers and track alerts for your health metrics.'
        : 'Set and manage evidence-based medical thresholds for patient monitoring.'
      }
      icon={isPatient ? Activity : Stethoscope}
      badges={[
        { label: isPatient ? "Patient View" : "Provider Tools", variant: 'default', icon: isPatient ? User : Stethoscope },
        { label: "Personalized", variant: 'secondary', icon: Target },
        { label: "Evidence-Based", variant: 'outline' }
      ]}
    >
      {isPatient && !activeTile && (
        <Card className="border-united-blue-light bg-gradient-to-br from-united-blue-muted/20 to-background">
          <CardHeader className="bg-united-navy/5 border-b border-united-blue-light/30">
            <div className="flex items-center gap-3">
              <Target className="h-6 w-6 text-united-gold" />
              <div>
                <CardTitle className="text-united-navy">Want to Set Personal Health Goals?</CardTitle>
                <CardDescription>While medical thresholds are set by your healthcare providers for clinical monitoring, you can set personal health goals to track your progress.</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <Button variant="outline" size="sm" className="w-full sm:w-auto border-united-navy text-united-navy hover:bg-united-navy hover:text-white">
              Set Personal Goals
            </Button>
          </CardContent>
        </Card>
      )}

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

export default ThresholdManagement;
