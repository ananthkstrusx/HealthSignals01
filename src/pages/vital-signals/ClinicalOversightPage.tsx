/**
 * ClinicalOversightPage — Route-level page for the Clinical Oversight Agent.
 * Super user access only (enforced at route, sidebar, and DB levels).
 * UA tile navigation — no Radix Tabs.
 *
 * Auto-trigger: subscribes to acuVitalDataStore; calls triggerValidation()
 * whenever a new scan lands (identified by scanId change).
 */

import { useState, useEffect } from 'react';
import { ShieldCheck } from 'lucide-react';
import { ClinicalOversightTileNav, type ClinicalOversightTileId } from '@/components/clinical-oversight/ClinicalOversightTileNav';
import { ValidationDashboard } from '@/components/clinical-oversight/ValidationDashboard';
import { AuditDashboard } from '@/components/clinical-oversight/AuditDashboard';
import { useClinicalOversight } from '@/hooks/useClinicalOversight';
import { useClinicalOversightInput } from '@/hooks/useClinicalOversightInput';

// UA brand color for header
const UA_NAVY = 'hsl(210, 100%, 13%)';
const UA_GOLD = 'hsl(45, 100%, 42%)';

export default function ClinicalOversightPage() {
  const [selectedTile, setSelectedTile] = useState<ClinicalOversightTileId>('validation');
  const [lastValidatedScanId, setLastValidatedScanId] = useState<string | null>(null);

  const { validationOutput, isValidating, error, triggerValidation } = useClinicalOversight();
  const { validationInput, dataReady, latestScan, medications, calibrationHistory } = useClinicalOversightInput();

  // Auto-trigger: fires whenever a new scan lands in the store
  useEffect(() => {
    if (
      validationInput &&
      dataReady &&
      latestScan?.scanId &&
      latestScan.scanId !== lastValidatedScanId
    ) {
      triggerValidation(validationInput);
      setLastValidatedScanId(latestScan.scanId);
    }
  }, [validationInput, dataReady, latestScan?.scanId]);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-6 space-y-5">

        {/* Header */}
        <div
          className="rounded-xl p-5 flex items-center gap-4 shadow-md"
          style={{ backgroundColor: UA_NAVY }}
        >
          <div
            className="p-2.5 rounded-lg flex-shrink-0"
            style={{ backgroundColor: `${UA_GOLD}22`, border: `1.5px solid ${UA_GOLD}` }}
          >
            <ShieldCheck className="h-6 w-6" style={{ color: UA_GOLD }} />
          </div>
          <div>
            <h1 className="text-white font-bold text-lg leading-tight">Clinical Oversight Agent</h1>
            <p className="text-white/70 text-xs mt-0.5">
              8-dimension deterministic validation · Super User Access
            </p>
          </div>
        </div>

        {/* Tile Navigation */}
        <ClinicalOversightTileNav
          selectedTile={selectedTile}
          onTileSelect={setSelectedTile}
        />

        {/* Content Panel */}
        <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
          {selectedTile === 'validation' ? (
            <ValidationDashboard
              output={validationOutput}
              isValidating={isValidating}
              error={error}
              medications={medications}
              calibrationHistory={calibrationHistory}
              hasNoScanData={!latestScan}
            />
          ) : (
            <AuditDashboard />
          )}
        </div>

      </div>
    </div>
  );
}
