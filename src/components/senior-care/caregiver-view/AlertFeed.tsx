import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle, Clock, X, User } from 'lucide-react';
import { useSeniorHealthUpdates } from '@/hooks/useSeniorHealthUpdates';
import { formatDistanceToNow } from 'date-fns';
import { AlertStatsTiles } from './AlertStatsTiles';
import { supabase } from '@/integrations/supabase/client';

const getAlertColor = (severity: string) => {
  switch (severity) {
    case 'critical':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300 border-rose-300';
    case 'warning':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 border-amber-300';
    case 'info':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300 border-blue-300';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

interface AlertFeedProps {
  patientId?: string;
}

export const AlertFeed: React.FC<AlertFeedProps> = ({ patientId }) => {
  const { healthUpdates, isLoading, acknowledgeUpdate } = useSeniorHealthUpdates(patientId);
  const [filter, setFilter] = useState<'all' | 'critical' | 'warning' | 'active' | 'resolved'>('all');
  const [seniorNames, setSeniorNames] = React.useState<Record<string, string>>({});

  // Fetch senior names for alerts
  React.useEffect(() => {
    const fetchSeniorNames = async () => {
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

    if (!patientId) {
      fetchSeniorNames();
    }
  }, [healthUpdates, patientId]);

  const handleTileClick = (tileFilter: 'critical' | 'warning' | 'active' | 'resolved') => {
    setFilter(tileFilter === filter ? 'all' : tileFilter);
  };

  const filteredAlerts = healthUpdates.filter(alert => {
    const isResolved = !!alert.acknowledged_by?.length;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isResolvedToday = isResolved && new Date(alert.updated_at) >= today;

    switch (filter) {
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

  if (isLoading) {
    return (
      <div className="space-y-4">
        <AlertStatsTiles patientId={patientId} onTileClick={handleTileClick} />
        <Card className="border-2">
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">Loading alerts...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <AlertStatsTiles patientId={patientId} onTileClick={handleTileClick} />

      <Card className="border-2">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg md:text-xl flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
              <span>Alert Feed</span>
            </CardTitle>
            {filter !== 'all' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFilter('all')}
                className="h-8"
              >
                <X className="h-4 w-4 mr-1" />
                Clear Filter
              </Button>
            )}
          </div>
          {filter !== 'all' && (
            <Badge variant="outline" className="w-fit mt-2">
              Filtering: {filter}
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          {filteredAlerts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle className="h-12 w-12 mx-auto mb-2 text-emerald-500" />
              <p>No alerts found</p>
            </div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto scrollbar-hide">
              {filteredAlerts.map((alert) => {
                const isResolved = !!alert.acknowledged_by?.length;
                return (
                  <div
                    key={alert.id}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      isResolved
                        ? 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 opacity-60'
                        : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <Badge className={`${getAlertColor(alert.severity)} text-xs flex-shrink-0`}>
                        {alert.severity}
                      </Badge>
                      <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                        <Clock className="h-3 w-3" />
                        <span>{formatDistanceToNow(new Date(alert.created_at), { addSuffix: true })}</span>
                      </div>
                    </div>
                    {!patientId && seniorNames[alert.senior_id] && (
                      <div className="flex items-center gap-1 mb-2 text-xs text-slate-600 dark:text-slate-400">
                        <User className="h-3 w-3" />
                        <span className="font-medium">{seniorNames[alert.senior_id]}</span>
                      </div>
                    )}
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      {alert.title}
                    </h4>
                    <p className="text-sm text-slate-700 dark:text-slate-300 mb-3">
                      {alert.description}
                    </p>
                    {!isResolved ? (
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full h-9 touch-manipulation active:scale-95 transition-transform"
                        onClick={() => acknowledgeUpdate(alert.id)}
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Resolve Alert
                      </Button>
                    ) : (
                      <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                        <CheckCircle className="h-3 w-3" />
                        <span>Resolved</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
