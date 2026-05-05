/**
 * CPHI Command & Control — Workforce screening, real-time alerts, fleet monitoring
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Shield, Truck, HardHat, Clock, AlertTriangle, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { useWorkforceCPHI } from '@/hooks/cphi/useCPHIData';
import CPHIDemoBanner from './CPHIDemoBanner';

const CPHICommandControl: React.FC = () => {
  const { workers, isLoading, isDemoMode } = useWorkforceCPHI();

  const clearedCount = workers.filter((w) => w.cleared).length;
  const flaggedCount = workers.length - clearedCount;

  const byRole = useMemo(() => {
    const roles: Record<string, { total: number; cleared: number }> = {};
    workers.forEach((w) => {
      if (!roles[w.role]) roles[w.role] = { total: 0, cleared: 0 };
      roles[w.role].total++;
      if (w.cleared) roles[w.role].cleared++;
    });
    return roles;
  }, [workers]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <CPHIDemoBanner visible={isDemoMode} />

      {/* Status Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <Shield className="h-4 w-4 text-muted-foreground mb-2" />
            <p className="text-xs text-muted-foreground">Total Personnel</p>
            <p className="text-xl font-bold text-foreground">{workers.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <CheckCircle2 className="h-4 w-4 text-green-500 mb-2" />
            <p className="text-xs text-muted-foreground">Cleared</p>
            <p className="text-xl font-bold text-green-600">{clearedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <AlertTriangle className="h-4 w-4 text-destructive mb-2" />
            <p className="text-xs text-muted-foreground">Flagged</p>
            <p className="text-xl font-bold text-destructive">{flaggedCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <Clock className="h-4 w-4 text-muted-foreground mb-2" />
            <p className="text-xs text-muted-foreground">Compliance Rate</p>
            <p className="text-xl font-bold text-foreground">
              {workers.length ? ((clearedCount / workers.length) * 100).toFixed(0) : 0}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Fleet Health by Role */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Fleet Health by Role</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {Object.entries(byRole).map(([role, data]) => {
            const RoleIcon = role === 'Transport' ? Truck : role === 'Industrial' ? HardHat : Shield;
            return (
              <div key={role} className="flex items-center gap-3">
                <RoleIcon className="h-4 w-4 text-muted-foreground" />
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-foreground font-medium">{role}</span>
                    <span className="text-muted-foreground">{data.cleared}/{data.total} cleared</span>
                  </div>
                  <Progress value={(data.cleared / data.total) * 100} className="h-1.5" />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Personnel List */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Pre-Shift Screening Results</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {workers.map((w) => (
              <div key={w.scanId} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex items-center gap-3">
                  {w.cleared
                    ? <CheckCircle2 className="h-5 w-5 text-green-500" />
                    : <XCircle className="h-5 w-5 text-destructive" />}
                  <div>
                    <p className="text-sm font-medium text-foreground">Personnel {w.userId.slice(0, 6)}</p>
                    <p className="text-xs text-muted-foreground">{w.role} · {w.shift} Shift · {new Date(w.scanTimestamp).toLocaleTimeString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-foreground">{w.pipelineResult.cphi.score}</p>
                  <Badge
                    variant="outline"
                    className={w.cleared
                      ? 'border-green-500/40 text-green-600 text-xs'
                      : 'border-destructive/40 text-destructive text-xs'
                    }
                  >
                    {w.cleared ? 'CLEARED' : 'FLAGGED'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CPHICommandControl;
