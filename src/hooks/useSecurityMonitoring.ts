/**
 * SECURITY FIX: React hook for continuous security monitoring
 */

import { useEffect, useCallback, useState } from 'react';
import { securityFramework, SecurityScanResult } from '@/utils/securityPreventionFramework';
import { complianceChecker } from '@/utils/securityComplianceChecker';
import { SecureDataLogger } from '@/utils/secureDataLogger';

export interface SecurityMonitoringState {
  lastScanResults: SecurityScanResult[];
  isScanning: boolean;
  criticalViolations: number;
  highViolations: number;
  lastScanTime?: Date;
  complianceScore: number;
}

export function useSecurityMonitoring(enableContinuousMonitoring = false) {
  const [state, setState] = useState<SecurityMonitoringState>({
    lastScanResults: [],
    isScanning: false,
    criticalViolations: 0,
    highViolations: 0,
    complianceScore: 0
  });

  const runSecurityScan = useCallback(async () => {
    setState(prev => ({ ...prev, isScanning: true }));
    
    try {
      // Run both security scan and compliance check
      const [scanResults, complianceResults] = await Promise.all([
        securityFramework.runSecurityScan(),
        complianceChecker.runComplianceCheck()
      ]);

      const criticalViolations = scanResults.filter(r => r.severity === 'CRITICAL').length;
      const highViolations = scanResults.filter(r => r.severity === 'HIGH').length;
      
      // Calculate compliance score (percentage of passed checks)
      const passedChecks = complianceResults.filter(r => r.passed).length;
      const complianceScore = Math.round((passedChecks / complianceResults.length) * 100);

      setState({
        lastScanResults: scanResults,
        isScanning: false,
        criticalViolations,
        highViolations,
        lastScanTime: new Date(),
        complianceScore
      });

      // Log security status
      SecureDataLogger.info('Security monitoring completed', {
        scanResultsCount: scanResults.length,
        criticalViolations,
        highViolations,
        complianceScore,
        complianceResults: complianceResults.length
      }, {
        component: 'SecurityMonitoring',
        operation: 'security_scan'
      });

    } catch (error) {
      SecureDataLogger.error('Security monitoring failed', error, {
        component: 'SecurityMonitoring',
        operation: 'security_scan_error'
      });
      
      setState(prev => ({ ...prev, isScanning: false }));
    }
  }, []);

  const validateCriticalSecurity = useCallback(async (): Promise<boolean> => {
    try {
      return await complianceChecker.validateCriticalSecurity();
    } catch (error) {
      SecureDataLogger.error('Critical security validation failed', error);
      return false;
    }
  }, []);

  useEffect(() => {
    // Run initial security scan
    runSecurityScan();

    // Set up continuous monitoring if enabled
    if (enableContinuousMonitoring) {
      securityFramework.startContinuousMonitoring().catch(error => {
        SecureDataLogger.error('Failed to start continuous security monitoring', error);
      });
    }
  }, [runSecurityScan, enableContinuousMonitoring]);

  return {
    ...state,
    runSecurityScan,
    validateCriticalSecurity,
    securityFramework,
    complianceChecker
  };
}

export default useSecurityMonitoring;