import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Checkbox } from '@/components/ui/checkbox';
import { Eye, Save, RotateCcw } from 'lucide-react';
import { useNeuropsychLLMConfig } from '@/hooks/ai-neuropsych/useNeuropsychLLMConfig';

const DEFAULT_CONFIG = {
  temperature: [0.5],
  maxTokens: 2048,
  visualConfidence: [0.85],
  systemPrompt: `You are a mood-aware visual assistant.
Input: Facial effects, SpectraSense cues, posture snapshot
Goal: Interpret emotional state and correlate with narrative and behavioral context.
Instruction: Reason multimodally and respond with suggested emotional tags.
Output: Behavioral flag + clinician prompt module`,
  enableFacialAnalysis: true,
  enablePostureDetection: true,
  enableRPPG: true,
  emotionalTagging: true
};

const MedFlamingoConfig: React.FC = () => {
  const { config: savedConfig, saveConfig, loading } = useNeuropsychLLMConfig('medflamingo');
  const [config, setConfig] = useState(DEFAULT_CONFIG);

  useEffect(() => {
    if (savedConfig) {
      setConfig({
        temperature: [savedConfig.temperature],
        maxTokens: savedConfig.max_tokens,
        visualConfidence: [savedConfig.config_metadata?.visualConfidence || 0.85],
        systemPrompt: savedConfig.system_prompt,
        enableFacialAnalysis: savedConfig.config_metadata?.enableFacialAnalysis ?? true,
        enablePostureDetection: savedConfig.config_metadata?.enablePostureDetection ?? true,
        enableRPPG: savedConfig.config_metadata?.enableRPPG ?? true,
        emotionalTagging: savedConfig.config_metadata?.emotionalTagging ?? true
      });
    }
  }, [savedConfig]);

  const handleSave = async () => {
    await saveConfig({
      model_type: 'medflamingo',
      temperature: config.temperature[0],
      max_tokens: config.maxTokens,
      top_p: 0.9,
      system_prompt: config.systemPrompt,
      config_metadata: {
        visualConfidence: config.visualConfidence[0],
        enableFacialAnalysis: config.enableFacialAnalysis,
        enablePostureDetection: config.enablePostureDetection,
        enableRPPG: config.enableRPPG,
        emotionalTagging: config.emotionalTagging
      }
    });
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-orange-700">
          <Eye className="h-5 w-5" />
          🎥 Visual-Affective Biomarkers — Med-Flamingo
        </CardTitle>
        <CardDescription>
          Multimodal visual analysis for emotional state interpretation and behavioral flagging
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
              <Label>Visual Confidence Threshold: {config.visualConfidence[0]}</Label>
              <Slider
                value={config.visualConfidence}
                onValueChange={(value) => setConfig(prev => ({ ...prev, visualConfidence: value }))}
                max={1}
                min={0.5}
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
            
            <div className="space-y-3">
              <Label>Visual Analysis Features</Label>
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="facialAnalysis"
                    checked={config.enableFacialAnalysis}
                    onCheckedChange={(checked) => 
                      setConfig(prev => ({ ...prev, enableFacialAnalysis: !!checked }))
                    }
                  />
                  <Label htmlFor="facialAnalysis">Facial Expression Analysis</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="postureDetection"
                    checked={config.enablePostureDetection}
                    onCheckedChange={(checked) => 
                      setConfig(prev => ({ ...prev, enablePostureDetection: !!checked }))
                    }
                  />
                  <Label htmlFor="postureDetection">Posture Detection</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="rppg"
                    checked={config.enableRPPG}
                    onCheckedChange={(checked) => 
                      setConfig(prev => ({ ...prev, enableRPPG: !!checked }))
                    }
                  />
                  <Label htmlFor="rppg">SpectraSense Signal Analysis</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="emotionalTagging"
                    checked={config.emotionalTagging}
                    onCheckedChange={(checked) => 
                      setConfig(prev => ({ ...prev, emotionalTagging: !!checked }))
                    }
                  />
                  <Label htmlFor="emotionalTagging">Emotional State Tagging</Label>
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
        
        <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
          <h4 className="font-semibold text-orange-900 mb-2">Multimodal Analysis Capabilities</h4>
          <ul className="text-sm text-orange-800 space-y-1">
            <li>• Facial expression and micro-expression detection</li>
            <li>• Real-time physiological signal processing (SpectraSense)</li>
            <li>• Posture and body language analysis</li>
            <li>• Emotional state correlation and tagging</li>
            <li>• Behavioral flag generation for clinicians</li>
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

export default MedFlamingoConfig;
