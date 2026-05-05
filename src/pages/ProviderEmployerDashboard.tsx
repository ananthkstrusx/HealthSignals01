
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  TrendingUp, 
  Shield, 
  Activity, 
  AlertTriangle,
  Download,
  Settings,
  Heart,
  Building2,
  ChevronRight,
  X,
  Brain
} from 'lucide-react';
import OverviewDashboard from '@/components/provider-dashboard/OverviewDashboard';
import CohortDrillDown from '@/components/provider-dashboard/CohortDrillDown';
import IndividualSummary from '@/components/provider-dashboard/IndividualSummary';
import EngagementImpact from '@/components/provider-dashboard/EngagementImpact';
import CustomAlerts from '@/components/provider-dashboard/CustomAlerts';
import CompliancePrivacy from '@/components/provider-dashboard/CompliancePrivacy';
import { NCEHMSOverview } from '@/components/nce/NCEHMSOverview';
import { MedicalServiceMobileLayout } from '@/components/medical-services/MedicalServiceMobileLayout';
import { cn } from '@/lib/utils';

interface TileConfig {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  content: React.ReactNode;
  badge?: string;
  badgeVariant?: 'default' | 'secondary';
}

const ProviderEmployerDashboard: React.FC = () => {
  const [activeTile, setActiveTile] = useState<string | null>(null);

  const handleExportReport = (format: 'csv' | 'pdf') => {
    console.log(`Exporting report in ${format} format`);
  };

  const tiles: TileConfig[] = [
    {
      id: 'overview',
      title: 'Overview',
      description: 'Key metrics, wellbeing trends, and risk distribution',
      icon: TrendingUp,
      content: <OverviewDashboard />,
      badge: 'Dashboard'
    },
    {
      id: 'cohort',
      title: 'Cohort Analysis',
      description: 'Population-level insights by demographics',
      icon: Users,
      content: <CohortDrillDown />
    },
    {
      id: 'individual',
      title: 'Individual Summary',
      description: 'User-specific wellbeing and health data',
      icon: Heart,
      content: <IndividualSummary />
    },
    {
      id: 'engagement',
      title: 'Engagement & Impact',
      description: 'Track user activity and engagement metrics',
      icon: Activity,
      content: <EngagementImpact />,
      badge: 'Analytics'
    },
    {
      id: 'alerts',
      title: 'Alerts Management',
      description: 'Monitor and manage health alerts',
      icon: AlertTriangle,
      content: <CustomAlerts />
    },
    {
      id: 'compliance',
      title: 'Compliance & Privacy',
      description: 'Privacy metrics and regulatory compliance',
      icon: Shield,
      content: <CompliancePrivacy />,
      badge: 'HIPAA'
    },
    {
      id: 'neurocognitive-intelligence',
      title: 'NeuroCognitive Intelligence',
      description: 'Brain-aligned cognitive risk fusion',
      icon: Brain,
      content: <NCEHMSOverview />,
      badge: 'AI'
    }
  ];

  const activeTileConfig = tiles.find(t => t.id === activeTile);

  return (
    <MedicalServiceMobileLayout
      title="Provider / Employer Dashboard"
      description="Comprehensive wellbeing analytics and engagement insights for healthcare providers and organizations."
      icon={Building2}
      badges={[
        { label: "Population Health", variant: 'default', icon: Users },
        { label: "Analytics", variant: 'secondary', icon: TrendingUp },
        { label: "HIPAA Compliant", variant: 'outline', icon: Shield }
      ]}
      headerActions={
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => handleExportReport('csv')}
            className="border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
          >
            <Download className="h-4 w-4 mr-1" />
            CSV
          </Button>
          <Button 
            variant="outline"
            size="sm"
            onClick={() => handleExportReport('pdf')}
            className="border-united-navy text-united-navy hover:bg-united-navy hover:text-white"
          >
            <Download className="h-4 w-4 mr-1" />
            PDF
          </Button>
          <Button 
            variant="outline" 
            size="sm"
            className="border-united-gold text-united-gold hover:bg-united-gold hover:text-white"
          >
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      }
    >
      {/* Tile Navigation */}
      {!activeTile && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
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
                          tile.badgeVariant === 'secondary' 
                            ? "bg-united-blue/10 text-united-navy border-united-blue-light"
                            : "bg-united-gold text-white"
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
          <div className="min-h-[400px]">
            {activeTileConfig.content}
          </div>
        </div>
      )}
    </MedicalServiceMobileLayout>
  );
};

export default ProviderEmployerDashboard;
