import { useState } from 'react';
import { useHealthLensData } from '@/hooks/useHealthLensData';
import { HealthLensSnapshotStrip } from './HealthLensSnapshotStrip';
import { HealthLensSummaryCard } from './HealthLensSummaryCard';
import { HealthLensTileNavigator, type HealthLensTileId } from './HealthLensTileNavigator';
import { HealthLensVitalsPanel } from './panels/HealthLensVitalsPanel';
import { HealthLensCognitiveCircadianPanel } from './panels/HealthLensCognitiveCircadianPanel';
import { HealthLensInsightsActionPanel } from './panels/HealthLensInsightsActionPanel';
import { HealthLensActionsPanel } from './panels/HealthLensActionsPanel';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock } from 'lucide-react';
import type { HealthBand } from '@/hooks/useHealthLensData';

const bandBadgeClass = (band: HealthBand) => {
  switch (band) {
    case 'Optimal': return 'bg-green-100 text-green-800';
    case 'Normal': return 'bg-green-50 text-green-700';
    case 'Watch': return 'bg-yellow-100 text-yellow-800';
    case 'Elevated': return 'bg-orange-100 text-orange-800';
    case 'Low': return 'bg-blue-100 text-blue-800';
    case 'Risk': return 'bg-red-100 text-red-800';
  }
};

// Mock previous scans
const previousScans = [
  { date: '2026-03-30', status: 'Normal' as HealthBand },
  { date: '2026-03-23', status: 'Watch' as HealthBand },
  { date: '2026-03-16', status: 'Normal' as HealthBand },
  { date: '2026-03-09', status: 'Optimal' as HealthBand },
  { date: '2026-03-02', status: 'Normal' as HealthBand },
];

export function HealthLensResultsDashboard() {
  const data = useHealthLensData();
  const [selectedTile, setSelectedTile] = useState<HealthLensTileId | null>(null);

  if (data.loading) {
    return (
      <div className="flex items-center justify-center min-h-[40vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const renderPanel = () => {
    switch (selectedTile) {
      case 'vitals':
        return <HealthLensVitalsPanel data={data} category="vitals" />;
      case 'recovery':
        return <HealthLensVitalsPanel data={data} category="recovery" />;
      case 'metabolic':
        return <HealthLensVitalsPanel data={data} category="metabolic" />;
      case 'cognitive':
        return <HealthLensCognitiveCircadianPanel data={data} category="cognitive" />;
      case 'circadian':
        return <HealthLensCognitiveCircadianPanel data={data} category="circadian" />;
      case 'predictive':
        return <HealthLensCognitiveCircadianPanel data={data} category="predictive" />;
      case 'actions':
        return <HealthLensActionsPanel data={data} />;
      case 'insights':
      case 'system-impact':
      case 'consent':
        return <HealthLensInsightsActionPanel data={data} />;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-5">
      <HealthLensSnapshotStrip data={data} />
      <HealthLensSummaryCard data={data} />
      <HealthLensTileNavigator selected={selectedTile} onSelect={setSelectedTile} />
      {selectedTile && renderPanel()}

      {/* Previous Scans */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="h-4 w-4 text-[hsl(var(--united-gold))]" />
            Previous Scans
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-0">
          {previousScans.map((scan) => (
            <div
              key={scan.date}
              className="flex items-center justify-between py-2.5 border-b border-border last:border-0 min-h-[44px] cursor-pointer hover:bg-muted/50 rounded px-2 -mx-2"
            >
              <span className="text-sm">{new Date(scan.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</span>
              <Badge className={`text-xs ${bandBadgeClass(scan.status)}`}>{scan.status}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
