import { History, TrendingUp, Calendar } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { ChartCard } from '../components/ChartCard';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useBiomarkerPanels } from '../context/useBiomarkerPanels';
import { LoadingState } from '../components/LoadingState';
import { format } from 'date-fns';

export function MultiScanPanel() {
  const { historicalReadings, isLoading } = useBiomarkerPanels();

  if (isLoading) {
    return <LoadingState message="Loading scan history..." />;
  }

  return (
    <div className="space-y-6">
      <InfoBanner
        title="Scan History & Trends"
        subtitle="View your historical biomarker readings and track health trends over time. Multi-scan analysis provides deeper insights into your health trajectory."
        icon={History}
        gradient="blue"
      />

      {historicalReadings.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <History className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-medium mb-2">No Historical Data</h3>
            <p className="text-sm text-muted-foreground">
              Complete multiple scans to see your health trends over time
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <ChartCard title="Biomarker Trends" icon={TrendingUp}>
            <div className="h-48 flex items-center justify-center text-muted-foreground">
              <p className="text-sm">Trend chart will display with more data points</p>
            </div>
          </ChartCard>

          <div className="space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Recent Scans
            </h3>
            
            {historicalReadings.map((reading) => (
              <Card key={reading.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-primary/10">
                        {reading.scan_type || 'Spectral'}
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {format(new Date(reading.scan_date), 'MMM d, yyyy h:mm a')}
                      </span>
                    </div>
                    {reading.confidence_score !== null && reading.confidence_score !== undefined ? (
                      <Badge 
                        variant="outline" 
                        className={
                          reading.confidence_score >= 80 
                            ? 'bg-green-500/10 text-green-600' 
                            : 'bg-yellow-500/10 text-yellow-600'
                        }
                      >
                        {reading.confidence_score}% confidence
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground">
                        No confidence data
                      </Badge>
                    )}
                  </div>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                    {reading.biomarkers?.hemoglobin && (
                      <div>
                        <span className="text-muted-foreground">Hb:</span>{' '}
                        <span className="font-medium">{reading.biomarkers.hemoglobin.toFixed(1)} g/dL</span>
                      </div>
                    )}
                    {reading.biomarkers?.hbA1c && (
                      <div>
                        <span className="text-muted-foreground">HbA1c:</span>{' '}
                        <span className="font-medium">{reading.biomarkers.hbA1c.toFixed(1)}%</span>
                      </div>
                    )}
                    {reading.vitals?.heart_rate && (
                      <div>
                        <span className="text-muted-foreground">HR:</span>{' '}
                        <span className="font-medium">{reading.vitals.heart_rate} bpm</span>
                      </div>
                    )}
                    {reading.vitals?.oxygen_saturation && (
                      <div>
                        <span className="text-muted-foreground">SpO2:</span>{' '}
                        <span className="font-medium">{reading.vitals.oxygen_saturation}%</span>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
