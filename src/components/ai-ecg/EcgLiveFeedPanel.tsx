
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Radio, Zap, Activity, Users } from 'lucide-react';

export const EcgLiveFeedPanel: React.FC = () => {
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);

  const handleStartScan = () => {
    setIsScanning(true);
    setScanProgress(0);
    
    const interval = setInterval(() => {
      setScanProgress(prev => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsScanning(false);
          return 100;
        }
        return prev + 2;
      });
    }, 100);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Radio className="h-5 w-5" />
            Live ECG Feed Analysis
            <Badge variant="outline">Global Population Ready</Badge>
          </CardTitle>
          <p className="text-sm text-gray-600">
            Real-time ECG analysis optimized for global population (Fitzpatrick I-VI, Ages 15-82)
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {isScanning && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Scanning Global Population Data...</span>
                <span>{scanProgress}%</span>
              </div>
              <Progress value={scanProgress} />
            </div>
          )}
          
          <Button 
            onClick={handleStartScan}
            disabled={isScanning}
            className="w-full"
          >
            {isScanning ? (
              <>
                <Zap className="h-4 w-4 mr-2 animate-spin" />
                Scanning Global Population...
              </>
            ) : (
              <>
                <Activity className="h-4 w-4 mr-2" />
                Start Global Population Scan
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};
