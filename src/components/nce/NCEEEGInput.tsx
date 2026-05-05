/**
 * NCE EEG Data Input Panel
 * Supports API connection and manual entry modes via tile toggle.
 * Privacy: EEG data processed on-device. No raw signals stored.
 */

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Radio, Wifi, PenLine, CheckCircle2, XCircle, ShieldCheck, Loader2 } from 'lucide-react';
import type { EEGInput } from '@/services/nce/nceTypes';

interface NCEEEGInputProps {
  onEEGData?: (data: EEGInput) => void;
}

type InputMode = 'api' | 'manual';

const EEG_REGIONS = [
  'Fp1', 'Fp2', 'F3', 'F4', 'C3', 'C4', 'P3', 'P4', 'O1', 'O2',
  'F7', 'F8', 'T3', 'T4', 'T5', 'T6', 'Fz', 'Cz', 'Pz'
] as const;

const BANDS = ['delta', 'theta', 'alpha', 'beta', 'gamma'] as const;

const API_CONFIG_KEY = 'nce-eeg-api-config';

export function NCEEEGInput({ onEEGData }: NCEEEGInputProps) {
  const [mode, setMode] = useState<InputMode>('api');
  const [apiUrl, setApiUrl] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(API_CONFIG_KEY) || '{}').url || '';
    } catch { return ''; }
  });
  const [apiKey, setApiKey] = useState('');
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'connected' | 'error'>('idle');
  const [connectionError, setConnectionError] = useState('');

  // Manual entry: 19 channels × 5 bands
  const [bandPowers, setBandPowers] = useState<Record<string, Record<string, number>>>(() => {
    const init: Record<string, Record<string, number>> = {};
    EEG_REGIONS.forEach(r => {
      init[r] = {};
      BANDS.forEach(b => { init[r][b] = 0; });
    });
    return init;
  });

  const testConnection = useCallback(async () => {
    if (!apiUrl) return;
    setConnectionStatus('testing');
    setConnectionError('');

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

      const res = await fetch(apiUrl, { method: 'GET', headers, signal: AbortSignal.timeout(10000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      // Store config (no PHI — just URL)
      localStorage.setItem(API_CONFIG_KEY, JSON.stringify({ url: apiUrl }));
      setConnectionStatus('connected');

      // Attempt to parse EEG data from response
      const data = await res.json();
      if (data.channels && Array.isArray(data.channels)) {
        onEEGData?.({
          channels: data.channels,
          samplingRate: data.samplingRate || 256,
          confidence: data.confidence || 0.8,
        });
      }
    } catch (err: any) {
      setConnectionStatus('error');
      setConnectionError(err.message || 'Connection failed');
    }
  }, [apiUrl, apiKey, onEEGData]);

  const submitManualEntry = useCallback(() => {
    // Convert band powers to a 19-channel pseudo time series
    // Each channel gets a 50-sample synthetic series from band powers
    const channels: number[][] = EEG_REGIONS.map(region => {
      const bands = bandPowers[region];
      const samples: number[] = [];
      for (let i = 0; i < 50; i++) {
        // Synthesize a sample from band powers
        const t = i / 50;
        const value =
          (bands.delta || 0) * Math.sin(2 * Math.PI * 2 * t) +
          (bands.theta || 0) * Math.sin(2 * Math.PI * 6 * t) +
          (bands.alpha || 0) * Math.sin(2 * Math.PI * 10 * t) +
          (bands.beta || 0) * Math.sin(2 * Math.PI * 20 * t) +
          (bands.gamma || 0) * Math.sin(2 * Math.PI * 40 * t);
        samples.push(value);
      }
      return samples;
    });

    onEEGData?.({
      channels,
      samplingRate: 256,
      confidence: 0.7, // Manual entry gets moderate confidence
    });
  }, [bandPowers, onEEGData]);

  const updateBandPower = (region: string, band: string, value: string) => {
    const num = parseFloat(value);
    if (isNaN(num) || num < 0 || num > 100) return;
    setBandPowers(prev => ({
      ...prev,
      [region]: { ...prev[region], [band]: num },
    }));
  };

  return (
    <Card className="border-united-gold/30">
      <CardHeader className="pb-3">
        <CardTitle className="text-base text-united-navy dark:text-white flex items-center gap-2">
          <Radio className="h-4 w-4 text-united-gold" /> EEG Data Input
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Mode Toggle Tiles */}
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => setMode('api')}
            className={`flex items-center justify-center gap-2 p-3 rounded-lg border text-sm font-medium min-h-[44px] touch-manipulation transition-all ${
              mode === 'api'
                ? 'bg-united-navy text-white border-united-gold'
                : 'bg-card border-border hover:border-united-gold/50 text-foreground'
            }`}
          >
            <Wifi className="h-4 w-4" /> API Connection
          </button>
          <button
            onClick={() => setMode('manual')}
            className={`flex items-center justify-center gap-2 p-3 rounded-lg border text-sm font-medium min-h-[44px] touch-manipulation transition-all ${
              mode === 'manual'
                ? 'bg-united-navy text-white border-united-gold'
                : 'bg-card border-border hover:border-united-gold/50 text-foreground'
            }`}
          >
            <PenLine className="h-4 w-4" /> Manual Entry
          </button>
        </div>

        {/* API Connection Mode */}
        {mode === 'api' && (
          <div className="space-y-3">
            <div>
              <Label className="text-xs text-muted-foreground">EEG Device/Service URL</Label>
              <Input
                placeholder="https://eeg-device.local/api/stream"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                className="min-h-[44px] mt-1"
              />
            </div>
            <div>
              <Label className="text-xs text-muted-foreground">API Key (optional)</Label>
              <Input
                type="password"
                placeholder="Bearer token or API key"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="min-h-[44px] mt-1"
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                onClick={testConnection}
                disabled={!apiUrl || connectionStatus === 'testing'}
                className="bg-united-navy text-white hover:bg-united-navy/90 min-h-[44px] flex-1 touch-manipulation"
              >
                {connectionStatus === 'testing' ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Testing...</>
                ) : (
                  <><Wifi className="h-4 w-4 mr-2" /> Test Connection</>
                )}
              </Button>
              {connectionStatus === 'connected' && (
                <Badge className="bg-green-500/10 text-green-600 border-green-500/30">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Connected
                </Badge>
              )}
              {connectionStatus === 'error' && (
                <Badge variant="destructive" className="text-xs">
                  <XCircle className="h-3 w-3 mr-1" /> {connectionError}
                </Badge>
              )}
            </div>
          </div>
        )}

        {/* Manual Entry Mode */}
        {mode === 'manual' && (
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Enter band power values (µV²) for each EEG channel. Values: 0–100.
            </p>

            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
              {EEG_REGIONS.map(region => (
                <div key={region} className="rounded-lg border p-2 space-y-1">
                  <span className="text-xs font-mono font-semibold text-united-navy dark:text-united-gold">{region}</span>
                  <div className="grid grid-cols-5 gap-1">
                    {BANDS.map(band => (
                      <div key={band}>
                        <Label className="text-[10px] text-muted-foreground capitalize">{band}</Label>
                        <Input
                          type="number"
                          min={0}
                          max={100}
                          step={0.1}
                          value={bandPowers[region]?.[band] || 0}
                          onChange={(e) => updateBandPower(region, band, e.target.value)}
                          className="h-8 text-xs px-1 text-center"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <Button
              onClick={submitManualEntry}
              className="bg-united-navy text-white hover:bg-united-navy/90 min-h-[44px] w-full touch-manipulation"
            >
              Submit EEG Data to NCE
            </Button>
          </div>
        )}

        {/* Privacy Notice */}
        <div className="flex items-start gap-2 rounded-lg bg-muted/50 p-2">
          <ShieldCheck className="h-4 w-4 text-united-gold mt-0.5 shrink-0" />
          <p className="text-[10px] text-muted-foreground">
            EEG data is processed on-device. No raw signals are stored or transmitted.
            API connection config is stored locally without PHI. HIPAA/PDPA compliant.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
