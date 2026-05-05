import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { HeartPulse, ArrowLeft, AlertTriangle, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { mockECGResults, mockECGWaveformPath } from '@/services/monitoring/ecgAnalysisService';
import { cn } from '@/lib/utils';

const riskBadge: Record<string, string> = {
  low: 'bg-success/20 text-success border-success/30',
  moderate: 'bg-warning/20 text-warning border-warning/30',
  high: 'bg-destructive/20 text-destructive border-destructive/30',
};

const ECGAnalysisPage: React.FC = () => {
  const navigate = useNavigate();
  const [selected, setSelected] = useState(mockECGResults[0].patientId);
  const result = mockECGResults.find(r => r.patientId === selected) ?? mockECGResults[0];

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/monitoring')} className="touch-manipulation">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <HeartPulse className="h-7 w-7 text-united-navy dark:text-united-gold" />
        <div>
          <h1 className="text-2xl font-bold text-foreground">ECG / Cardiovolt</h1>
          <p className="text-sm text-muted-foreground">ECG waveform analysis & interpretation</p>
        </div>
        <Badge className="ml-auto bg-united-navy text-white text-[10px]">Cardiovolt.ai</Badge>
      </div>

      {/* Patient selector */}
      <Select value={selected} onValueChange={setSelected}>
        <SelectTrigger className="w-full sm:w-64">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {mockECGResults.map(r => (
            <SelectItem key={r.patientId} value={r.patientId}>{r.patientName} ({r.patientId})</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* ECG Waveform */}
      <Card className="border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">ECG Waveform — {result.patientName}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="bg-muted/30 rounded-lg p-4 overflow-hidden">
            <svg viewBox="0 0 100 60" className="w-full h-32 sm:h-48" preserveAspectRatio="none">
              <path d={mockECGWaveformPath} fill="none" stroke="hsl(var(--success))" strokeWidth="0.8" />
            </svg>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1 text-right">Sampling rate: {result.samplingRate} Hz</p>
        </CardContent>
      </Card>

      {/* Analysis Results */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-border">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Rhythm</p>
            <p className="text-sm font-bold text-foreground">{result.rhythm}</p>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Arrhythmia</p>
            <div className="flex items-center justify-center gap-1">
              {result.arrhythmiaDetected
                ? <><AlertTriangle className="h-4 w-4 text-destructive" /><span className="text-sm font-bold text-destructive">Detected</span></>
                : <><CheckCircle className="h-4 w-4 text-success" /><span className="text-sm font-bold text-success">None</span></>
              }
            </div>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Ischemia Risk</p>
            <Badge variant="outline" className={cn('text-xs', riskBadge[result.ischemiaRisk])}>{result.ischemiaRisk}</Badge>
          </CardContent>
        </Card>
        <Card className="border-border">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-1">Confidence</p>
            <p className="text-sm font-bold text-foreground">{(result.confidence * 100).toFixed(0)}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Findings */}
      <Card className="border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Findings</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1">
            {result.findings.map((f, i) => (
              <li key={i} className="text-sm text-foreground flex items-start gap-2">
                <span className="text-muted-foreground mt-0.5">•</span> {f}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

export default ECGAnalysisPage;
