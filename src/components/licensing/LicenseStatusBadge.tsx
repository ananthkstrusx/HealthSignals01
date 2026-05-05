/**
 * License Status Badge Component
 * Displays current license status with visual indicators
 */

import React, { useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { 
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { 
  Cloud, 
  CloudOff, 
  RefreshCcw, 
  Shield, 
  ShieldAlert, 
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { 
  getLicenseStatusSummary, 
  DeploymentMode, 
  SecurityProfile 
} from '@/services/licensing';

interface LicenseStatusBadgeProps {
  compact?: boolean;
  showDetails?: boolean;
  className?: string;
}

export function LicenseStatusBadge({ 
  compact = false, 
  showDetails = true,
  className = ''
}: LicenseStatusBadgeProps) {
  const [status, setStatus] = useState<{
    valid: boolean;
    mode: DeploymentMode;
    daysRemaining: number;
    inGracePeriod: boolean;
    modulesCount: number;
    securityProfile: SecurityProfile;
    quotaStatus?: {
      dailyPercent: number;
      monthlyPercent: number;
    };
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStatus();
    
    // Refresh status every 5 minutes
    const interval = setInterval(loadStatus, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const loadStatus = async () => {
    try {
      const result = await getLicenseStatusSummary();
      setStatus(result);
    } catch (error) {
      console.error('Failed to load license status:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Badge variant="outline" className={`animate-pulse ${className}`}>
        <RefreshCcw className="w-3 h-3 mr-1 animate-spin" />
        {!compact && 'Checking...'}
      </Badge>
    );
  }

  if (!status) {
    return (
      <Badge variant="destructive" className={className}>
        <ShieldAlert className="w-3 h-3 mr-1" />
        {!compact && 'No License'}
      </Badge>
    );
  }

  // Determine badge variant and icon
  const getModeIcon = () => {
    switch (status.mode) {
      case 'offline':
        return <CloudOff className="w-3 h-3 mr-1" />;
      case 'hybrid':
        return <RefreshCcw className="w-3 h-3 mr-1" />;
      default:
        return <Cloud className="w-3 h-3 mr-1" />;
    }
  };

  const getSecurityIcon = () => {
    switch (status.securityProfile) {
      case 'hipaa':
      case 'pdpa_malaysia':
      case 'air_gapped':
        return <ShieldCheck className="w-3 h-3" />;
      default:
        return <Shield className="w-3 h-3" />;
    }
  };

  const getStatusVariant = (): 'default' | 'secondary' | 'destructive' | 'outline' => {
    if (!status.valid) return 'destructive';
    if (status.inGracePeriod) return 'destructive';
    if (status.daysRemaining <= 7) return 'destructive';
    if (status.daysRemaining <= 30) return 'secondary';
    return 'default';
  };

  const getModeLabel = () => {
    switch (status.mode) {
      case 'offline':
        return 'Offline';
      case 'hybrid':
        return 'Hybrid';
      default:
        return 'Online';
    }
  };

  const getSecurityLabel = () => {
    switch (status.securityProfile) {
      case 'hipaa':
        return 'HIPAA';
      case 'pdpa_malaysia':
        return 'PDPA-MY';
      case 'air_gapped':
        return 'Air-Gapped';
      default:
        return 'Standard';
    }
  };

  const badge = (
    <Badge variant={getStatusVariant()} className={`gap-1 ${className}`}>
      {getModeIcon()}
      {!compact && getModeLabel()}
      {status.inGracePeriod && <AlertTriangle className="w-3 h-3 ml-1" />}
      {!status.valid && <ShieldAlert className="w-3 h-3 ml-1" />}
    </Badge>
  );

  if (!showDetails) {
    return badge;
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {badge}
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          <div className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              {status.valid ? (
                <CheckCircle2 className="w-4 h-4 text-green-500" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-red-500" />
              )}
              <span className="font-medium">
                {status.valid ? 'License Valid' : 'License Invalid'}
              </span>
            </div>
            
            <div className="space-y-1 text-muted-foreground">
              <div className="flex justify-between">
                <span>Mode:</span>
                <span className="font-medium">{getModeLabel()}</span>
              </div>
              
              <div className="flex justify-between">
                <span>Security:</span>
                <span className="font-medium flex items-center gap-1">
                  {getSecurityIcon()}
                  {getSecurityLabel()}
                </span>
              </div>
              
              <div className="flex justify-between">
                <span>Modules:</span>
                <span className="font-medium">{status.modulesCount} enabled</span>
              </div>
              
              <div className="flex justify-between">
                <span>Expires:</span>
                <span className={`font-medium flex items-center gap-1 ${
                  status.daysRemaining <= 7 ? 'text-red-500' :
                  status.daysRemaining <= 30 ? 'text-yellow-500' : ''
                }`}>
                  <Clock className="w-3 h-3" />
                  {status.daysRemaining} days
                </span>
              </div>
              
              {status.inGracePeriod && (
                <div className="text-amber-500 text-xs mt-1">
                  ⚠️ In grace period - please renew license
                </div>
              )}
              
              {status.quotaStatus && (
                <div className="mt-2 pt-2 border-t">
                  <div className="text-xs">
                    Daily: {status.quotaStatus.dailyPercent}% used
                  </div>
                  <div className="text-xs">
                    Monthly: {status.quotaStatus.monthlyPercent}% used
                  </div>
                </div>
              )}
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

export default LicenseStatusBadge;
