
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { 
  Globe, 
  Brain, 
  MessageCircle, 
  Zap, 
  TrendingUp,
  History,
  BarChart3,
  Languages,
  Heart,
  Target
} from 'lucide-react';

interface ProcessingResult {
  original_text: string;
  detected_language: string;
  detected_language_confidence: number;
  emotional_analysis: {
    primary_emotion: string;
    emotion_confidence: number;
    emotional_intensity: number;
    cultural_context: string;
  };
  translated_text?: string;
  ai_response: string;
  processing_time_ms: number;
  pytorch_model_version: string;
}

interface ProcessingHistory {
  id: string;
  user_id: string;
  input_text: string;
  source_language: string;
  target_language: string;
  processing_results: ProcessingResult;
  processing_duration: number;
  emotional_score: number;
  created_at: string;
  updated_at: string;
}

const MultilingualTextProcessor = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [inputText, setInputText] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('en');
  const [isProcessing, setIsProcessing] = useState(false);
  const [results, setResults] = useState<ProcessingResult | null>(null);
  const [processingHistory, setProcessingHistory] = useState<ProcessingHistory[]>([]);
  const [showAnalytics, setShowAnalytics] = useState(false);

  useEffect(() => {
    if (user?.id) {
      loadProcessingHistory();
    }
  }, [user?.id]);

  const loadProcessingHistory = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from('multilingual_processing_history')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      const typedHistory = (data || []).map(item => ({
        ...item,
        processing_results: item.processing_results as unknown as ProcessingResult
      }));

      setProcessingHistory(typedHistory);
    } catch (error) {
      console.error('Error loading processing history:', error);
    }
  };

  const processText = async () => {
    if (!inputText.trim() || !user?.id) return;

    setIsProcessing(true);
    try {
      const { data, error } = await supabase.functions.invoke('multilingual-text-processor', {
        body: {
          text: inputText,
          target_language: targetLanguage,
          user_id: user.id,
          enable_pytorch_analysis: true,
          preserve_emotional_nuance: true,
          cultural_adaptation: true
        }
      });

      if (error) throw error;

      if (data?.success) {
        setResults(data.result);
        toast({
          title: "PyTorch Processing Complete",
          description: `Text processed in ${data.result.processing_time_ms}ms with cultural context preserved`,
        });
        loadProcessingHistory();
      }
    } catch (error) {
      console.error('Error processing text:', error);
      toast({
        title: "Processing Error",
        description: "Failed to process text with PyTorch ML",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            PyTorch Multilingual Text Processor
            <Badge variant="secondary" className="bg-purple-100 text-purple-800">
              <Zap className="h-3 w-3 mr-1" />
              ML Enhanced
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Input Text</label>
            <Textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Enter text in any language for PyTorch-enhanced analysis..."
              rows={4}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Target Language</label>
            <Select value={targetLanguage} onValueChange={setTargetLanguage}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="es">Spanish</SelectItem>
                <SelectItem value="fr">French</SelectItem>
                <SelectItem value="hi">Hindi</SelectItem>
                <SelectItem value="ar">Arabic</SelectItem>
                <SelectItem value="zh">Chinese</SelectItem>
                <SelectItem value="ja">Japanese</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button 
            onClick={processText} 
            disabled={!inputText.trim() || isProcessing}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600"
          >
            {isProcessing ? (
              <>
                <Zap className="mr-2 h-4 w-4 animate-pulse" />
                Processing with PyTorch...
              </>
            ) : (
              <>
                <Brain className="mr-2 h-4 w-4" />
                Process with PyTorch ML
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {results && (
        <Card className="border-purple-200 bg-gradient-to-br from-purple-50 to-blue-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5 text-purple-600" />
              PyTorch Analysis Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h4 className="font-medium mb-2">Language Detection</h4>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{results.detected_language}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {(results.detected_language_confidence * 100).toFixed(1)}% confidence
                  </span>
                </div>
              </div>
              
              <div>
                <h4 className="font-medium mb-2">Emotional Analysis</h4>
                <div className="flex items-center gap-2">
                  <Heart className="h-4 w-4 text-red-500" />
                  <Badge variant="secondary">{results.emotional_analysis.primary_emotion}</Badge>
                  <Progress value={results.emotional_analysis.emotional_intensity * 100} className="w-20" />
                </div>
              </div>
            </div>

            {results.translated_text && (
              <div>
                <h4 className="font-medium mb-2">Translation</h4>
                <p className="p-3 bg-white rounded border">{results.translated_text}</p>
              </div>
            )}

            <div>
              <h4 className="font-medium mb-2">AI Response</h4>
              <p className="p-3 bg-white rounded border">{results.ai_response}</p>
            </div>

            <div>
              <h4 className="font-medium mb-2">Cultural Context</h4>
              <p className="text-sm text-muted-foreground">{results.emotional_analysis.cultural_context}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {processingHistory.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <History className="h-5 w-5" />
              Processing History
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {processingHistory.slice(0, 5).map((item) => (
                <div key={item.id} className="flex justify-between items-center p-3 bg-gray-50 rounded">
                  <div>
                    <p className="text-sm font-medium">{item.input_text.substring(0, 50)}...</p>
                    <p className="text-xs text-muted-foreground">
                      {item.source_language} → {item.target_language}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge variant="outline">
                      {item.processing_duration}ms
                    </Badge>
                    <p className="text-xs text-muted-foreground">
                      {new Date(item.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default MultilingualTextProcessor;
