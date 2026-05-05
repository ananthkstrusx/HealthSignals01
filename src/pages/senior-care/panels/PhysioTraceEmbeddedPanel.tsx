/**
 * PhysioTrace Embedded Panel
 * Wraps the full PhysioTrace module inside the Senior Care Hub
 */

import React from 'react';
import PTIPage from '@/pages/pti/PTIPage';

export function PhysioTraceEmbeddedPanel() {
  return (
    <div className="animate-fade-in">
      <PTIPage />
    </div>
  );
}
