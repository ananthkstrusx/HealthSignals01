import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Zap, Save, RotateCcw } from 'lucide-react';
import { useNeuropsychLLMConfig } from '@/hooks/ai-neuropsych/useNeuropsychLLMConfig';

const DEFAULT_CONFIG = {
  temperature: [0.3],
  maxTokens: 4096,
  topP: [0.95],
  systemPrompt: `You are a longitudinal wellness companion.
Input: Sleep logs, HRV trends, journaling, emotional scores
Goal: Detect cognitive decline, emotional stagnation, or risk trends.
Instruction: Apply chain-of-thought reasoning to subtle behavioral shifts.
Output: Nudging recommendations + escalation flags for caregivers`,
  reasoningDepth: [3],
  cognitiveThreshold: [0.75]
};

const Phi4Config: React.FC = () => {
  const { config: savedConfig, saveConfig, loading } = useNeuropsychLLMConfig('phi4');
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  useEffect(() => {
    if (savedConfig) {
      setConfig({
        temperature: [savedConfig.temperature],
        maxTokens: savedConfig.max_tokens,
        topP: [savedConfig.top_p],
        systemPrompt: savedConfig.system_prompt,
        reasoningDepth: [savedConfig.config_metadata?.reasoningDepth || 3],
        cognitiveThreshold: [savedConfig.config_metadata?.cognitiveThreshold || 0.75]
      });
    }
  }, [savedConfig]);

  const handleSave = async () => {
    await saveConfig({
      model_type: 'phi4',
      temperature: config.temperature[0],
      max_tokens: config.maxTokens,
      top_p: config.topP[0],
      system_prompt: config.systemPrompt,
      config_metadata: {
        reasoningDepth: config.reasoningDepth[0],
        cognitiveThreshold: config.cognitiveThreshold[0]
      }
    });
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-purple-700">
          <Zap className="h-5 w-5" />
          🔍 Cognitive Drift & Reasoning — Phi-4
        </CardTitle>
        <CardDescription>
          Advanced reasoning for cognitive decline detection and behavioral trend analysis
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
                max={1}
                min={0}
                step={0.05}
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
              <Label>Reasoning Depth: {config.reasoningDepth[0]}</Label>
              <Slider
                value={config.reasoningDepth}
                onValueChange={(value) => setConfig(prev => ({ ...prev, reasoningDepth: value }))}
                max={5}
                min={1}
                step={1}
                className="w-full"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Cognitive Threshold: {config.cognitiveThreshold[0]}</Label>
              <Slider
                value={config.cognitiveThreshold}
                onValueChange={(value) => setConfig(prev => ({ ...prev, cognitiveThreshold: value }))}
                max={1}
                min={0}
                step={0.05}
                className="w-full"
              />
            </div>
          </div>
          
          <div className="space-y-4">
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
        
        <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
          <h4 className="font-semibold text-purple-900 mb-2">Reasoning Capabilities</h4>
          <ul className="text-sm text-purple-800 space-y-1">
            <li>• Chain-of-thought reasoning for behavioral analysis</li>
            <li>• Longitudinal pattern recognition</li>
            <li>• Cognitive decline detection algorithms</li>
            <li>• Risk trend identification</li>
            <li>• Escalation flag generation</li>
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

export default Phi4Config;
