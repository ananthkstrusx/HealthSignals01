import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Brain, Save, RotateCcw } from 'lucide-react';
import { useNeuropsychLLMConfig } from '@/hooks/ai-neuropsych/useNeuropsychLLMConfig';

const DEFAULT_CONFIG = {
  temperature: [0.7],
  maxTokens: 2048,
  topP: [0.9],
  systemPrompt: `You are a compassionate clinical assistant.
Input: Patient notes + intake questions
Goal: Triage psychiatric states using clinical QA and synthesis.
Tone: Supportive, non-judgmental, culturally respectful.
Output: Clinician-ready summary + suggested care pathways`,
  contextWindow: 4096,
  fineTuningEnabled: true
};

const MedAlpacaConfig: React.FC = () => {
  const { config: savedConfig, saveConfig, loading } = useNeuropsychLLMConfig('medalpaca');
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  useEffect(() => {
    if (savedConfig) {
      setConfig({
        temperature: [savedConfig.temperature],
        maxTokens: savedConfig.max_tokens,
        topP: [savedConfig.top_p],
        systemPrompt: savedConfig.system_prompt,
        contextWindow: savedConfig.config_metadata?.contextWindow || 4096,
        fineTuningEnabled: savedConfig.config_metadata?.fineTuningEnabled || true
      });
    }
  }, [savedConfig]);

  const handleSave = async () => {
    await saveConfig({
      model_type: 'medalpaca',
      temperature: config.temperature[0],
      max_tokens: config.maxTokens,
      top_p: config.topP[0],
      system_prompt: config.systemPrompt,
      config_metadata: {
        contextWindow: config.contextWindow,
        fineTuningEnabled: config.fineTuningEnabled
      }
    });
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-blue-700">
          <Brain className="h-5 w-5" />
          🌱 Clinical Empathy Core — MedAlpaca
        </CardTitle>
        <CardDescription>
          Compassionate clinical assistant for psychiatric state triage with cultural sensitivity
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Temperature: {config.temperature[0]}</Label>
              <Slider
                value={config.temperature}
                onValueChange={(value) => setConfig(prev => ({ ...prev, temperature: value }))}
                max={2}
                min={0}
                step={0.1}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Top P: {config.topP[0]}</Label>
              <Slider
                value={config.topP}
                onValueChange={(value) => setConfig(prev => ({ ...prev, topP: value }))}
                max={1}
                min={0}
                step={0.05}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="maxTokens">Max Tokens</Label>
              <Input
                id="maxTokens"
                type="number"
                value={config.maxTokens}
                onChange={(e) => setConfig(prev => ({ ...prev, maxTokens: parseInt(e.target.value) }))}
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="contextWindow">Context Window</Label>
              <Input
                id="contextWindow"
                type="number"
                value={config.contextWindow}
                onChange={(e) => setConfig(prev => ({ ...prev, contextWindow: parseInt(e.target.value) }))}
              />
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="systemPrompt">System Prompt</Label>
              <Textarea
                id="systemPrompt"
                value={config.systemPrompt}
                onChange={(e) => setConfig(prev => ({ ...prev, systemPrompt: e.target.value }))}
                className="min-h-[200px]"
              />
            </div>
          </div>
        </div>
        
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h4 className="font-semibold text-blue-900 mb-2">Key Capabilities</h4>
          <ul className="text-sm text-blue-800 space-y-1">
            <li>• Clinical QA and psychiatric state synthesis</li>
            <li>• Cultural sensitivity and respectful communication</li>
            <li>• Care pathway recommendations</li>
            <li>• Risk assessment and triage support</li>
            <li>• Multilingual clinical documentation</li>
          </ul>
        </div>
        
        <div className="flex gap-4">
          <Button onClick={handleSave} disabled={loading} className="flex items-center gap-2">
            <Save className="h-4 w-4" />
            {loading ? 'Saving...' : 'Save Configuration'}
          </Button>
          <Button variant="outline" onClick={handleReset} className="flex items-center gap-2">
            <RotateCcw className="h-4 w-4" />
            Reset to Defaults
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default MedAlpacaConfig;
