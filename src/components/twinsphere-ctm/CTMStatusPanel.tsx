/**
 * CTMStatusPanel Component
 * Displays Trial Mode status, authorized controller, and read-only enforcement
 */

import { Shield, Power, Lock, User, CheckCircle2, XCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { CTMConfiguration } from '@/hooks/useCTMData';

interface CTMStatusPanelProps {
  configuration?: CTMConfiguration;
  isAuthorizedController: boolean;
  onToggleTrialMode?: (enabled: boolean) => void;
  isToggling?: boolean;
  className?: string;
}

export const CTMStatusPanel = ({
  configuration,
  isAuthorizedController,
  onToggleTrialMode,
  isToggling = false,
  className,
}: CTMStatusPanelProps) => {
  const trialModeEnabled = configuration?.trial_mode_enabled ?? false;
  const lastChange = configuration?.last_mode_change_at 
    ? new Date(configuration.last_mode_change_at).toLocaleString()
    : 'Never';

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            CTM Status
          </CardTitle>
          <Badge 
            variant={trialModeEnabled ? "default" : "secondary"}
            className={cn(
              "text-xs",
              trialModeEnabled && "bg-emerald-500 hover:bg-emerald-600"
            )}
          >
            {trialModeEnabled ? 'ACTIVE' : 'INACTIVE'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Trial Mode Toggle */}
        <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
          <div className="flex items-center gap-3">
            <Power className={cn(
              "h-5 w-5",
              trialModeEnabled ? "text-emerald-500" : "text-muted-foreground"
            )} />
            <div>
              <p className="text-sm font-medium">Trial Mode</p>
              <p className="text-xs text-muted-foreground">
                {trialModeEnabled ? 'Protocol observation active' : 'Standard mode'}
              </p>
            </div>
          </div>
          
          {isAuthorizedController ? (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <Switch
                      checked={trialModeEnabled}
                      onCheckedChange={onToggleTrialMode}
                      disabled={isToggling}
                    />
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="text-xs">Toggle Trial Mode (Authorized Controller Only)</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : (
            <Badge variant="outline" className="text-xs">
              <Lock className="h-3 w-3 mr-1" />
              Locked
            </Badge>
          )}
        </div>

        {/* Authorized Controller */}
        <div className="flex items-center justify-between py-2 border-b border-border/30">
          <div className="flex items-center gap-2">
            <User className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">Authorized Controller</span>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger>
                <span className="text-xs text-primary font-mono">
                  {configuration?.authorized_controller_email || 'Not configured'}
                </span>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Only this user can toggle Trial Mode</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        {/* Read-Only Enforcement */}
        <div className="flex items-center justify-between py-2 border-b border-border/30">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm">Read-Only Enforcement</span>
          </div>
          {configuration?.read_only_enforcement ? (
            <Badge variant="outline" className="text-xs text-emerald-600">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Enforced
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs text-amber-600">
              <XCircle className="h-3 w-3 mr-1" />
              Not Enforced
            </Badge>
          )}
        </div>

        {/* Last Change */}
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-muted-foreground">Last mode change</span>
          <span className="text-xs text-muted-foreground">{lastChange}</span>
        </div>

        <p className="text-xs text-muted-foreground pt-2 italic border-t border-border/30">
          All actions are timestamped, logged, and auditable
        </p>
      </CardContent>
    </Card>
  );
};

export default CTMStatusPanel;
