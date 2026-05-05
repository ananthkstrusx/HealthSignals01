
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { Brain, FileCode, Zap, Users } from 'lucide-react';
import { SyntheticDermatologyDataService } from '@/services/syntheticDermatologyDataService';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';

export function SyntheticDermatologyGenerator() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [customPrompt, setCustomPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // SECURITY FIX: Use server-validated access control
  const { hasFullAccess: isSuperUser } = useProprietaryAccess();

  const predefinedPrompts = SyntheticDermatologyDataService.getPredefinedPrompts();

  const handleGenerateFromPrompt = async (prompt: string, title: string) => {
    setIsGenerating(true);
    try {
      const result = await SyntheticDermatologyDataService.generateFromPrompt(prompt, 100);
      toast({
        title: 'Synthetic Dermatology Data Generated',
        description: `Generated dermatology data using: ${title}`,
      });
    } catch (error) {
      console.error('Error generating from prompt:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'Failed to generate synthetic dermatology data from prompt',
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
      const result = await SyntheticDermatologyDataService.generateFromPrompt(customPrompt, 50);
      toast({
        title: 'Custom Dermatology Data Generated',
        description: 'Generated dermatology data from your custom prompt',
      });
    } catch (error) {
      console.error('Error generating custom dermatology data:', error);
      toast({
        variant: 'destructive',
        title: 'Generation Failed',
        description: 'Failed to generate synthetic dermatology data from custom prompt',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  if (!isSuperUser) {
    return (
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Access Restricted
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="bg-yellow-50 p-4 rounded-lg">
              <p className="text-sm text-yellow-800">
                <strong>Super User Access Required:</strong> This synthetic dermatology data generation feature is only available to Super Users for ML training purposes.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileCode className="h-5 w-5" />
            Predefined Generation Prompts
            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
              Super User Only
            </Badge>
          </CardTitle>
          <CardDescription>
            Use predefined prompts to generate specific types of synthetic dermatology data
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
            Enter your own prompt to generate specific synthetic dermatology data
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="custom-prompt">Custom Prompt</Label>
            <Textarea
              id="custom-prompt"
              placeholder="Enter your custom dermatology generation prompt here..."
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
