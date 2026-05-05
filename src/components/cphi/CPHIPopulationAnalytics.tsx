/**
 * CPHI Population Health Analytics
 * Risk distribution, cohort trends, and demographic baselines
 */

import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BarChart3, Users, TrendingUp, Globe, Loader2 } from 'lucide-react';
import { usePopulationCPHI } from '@/hooks/cphi/useCPHIData';
import CPHIDemoBanner from './CPHIDemoBanner';

const CPHIPopulationAnalytics: React.FC = () => {
  const { population, isLoading, isDemoMode } = usePopulationCPHI();

  const distribution = useMemo(() => {
    const cats = { optimal: 0, mild_stress: 0, elevated_stress: 0, high_risk: 0 };
    population.forEach((p) => { cats[p.cphi.category]++; });
    return cats;
  }, [population]);

  const avgScore = useMemo(
    () => population.length ? Math.round(population.reduce((s, p) => s + p.cphi.score, 0) / population.length) : 0,
    [population]
  );

  const avgIndices = useMemo(() => {
    if (!population.length) return { vsi: '0', mbi: '0', nrc: '0' };
    return {
      vsi: (population.reduce((s, p) => s + p.vsi.score, 0) / population.length * 100).toFixed(0),
      mbi: (population.reduce((s, p) => s + p.mbi.score, 0) / population.length * 100).toFixed(0),
      nrc: (population.reduce((s, p) => s + p.nrc.score, 0) / population.length * 100).toFixed(0),
    };
  }, [population]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const total = population.length;

  return (
    <div className="space-y-6">
      <CPHIDemoBanner visible={isDemoMode} />

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard icon={Users} label="Population Size" value={total.toString()} />
        <StatCard icon={BarChart3} label="Avg CPHI Score" value={avgScore.toString()} />
        <StatCard icon={TrendingUp} label="Optimal %" value={total ? `${((distribution.optimal / total) * 100).toFixed(0)}%` : '0%'} />
        <StatCard icon={Globe} label="At Risk" value={(distribution.elevated_stress + distribution.high_risk).toString()} />
      </div>

      {/* Distribution */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">CPHI Score Distribution</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {([
            { label: 'Optimal (80–100)', count: distribution.optimal, color: 'bg-green-500' },
            { label: 'Mild Stress (60–79)', count: distribution.mild_stress, color: 'bg-yellow-500' },
            { label: 'Elevated Stress (40–59)', count: distribution.elevated_stress, color: 'bg-orange-500' },
            { label: 'High Risk (<40)', count: distribution.high_risk, color: 'bg-red-500' },
          ]).map((cat) => (
            <div key={cat.label} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-foreground">{cat.label}</span>
                <span className="text-muted-foreground">{cat.count} ({total ? ((cat.count / total) * 100).toFixed(1) : 0}%)</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div className={`h-full rounded-full ${cat.color}`} style={{ width: `${total ? (cat.count / total) * 100 : 0}%` }} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Average Indices */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Population Average Indices</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'VSI', value: avgIndices.vsi },
              { label: 'MBI', value: avgIndices.mbi },
              { label: 'NRC', value: avgIndices.nrc },
            ].map((idx) => (
              <div key={idx.label} className="text-center space-y-1">
                <p className="text-xs text-muted-foreground">{idx.label}</p>
                <p className="text-2xl font-bold text-foreground">{idx.value}</p>
                <Progress value={Number(idx.value)} className="h-1.5" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Risk Prevalence */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Risk Domain Prevalence</CardTitle>
        </CardHeader>
        <CardContent>
          {(() => {
            const domains = { cardiovascular: 0, metabolic: 0, autonomic: 0, respiratory: 0 };
            population.forEach((p) => {
              if (p.risk.cardiovascular.level !== 'low') domains.cardiovascular++;
              if (p.risk.metabolic.level !== 'low') domains.metabolic++;
              if (p.risk.autonomic.level !== 'low') domains.autonomic++;
              if (p.risk.respiratory.level !== 'low') domains.respiratory++;
            });
            return (
              <div className="space-y-3">
                {Object.entries(domains).map(([domain, count]) => (
                  <div key={domain} className="flex items-center justify-between">
                    <span className="text-sm capitalize text-foreground">{domain}</span>
                    <div className="flex items-center gap-2">
                      <Progress value={total ? (count / total) * 100 : 0} className="h-1.5 w-24" />
                      <span className="text-xs text-muted-foreground w-12 text-right">
                        {total ? ((count / total) * 100).toFixed(0) : 0}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </CardContent>
      </Card>
    </div>
  );
};

function StatCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <Card>
      <CardContent className="p-4">
        <Icon className="h-4 w-4 text-muted-foreground mb-2" />
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xl font-bold text-foreground">{value}</p>
      </CardContent>
    </Card>
  );
}

export default CPHIPopulationAnalytics;
