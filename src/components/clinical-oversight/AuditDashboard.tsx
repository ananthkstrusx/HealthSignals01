/**
 * AuditDashboard — Super-user governance view.
 * Metrics, version history, annotated cases, precision metrics.
 * Zero Radix components — plain card-based stacking.
 */

import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from 'recharts';
import { ChevronDown, ChevronUp, Save, Fingerprint, Building2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { supabase } from '@/integrations/supabase/client';
import {
  fetchDimensionMetrics,
  fetchVersionHistory,
  fetchPrecisionMetrics,
  type DimensionMetric,
  type VersionRecord,
  type PrecisionMetrics,
} from '@/services/clinical-oversight/audit/aggregationEngine';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganizations } from '@/hooks/useOrganizations';

interface RecentValidation {
  id: string;
  created_at: string;
  overall_status: string;
  agent_version: string;
  checklist: unknown;
  explanation: string;
}

function shortDimensionLabel(dim: string): string {
  const map: Record<string, string> = {
    'Patient Profile Coherence': 'Profile',
    'Medication Effects': 'Meds',
    'Calibration Relevance': 'Calib.',
    'PhysioTrace Alignment': 'PTI',
    'Trend Continuity': 'Trend',
    'Cross-System Coherence': 'Cross-Sys',
    'Signal Quality Sufficiency': 'Signal',
    'Overall Clinical Plausibility': 'Overall',
  };
  return map[dim] ?? dim.slice(0, 8);
}

const STATUS_COLORS = {
  validated: '#10b981',       // emerald-500
  reduced_confidence: '#f59e0b', // amber-500
  not_validated: '#ef4444',   // red-500
};

const PHASE_COLORS: Record<string, string> = {
  Stable: '#10b981',
  Adapting: '#3b82f6',
  Recovering: '#f59e0b',
  Drifting: '#ef4444',
};

