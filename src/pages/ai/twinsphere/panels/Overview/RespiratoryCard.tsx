import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Wind, AlertTriangle, CheckCircle } from "lucide-react";
import { TwinState } from "../../types/TwinState";

export function RespiratoryCard({ twinState }: { twinState: TwinState }) {
  const { respiratory } = twinState;
  
  const hasData = respiratory.respiratoryRate !== null;
  const hasAbnormalSounds = respiratory.wheezeDetected || respiratory.crackleDetected || respiratory.stridorDetected;
  
  const getRiskBadge = () => {
    if (!respiratory.riskLevel) return null;
    const colors: Record<string, string> = {
      low: 'bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-300',
      medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/50 dark:text-yellow-300',
      high: 'bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300',
      critical: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300',
    };
    return (
      <Badge className={colors[respiratory.riskLevel] || colors.low}>
        {respiratory.riskLevel}
      </Badge>
    );
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Wind className="h-4 w-4 text-cyan-500" />
            Respiratory
          </span>
          {getRiskBadge()}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {hasData ? (
          <div className="space-y-3">
            {/* Primary metrics */}
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Rate</span>
                <span className="font-semibold">{respiratory.respiratoryRate} br/min</span>
              </div>
              {respiratory.breathDepthIndex && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Depth</span>
                  <span className="font-semibold">{Math.round(respiratory.breathDepthIndex * 100)}%</span>
                </div>
              )}
              {respiratory.breathCycleRegularity && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Regularity</span>
                  <span className="font-semibold">{Math.round(respiratory.breathCycleRegularity * 100)}%</span>
                </div>
              )}
              {respiratory.ieRatio && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">I:E Ratio</span>
                  <span className="font-semibold">1:{respiratory.ieRatio.toFixed(1)}</span>
                </div>
              )}
            </div>
            
            {/* Sound detection indicators */}
            <div className="flex flex-wrap gap-1 pt-2 border-t">
              {hasAbnormalSounds ? (
                <>
                  {respiratory.wheezeDetected && (
                    <Badge variant="outline" className="text-xs bg-red-50 dark:bg-red-950/30 text-red-600 border-red-200">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Wheeze
                    </Badge>
                  )}
                  {respiratory.crackleDetected && (
                    <Badge variant="outline" className="text-xs bg-red-50 dark:bg-red-950/30 text-red-600 border-red-200">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Crackle
                    </Badge>
                  )}
                  {respiratory.stridorDetected && (
                    <Badge variant="outline" className="text-xs bg-red-50 dark:bg-red-950/30 text-red-600 border-red-200">
                      <AlertTriangle className="h-3 w-3 mr-1" />
                      Stridor
                    </Badge>
                  )}
                </>
              ) : (
                <Badge variant="outline" className="text-xs bg-green-50 dark:bg-green-950/30 text-green-600 border-green-200">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Clear sounds
                </Badge>
              )}
            </div>
            
            {/* Confidence */}
            {respiratory.confidence > 0 && (
              <div className="text-xs text-muted-foreground text-right">
                {Math.round(respiratory.confidence * 100)}% confidence
              </div>
            )}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground text-center py-2">
            No respiratory data available
          </div>
        )}
      </CardContent>
    </Card>
  );
}
