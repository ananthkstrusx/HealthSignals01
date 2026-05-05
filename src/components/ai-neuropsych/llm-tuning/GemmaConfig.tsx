import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { MessageCircle, Save, RotateCcw } from 'lucide-react';
import { useNeuropsychLLMConfig } from '@/hooks/ai-neuropsych/useNeuropsychLLMConfig';

const DEFAULT_CONFIG = {
  temperature: [0.6],
  maxTokens: 1024,
  topP: [0.9],
  systemPrompt: `You are a culturally adaptive emotional guide.
Input: Real-time conversation or check-in response
Goal: Offer affirmations or nudges based on affect state.
Instruction: Adapt tone for preferred language, faith context, and emotional sensitivity.
Output: Affirmations + next-step prompts for caregiver or kin engagement`,
  culturalAdaptation: true,
  multilingualSupport: true,
  faithContextAware: true,
  emotionalSensitivity: [8]
};

const GemmaConfig: React.FC = () => {
  const { config: savedConfig, saveConfig, loading } = useNeuropsychLLMConfig('gemma');
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  useEffect(() => {
    if (savedConfig) {
      setConfig({
        temperature: [savedConfig.temperature],
        maxTokens: savedConfig.max_tokens,
        topP: [savedConfig.top_p],
        systemPrompt: savedConfig.system_prompt,
        culturalAdaptation: savedConfig.config_metadata?.culturalAdaptation ?? true,
        multilingualSupport: savedConfig.config_metadata?.multilingualSupport ?? true,
        faithContextAware: savedConfig.config_metadata?.faithContextAware ?? true,
        emotionalSensitivity: [savedConfig.config_metadata?.emotionalSensitivity || 8]
      });
    }
  }, [savedConfig]);

  const handleSave = async () => {
    await saveConfig({
      model_type: 'gemma',
      temperature: config.temperature[0],
      max_tokens: config.maxTokens,
      top_p: config.topP[0],
      system_prompt: config.systemPrompt,
      config_metadata: {
        culturalAdaptation: config.culturalAdaptation,
        multilingualSupport: config.multilingualSupport,
        faithContextAware: config.faithContextAware,
        emotionalSensitivity: config.emotionalSensitivity[0]
      }
    });
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-green-700">
          <MessageCircle className="h-5 w-5" />
          💬 Multilingual Mood Nudging — Gemma Flash
        </CardTitle>
        <CardDescription>
          Culturally adaptive emotional guide for multilingual affirmations and family engagement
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
              <Label>Emotional Sensitivity: {config.emotionalSensitivity[0]}</Label>
              <Slider
                value={config.emotionalSensitivity}
                onValueChange={(value) => setConfig(prev => ({ ...prev, emotionalSensitivity: value }))}
                max={10}
                min={1}
                step={1}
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
            
            <div className="space-y-3">
              <Label>Cultural Adaptation Features</Label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="culturalAdaptation"
                    checked={config.culturalAdaptation}
                    onCheckedChange={(checked) => 
                      setConfig(prev => ({ ...prev, culturalAdaptation: !!checked }))
                    }
                  />
                  <Label htmlFor="culturalAdaptation">Cultural Context Awareness</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="multilingualSupport"
                    checked={config.multilingualSupport}
                    onCheckedChange={(checked) => 
                      setConfig(prev => ({ ...prev, multilingualSupport: !!checked }))
                    }
                  />
                  <Label htmlFor="multilingualSupport">Multilingual Support</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="faithContextAware"
                    checked={config.faithContextAware}
                    onCheckedChange={(checked) => 
                      setConfig(prev => ({ ...prev, faithContextAware: !!checked }))
                    }
                  />
                  <Label htmlFor="faithContextAware">Faith Context Adaptation</Label>
                </div>
              </div>
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="systemPrompt">System Prompt</Label>
              <Textarea
                id="systemPrompt"
                value={config.systemPrompt}
                onChange={(e) => setConfig(prev => ({ ...prev, systemPrompt: e.target.value }))}
                className="min-h-[250px]"
              />
            </div>
          </div>
        </div>
        
        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
          <h4 className="font-semibold text-green-900 mb-2">Cultural Adaptation Capabilities</h4>
          <ul className="text-sm text-green-800 space-y-1">
            <li>• Multilingual affirmation generation</li>
            <li>• Faith-sensitive emotional guidance</li>
            <li>• Cultural context-aware nudging</li>
            <li>• Family engagement protocols</li>
            <li>• Emotional safety prioritization</li>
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

export default GemmaConfig;
