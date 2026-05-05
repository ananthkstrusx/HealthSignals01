/**
 * AuditExportPanel Component
 * Immutable audit logs and protocol-aligned data export
 */

import { FileOutput, History, Download, Shield, Clock, Filter, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import { AuditLog } from '@/hooks/useCTMData';

interface AuditExportPanelProps {
  auditLogs: AuditLog[];
  onExportRequest?: (type: string) => void;
  className?: string;
}

const getActionTypeConfig = (actionType: string) => {
  switch (actionType) {
    case 'MODE_ENABLED':
    case 'MODE_DISABLED':
      return { color: 'text-purple-600', bg: 'bg-purple-500/10' };
    case 'PROTOCOL_CREATED':
    case 'PROTOCOL_LOCKED':
    case 'PROTOCOL_UPDATED':
      return { color: 'text-blue-600', bg: 'bg-blue-500/10' };
    case 'WINDOW_CREATED':
    case 'WINDOW_LOCKED':
      return { color: 'text-amber-600', bg: 'bg-amber-500/10' };
    case 'ANALYSIS_GENERATED':
      return { color: 'text-emerald-600', bg: 'bg-emerald-500/10' };
    case 'EXPORT_REQUESTED':
    case 'EXPORT_COMPLETED':
      return { color: 'text-cyan-600', bg: 'bg-cyan-500/10' };
    default:
      return { color: 'text-muted-foreground', bg: 'bg-muted' };
  }
};

const formatActionType = (actionType: string) => {
  return actionType.replace(/_/g, ' ').toLowerCase().replace(/^\w/, c => c.toUpperCase());
};

export const AuditExportPanel = ({
  auditLogs,
  onExportRequest,
  className,
}: AuditExportPanelProps) => {
  const exportOptions = [
    { type: 'protocol_data', label: 'Protocol Data', icon: FileOutput },
    { type: 'cohort_summary', label: 'Cohort Summary', icon: Filter },
    { type: 'audit_log', label: 'Audit Log', icon: History },
    { type: 'full_export', label: 'Full Export', icon: Download },
  ];

  return (
    <Card className={cn("border-border/50", className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <History className="h-4 w-4 text-primary" />
            Audit & Export
          </CardTitle>
          <Badge variant="outline" className="text-xs">
            {auditLogs.length} event{auditLogs.length !== 1 ? 's' : ''}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Immutable audit logs • Regulatory-ready exports
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Export Options */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Protocol-Aligned Export</p>
          <div className="grid grid-cols-2 gap-2">
            {exportOptions.map((option) => (
              <TooltipProvider key={option.type}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full justify-start text-xs h-9"
                      onClick={() => onExportRequest?.(option.type)}
                    >
                      <option.icon className="h-3.5 w-3.5 mr-2" />
                      {option.label}
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">Export {option.label.toLowerCase()} for regulatory review</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            ))}
          </div>
        </div>

        <Separator />

        {/* Audit Log */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-muted-foreground">Recent Audit Events</p>
            <Badge variant="outline" className="text-xs">
              <Shield className="h-3 w-3 mr-1" />
              Immutable
            </Badge>
          </div>
          
          {auditLogs.length === 0 ? (
            <div className="text-center py-4 text-muted-foreground">
              <History className="h-6 w-6 mx-auto mb-2 opacity-50" />
              <p className="text-xs">No audit events recorded</p>
            </div>
          ) : (
            <ScrollArea className="h-[200px]">
              <div className="space-y-2 pr-4">
                {auditLogs.map((log) => {
                  const config = getActionTypeConfig(log.action_type);
                  return (
                    <div 
                      key={log.id}
                      className={cn(
                        "p-2 rounded-lg border border-border/30 text-xs",
                        config.bg
                      )}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <Badge variant="outline" className={cn("text-xs", config.color)}>
                          {formatActionType(log.action_type)}
                        </Badge>
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {new Date(log.created_at).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>{log.entity_type}</span>
                        <span className="truncate max-w-[150px]">{log.performed_by_email}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </ScrollArea>
          )}
        </div>

        {/* Traceability Notice */}
        <div className="flex items-start gap-2 p-2 bg-muted/30 rounded-lg">
          <Shield className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">
              <strong className="text-foreground">Full traceability.</strong> All actions are timestamped, logged, and immutable for regulatory review.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AuditExportPanel;
