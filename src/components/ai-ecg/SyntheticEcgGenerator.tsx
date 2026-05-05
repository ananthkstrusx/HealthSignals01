
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { Brain, FileCode, Zap } from 'lucide-react';
import { SyntheticEcgDataService } from '@/services/syntheticEcgDataService';

const predefinedPrompts = [
  {
    id: 'batch_12_lead',
    title: 'Batch 12-Lead ECG',
    prompt: 'Generate a batch of synthetic 12-lead ECG signals at 500 Hz, with realistic PQRST morphology and controlled heart rates between 60 and 100 bpm.',
    category: 'Generation'
  },
  {
    id: 'wearable_noise',
    title: 'Wearable with Noise',
    prompt: 'Simulate single-lead wearable ECG data with noise profiles mimicking baseline wander, muscle artifact, and electrode dropouts.',
    category: 'Generation'
  },
  {
    id: 'mcsharry_model',
    title: 'McSharry Model',
    prompt: 'Create synthetic ECG signals using the McSharry model, adjusting for variations in QT interval and PR interval to simulate healthy and borderline pathological cases.',
    category: 'Generation'
  },
  {
    id: 'gan_arrhythmia',
    title: 'GAN Arrhythmia',
    prompt: 'Use a GAN or TimeGAN model to generate synthetic ECG beats labeled with arrhythmias: AFib, PAC, PVC, VT, and NSR.',
    category: 'Generation'
  }
];

export function SyntheticEcgGenerator() {
  const { toast } = useToast();
  const [customPrompt, setCustomPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedPrompt, setSelectedPrompt] = useState('');

  const handleGenerateFromPrompt = async (prompt: string, title: string) => {
    setIsGenerating(true);
    try {
      const result = await SyntheticEcgDataService.generateFromPrompt(prompt, 50);
      toast({
        title: 'Synthetic ECG Generated',
        description: `Generated ECG data using: ${title}`,
      });
    } catch (error) {
      console.error('Error generating from prompt:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'Failed to generate synthetic ECG from prompt',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCustomGeneration = async () => {
    if (!customPrompt.trim()) {
      toast({
        variant: 'destructive',
        title: 'Empty Prompt',
        description: 'Please enter a custom prompt',
      });
      return;
    }

    setIsGenerating(true);
    try {
      const result = await SyntheticEcgDataService.generateFromPrompt(customPrompt, 25);
      toast({
        title: 'Custom ECG Generated',
        description: 'Generated ECG data from your custom prompt',
      });
    } catch (error) {
      console.error('Error generating custom ECG:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'Failed to generate synthetic ECG from custom prompt',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileCode className="h-5 w-5" />
            Predefined Generation Prompts
          </CardTitle>
          <CardDescription>
            Use predefined prompts to generate specific types of synthetic ECG data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {predefinedPrompts.map((item) => (
              <Card key={item.id} className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-semibold">{item.title}</h3>
                    <Badge variant="outline">{item.category}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">
                    {item.prompt}
                  </p>
                  <Button
                    onClick={() => handleGenerateFromPrompt(item.prompt, item.title)}
                    disabled={isGenerating}
                    size="sm"
                    className="w-full"
                  >
                    <Brain className="h-4 w-4 mr-2" />
                    Generate
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Custom Generation Prompt
          </CardTitle>
          <CardDescription>
            Enter your own prompt to generate specific synthetic ECG data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="custom-prompt">Custom Prompt</Label>
            <Textarea
              id="custom-prompt"
              placeholder="Enter your custom ECG generation prompt here..."
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              rows={4}
            />
          </div>
          <Button
            onClick={handleCustomGeneration}
            disabled={isGenerating || !customPrompt.trim()}
            className="w-full"
          >
            <Brain className="h-4 w-4 mr-2" />
            Generate from Custom Prompt
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
