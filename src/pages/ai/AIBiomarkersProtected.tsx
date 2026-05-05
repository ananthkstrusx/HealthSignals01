import React, { useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import AIBiomarkersPanels from '@/pages/ai/biomarkers/AIBiomarkersPanels';

/**
 * Protected wrapper for AI Biomarkers with critical operation detection
 */
const AIBiomarkersProtected: React.FC = () => {
  const { extendSession } = useAuth();

  useEffect(() => {
    // Mark this page as having critical operations
    document.body.setAttribute('data-critical-operation', 'true');
    document.body.setAttribute('data-scan-active', 'true');

    // Extend session when entering biomarkers page
    if (extendSession) {
      extendSession();
    }

    return () => {
      // Clean up critical operation markers
      document.body.removeAttribute('data-critical-operation');
      document.body.removeAttribute('data-scan-active');
    };
  }, [extendSession]);

  // Add scan detection for active measurements
  useEffect(() => {
    const handleScanStart = () => {
      document.body.setAttribute('data-scanning', 'true');
      if (extendSession) {
        extendSession();
      }
    };

    const handleScanEnd = () => {
      document.body.removeAttribute('data-scanning');
    };

    // Listen for custom scan events
    document.addEventListener('biomarker-scan-start', handleScanStart);
    document.addEventListener('biomarker-scan-end', handleScanEnd);
    
    // Also listen for SDK execution events
    document.addEventListener('sdk-execution-start', handleScanStart);
    document.addEventListener('sdk-execution-end', handleScanEnd);

    return () => {
      document.removeEventListener('biomarker-scan-start', handleScanStart);
      document.removeEventListener('biomarker-scan-end', handleScanEnd);
      document.removeEventListener('sdk-execution-start', handleScanStart);
      document.removeEventListener('sdk-execution-end', handleScanEnd);
    };
  }, [extendSession]);

  return <AIBiomarkersPanels />;
};

export default AIBiomarkersProtected;
