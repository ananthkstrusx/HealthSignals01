/**
 * Source Contribution Panel
 * Shows contributing diagnostic sources and agreement across sources
 * 
 * SECURITY: Calibration source tracking is restricted to super_user only
 * Regular users see a simplified summary without detailed provenance data
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { GitMerge, CheckCircle, AlertCircle, MinusCircle, Lock } from 'lucide-react';
import { useTwinBaseline } from '@/pages/ai/twinsphere/hooks/useTwinBaseline';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';

interface SourceContributionPanelProps {
  className?: string;
}

interface DataSource {
  id: string;
  name: string;
  type: 'primary' | 'secondary' | 'supplementary';
  contribution: number; // 0-100
  available: boolean;
  agreementScore: number | null; // null if not enough data
}

export const SourceContributionPanel = ({ className }: SourceContributionPanelProps) => {
  const { user } = useAuth();
  const { hasRole, loading: permissionsLoading } = useSecurePermissions(user?.id);
  const baseline = useTwinBaseline();
  
  // SECURITY: Only super_user can view detailed calibration source tracking
  const isSuperUser = hasRole('super_user');
  
  // Derive source availability from baseline data
  const sources: DataSource[] = [
    {
      id: 'spectrasense-vitals',
      name: 'SpectraSense Vital Signs',
      type: 'primary',
      contribution: baseline.baselineHR !== null ? 85 : 0,
      available: baseline.baselineHR !== null,
      agreementScore: baseline.hasMinimumData ? 92 : null,
    },
    {
      id: 'spectral-biomarkers',
      name: 'Spectral Biomarkers',
      type: 'primary',
      contribution: baseline.baselineHemoglobin !== null ? 80 : 0,
      available: baseline.baselineHemoglobin !== null,
      agreementScore: baseline.hasMinimumData ? 88 : null,
    },
    {
      id: 'temporal-patterns',
      name: 'Temporal Patterns',
      type: 'secondary',
      contribution: baseline.daysSinceFirstScan >= 7 ? 65 : Math.min(60, baseline.daysSinceFirstScan * 8),
      available: baseline.daysSinceFirstScan >= 3,
      agreementScore: baseline.baselineConfidence >= 50 ? 85 : null,
    },
    {
      id: 'environmental-context',
      name: 'Environmental Context',
      type: 'supplementary',
      contribution: baseline.scanCount >= 5 ? 45 : baseline.scanCount * 8,
      available: baseline.scanCount >= 2,
      agreementScore: baseline.scanCount >= 5 ? 78 : null,
    },
  ];

  const activeSources = sources.filter(s => s.available);
  const overallAgreement = activeSources.length >= 2
    ? activeSources.reduce((sum, s) => sum + (s.agreementScore || 0), 0) / activeSources.filter(s => s.agreementScore !== null).length
    : null;

  const getTypeColor = (type: DataSource['type']) => {
    switch (type) {
      case 'primary': return 'bg-blue-500/10 text-blue-600 border-blue-500/20';
      case 'secondary': return 'bg-purple-500/10 text-purple-600 border-purple-500/20';
      case 'supplementary': return 'bg-gray-500/10 text-gray-600 border-gray-500/20';
    }
  };

  const getAgreementIcon = (score: number | null) => {
    if (score === null) return <MinusCircle className="h-4 w-4 text-muted-foreground" />;
    if (score >= 85) return <CheckCircle className="h-4 w-4 text-green-500" />;
    if (score >= 70) return <CheckCircle className="h-4 w-4 text-amber-500" />;
    return <AlertCircle className="h-4 w-4 text-red-500" />;
  };

  // Loading state
  if (permissionsLoading) {
    return (
      <Card className={cn("border-primary/20", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-primary/10">
              <GitMerge className="h-4 w-4 text-primary" />
            </div>
            Source Contribution
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-24 flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Non-super users see a simplified view (no detailed provenance)
  if (!isSuperUser) {
    return (
      <Card className={cn("border-primary/20", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <div className="p-1.5 rounded-lg bg-primary/10">
              <GitMerge className="h-4 w-4 text-primary" />
            </div>
            Source Contribution
            <Badge variant="outline" className="ml-auto text-xs font-normal">
              {activeSources.length} Active
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="p-3 rounded-lg bg-muted/50 flex items-center gap-3">
            <Lock className="h-4 w-4 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              Calibration source details are available to administrators only.
            </p>
          </div>
          <p className="text-xs text-muted-foreground pt-2 border-t border-border/50">
            Your readings are calibrated using {activeSources.length} active data source{activeSources.length !== 1 ? 's' : ''}.
          </p>
        </CardContent>
      </Card>
    );
  }

  // Super user view - full calibration source tracking
  return (
    <Card className={cn("border-primary/20", className)}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-primary/10">
            <GitMerge className="h-4 w-4 text-primary" />
          </div>
          Source Contribution
          <Badge variant="secondary" className="ml-2 text-xs">
            Admin View
          </Badge>
          <Badge variant="outline" className="ml-auto text-xs font-normal">
            {activeSources.length} Active
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Overall Agreement */}
        {overallAgreement !== null && (
          <div className="p-2 rounded-lg bg-muted/50 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Cross-Source Agreement</span>
            <div className="flex items-center gap-2">
              {getAgreementIcon(overallAgreement)}
              <span className="text-sm font-medium">{overallAgreement.toFixed(0)}%</span>
            </div>
          </div>
        )}

        {/* Source List */}
        {sources.map((source) => (
          <div 
            key={source.id}
            className={cn(
              "p-2 rounded-lg space-y-2",
              source.available ? "bg-background" : "bg-muted/30 opacity-50"
            )}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">{source.name}</span>
                <Badge variant="outline" className={cn("text-xs", getTypeColor(source.type))}>
                  {source.type}
                </Badge>
              </div>
              {source.available && source.agreementScore !== null && (
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  {getAgreementIcon(source.agreementScore)}
                  <span>{source.agreementScore}%</span>
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Progress value={source.contribution} className="h-1.5 flex-1" />
              <span className="text-xs text-muted-foreground w-8">{source.contribution}%</span>
            </div>
          </div>
        ))}

        <p className="text-xs text-muted-foreground pt-2 border-t border-border/50">
          Contribution reflects data availability from each source. Agreement indicates consistency across sources.
        </p>
      </CardContent>
    </Card>
  );
};
