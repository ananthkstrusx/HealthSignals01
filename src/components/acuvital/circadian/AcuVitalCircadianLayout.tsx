/**
 * AcuVital Circadian Layout
 * 
 * Master layout for Rhythm Intelligence Layer (RIL)
 * United Airlines themed with tile navigation
 */

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Moon, Shield, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CircadianTileNavigator } from './CircadianTileNavigator';
import { CSVOverviewPanel } from './panels/CSVOverviewPanel';
import { CircadianIntelligencePanel } from './panels/CircadianIntelligencePanel';
import { RAIScorePanel } from './panels/RAIScorePanel';
import { ChronotypePanel } from './panels/ChronotypePanel';
import { SessionHistoryPanel } from './panels/SessionHistoryPanel';
import { NudgingPanel } from './panels/NudgingPanel';
import { RAIFineTunePanel } from './panels/RAIFineTunePanel';
import { SimulatorPanel } from './panels/SimulatorPanel';
import { LearningModePanel } from './panels/LearningModePanel';
import { HRVNormalizationPanel } from './panels/HRVNormalizationPanel';
import { CISDashboardPanel } from './panels/CISDashboardPanel';
import { DriftWarningsPanel } from './panels/DriftWarningsPanel';
import { CircadianRhythmProvider, useCircadian } from '@/contexts/CircadianRhythmContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import { useCISMetrics } from '@/hooks/useCISMetrics';
import type { CircadianTileId } from './types/CircadianTileTypes';
import type { ChronotypeClass } from './types/CircadianTileTypes';

interface AcuVitalCircadianLayoutProps {
  userId?: string;
}

// Inner component that uses the context
function CircadianLayoutContent({ userId }: AcuVitalCircadianLayoutProps) {
  const [selectedTile, setSelectedTile] = useState<CircadianTileId>('overview');
  const { hasFullAccess: isSuperUser } = useProprietaryAccess();
  
  const { 
    csvData, 
    raiScore, 
    chronotype, 
    sessions, 
    nudges, 
    isLoading,
    refreshData,
    updateChronotype
  } = useCircadian();

  // CIS metrics hook — currently with empty inputs; wired when scan data is available
  const cisMetrics = useCISMetrics({});

  const handleChronotypeUpdate = async (newChronotype: ChronotypeClass) => {
    await updateChronotype(newChronotype);
  };

  const renderPanel = () => {
    switch (selectedTile) {
      case 'overview':
        return <CSVOverviewPanel csvData={csvData} sessions={sessions} />;
      case 'intelligence':
        return <CircadianIntelligencePanel userId={userId} />;
      case 'rai-score':
        return <RAIScorePanel raiScore={raiScore} csvData={csvData} userId={userId} />;
      case 'chronotype':
        return (
          <ChronotypePanel 
            chronotype={chronotype} 
            sessions={sessions}
            onChronotypeUpdate={handleChronotypeUpdate}
          />
        );
      case 'sessions':
        return <SessionHistoryPanel sessions={sessions} />;
      case 'nudging':
        return <NudgingPanel nudges={nudges} raiScore={raiScore} />;
      case 'cis':
        return <CISDashboardPanel cis={cisMetrics.cis} crossSystemModifiers={cisMetrics.crossSystemModifiers} />;
      case 'hrv-norm':
        return <HRVNormalizationPanel nhv={cisMetrics.nhv} />;
      case 'drift':
        return <DriftWarningsPanel alerts={cisMetrics.driftAlerts} warningCues={cisMetrics.warningCues} />;
      case 'fine-tune':
        return isSuperUser ? <RAIFineTunePanel /> : null;
      case 'simulator':
        return isSuperUser ? <SimulatorPanel /> : null;
      case 'learning':
        return isSuperUser ? <LearningModePanel /> : null;
      default:
        return <CSVOverviewPanel csvData={csvData} sessions={sessions} />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="border-united-gold/30 bg-gradient-to-r from-united-navy to-united-navy/90">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-united-gold/20 rounded-lg">
                <Moon className="h-6 w-6 text-united-gold" />
              </div>
              <div>
                <CardTitle className="text-lg text-white flex items-center gap-2">
                  Rhythm Intelligence Layer
                  <Badge variant="outline" className="text-xs border-united-gold/50 text-united-gold">
                    Research
                  </Badge>
                </CardTitle>
                <CardDescription className="text-white/70 text-xs">
                  Circadian rhythm assessment & personalization
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge 
                variant="outline" 
                className="text-xs border-white/30 text-white/80"
              >
                {sessions.length} Sessions
              </Badge>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => refreshData()}
                disabled={isLoading}
                className="text-white hover:bg-white/10 gap-1.5"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Tile Navigator */}
      <CircadianTileNavigator
        selectedTile={selectedTile}
        onTileSelect={setSelectedTile}
        isSuperUser={isSuperUser}
      />

      {/* Loading State */}
      {isLoading ? (
        <Card className="border-united-blue-light/50">
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-united-gold" />
          </div>
        </Card>
      ) : (
        /* Panel Content */
        <div className="min-h-[300px]">
          {renderPanel()}
        </div>
      )}

      {/* Global Compliance Footer */}
      <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground py-2 border-t border-united-blue-light/30">
        <Shield className="h-3 w-3" />
        <span>Rhythm Intelligence Layer • AI Estimate – Not for Diagnostics • Non-clinical use only</span>
      </div>
    </div>
  );
}

// Main export - wraps content with the required provider
export function AcuVitalCircadianLayout({ userId }: AcuVitalCircadianLayoutProps) {
  return (
    <CircadianRhythmProvider>
      <CircadianLayoutContent userId={userId} />
    </CircadianRhythmProvider>
  );
}

export default AcuVitalCircadianLayout;