export function AuditDashboard() {
  const { user } = useAuth();
  const { organizations } = useOrganizations();
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<DimensionMetric[]>([]);
  const [versions, setVersions] = useState<VersionRecord[]>([]);
  const [precisionMetrics, setPrecisionMetrics] = useState<PrecisionMetrics | null>(null);
  const [recentValidations, setRecentValidations] = useState<RecentValidation[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [annotations, setAnnotations] = useState<Record<string, string>>({});
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set());
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function loadData() {
      setLoading(true);

      let recentQuery = supabase
        .from('clinical_oversight_validations')
        .select('id, created_at, overall_status, agent_version, checklist, explanation')
        .order('created_at', { ascending: false })
        .limit(10);

      if (selectedOrgId) {
        recentQuery = recentQuery.eq('organization_id', selectedOrgId);
      }

      const [metricsData, versionsData, precData, { data: validations }] = await Promise.all([
        fetchDimensionMetrics(selectedOrgId),
        fetchVersionHistory(selectedOrgId),
        fetchPrecisionMetrics(selectedOrgId),
        recentQuery,
      ]);

      if (!mounted) return;
      setMetrics(metricsData);
      setVersions(versionsData);
      setPrecisionMetrics(precData);
      setRecentValidations((validations as RecentValidation[]) ?? []);
      setLoading(false);
    }

    loadData();
    return () => { mounted = false; };
  }, [selectedOrgId]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleSaveAnnotation = async (validationId: string) => {
    const text = annotations[validationId]?.trim();
    if (!text || !user?.id) return;

    setSavingIds((prev) => new Set(prev).add(validationId));

    const { error } = await supabase
      .from('clinical_oversight_audit_annotations')
      .insert({
        validation_id: validationId,
        annotator_id: user.id,
        annotation_text: text,
      });

    setSavingIds((prev) => {
      const next = new Set(prev);
      next.delete(validationId);
      return next;
    });

    if (!error) {
      setSavedIds((prev) => new Set(prev).add(validationId));
      setAnnotations((prev) => ({ ...prev, [validationId]: '' }));
    } else {
      console.error('[AuditDashboard] Failed to save annotation:', error.message);
    }
  };

  const chartData = metrics
    .filter(m => !m.dimension.startsWith('Personal ') && !m.dimension.startsWith('Medication Context') && !m.dimension.startsWith('Trajectory-') && !m.dimension.startsWith('Calibration Context'))
    .map((m) => ({
      name: shortDimensionLabel(m.dimension),
      Consistent: m.validated,
      Review: m.reduced_confidence,
      Insufficient: m.not_validated,
    }));

  const phaseChartData = precisionMetrics
    ? Object.entries(precisionMetrics.phaseDistribution)
        .filter(([_, v]) => v > 0)
        .map(([name, value]) => ({ name, value }))
    : [];

  if (loading) {
    return (
      <div className="p-4 sm:p-5 space-y-4 animate-pulse">
        <div className="h-48 rounded-lg bg-muted" />
        <div className="h-32 rounded-lg bg-muted" />
        <div className="h-40 rounded-lg bg-muted" />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4 sm:p-5">

      {/* Organization Filter */}
      <div className="flex items-center gap-2">
        <Building2 className="h-4 w-4 text-muted-foreground flex-shrink-0" />
        <Select
          value={selectedOrgId ?? 'all'}
          onValueChange={(val) => setSelectedOrgId(val === 'all' ? null : val)}
        >
          <SelectTrigger className="w-full max-w-xs h-9 text-xs">
            <SelectValue placeholder="All Organizations" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Organizations</SelectItem>
            {organizations.map((org) => (
              <SelectItem key={org.id} value={org.id}>
                {org.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {/* 1. Behavior Metrics */}
      <Card className="border border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold">
            30-Day Dimension Validation Rates
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {chartData.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              No validation records in the last 30 days.
            </p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ fontSize: 12 }}
                  formatter={(value: number, name: string) => [value, name]}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Consistent" fill={STATUS_COLORS.validated} radius={[2, 2, 0, 0]} />
                <Bar dataKey="Review" fill={STATUS_COLORS.reduced_confidence} radius={[2, 2, 0, 0]} />
                <Bar dataKey="Insufficient" fill={STATUS_COLORS.not_validated} radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* 2. Precision Metrics */}
      {precisionMetrics && precisionMetrics.totalValidations > 0 && (
        <Card className="border border-border">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Fingerprint className="h-4 w-4 text-primary" />
              Precision Medicine Metrics (30-Day)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="text-center p-3 rounded-lg bg-muted/30">
                <p className="text-2xl font-bold text-foreground">{precisionMetrics.personalizedBaselinePercent}%</p>
                <p className="text-xs text-muted-foreground mt-1">Personalized Baselines</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-muted/30">
                <p className="text-2xl font-bold text-foreground">{precisionMetrics.medicationModifierPercent}%</p>
                <p className="text-xs text-muted-foreground mt-1">Medication-Modified</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-muted/30">
                <p className="text-2xl font-bold text-foreground">{precisionMetrics.avgScansUsed}</p>
                <p className="text-xs text-muted-foreground mt-1">Avg Scans/Trajectory</p>
              </div>
              <div className="text-center p-3 rounded-lg bg-muted/30">
                <p className="text-2xl font-bold text-foreground">{precisionMetrics.totalValidations}</p>
                <p className="text-xs text-muted-foreground mt-1">Total Validations</p>
              </div>
            </div>

            {/* Phase Distribution */}
            {phaseChartData.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground mb-2">Physiological Phase Distribution</p>
                <ResponsiveContainer width="100%" height={160}>
                  <PieChart>
                    <Pie
                      data={phaseChartData}
                      cx="50%"
                      cy="50%"
                      outerRadius={60}
                      dataKey="value"
                      label={({ name, percent }: any) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                      labelLine={false}
                    >
                      {phaseChartData.map((entry) => (
                        <Cell key={entry.name} fill={PHASE_COLORS[entry.name] ?? '#94a3b8'} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => [value, 'Validations']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* 3. Logic Version History */}
      <Card className="border border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold">Agent Version History</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {versions.length === 0 ? (
            <p className="text-xs text-muted-foreground">No records found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left py-2 pr-4 font-semibold text-muted-foreground">Agent Version</th>
                    <th className="text-right py-2 font-semibold text-muted-foreground">Records</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {versions.map((v) => (
                    <tr key={v.agent_version}>
                      <td className="py-2 pr-4 font-mono text-foreground">v{v.agent_version}</td>
                      <td className="py-2 text-right text-muted-foreground">{v.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Recent Validations for Annotation */}
      <Card className="border border-border">
        <CardHeader className="p-4 pb-2">
          <CardTitle className="text-sm font-semibold">Recent Validations — Annotation</CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-3">
          {recentValidations.length === 0 ? (
            <p className="text-xs text-muted-foreground">No validation records found.</p>
          ) : (
            recentValidations.map((v) => {
              const isExpanded = expandedIds.has(v.id);
              const isSaving = savingIds.has(v.id);
              const wasSaved = savedIds.has(v.id);

              const statusColors: Record<string, string> = {
                validated: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-300',
                reduced_confidence: 'bg-amber-50 text-amber-700 dark:bg-amber-950/30 dark:text-amber-300',
                not_validated: 'bg-red-50 text-red-700 dark:bg-red-950/30 dark:text-red-300',
              };
              const statusLabel: Record<string, string> = {
                validated: 'Consistent',
                reduced_confidence: 'Review',
                not_validated: 'Insufficient',
              };

              return (
                <div key={v.id} className="border border-border rounded-lg overflow-hidden">
                  <button
                    onClick={() => toggleExpand(v.id)}
                    className="w-full flex items-center justify-between p-3 text-left hover:bg-muted/50 transition-colors min-h-[44px]"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-muted-foreground">
                        {new Date(v.created_at).toLocaleString(undefined, {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })}
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                          statusColors[v.overall_status] ?? ''
                        }`}
                      >
                        {statusLabel[v.overall_status] ?? v.overall_status}
                      </span>
                      <span className="text-xs font-mono text-muted-foreground">v{v.agent_version}</span>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="p-3 border-t border-border bg-muted/20 space-y-3">
                      <p className="text-xs text-foreground leading-relaxed">{v.explanation}</p>
                      <div className="space-y-2">
                        <label className="text-xs font-medium text-muted-foreground">
                          Auditor Annotation
                        </label>
                        <textarea
                          rows={3}
                          className="w-full text-xs rounded-md border border-border bg-background px-3 py-2 text-foreground placeholder:text-muted-foreground resize-none focus:outline-none focus:ring-2 focus:ring-primary/50"
                          placeholder="Enter clinical annotation for this validation record…"
                          value={annotations[v.id] ?? ''}
                          onChange={(e) =>
                            setAnnotations((prev) => ({ ...prev, [v.id]: e.target.value }))
                          }
                        />
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            className="min-h-[44px] h-8 text-xs"
                            onClick={() => handleSaveAnnotation(v.id)}
                            disabled={isSaving || !annotations[v.id]?.trim()}
                          >
                            <Save className="h-3.5 w-3.5 mr-1.5" />
                            {isSaving ? 'Saving…' : 'Save Annotation'}
                          </Button>
                          {wasSaved && (
                            <span className="text-xs text-emerald-600 dark:text-emerald-400">
                              ✓ Saved
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
