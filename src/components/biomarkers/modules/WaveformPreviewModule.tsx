
import React from "react";
import { ECGWaveform } from "../ECGWaveform";

export const WaveformPreviewModule: React.FC = () => (
  <div>
    <div className="font-semibold mb-2">Real-time Waveform Preview</div>
    <ECGWaveform isActive={true} />
  </div>
);
