import {
  TwinConfidencePanel,
  TwinStatusPanel,
  ChangeSinceLastScanPanel,
  WhatWereWatchingPanel,
  RecoveryVsStrainPanel,
  CircadianAlignmentPanel,
  SignalReliabilityPanel,
  GentleGuidancePanel,
} from "../panels/Intelligence";

// Panel dock that displays intelligence panels in a responsive grid
// Non-breaking: sits alongside existing tabs/panels
export function PanelDock() {
  return (
    <div className="space-y-4">
      {/* Row 1: Status & Confidence */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <TwinStatusPanel />
        <TwinConfidencePanel />
      </div>

      {/* Row 2: Changes & Watching */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ChangeSinceLastScanPanel />
        <WhatWereWatchingPanel />
      </div>

      {/* Row 3: Balance & Rhythm */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <RecoveryVsStrainPanel />
        <CircadianAlignmentPanel />
      </div>

      {/* Row 4: Quality & Guidance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <SignalReliabilityPanel />
        <GentleGuidancePanel />
      </div>
    </div>
  );
}
