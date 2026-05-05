
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Activity, Play, Pause, RotateCcw, Brain, MessageCircle, Eye, Zap } from 'lucide-react';

const OrchestrationEngine: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [progress, setProgress] = useState(0);

  const modelStatus = {
    medalpaca: { status: 'ready', confidence: 95, responseTime: 1200 },
    phi4: { status: 'processing', confidence: 88, responseTime: 950 },
    gemma: { status: 'ready', confidence: 92, responseTime: 800 },
    medflamingo: { status: 'ready', confidence: 87, responseTime: 1500 }
  };

  const handleStart = () => {
    setIsRunning(true);
    // Simulate orchestration progress
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          setIsRunning(false);
          clearInterval(interval);
          return 100;
        }
        return prev + 10;
      });
    }, 500);
  };

  const handleReset = () => {
    setIsRunning(false);
    setProgress(0);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Synchrony Layer Orchestration
          </CardTitle>
          <CardDescription>
            Real-time coordination of all four LLM models for comprehensive neuropsychiatric assessment
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-4 items-center">
            <Button 
              onClick={handleStart} 
              disabled={isRunning}
              className="flex items-center gap-2"
            >
              <Play className="h-4 w-4" />
              Start Orchestration
            </Button>
            <Button 
              variant="outline" 
              onClick={handleReset}
              className="flex items-center gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            <Badge variant={isRunning ? "default" : "secondary"}>
              {isRunning ? "Processing" : "Ready"}
            </Badge>
          </div>
          
          {isRunning && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Orchestration Progress</span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Brain className="h-4 w-4 text-blue-600" />
              MedAlpaca Core
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Badge variant={modelStatus.medalpaca.status === 'ready' ? "default" : "secondary"}>
                {modelStatus.medalpaca.status}
              </Badge>
              <div className="text-xs space-y-1">
                <div>Confidence: {modelStatus.medalpaca.confidence}%</div>
                <div>Response: {modelStatus.medalpaca.responseTime}ms</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Zap className="h-4 w-4 text-purple-600" />
              Phi-4 Reasoning
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Badge variant={modelStatus.phi4.status === 'ready' ? "default" : "outline"}>
                {modelStatus.phi4.status}
              </Badge>
              <div className="text-xs space-y-1">
                <div>Confidence: {modelStatus.phi4.confidence}%</div>
                <div>Response: {modelStatus.phi4.responseTime}ms</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <MessageCircle className="h-4 w-4 text-green-600" />
              Gemma Flash
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Badge variant={modelStatus.gemma.status === 'ready' ? "default" : "secondary"}>
                {modelStatus.gemma.status}
              </Badge>
              <div className="text-xs space-y-1">
                <div>Confidence: {modelStatus.gemma.confidence}%</div>
                <div>Response: {modelStatus.gemma.responseTime}ms</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm">
              <Eye className="h-4 w-4 text-orange-600" />
              Med-Flamingo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Badge variant={modelStatus.medflamingo.status === 'ready' ? "default" : "secondary"}>
                {modelStatus.medflamingo.status}
              </Badge>
              <div className="text-xs space-y-1">
                <div>Confidence: {modelStatus.medflamingo.confidence}%</div>
                <div>Response: {modelStatus.medflamingo.responseTime}ms</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Orchestration Flow</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h4 className="font-semibold text-blue-900 text-sm mb-2">🌱 Clinical Empathy Core — MedAlpaca</h4>
              <p className="text-xs text-blue-800">
                Compassionate clinical assistant for patient triage using clinical QA and synthesis with supportive, culturally respectful tone.
              </p>
            </div>
            
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <h4 className="font-semibold text-purple-900 text-sm mb-2">🔍 Cognitive Drift & Reasoning — Phi-4</h4>
              <p className="text-xs text-purple-800">
                Longitudinal wellness companion detecting cognitive decline and emotional trends with chain-of-thought reasoning.
              </p>
            </div>
            
            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <h4 className="font-semibold text-green-900 text-sm mb-2">💬 Multilingual Mood Nudging — Gemma Flash</h4>
              <p className="text-xs text-green-800">
                Culturally adaptive emotional guide offering affirmations and nudges based on affect state and cultural context.
              </p>
            </div>
            
            <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
              <h4 className="font-semibold text-orange-900 text-sm mb-2">🎥 Visual-Affective Biomarkers — Med-Flamingo</h4>
              <p className="text-xs text-orange-800">
                Mood-aware visual assistant interpreting emotional state through facial effects, SpectraSense cues, and posture analysis.
              </p>
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <h4 className="font-semibold text-gray-900 text-sm mb-2">🔄 Synchrony Layer (LangChain Agents + PEFT)</h4>
              <p className="text-xs text-gray-800">
                Orchestration conductor harmonizing insights, triggering nudges, and providing unified behavioral reports with escalation capabilities.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default OrchestrationEngine;
