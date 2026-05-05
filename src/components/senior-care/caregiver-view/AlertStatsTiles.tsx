import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { AlertCircle, AlertTriangle, Bell, CheckCircle } from 'lucide-react';
import { useSeniorHealthUpdates } from '@/hooks/useSeniorHealthUpdates';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { Badge } from '@/components/ui/badge';
import { formatDistanceToNow } from 'date-fns';

interface AlertStatsTilesProps {
  patientId?: string;
  onTileClick?: (filter: 'critical' | 'warning' | 'active' | 'resolved') => void;
}

export const AlertStatsTiles: React.FC<AlertStatsTilesProps> = ({ patientId, onTileClick }) => {
  const { healthUpdates, isLoading } = useSeniorHealthUpdates(patientId);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [dialogFilter, setDialogFilter] = React.useState<'critical' | 'warning' | 'active' | 'resolved'>('critical');
  const [seniorNames, setSeniorNames] = React.useState<Record<string, string>>({});

  // Fetch senior names for drill-down view
  React.useEffect(() => {
    const fetchSeniorNames = async () => {
      if (patientId) return; // Don't fetch if viewing single patient
      
      const seniorIds = [...new Set(healthUpdates.map(alert => alert.senior_id))];
      if (seniorIds.length === 0) return;

      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .in('id', seniorIds);

      if (!error && data) {
        const names = data.reduce((acc, profile) => {
          const name = [profile.first_name, profile.last_name].filter(Boolean).join(' ') || 'Unknown';
          acc[profile.id] = name;
          return acc;
        }, {} as Record<string, string>);
        setSeniorNames(names);
      }
    };

    fetchSeniorNames();
  }, [healthUpdates, patientId]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="h-16 bg-muted rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const criticalCount = healthUpdates.filter(u => u.severity === 'critical' && !u.acknowledged_by?.length).length;
  const warningCount = healthUpdates.filter(u => u.severity === 'warning' && !u.acknowledged_by?.length).length;
  const activeCount = healthUpdates.filter(u => !u.acknowledged_by?.length).length;
  
  // Resolved today
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const resolvedTodayCount = healthUpdates.filter(u => {
    if (!u.acknowledged_by?.length) return false;
    const updatedDate = new Date(u.updated_at);
    return updatedDate >= today;
  }).length;

  const tiles = [
    {
      label: 'Critical',
      count: criticalCount,
      icon: AlertCircle,
      color: 'text-rose-600 dark:text-rose-400',
      bgColor: 'bg-rose-50 dark:bg-rose-950',
      borderColor: 'border-rose-200 dark:border-rose-800',
      filter: 'critical' as const,
    },
    {
      label: 'High Priority',
      count: warningCount,
      icon: AlertTriangle,
      color: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950',
      borderColor: 'border-amber-200 dark:border-amber-800',
      filter: 'warning' as const,
    },
    {
      label: 'Active Alerts',
      count: activeCount,
      icon: Bell,
      color: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-50 dark:bg-blue-950',
      borderColor: 'border-blue-200 dark:border-blue-800',
      filter: 'active' as const,
    },
    {
      label: 'Resolved Today',
      count: resolvedTodayCount,
      icon: CheckCircle,
      color: 'text-emerald-600 dark:text-emerald-400',
      bgColor: 'bg-emerald-50 dark:bg-emerald-950',
      borderColor: 'border-emerald-200 dark:border-emerald-800',
      filter: 'resolved' as const,
    },
  ];

  const handleTileClick = (filter: 'critical' | 'warning' | 'active' | 'resolved') => {
    if (!patientId) {
      // Show drill-down dialog for aggregated view
      setDialogFilter(filter);
      setDialogOpen(true);
    } else {
      // Use existing filter functionality for single patient view
      onTileClick?.(filter);
    }
  };

  const getFilteredAlerts = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return healthUpdates.filter(alert => {
      const isResolved = !!alert.acknowledged_by?.length;
      const isResolvedToday = isResolved && new Date(alert.updated_at) >= today;

      switch (dialogFilter) {
        case 'critical':
          return alert.severity === 'critical' && !isResolved;
        case 'warning':
          return alert.severity === 'warning' && !isResolved;
        case 'active':
          return !isResolved;
        case 'resolved':
          return isResolvedToday;
        default:
          return true;
      }
    });
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300';
      case 'warning':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300';
      default:
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
    }
  };

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {tiles.map((tile) => {
          const Icon = tile.icon;
          return (
            <Card
              key={tile.label}
              className={`${tile.borderColor} ${tile.bgColor} cursor-pointer hover:shadow-md transition-all`}
              onClick={() => handleTileClick(tile.filter)}
            >
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">{tile.label}</p>
                    <p className={`text-3xl font-bold ${tile.color} mt-1`}>{tile.count}</p>
                  </div>
                  <Icon className={`h-8 w-8 ${tile.color}`} />
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {dialogFilter === 'critical' && 'Critical Alerts by Senior'}
              {dialogFilter === 'warning' && 'High Priority Alerts by Senior'}
              {dialogFilter === 'active' && 'Active Alerts by Senior'}
              {dialogFilter === 'resolved' && 'Resolved Today by Senior'}
            </DialogTitle>
            <DialogDescription>
              View alerts organized by senior patient
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 mt-4">
            {getFilteredAlerts().length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No alerts found</p>
            ) : (
              getFilteredAlerts().map(alert => (
                <div
                  key={alert.id}
                  className="p-3 rounded-lg border-2 bg-white dark:bg-slate-800"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <Badge className={`${getAlertColor(alert.severity)} text-xs`}>
                        {alert.severity}
                      </Badge>
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {seniorNames[alert.senior_id] || 'Unknown Senior'}
                      </span>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                    {alert.title}
                  </h4>
                  <p className="text-sm text-slate-700 dark:text-slate-300">
                    {alert.description}
                  </p>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
