/**
 * Circadian Adjustment Panel Component
 * Displays circadian adjustment controls and metadata
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCircadianAdjustment } from '@/hooks/useCircadianAdjustment';
import { Loader2, Sun, Moon, Clock, MapPin, Info } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { format } from 'date-fns';

interface CircadianAdjustmentPanelProps {
  biomarkers: {
    sleepScore?: number;
    stressRecoveryScore?: number;
    hrv?: number;
    cognitiveHealthIndex?: number;
  };
  onAdjusted?: (adjustedBiomarkers: any) => void;
}

const CircadianAdjustmentPanel: React.FC<CircadianAdjustmentPanelProps> = ({
  biomarkers,
  onAdjusted,
}) => {
  const { adjustBiomarkers, isAdjusting, hasLocationData, checkLocationData } = useCircadianAdjustment();
  const [adjustmentResult, setAdjustmentResult] = React.useState<any>(null);
  const [showMetadata, setShowMetadata] = React.useState(false);

  React.useEffect(() => {
    checkLocationData();
  }, [checkLocationData]);

  const handleApplyAdjustment = async () => {
    const result = await adjustBiomarkers(biomarkers);
    if (result) {
      setAdjustmentResult(result);
      setShowMetadata(true);
      onAdjusted?.(result.adjustedBiomarkers);
    }
  };

  const getTimeOfDayIcon = (timeOfDay: string) => {
    switch (timeOfDay) {
      case 'morning': return <Sun className="h-4 w-4" />;
      case 'night': return <Moon className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getTimeOfDayColor = (timeOfDay: string) => {
    switch (timeOfDay) {
      case 'morning': return 'default';
      case 'afternoon': return 'secondary';
      case 'evening': return 'outline';
      case 'night': return 'default';
      default: return 'default';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sun className="h-5 w-5" />
          Circadian Adjustment
        </CardTitle>
        <CardDescription>
          Adjust biomarker scores based on your location's daylight patterns and time of day
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {hasLocationData === false && (
          <Alert>
            <MapPin className="h-4 w-4" />
            <AlertDescription>
              Please complete your location information (City, State, Country, Timezone) in Profile Settings to enable circadian adjustments.
            </AlertDescription>
          </Alert>
        )}

        <div className="flex gap-2">
          <Button
            onClick={handleApplyAdjustment}
            disabled={isAdjusting || hasLocationData === false}
            className="flex-1"
          >
            {isAdjusting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adjusting...
              </>
            ) : (
              <>
                <Sun className="mr-2 h-4 w-4" />
                Apply Circadian Adjustment
              </>
            )}
          </Button>
          
          {adjustmentResult && (
            <Button
              variant="outline"
              size="icon"
              onClick={() => setShowMetadata(!showMetadata)}
              title="Toggle metadata"
            >
              <Info className="h-4 w-4" />
            </Button>
          )}
        </div>

        {showMetadata && adjustmentResult && (
          <div className="space-y-3 pt-2 border-t">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">Time of Day</div>
                <Badge variant={getTimeOfDayColor(adjustmentResult.metadata.timeOfDay)}>
                  {getTimeOfDayIcon(adjustmentResult.metadata.timeOfDay)}
                  <span className="ml-1 capitalize">{adjustmentResult.metadata.timeOfDay}</span>
                </Badge>
              </div>

              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">Adjustment Factor</div>
                <div className="text-lg font-semibold">
                  {(adjustmentResult.metadata.circadianAdjustmentFactor * 100).toFixed(1)}%
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">Daylight Hours</div>
                <div className="text-lg font-semibold">
                  {adjustmentResult.metadata.daylightHours.toFixed(1)}h
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">Seasonality</div>
                <div className="text-lg font-semibold">
                  {(adjustmentResult.metadata.seasonalityFactor * 100).toFixed(0)}%
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2 border-t">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Sun className="h-3 w-3" /> Sunrise
                </span>
                <span className="font-medium">
                  {format(new Date(adjustmentResult.metadata.sunrise), 'h:mm a')}
                </span>
              </div>
              
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Moon className="h-3 w-3" /> Sunset
                </span>
                <span className="font-medium">
                  {format(new Date(adjustmentResult.metadata.sunset), 'h:mm a')}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" /> Solar Noon
                </span>
                <span className="font-medium">
                  {format(new Date(adjustmentResult.metadata.solarNoon), 'h:mm a')}
                </span>
              </div>
            </div>

            {/* Show adjusted scores */}
            <div className="space-y-2 pt-2 border-t">
              <div className="text-sm font-medium">Adjusted Scores</div>
              {Object.entries(adjustmentResult.adjustedBiomarkers).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground capitalize">
                    {key.replace(/([A-Z])/g, ' $1').trim()}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground line-through">
                      {biomarkers[key as keyof typeof biomarkers]?.toFixed(1)}
                    </span>
                    <span className="font-medium">→</span>
                    <span className="font-semibold">{(value as number).toFixed(1)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default CircadianAdjustmentPanel;
