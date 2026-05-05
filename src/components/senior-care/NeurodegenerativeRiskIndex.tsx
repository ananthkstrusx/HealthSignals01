import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Brain, Info, AlertTriangle, Shield } from 'lucide-react';
import { useNeuropsychAssessments } from '@/hooks/ai-neuropsych/useNeuropsychAssessments';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/auth/AuthProvider';
import { AIIndicatorBadge, AIDisclaimerBanner } from '@/components/ai';

interface RiskScore {
  score: number;
  riskLevel: 'Low Risk' | 'Medium Risk' | 'High Risk';
  indicators: string;
}

interface NeurodegenerativeRisks {
  overallScore: number;
  overallRisk: 'Low Risk' | 'Medium Risk' | 'High Risk';
  alzheimersRisk: RiskScore;
  parkinsonsRisk: RiskScore;
  dementiaRisk: RiskScore;
}

export function NeurodegenerativeRiskIndex() {
  const { getLatestAssessment } = useNeuropsychAssessments();
  const { user } = useAuth();
  const [risks, setRisks] = useState<NeurodegenerativeRisks>({
    overallScore: 0,
    overallRisk: 'Low Risk',
    alzheimersRisk: { score: 0, riskLevel: 'Low Risk', indicators: 'Calculating...' },
    parkinsonsRisk: { score: 0, riskLevel: 'Low Risk', indicators: 'Calculating...' },
    dementiaRisk: { score: 0, riskLevel: 'Low Risk', indicators: 'Calculating...' }
  });

  useEffect(() => {
    calculateRisks();
  }, [user?.id]);

  const calculateRisks = async () => {
    // Get latest assessments from AI Neuropsychiatry
    const latestFacial = getLatestAssessment('facial');
    const latestSpeech = getLatestAssessment('speech');
    const latestEEG = getLatestAssessment('eeg');

    // Get latest VitalFusion data
    let vitalfusionData: any = null;
    try {
      const { data } = await supabase
        .from('ai_biomarker_readings')
        .select('*')
        .eq('user_id', user?.id)
        .order('scan_date', { ascending: false })
        .limit(1)
        .single();
      
      vitalfusionData = data;
    } catch (error) {
      console.error('Error fetching VitalFusion data:', error);
    }

    // Calculate Alzheimer's Risk
    const alzheimerScore = calculateAlzheimerRisk(latestFacial, latestSpeech, vitalfusionData);
    
    // Calculate Parkinson's Risk
    const parkinsonScore = calculateParkinsonRisk(latestFacial, latestEEG, vitalfusionData);
    
    // Calculate Dementia Risk
    const dementiaScore = calculateDementiaRisk(latestSpeech, latestEEG, vitalfusionData);

    // Calculate overall score
    const overallScore = (alzheimerScore.score + parkinsonScore.score + dementiaScore.score) / 3;

    setRisks({
      overallScore: parseFloat(overallScore.toFixed(2)),
      overallRisk: getRiskLevel(overallScore),
      alzheimersRisk: alzheimerScore,
      parkinsonsRisk: parkinsonScore,
      dementiaRisk: dementiaScore
    });
  };

  const calculateAlzheimerRisk = (facial: any, speech: any, vitalfusion: any): RiskScore => {
    let score = 0;
    let factors: string[] = [];

    // Facial analysis - attention decline, gaze fixation, facial asymmetry
    if (facial?.facial_data) {
      const facialData = facial.facial_data;
      
      // Attention decline (from mood/focus patterns)
      const attentionScore = 100 - (facial.mood_score || 50);
      score += attentionScore * 0.3;
      if (attentionScore > 40) factors.push('attention decline');
      
      // Gaze fixation (from facial tracking data)
      const gazeIssues = facialData.gazeStability ? 100 - facialData.gazeStability : 30;
      score += gazeIssues * 0.3;
      if (gazeIssues > 30) factors.push('gaze fixation issues');
      
      // Facial asymmetry
      const asymmetry = facialData.facialAsymmetry || 20;
      score += asymmetry * 0.4;
      if (asymmetry > 25) factors.push('facial asymmetry');
    } else {
      // Default baseline if no data
      score = 15;
      factors.push('baseline assessment');
    }

    // Speech analysis - memory proxy
    if (speech?.speech_analysis) {
      const speechData = speech.speech_analysis;
      const coherence = speechData.linguistic?.coherence || 70;
      const memoryProxy = 100 - coherence;
      score += memoryProxy * 0.2;
      if (memoryProxy > 30) factors.push('memory indicators');
    }

    return {
      score: parseFloat(Math.min(score, 100).toFixed(2)),
      riskLevel: getRiskLevel(score),
      indicators: factors.length > 0 
        ? `Based on ${factors.join(', ')}` 
        : 'Based on baseline assessment'
    };
  };

  const calculateParkinsonRisk = (facial: any, eeg: any, vitalfusion: any): RiskScore => {
    let score = 0;
    let factors: string[] = [];

    // Facial analysis - blink rate, micro-tremor
    if (facial?.facial_data) {
      const facialData = facial.facial_data;
      
      // Abnormal blink rate
      const blinkRate = facialData.blinkRate || 15;
      const blinkAbnormality = Math.abs(blinkRate - 15) * 2; // Normal is ~15/min
      score += blinkAbnormality * 0.3;
      if (blinkAbnormality > 10) factors.push('blink rate');
      
      // Micro-tremor detection
      const tremor = facialData.microTremor || 5;
      score += tremor * 0.4;
      if (tremor > 10) factors.push('micro-tremor');
    } else {
      score = 5;
      factors.push('baseline assessment');
    }

    // EEG - rigidity indicators from motor cortex activity
    if (eeg?.eeg_analysis) {
      const eegData = eeg.eeg_analysis;
      const motorRigidity = eegData.motorRigidity || 10;
      score += motorRigidity * 0.3;
      if (motorRigidity > 15) factors.push('rigidity indicators');
    }

    // VitalFusion - tremor from HRV/motion patterns
    if (vitalfusion?.vital_signs) {
      const vitalSigns = vitalfusion.vital_signs;
      const hrvVariability = vitalSigns.hrv ? Math.abs(vitalSigns.hrv - 50) / 2 : 10;
      score += hrvVariability * 0.2;
    }

    return {
      score: parseFloat(Math.min(score, 100).toFixed(2)),
      riskLevel: getRiskLevel(score),
      indicators: factors.length > 0 
        ? `Based on ${factors.join(', ')} and rigidity indicators` 
        : 'Based on baseline assessment'
    };
  };

  const calculateDementiaRisk = (speech: any, eeg: any, vitalfusion: any): RiskScore => {
    let score = 0;
    let factors: string[] = [];
    
    // CSI Component weights
    const w1 = 0.25; // Speech Latency
    const w2 = 0.30; // Memory Proxy Load
    const w3 = 0.20; // Emotional Regulation
    const w4 = 0.25; // EEG Coherence Delta

    let speechLatency = 0;
    let memoryProxyLoad = 0;
    let emotionalRegulation = 0;
    let eegCoherenceDelta = 0;

    // 1. Speech Latency (SL) - Response delay and pause patterns
    if (speech?.speech_analysis) {
      const speechData = speech.speech_analysis;
      
      // Extract pause ratio and normalize (higher = worse)
      const pauseRatio = speechData.acoustic_features?.pause_ratio || 0.2;
      speechLatency = Math.min(pauseRatio * 100, 100);
      
      // Also consider speech rate deviation from normal (125-150 wpm)
      const speechRate = speechData.acoustic_features?.speech_rate || 137.5;
      const rateDeviation = Math.abs(speechRate - 137.5) / 12.5;
      speechLatency = (speechLatency + rateDeviation * 30) / 2;
      
      if (speechLatency > 30) factors.push('speech latency');
    }

    // 2. Memory Proxy Load (ML) - Working memory effort from semantic analysis
    if (speech?.speech_analysis) {
      const speechData = speech.speech_analysis;
      
      // Semantic coherence (inverse of memory load)
      const coherence = speechData.linguistic?.coherence || 70;
      memoryProxyLoad = 100 - coherence;
      
      // Word repetition and filler words indicate cognitive load
      const repetitionRate = speechData.linguistic?.repetition_rate || 0.1;
      const fillerRate = speechData.linguistic?.filler_rate || 0.05;
      memoryProxyLoad = (memoryProxyLoad + (repetitionRate * 100) + (fillerRate * 100)) / 3;
      
      if (memoryProxyLoad > 35) factors.push('memory proxy');
    }

    // 3. Emotional Regulation (ER) - Prosody-sentiment consistency
    if (speech?.speech_analysis && vitalfusion) {
      const speechData = speech.speech_analysis;
      
      // Vocal prosody variance (pitch/intensity variability)
      const pitchVariance = speechData.acoustic_features?.pitch_variance || 20;
      const intensityVariance = speechData.acoustic_features?.intensity_variance || 15;
      
      // Sentiment polarity shifts from speech
      const sentimentVariance = speechData.sentiment?.variance || 0.2;
      
      // Facial expression variance from VitalFusion (affective instability)
      const facialMoodVariance = vitalfusion?.cognitive_indices?.mood_stability 
        ? (100 - vitalfusion.cognitive_indices.mood_stability) 
        : 30;
      
      // ER = 1 - (prosody_var × sentiment_var) normalized
      const prosodyVar = (pitchVariance + intensityVariance) / 2;
      emotionalRegulation = (prosodyVar * sentimentVariance * 100 + facialMoodVariance) / 2;
      
      if (emotionalRegulation > 35) factors.push('emotional dysregulation');
    }

    // 4. EEG Coherence Delta (ΔCoh) - Neural synchronization during speech vs rest
    if (eeg?.eeg_analysis) {
      const eegData = eeg.eeg_analysis;
      
      // Baseline coherence at rest
      const restCoherence = eegData.rest_coherence || 0.75;
      
      // Task coherence during speech/cognitive load
      const taskCoherence = eegData.task_coherence || eegData.coherence || 0.70;
      
      // Delta coherence (abnormal if too low or too high)
      const deltaCoh = Math.abs(taskCoherence - restCoherence);
      
      // Frontal-temporal synchronization (critical for memory/language)
      const frontalTemporal = eegData.frontal_temporal_sync || taskCoherence;
      
      // Theta/Beta ratio change (rest vs speech)
      const thetaBetaRest = eegData.theta_beta_rest || 1.5;
      const thetaBetaTask = eegData.theta_beta_task || 1.8;
      const thetaBetaDelta = Math.abs(thetaBetaTask - thetaBetaRest);
      
      // Composite coherence issue score
      eegCoherenceDelta = (
        (1 - frontalTemporal) * 50 + 
        deltaCoh * 100 + 
        thetaBetaDelta * 20
      ) / 3;
      
      if (eegCoherenceDelta > 30) factors.push('cognitive synchronization');
    }

    // 5. Cognitive Synchronization Index (CSI) - Composite metric
    const csi = (
      w1 * speechLatency + 
      w2 * memoryProxyLoad + 
      w3 * emotionalRegulation + 
      w4 * eegCoherenceDelta
    );
    
    // Final Dementia Risk Score = 100 - CSI (inverted for risk)
    score = Math.min(csi, 100);
    
    // Add CSI interpretation to factors
    if (csi < 20) {
      factors.push('excellent cognitive sync');
    } else if (csi >= 20 && csi < 40) {
      factors.push('mild cognitive load');
    } else if (csi >= 40 && csi < 60) {
      factors.push('moderate sync deficit');
    } else {
      factors.push('significant sync impairment');
    }

    return {
      score: parseFloat(Math.min(score, 100).toFixed(2)),
      riskLevel: getRiskLevel(score),
      indicators: factors.length > 0 
        ? `CSI-based: ${factors.join(', ')}` 
        : 'Based on baseline CSI assessment'
    };
  };

  const getRiskLevel = (score: number): 'Low Risk' | 'Medium Risk' | 'High Risk' => {
    if (score < 30) return 'Low Risk';
    if (score < 60) return 'Medium Risk';
    return 'High Risk';
  };

  const getRiskColor = (level: string) => {
    switch (level) {
      case 'Low Risk': return 'bg-green-600 text-white';
      case 'Medium Risk': return 'bg-yellow-600 text-white';
      case 'High Risk': return 'bg-red-600 text-white';
      default: return 'bg-gray-600 text-white';
    }
  };

  const getRiskBorderColor = (level: string) => {
    switch (level) {
      case 'Low Risk': return 'border-green-200';
      case 'Medium Risk': return 'border-yellow-200';
      case 'High Risk': return 'border-red-200';
      default: return 'border-gray-200';
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Overall Risk Score */}
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Brain className="h-6 w-6 text-purple-600" />
              <CardTitle className="text-xl sm:text-2xl text-purple-900 flex items-center gap-2">
                Neurodegenerative Risk Index
                <AIIndicatorBadge />
              </CardTitle>
            </div>
            <Badge className={getRiskColor(risks.overallRisk)}>
              {risks.overallRisk}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-baseline justify-between">
            <div>
              <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                <Shield className="h-3 w-3 text-primary/70" />
                Estimated Overall Risk (AI Indicator)
              </div>
              <span className="text-sm font-medium text-muted-foreground">Overall Risk Score</span>
            </div>
            <span className="text-3xl sm:text-4xl font-bold">{risks.overallScore}/100</span>
          </div>
          <Progress value={risks.overallScore} className="h-3" />
          <p className="text-sm text-muted-foreground">
            Combined assessment of Alzheimer's, Parkinson's, and Dementia risk factors derived from facial video analysis and cognitive patterns.
          </p>
          <AIDisclaimerBanner compact />
        </CardContent>
      </Card>

      {/* Individual Risk Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        {/* Alzheimer's Risk */}
        <Card className={`${getRiskBorderColor(risks.alzheimersRisk.riskLevel)} border-2`}>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-purple-600" />
              <CardTitle className="text-base sm:text-lg">Alzheimer's Risk</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-purple-600">
                {risks.alzheimersRisk.score}
              </span>
              <span className="text-sm text-muted-foreground">/100</span>
            </div>
            <Progress value={risks.alzheimersRisk.score} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {risks.alzheimersRisk.indicators}
            </p>
            <Badge 
              variant="outline" 
              className={`${getRiskColor(risks.alzheimersRisk.riskLevel)} border-0`}
            >
              {risks.alzheimersRisk.riskLevel}
            </Badge>
          </CardContent>
        </Card>

        {/* Parkinson's Risk */}
        <Card className={`${getRiskBorderColor(risks.parkinsonsRisk.riskLevel)} border-2`}>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-orange-600" />
              <CardTitle className="text-base sm:text-lg">Parkinson's Risk</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-orange-600">
                {risks.parkinsonsRisk.score}
              </span>
              <span className="text-sm text-muted-foreground">/100</span>
            </div>
            <Progress value={risks.parkinsonsRisk.score} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {risks.parkinsonsRisk.indicators}
            </p>
            <Badge 
              variant="outline" 
              className={`${getRiskColor(risks.parkinsonsRisk.riskLevel)} border-0`}
            >
              {risks.parkinsonsRisk.riskLevel}
            </Badge>
          </CardContent>
        </Card>

        {/* Dementia Risk */}
        <Card className={`${getRiskBorderColor(risks.dementiaRisk.riskLevel)} border-2`}>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-blue-600" />
              <CardTitle className="text-base sm:text-lg">Dementia Risk</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-bold text-blue-600">
                {risks.dementiaRisk.score}
              </span>
              <span className="text-sm text-muted-foreground">/100</span>
            </div>
            <Progress value={risks.dementiaRisk.score} className="h-2" />
            <p className="text-xs text-muted-foreground">
              {risks.dementiaRisk.indicators}
            </p>
            <Badge 
              variant="outline" 
              className={`${getRiskColor(risks.dementiaRisk.riskLevel)} border-0`}
            >
              {risks.dementiaRisk.riskLevel}
            </Badge>
          </CardContent>
        </Card>
      </div>

      {/* Clinical Research Feature Notice */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-4">
          <div className="flex gap-3">
            <Info className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-blue-900">Clinical Research Feature</p>
              <p className="text-xs text-blue-800">
                These metrics are derived from advanced multi-modal fusion of facial micro-expressions, gaze tracking, and cognitive patterns. 
                Not for clinical diagnosis - consult healthcare professionals for medical evaluation.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
