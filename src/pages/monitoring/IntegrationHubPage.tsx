
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Network, ArrowLeft, Plus, Settings2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { IntegrationAdapter, fetchAdapters, createAdapter } from '@/services/monitoring/integrationHubService';
import { cn } from '@/lib/utils';
import { useToast } from '@/components/ui/use-toast';
import AddAdapterDialog from '@/components/monitoring/AddAdapterDialog';
import ConfigureAdapterDialog from '@/components/monitoring/ConfigureAdapterDialog';

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    connected: 'bg-success/20 text-success border-success/30',
    degraded: 'bg-warning/20 text-warning border-warning/30',
    disconnected: 'bg-destructive/20 text-destructive border-destructive/30',
  };
  return map[status] ?? '';
};

const IntegrationHubPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const categories = ['device', 'ventilator', 'infusion', 'ems', 'emr', 'messaging', 'ai', 'lab', 'bed', 'identity'] as const;

  const [adapters, setAdapters] = useState<IntegrationAdapter[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [configAdapter, setConfigAdapter] = useState<IntegrationAdapter | null>(null);

  const loadAdapters = useCallback(async () => {
    try {
      const data = await fetchAdapters();
      setAdapters(data);
    } catch (err: any) {
      toast({ title: 'Error loading adapters', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => { loadAdapters(); }, [loadAdapters]);

  const handleAdd = async (data: { name: string; category: string; protocol: string; api_endpoint?: string; auth_type?: string }) => {
    await createAdapter(data);
    toast({ title: 'Adapter Added', description: `${data.name} has been created.` });
    await loadAdapters();
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/monitoring')} className="touch-manipulation">
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <Network className="h-7 w-7 text-united-navy dark:text-united-gold" />
          <div>
            <h1 className="text-2xl font-bold text-foreground">Integration Hub</h1>
            <p className="text-sm text-muted-foreground">Device, EMS, EMR & AI adapter status</p>
          </div>
        </div>
        <Button onClick={() => setAddOpen(true)} size="sm">
          <Plus className="h-4 w-4 mr-1" /> Add Adapter
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(['connected', 'degraded', 'disconnected'] as const).map(s => (
          <Card key={s} className="border-border">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-bold text-foreground">{adapters.filter(a => a.status === s).length}</p>
              <p className="text-xs text-muted-foreground capitalize">{s}</p>
            </CardContent>
          </Card>
        ))}
        <Card className="border-border">
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold text-foreground">{adapters.reduce((s, a) => s + (a.events_today || 0), 0).toLocaleString()}</p>
            <p className="text-xs text-muted-foreground">Events Today</p>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="text-center py-12 text-muted-foreground">Loading adapters...</div>
      ) : (
        <>
          {/* Adapters by category */}
          {categories.map(cat => {
            const catAdapters = adapters.filter(a => a.category === cat);
            if (!catAdapters.length) return null;
            return (
              <div key={cat}>
                <h2 className="text-lg font-semibold text-foreground capitalize mb-3">
                  {cat === 'emr' ? 'EMR / HMS' : cat === 'ai' ? 'AI Services' : cat === 'lab' ? 'Laboratory' : cat === 'bed' ? 'Smart Beds' : cat === 'identity' ? 'Identity Systems' : cat} Adapters
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {catAdapters.map(a => (
                    <Card key={a.id} className="border-border">
                      <CardContent className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-medium text-foreground text-sm">{a.name}</span>
                          <div className="flex items-center gap-1.5">
                            <Badge variant="outline" className={cn('text-[10px]', statusBadge(a.status))}>{a.status}</Badge>
                            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setConfigAdapter(a)}>
                              <Settings2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground">
                          <span>Protocol: {a.protocol}</span>
                          <span>♥ {a.last_heartbeat || 'N/A'}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">{(a.events_today || 0).toLocaleString()} events today</p>
                        {a.api_endpoint && (
                          <p className="text-xs text-muted-foreground truncate" title={a.api_endpoint}>🔗 {a.api_endpoint}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </>
      )}

      <AddAdapterDialog open={addOpen} onClose={() => setAddOpen(false)} onSubmit={handleAdd} />

      {configAdapter && (
        <ConfigureAdapterDialog
          open={!!configAdapter}
          onClose={() => setConfigAdapter(null)}
          adapter={configAdapter}
          onUpdated={() => { loadAdapters(); setConfigAdapter(null); }}
          onDeleted={() => { loadAdapters(); setConfigAdapter(null); }}
        />
      )}
    </div>
  );
};

export default IntegrationHubPage;
