import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Zap, Cpu, CheckCircle2, XCircle } from 'lucide-react';
import { ECGDataHierarchyService, SyntheticECGConfig } from '@/services/ecgDataHierarchyService';
import { useToast } from '@/hooks/use-toast';

export const SyntheticGeneratorConfig: React.FC = () => {
  const [configs, setConfigs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState<Partial<SyntheticECGConfig>>({
    generator_name: 'ForecuraSynth_v3',
    generator_version: '3.0.0',
    physics_informed: true,
    sampling_rate: 500,
    duration_seconds: 10,
    lead_count: 12,
    heart_rate_range: [40, 180],
    rhythm_types: ['normal_sinus', 'afib', 'aflutter', 'svt', 'vt', 'bradycardia', 'tachycardia'],
    kl_divergence_threshold: 0.050,
    qa_passed: false
  });

  useEffect(() => {
    loadConfigs();
  }, []);

  const loadConfigs = async () => {
    try {
      const data = await ECGDataHierarchyService.getSyntheticConfigs();
      setConfigs(data || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load synthetic configs",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ECGDataHierarchyService.createSyntheticConfig(formData as SyntheticECGConfig);
      toast({
        title: "Generator Config Created",
        description: "Successfully configured synthetic ECG generator"
      });
      setShowForm(false);
      loadConfigs();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create generator config",
        variant: "destructive"
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Cpu className="h-5 w-5" />
            Synthetic ECG Generator
          </span>
          <Button onClick={() => setShowForm(!showForm)} size="sm">
            <Zap className="h-4 w-4 mr-2" />
            New Config
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-4 mb-6 p-4 border rounded-lg">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Generator Version</Label>
                <Input
                  value={formData.generator_version}
                  onChange={(e) => setFormData({ ...formData, generator_version: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label>Sampling Rate (Hz)</Label>
                <Input
                  type="number"
                  value={formData.sampling_rate}
                  onChange={(e) => setFormData({ ...formData, sampling_rate: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <Label>Duration (seconds)</Label>
                <Input
                  type="number"
                  value={formData.duration_seconds}
                  onChange={(e) => setFormData({ ...formData, duration_seconds: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <Label>Lead Count</Label>
                <Input
                  type="number"
                  value={formData.lead_count}
                  onChange={(e) => setFormData({ ...formData, lead_count: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <Label>KL Divergence Threshold</Label>
                <Input
                  type="number"
                  step="0.001"
                  value={formData.kl_divergence_threshold}
                  onChange={(e) => setFormData({ ...formData, kl_divergence_threshold: parseFloat(e.target.value) })}
                />
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="physics"
                checked={formData.physics_informed}
                onCheckedChange={(checked) => setFormData({ ...formData, physics_informed: checked as boolean })}
              />
              <Label htmlFor="physics">Physics-Informed Model</Label>
            </div>

            <div className="flex gap-2">
              <Button type="submit">Create Configuration</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {configs.map((config) => (
            <div key={config.id} className="p-4 border rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">{config.generator_name} v{config.generator_version}</h4>
                {config.qa_passed ? (
                  <Badge className="bg-green-500">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    QA Passed
                  </Badge>
                ) : (
                  <Badge variant="outline">
                    <XCircle className="h-3 w-3 mr-1" />
                    QA Pending
                  </Badge>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm text-muted-foreground">
                <div>{config.sampling_rate} Hz</div>
                <div>{config.duration_seconds}s</div>
                <div>{config.lead_count} leads</div>
                <div>KL &lt; {config.kl_divergence_threshold}</div>
                <div>{config.physics_informed ? 'Physics-Informed' : 'Data-Driven'}</div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
