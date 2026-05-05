
import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { EcgGraph } from '../EcgGraph';
import { Play, Pause, Square, Wifi, WifiOff } from 'lucide-react';

interface LiveEcgTabProps {
  ecgData: Record<string, number[]> | null;
  ecgPreviewType: "1-lead" | "12-lead";
  isLoading: boolean;
  onRegenerateEcg: () => void;
  formGetValues: () => any;
}

export function LiveEcgTab({ 
  ecgData, 
  ecgPreviewType, 
  isLoading, 
  onRegenerateEcg, 
  formGetValues 
}: LiveEcgTabProps) {
  const [isLive, setIsLive] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connected' | 'disconnected' | 'connecting'>('disconnected');
  const [liveData, setLiveData] = useState<Record<string, number[]> | null>(null);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (isLive && connectionStatus === 'connected') {
      // Simulate live ECG data streaming
      interval = setInterval(() => {
        const leadCount = ecgPreviewType === "1-lead" ? 1 : 12;
        const newData: Record<string, number[]> = {};
        
        for (let i = 1; i <= leadCount; i++) {
          const timePoints = 50; // New data points
          const newPoints = Array(timePoints).fill(0).map((_, idx) => {
            const time = Date.now() / 1000 + idx * 0.02; // 50Hz sampling
            const baseSignal = Math.sin(time * 2 * Math.PI * 1.2) * 0.5; // Heart rhythm
            const noise = (Math.random() - 0.5) * 0.1;
            const qrsSpike = (idx % 25 === 12) ? Math.random() * 2 : 0; // QRS complexes
            return baseSignal + noise + qrsSpike;
          });
          newData[`lead${i}`] = newPoints;
        }
        
        setLiveData(newData);
      }, 1000);
    }

    return () => {
      if (interval) {
        clearInterval(interval);
      }
    };
  }, [isLive, connectionStatus, ecgPreviewType]);

  const handleStartLive = () => {
    setConnectionStatus('connecting');
    setTimeout(() => {
      setConnectionStatus('connected');
      setIsLive(true);
    }, 2000);
  };

  const handleStopLive = () => {
    setIsLive(false);
    setConnectionStatus('disconnected');
    setLiveData(null);
  };

  const displayData = isLive && liveData ? liveData : ecgData;

  return (
    <div className="space-y-4">
      {/* Live Feed Controls */}
      <div className="border rounded-md p-4 bg-gradient-to-r from-green-50 to-blue-50">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="text-sm font-medium">Live ECG Feed</div>
            <Badge variant={connectionStatus === 'connected' ? 'default' : 'secondary'} className="flex items-center gap-1">
              {connectionStatus === 'connected' ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              {connectionStatus.charAt(0).toUpperCase() + connectionStatus.slice(1)}
            </Badge>
          </div>
          
          <div className="flex gap-2">
            {!isLive ? (
              <Button 
                onClick={handleStartLive} 
                disabled={connectionStatus === 'connecting'}
                size="sm"
                className="flex items-center gap-1"
              >
                <Play className="w-4 h-4" />
                {connectionStatus === 'connecting' ? 'Connecting...' : 'Start Live'}
              </Button>
            ) : (
              <>
                <Button onClick={() => setIsLive(!isLive)} size="sm" variant="outline">
                  {isLive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                </Button>
                <Button onClick={handleStopLive} size="sm" variant="destructive">
                  <Square className="w-4 h-4" />
                </Button>
              </>
            )}
          </div>
        </div>

        {connectionStatus === 'connecting' && (
          <div className="text-sm text-blue-600 mb-2">
            Establishing connection to ECG device...
          </div>
        )}

        {isLive && (
          <div className="text-sm text-green-600 mb-2">
            📡 Live ECG data streaming • {ecgPreviewType} configuration • Real-time analysis active
          </div>
        )}
      </div>

      {/* ECG Display */}
      <div className="border rounded-md p-4 bg-gray-50 dark:bg-gray-900">
        <div className="mb-2 text-sm font-medium">
          {isLive ? 'Live ECG Stream' : 'ECG Preview'} ({ecgPreviewType})
        </div>
        {displayData ? (
          <EcgGraph data={displayData} type={ecgPreviewType} />
        ) : (
          <div className="flex justify-center items-center h-40 bg-gray-100 dark:bg-gray-800 rounded text-muted-foreground">
            {isLive ? 'Waiting for live data...' : 'Select an ECG type to generate a preview'}
          </div>
        )}
      </div>
      
      {/* Control Buttons */}
      <div className="flex justify-end space-x-2">
        <Button
          type="button"
          variant="outline"
          onClick={onRegenerateEcg}
          disabled={isLoading || isLive}
        >
          Regenerate ECG
        </Button>
      </div>

      {/* Live Feed Info */}
      <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
        <p className="text-sm text-yellow-800">
          <strong>Live Feed:</strong> Connect your ECG device for real-time monitoring and analysis. 
          Data is processed in real-time using our PyTorch-enhanced AI models.
        </p>
      </div>
    </div>
  );
}
