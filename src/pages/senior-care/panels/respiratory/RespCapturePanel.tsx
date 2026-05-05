import React, { useState } from 'react';
import { Wind, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RespiratoryCapture } from '@/components/respiratory/RespiratoryCapture';
import { toast } from 'sonner';

export function RespCapturePanel() {
  const [lastSessionId, setLastSessionId] = useState<string | null>(null);

  const handleCaptureComplete = (sessionId: string) => {
    setLastSessionId(sessionId);
    toast.success('Respiratory capture completed successfully. Results will be available after physician review.');
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-cyan-500/10 to-blue-500/10 border-cyan-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Wind className="h-5 w-5 text-cyan-600" />
                Respiratory Capture
              </CardTitle>
              <CardDescription>
                Record breathing patterns for FRDE™ AI analysis
              </CardDescription>
            </div>
            <Badge variant="outline" className="bg-cyan-50 dark:bg-cyan-950/30 text-cyan-700 dark:text-cyan-300">
              Patient
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Capture Instructions */}
          <Card>
            <CardContent className="p-4">
              <h4 className="font-semibold mb-3">Recording Instructions</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">1</span>
                  Find a quiet environment with minimal background noise
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">2</span>
                  Position device 30-50cm from your chest
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">3</span>
                  Breathe normally for 15-30 seconds
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold">4</span>
                  If prompted, cough naturally 2-3 times
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* Last Session Confirmation */}
          {lastSessionId && (
            <Card className="bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="font-medium text-green-700 dark:text-green-300">Capture Complete</p>
                    <p className="text-sm text-muted-foreground">
                      Results will be available in the Results panel after physician review.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Actual Respiratory Capture Component */}
          <RespiratoryCapture
            onCaptureComplete={handleCaptureComplete}
          />
        </CardContent>
      </Card>
    </div>
  );
}
