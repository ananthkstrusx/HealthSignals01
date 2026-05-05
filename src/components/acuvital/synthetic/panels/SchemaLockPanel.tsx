/**
 * Schema Lock Panel
 * Freeze schema v1.2 to ensure data integrity
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Lock, Unlock, Shield, CheckCircle2, FileJson, GitBranch, Hash } from 'lucide-react';

interface SchemaLockPanelProps {
  onLockComplete: () => void;
  isLocked: boolean;
}

const SCHEMA_VERSION = '1.2.0';
const SCHEMA_HASH = 'a3f8c2d1e5b7';

const FROZEN_FEATURES = [
  { name: 'Population Schema', fields: ['id', 'seed', 'region', 'ageExact', 'sex', 'fitzpatrick', 'conditions', 'bmiValue'] },
  { name: 'ECG Ground Truth', fields: ['rrIntervals', 'pWaveAmplitude', 'qrsWidth', 'tWaveAmplitude', 'stDeviation'] },
  { name: 'ECG Labels', fields: ['rollingHR', 'sdnn', 'rmssd', 'pnn50', 'lf', 'hf', 'lfHfRatio'] },
  { name: 'rPPG Synthesis', fields: ['rgbSignal', 'sqi', 'snr', 'fitzpatrickNoise', 'melaninNoise'] },
  { name: 'Fairness Audit', fields: ['fitzpatrickDeltas', 'regionDeltas', 'allDeltasWithinThreshold'] },
  { name: 'Validation', fields: ['p95Error', 'biasDelta', 'splitRatios', 'exportAllowed'] },
];

export function SchemaLockPanel({
  onLockComplete,
  isLocked: initialLocked,
}: SchemaLockPanelProps) {
  const [isLocked, setIsLocked] = useState(initialLocked);
  const [lockTimestamp, setLockTimestamp] = useState<string | null>(null);

  const handleLock = () => {
    setIsLocked(true);
    setLockTimestamp(new Date().toISOString());
    onLockComplete();
  };

  const handleUnlock = () => {
    setIsLocked(false);
    setLockTimestamp(null);
  };

  return (
    <div className="space-y-6">
      {/* Schema Info */}
      <Card className="border-[hsl(210,100%,95%)]">
        <CardHeader className="pb-3">
          <CardTitle className="text-[hsl(210,100%,13%)] flex items-center gap-2">
            <Lock className="h-5 w-5 text-amber-500" />
            Immutable Schema Lock
          </CardTitle>
          <CardDescription>
            Freeze schema to ensure reproducibility and data integrity
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Version & Hash */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <GitBranch className="h-3 w-3" />
                Schema Version
              </div>
              <div className="font-mono font-bold text-lg">{SCHEMA_VERSION}</div>
            </div>
            <div className="p-3 bg-[hsl(210,50%,96%)] rounded-lg">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <Hash className="h-3 w-3" />
                Schema Hash
              </div>
              <div className="font-mono font-bold text-lg">{SCHEMA_HASH}</div>
            </div>
          </div>

          {/* Lock Status */}
          <div className={`p-4 rounded-lg flex items-center justify-between ${
            isLocked 
              ? 'bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800' 
              : 'bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800'
          }`}>
            <div className="flex items-center gap-3">
              {isLocked ? (
                <>
                  <Lock className="h-6 w-6 text-green-600" />
                  <div>
                    <div className="font-semibold text-green-700 dark:text-green-300">Schema Locked</div>
                    {lockTimestamp && (
                      <div className="text-xs text-green-600 dark:text-green-400">
                        Locked at: {new Date(lockTimestamp).toLocaleString()}
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <Unlock className="h-6 w-6 text-amber-600" />
                  <div>
                    <div className="font-semibold text-amber-700 dark:text-amber-300">Schema Unlocked</div>
                    <div className="text-xs text-amber-600 dark:text-amber-400">
                      Changes allowed - lock before export
                    </div>
                  </div>
                </>
              )}
            </div>
            <Badge variant={isLocked ? 'default' : 'outline'} className={isLocked ? 'bg-green-600' : ''}>
              {isLocked ? 'IMMUTABLE' : 'MUTABLE'}
            </Badge>
          </div>

          {/* Lock/Unlock Button */}
          {isLocked ? (
            <Button
              onClick={handleUnlock}
              variant="outline"
              className="w-full border-amber-500 text-amber-600 hover:bg-amber-50"
            >
              <Unlock className="h-4 w-4 mr-2" />
              Unlock Schema (Requires Re-validation)
            </Button>
          ) : (
            <Button
              onClick={handleLock}
              className="w-full bg-green-600 hover:bg-green-700 text-white"
            >
              <Lock className="h-4 w-4 mr-2" />
              Lock Schema v{SCHEMA_VERSION}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Frozen Features */}
      <Card className="border-amber-500/30">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm flex items-center gap-2">
            <FileJson className="h-4 w-4 text-amber-500" />
            Frozen Schema Features
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {FROZEN_FEATURES.map((feature, idx) => (
            <div 
              key={idx} 
              className="p-3 bg-[hsl(210,50%,96%)] rounded-lg"
            >
              <div className="flex items-center gap-2 mb-2">
                {isLocked && <CheckCircle2 className="h-4 w-4 text-green-500" />}
                <span className="font-medium text-sm">{feature.name}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {feature.fields.map((field, fieldIdx) => (
                  <Badge 
                    key={fieldIdx} 
                    variant="outline" 
                    className={`text-[10px] ${isLocked ? 'border-green-300 text-green-700' : 'border-gray-300'}`}
                  >
                    {field}
                  </Badge>
                ))}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Integrity Notice */}
      <Card className="border-[hsl(210,100%,95%)]">
        <CardContent className="pt-4">
          <div className="flex items-start gap-3 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
            <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-700 dark:text-blue-300">
              <p className="font-medium mb-1">Data Integrity Guarantee</p>
              <p className="text-xs text-blue-600 dark:text-blue-400">
                Once locked, the schema ensures that all generated synthetic data follows the exact same 
                structure. This is critical for ML model reproducibility. Any schema changes require 
                unlocking and full re-validation of the pipeline.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
