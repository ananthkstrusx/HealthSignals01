import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { GitBranch, Play } from 'lucide-react';
import { ECGDataHierarchyService, TrainingStrategy } from '@/services/ecgDataHierarchyService';
import { useToast } from '@/hooks/use-toast';

export const TrainingStrategyPanel: React.FC = () => {
  const [strategies, setStrategies] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const { toast } = useToast();

  const [formData, setFormData] = useState<Partial<TrainingStrategy>>({
    strategy_name: '',
    stage1_enabled: true,
    stage1_synthetic_percentage: 50,
    stage1_unlabeled_percentage: 50,
    stage2_enabled: true,
    stage2_real_weight: 0.7,
    stage2_synthetic_weight: 0.3,
    stage3_enabled: true,
    current_stage: 1
  });

  useEffect(() => {
    loadStrategies();
  }, []);

  const loadStrategies = async () => {
    try {
      const data = await ECGDataHierarchyService.getTrainingStrategies();
      setStrategies(data || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load training strategies",
        variant: "destructive"
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await ECGDataHierarchyService.createTrainingStrategy(formData as TrainingStrategy);
      toast({
        title: "Training Strategy Created",
        description: "Successfully configured training strategy"
      });
      setShowForm(false);
      loadStrategies();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create training strategy",
        variant: "destructive"
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <GitBranch className="h-5 w-5" />
            Training Strategy Configuration
          </span>
          <Button onClick={() => setShowForm(!showForm)} size="sm">
            <Play className="h-4 w-4 mr-2" />
            New Strategy
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {showForm && (
          <form onSubmit={handleSubmit} className="space-y-4 mb-6 p-4 border rounded-lg">
            <div>
              <Label>Strategy Name</Label>
              <Input
                value={formData.strategy_name}
                onChange={(e) => setFormData({ ...formData, strategy_name: e.target.value })}
                required
              />
            </div>

            <div className="space-y-4">
              <h4 className="font-medium">Stage 1: Self-Supervised Pre-training</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Synthetic %</Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.stage1_synthetic_percentage}
                    onChange={(e) => setFormData({ ...formData, stage1_synthetic_percentage: parseFloat(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Unlabeled %</Label>
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    value={formData.stage1_unlabeled_percentage}
                    onChange={(e) => setFormData({ ...formData, stage1_unlabeled_percentage: parseFloat(e.target.value) })}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-medium">Stage 2: Supervised Blended Training</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Real Weight</Label>
                  <Input
                    type="number"
                    min="0"
                    max="1"
                    step="0.01"
                    value={formData.stage2_real_weight}
                    onChange={(e) => setFormData({ ...formData, stage2_real_weight: parseFloat(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Synthetic Weight</Label>
                  <Input
                    type="number"
                    min="0"
                    max="1"
                    step="0.01"
                    value={formData.stage2_synthetic_weight}
                    onChange={(e) => setFormData({ ...formData, stage2_synthetic_weight: parseFloat(e.target.value) })}
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2">
              <Button type="submit">Create Strategy</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        <div className="space-y-3">
          {strategies.map((strategy) => (
            <div key={strategy.id} className="p-4 border rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">{strategy.strategy_name}</h4>
                <Badge>Stage {strategy.current_stage}</Badge>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Training Progress</span>
                  <span>{strategy.training_progress?.completion || 0}%</span>
                </div>
                <Progress value={strategy.training_progress?.completion || 0} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-sm text-muted-foreground">
                <div>Stage 1: {strategy.stage1_enabled ? '✓' : '✗'}</div>
                <div>Stage 2: {strategy.stage2_enabled ? '✓' : '✗'}</div>
                <div>Stage 3: {strategy.stage3_enabled ? '✓' : '✗'}</div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
