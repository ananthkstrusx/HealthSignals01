/**
 * CLM Lifecycle Panel — AIBVM Integration
 * 
 * Visualizes the full Coefficient Lifecycle Management system:
 * - Effective coefficients (master → override → user layering)
 * - Drift monitor with OK/Warning/Auto-correct badges
 * - Searchable audit trail with rollback support
 * - Override browser
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  GitBranch, Layers, AlertTriangle, CheckCircle, XCircle,
  History, Search, RotateCcw, Activity, Shield, RefreshCw,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  coefficientResolver,
  driftMonitorService,
  coefficientAuditService,
  type EffectiveCoefficient,
  type DriftResult,
  type AuditEntry,
} from '@/services/acuvital/clm';

export function CoefficientLifecyclePanel() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('effective');
  const [coefficients, setCoefficients] = useState<Record<string, EffectiveCoefficient>>({});
  const [driftResults, setDriftResults] = useState<DriftResult[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([]);
  const [auditSearch, setAuditSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [version, setVersion] = useState('');

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    try {
      // Load effective coefficients
      const resolved = await coefficientResolver.resolveEffectiveCoefficients(user.id);
      setCoefficients(resolved.coefficients);
      setVersion(resolved.version);

      // Load drift logs
      const drifts = await driftMonitorService.getRecentDriftLogs(user.id, 20);
      setDriftResults(drifts);

      // Load audit trail
      const audits = await coefficientAuditService.getAuditHistory(user.id, undefined, 30);
      setAuditEntries(audits);
    } catch (err) {
      console.error('❌ CLM Panel: Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const getDriftBadge = (status: string) => {
    switch (status) {
      case 'ok': return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30"><CheckCircle className="h-3 w-3 mr-1" />OK</Badge>;
      case 'warning': return <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30"><AlertTriangle className="h-3 w-3 mr-1" />Warning</Badge>;
      case 'autocorrect': return <Badge className="bg-red-500/20 text-red-400 border-red-500/30"><XCircle className="h-3 w-3 mr-1" />Auto-corrected</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getSourceBadge = (source: string) => {
    const colors: Record<string, string> = {
      master: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
      override: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
      user: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
      default: 'bg-muted text-muted-foreground border-muted',
    };
    return <Badge className={colors[source] || colors.default}>{source}</Badge>;
  };

  const filteredAudit = auditEntries.filter(e =>
    !auditSearch || e.coefficientName.toLowerCase().includes(auditSearch.toLowerCase()) ||
    e.reason.toLowerCase().includes(auditSearch.toLowerCase())
  );

  // Group coefficients by system
  const coeffsBySystem = Object.values(coefficients).reduce((acc, c) => {
    (acc[c.system] = acc[c.system] || []).push(c);
    return acc;
  }, {} as Record<string, EffectiveCoefficient[]>);

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="border-united-gold/30 bg-gradient-to-r from-united-navy/5 to-transparent">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <GitBranch className="h-5 w-5 text-united-gold" />
              <CardTitle className="text-lg">Coefficient Lifecycle Management</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">{version || 'v0.0.0'}</Badge>
              <Button variant="outline" size="sm" onClick={loadData} disabled={loading}>
                <RefreshCw className={`h-3 w-3 mr-1 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
          <CardDescription>
            Three-layer coefficient resolution: Master → Override → User · Drift monitoring · Audit trail
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="effective" className="flex items-center gap-1">
            <Layers className="h-3.5 w-3.5" />
            Effective
          </TabsTrigger>
          <TabsTrigger value="drift" className="flex items-center gap-1">
            <Activity className="h-3.5 w-3.5" />
            Drift
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex items-center gap-1">
            <History className="h-3.5 w-3.5" />
            Audit
          </TabsTrigger>
        </TabsList>

        {/* Effective Coefficients Tab */}
        <TabsContent value="effective" className="space-y-3">
          {Object.entries(coeffsBySystem).map(([system, coeffs]) => (
            <Card key={system}>
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-sm font-semibold capitalize flex items-center gap-2">
                  <Shield className="h-4 w-4 text-muted-foreground" />
                  {system}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-3">
                <div className="space-y-2">
                  {coeffs.map(c => (
                    <div key={c.name} className="flex items-center justify-between py-1.5 border-b border-border/50 last:border-0">
                      <div className="flex items-center gap-2">
                        <code className="text-xs font-mono text-muted-foreground">{c.name}</code>
                        {getSourceBadge(c.source)}
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="font-mono font-semibold">{c.value.toFixed(4)}</span>
                        <span className="text-xs text-muted-foreground">
                          [{c.minValue.toFixed(2)}–{c.maxValue.toFixed(2)}]
                        </span>
                        {c.overrideFactor && c.overrideFactor !== 1.0 && (
                          <span className="text-xs text-purple-400">×{c.overrideFactor.toFixed(3)}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
          {Object.keys(coeffsBySystem).length === 0 && (
            <Card>
              <CardContent className="py-8 text-center text-muted-foreground">
                No coefficient data available. Run a scan to populate.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Drift Monitor Tab */}
        <TabsContent value="drift" className="space-y-3">
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm flex items-center gap-2">
                <Activity className="h-4 w-4 text-united-gold" />
                Recent Drift Events
              </CardTitle>
            </CardHeader>
            <CardContent className="px-4 pb-3">
              {driftResults.length > 0 ? (
                <div className="space-y-2">
                  {driftResults.map((d, i) => (
                    <div key={i} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                      <div className="flex items-center gap-2">
                        <code className="text-xs font-mono">{d.coefficientName}</code>
                        {getDriftBadge(d.status)}
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <span className="font-mono">{d.driftPercent.toFixed(1)}%</span>
                        <span className="text-xs text-muted-foreground">
                          {d.currentValue.toFixed(4)} vs {d.syntheticValue.toFixed(4)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-muted-foreground text-sm">
                  No drift events recorded yet. Drift is monitored after coefficient learning cycles.
                </div>
              )}
            </CardContent>
          </Card>

          {/* Drift Rules Reference */}
          <Card>
            <CardContent className="py-3 px-4">
              <div className="grid grid-cols-3 gap-3 text-center text-xs">
                <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20">
                  <div className="font-semibold text-emerald-400">OK</div>
                  <div className="text-muted-foreground">&lt;10% drift</div>
                </div>
                <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20">
                  <div className="font-semibold text-amber-400">Warning</div>
                  <div className="text-muted-foreground">10–25% drift</div>
                </div>
                <div className="p-2 rounded bg-red-500/10 border border-red-500/20">
                  <div className="font-semibold text-red-400">Auto-correct</div>
                  <div className="text-muted-foreground">&gt;25% drift</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Audit Trail Tab */}
        <TabsContent value="audit" className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search coefficient name or reason..."
              value={auditSearch}
              onChange={e => setAuditSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Card>
            <CardContent className="px-4 py-3">
              {filteredAudit.length > 0 ? (
                <div className="space-y-2 max-h-[400px] overflow-y-auto">
                  {filteredAudit.map(entry => (
                    <div key={entry.id} className="flex items-start justify-between py-2 border-b border-border/50 last:border-0">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono">{entry.coefficientName}</code>
                          <Badge variant="outline" className="text-[10px]">{entry.source}</Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">{entry.reason}</div>
                        <div className="text-[10px] text-muted-foreground/60">
                          {new Date(entry.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <div className="text-right space-y-1">
                        <div className="text-xs font-mono">
                          {entry.oldValue !== null ? (
                            <span>
                              <span className="text-red-400">{entry.oldValue.toFixed(4)}</span>
                              {' → '}
                              <span className="text-emerald-400">{entry.newValue.toFixed(4)}</span>
                            </span>
                          ) : (
                            <span className="text-emerald-400">{entry.newValue.toFixed(4)}</span>
                          )}
                        </div>
                        {entry.versionTo && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 text-[10px] px-2"
                            onClick={() => {
                              if (user?.id && entry.versionTo) {
                                coefficientAuditService.rollbackToVersion(
                                  user.id, entry.coefficientName, entry.versionTo
                                ).then(() => loadData());
                              }
                            }}
                          >
                            <RotateCcw className="h-3 w-3 mr-1" />
                            Rollback
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-muted-foreground text-sm">
                  {auditSearch ? 'No matching audit entries.' : 'No coefficient changes recorded yet.'}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
