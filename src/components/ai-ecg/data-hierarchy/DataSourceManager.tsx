import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Database, Plus, CheckCircle, AlertCircle } from 'lucide-react';
import { ECGDataHierarchyService, ECGDataSource } from '@/services/ecgDataHierarchyService';
import { useToast } from '@/hooks/use-toast';

export const DataSourceManager: React.FC = () => {
  const [sources, setSources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState<Partial<ECGDataSource>>({
    tier: 'tier_1_real_clinical',
    provenance: 'real',
    source_name: '',
    target_usage_percentage: 45,
    validation_role: 'validation',
    total_samples: 0
  });

  useEffect(() => {
    loadSources();
  }, []);

  const loadSources = async () => {
    try {
      const data = await ECGDataHierarchyService.getDataSources();
      setSources(data || []);
    } catch (error) {
      toast({
        title: "Error Loading Data Sources",
        description: error instanceof Error ? error.message : "Failed to load data sources",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ECGDataHierarchyService.createDataSource(formData as ECGDataSource);
      toast({
        title: "Data Source Created",
        description: "Successfully added new ECG data source"
      });
      setShowForm(false);
      setFormData({
        tier: 'tier_1_real_clinical',
        provenance: 'real',
        source_name: '',
        target_usage_percentage: 45,
        validation_role: 'validation',
        total_samples: 0
      });
      loadSources();
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create data source",
        variant: "destructive"
      });
    }
  };

  const getTierBadge = (tier: string) => {
    const config = {
      tier_1_real_clinical: { label: 'Tier 1: Real Clinical', color: 'bg-green-500' },
      tier_2_synthetic_primary: { label: 'Tier 2: Synthetic', color: 'bg-blue-500' },
      tier_3_real_unpaired: { label: 'Tier 3: Real Unpaired', color: 'bg-purple-500' },
      tier_4_synthetic_edge_cases: { label: 'Tier 4: Edge Cases', color: 'bg-orange-500' }
    };
    const { label, color } = config[tier as keyof typeof config];
    return <Badge className={color}>{label}</Badge>;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            ECG Data Source Hierarchy
          </span>
          <Button onClick={() => setShowForm(!showForm)} size="sm">
            <Plus className="h-4 w-4 mr-2" />
            Add Source
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-4 mb-6 p-4 border rounded-lg">
            <div>
              <Label>Source Name</Label>
              <Input
                value={formData.source_name}
                onChange={(e) => setFormData({ ...formData, source_name: e.target.value })}
                required
              />
            </div>

            <div>
              <Label>Tier</Label>
              <Select
                value={formData.tier}
                onValueChange={(value) => setFormData({ ...formData, tier: value as any })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tier_1_real_clinical">Tier 1: Real Clinical (40-50%)</SelectItem>
                  <SelectItem value="tier_2_synthetic_primary">Tier 2: Synthetic Primary (30-40%)</SelectItem>
                  <SelectItem value="tier_3_real_unpaired">Tier 3: Real Unpaired (10-20%)</SelectItem>
                  <SelectItem value="tier_4_synthetic_edge_cases">Tier 4: Edge Cases (&lt;10%)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Provenance</Label>
              <Select
                value={formData.provenance}
                onValueChange={(value) => setFormData({ ...formData, provenance: value as any })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="real">Real</SelectItem>
                  <SelectItem value="synthetic">Synthetic</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Target Usage %</Label>
              <Input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={formData.target_usage_percentage}
                onChange={(e) => setFormData({ ...formData, target_usage_percentage: parseFloat(e.target.value) })}
              />
            </div>

            <div>
              <Label>Validation Role</Label>
              <Select
                value={formData.validation_role}
                onValueChange={(value) => setFormData({ ...formData, validation_role: value as any })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="validation">Validation</SelectItem>
                  <SelectItem value="test">Test</SelectItem>
                  <SelectItem value="training">Training</SelectItem>
                  <SelectItem value="fine_tune">Fine Tune</SelectItem>
                  <SelectItem value="pre_training">Pre-Training</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>Total Samples</Label>
              <Input
                type="number"
                min="0"
                value={formData.total_samples}
                onChange={(e) => setFormData({ ...formData, total_samples: parseInt(e.target.value) })}
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit">Create Source</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {sources.map((source) => (
            <div key={source.id} className="p-4 border rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">{source.source_name}</h4>
                {getTierBadge(source.tier)}
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                <div>Provenance: {source.provenance}</div>
                <div>Usage: {source.target_usage_percentage}%</div>
                <div>Role: {source.validation_role}</div>
                <div>Samples: {source.total_samples.toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>

        {!loading && sources.length === 0 && !showForm && (
          <div className="text-center py-8 text-muted-foreground">
            <Database className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No data sources configured</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
