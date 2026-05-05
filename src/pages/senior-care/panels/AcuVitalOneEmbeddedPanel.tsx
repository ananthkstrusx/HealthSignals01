/**
 * AcuVital One Embedded Panel
 * Wraps the full AcuVital One module inside the Senior Care Hub
 */

import React from 'react';
import { AcuVitalProvider } from '@/pages/vital-signals/context/AcuVitalContext';
import AcuVitalOnePage from '@/pages/vital-signals/AcuVitalOnePage';

export function AcuVitalOneEmbeddedPanel() {
  return (
    <div className="animate-fade-in">
      <AcuVitalProvider>
        <AcuVitalOneContentEmbed />
      </AcuVitalProvider>
    </div>
  );
}

// We import the default export which already wraps with AcuVitalProvider,
// so we use a lazy approach: render the page directly
function AcuVitalOneContentEmbed() {
  // AcuVitalOnePage default export wraps with provider, but we already have one.
  // Import the named content export instead.
  // Since AcuVitalOneContent is not exported, we render the full page.
  // The AcuVitalProvider above will be the active one since AcuVitalOnePage
  // wraps its own provider - nested providers are fine, inner wins.
  return <AcuVitalOnePage />;
}
