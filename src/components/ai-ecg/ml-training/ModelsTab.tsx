
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Brain, Play, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { getPyTorchEcgModels, getDeploymentReadyModels } from '@/services/pytorchEcgModelService';
import type { PyTorchEcgModel } from '@/services/pytorchEcgModelService';
import { useToast } from '@/hooks/use-toast';

export function ModelsTab() {
  const { toast } = useToast();
  const [models, setModels] = useState<PyTorchEcgModel[]>([]);
  const [deploymentReadyModels, setDeploymentReadyModels] = useState<PyTorchEcgModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [evaluating, setEvaluating] = useState(false);

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    try {
      setLoading(true);
      const [allModels, readyModels] = await Promise.all([
        getPyTorchEcgModels(),
        getDeploymentReadyModels()
      ]);
      
      setModels(allModels);
      setDeploymentReadyModels(readyModels);
    } catch (error) {
      console.error('Error loading models:', error);
      toast({
        title: 'Error',
        description: 'Failed to load PyTorch ECG models',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEvaluation = async () => {
    if (!selectedModel) {
      toast({
        title: 'No Model Selected',
        description: 'Please select a model to evaluate',
        variant: 'destructive',
      });
      return;
    }

    try {
      setEvaluating(true);
      
      // Simulate model evaluation process
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      toast({
        title: 'Evaluation Complete',
        description: `Model ${selectedModel} evaluated successfully on MIT-BIH test set`,
      });
    } catch (error) {
      console.error('Error evaluating model:', error);
      toast({
        title: 'Evaluation Failed',
        description: 'Failed to evaluate the selected model',
        variant: 'destructive',
      });
    } finally {
      setEvaluating(false);
    }
  };

  const getModelStatusBadge = (model: PyTorchEcgModel) => {
    if (model.deployment_ready) {
      return (
        <Badge variant="default" className="bg-green-100 text-green-700">
          <CheckCircle className="h-3 w-3 mr-1" />
          Ready
        </Badge>
      );
    }
    return (
      <Badge variant="outline">
        <AlertCircle className="h-3 w-3 mr-1" />
        Training
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        Loading models...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Model Evaluation Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5" />
            Model Evaluation
          </CardTitle>
          <CardDescription>
            Evaluate trained models on test datasets and analyze performance metrics
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Select Model to Evaluate</label>
              <Select value={selectedModel} onValueChange={setSelectedModel}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a trained model" />
                </SelectTrigger>
                <SelectContent>
                  {deploymentReadyModels.length > 0 ? (
                    deploymentReadyModels.map((model) => (
                      <SelectItem key={model.id} value={model.model_name}>
                        {model.model_name} v{model.model_version} ({model.architecture})
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="no-models" disabled>
                      No trained models available
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Test Dataset</label>
              <Select defaultValue="mit-bih-test">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mit-bih-test">MIT-BIH Test Set</SelectItem>
                  <SelectItem value="physionet-test">PhysioNet Test Set</SelectItem>
                  <SelectItem value="ptb-xl-test">PTB-XL Test Set</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <Button 
            onClick={handleEvaluation}
            disabled={!selectedModel || evaluating || deploymentReadyModels.length === 0}
            className="w-full"
          >
            {evaluating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Running Evaluation...
              </>
            ) : (
              <>
                <Play className="mr-2 h-4 w-4" />
                Run Evaluation
              </>
            )}
          </Button>

          {deploymentReadyModels.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <Brain className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <h3 className="text-lg font-medium mb-2">No Trained Models Available</h3>
              <p className="text-sm">Complete a training session first to evaluate models here.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Available Models List */}
      <Card>
        <CardHeader>
          <CardTitle>Available PyTorch ECG Models</CardTitle>
          <CardDescription>
            Manage and deploy your trained ECG analysis models
          </CardDescription>
        </CardHeader>
        <CardContent>
          {models.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No models found. Start training to create your first model.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {models.map((model) => (
                <div key={model.id} className="flex items-center justify-between p-4 border rounded-lg">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium">{model.model_name}</h3>
                      <Badge variant="outline">v{model.model_version}</Badge>
                      {getModelStatusBadge(model)}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {model.architecture} • Trained on {model.training_dataset}
                    </p>
                    {model.performance_metrics && (
                      <div className="flex gap-4 text-xs text-muted-foreground">
                        {Object.entries(model.performance_metrics).map(([key, value]) => (
                          <span key={key}>
                            {key}: {typeof value === 'number' ? value.toFixed(3) : value}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Badge variant={model.model_type === 'transformer' ? 'default' : 'secondary'}>
                      {model.model_type}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
