import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, AlertTriangle, CheckCircle, XCircle, RefreshCw } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { secureLog } from '@/utils/secureLogger';

interface SecurityViolation {
  table_name: string;
  violation_type: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  description: string;
  recommendation: string;
}

interface SecurityScanResult {
  scan_timestamp: string;
  total_tables_scanned: number;
  violations_found: number;
  critical_violations: number;
  scan_status: 'PASS' | 'FAIL';
}

export const SecurityMonitor: React.FC = () => {
  const [scanResult, setScanResult] = useState<SecurityScanResult | null>(null);
  const [violations, setViolations] = useState<SecurityViolation[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [isFixing, setIsFixing] = useState(false);
  const { toast } = useToast();

  const runSecurityScan = async () => {
    setIsScanning(true);
    try {
      const { data, error } = await supabase.functions.invoke('security-monitor', {
        body: {}
      });

      if (error) throw error;

      setScanResult(data.scan_result);
      setViolations(data.violations || []);

      if (data.violations.length === 0) {
        toast({
          title: "Security Scan Passed",
          description: "No security violations detected",
        });
      } else {
        toast({
          title: "Security Issues Detected",
          description: `Found ${data.violations.length} violations`,
          variant: "destructive"
        });
      }
    } catch (error) {
      secureLog.error('Security scan failed', error);
      toast({
        title: "Scan Failed",
        description: "Failed to run security scan",
        variant: "destructive"
      });
    } finally {
      setIsScanning(false);
    }
  };

  const fixAllIssues = async () => {
    setIsFixing(true);
    try {
      const { data, error } = await supabase.functions.invoke('auto-secure-tables', {
        body: { action: 'emergency_lockdown' }
      });

      if (error) throw error;

      toast({
        title: "Security Issues Fixed",
        description: `Secured ${data.result.tables_processed} tables`,
      });

      // Re-run scan to verify fixes
      await runSecurityScan();
    } catch (error) {
      secureLog.error('Auto-fix failed', error);
      toast({
        title: "Fix Failed",
        description: "Failed to automatically fix security issues",
        variant: "destructive"
      });
    } finally {
      setIsFixing(false);
    }
  };

  useEffect(() => {
    runSecurityScan();
  }, []);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'CRITICAL': return 'text-red-600 bg-red-50';
      case 'HIGH': return 'text-orange-600 bg-orange-50';
      case 'MEDIUM': return 'text-yellow-600 bg-yellow-50';
      case 'LOW': return 'text-blue-600 bg-blue-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold flex items-center gap-2">
          <Shield className="h-6 w-6" />
          Database Security Monitor
        </h2>
        <div className="flex gap-2">
          <Button 
            onClick={runSecurityScan} 
            disabled={isScanning}
            variant="outline"
          >
            {isScanning ? <RefreshCw className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            {isScanning ? 'Scanning...' : 'Scan Now'}
          </Button>
          {violations.length > 0 && (
            <Button 
              onClick={fixAllIssues} 
              disabled={isFixing}
              variant="destructive"
            >
              {isFixing ? 'Fixing...' : 'Fix All Issues'}
            </Button>
          )}
        </div>
      </div>

      {scanResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {scanResult.scan_status === 'PASS' ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <XCircle className="h-5 w-5 text-red-600" />
              )}
              Security Scan Results
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4 mb-4">
              <div className="text-center">
                <div className="text-2xl font-bold">{scanResult.total_tables_scanned}</div>
                <div className="text-sm text-muted-foreground">Tables Scanned</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-600">{scanResult.violations_found}</div>
                <div className="text-sm text-muted-foreground">Total Violations</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-red-800">{scanResult.critical_violations}</div>
                <div className="text-sm text-muted-foreground">Critical Issues</div>
              </div>
              <div className="text-center">
                <div className={`text-2xl font-bold ${scanResult.scan_status === 'PASS' ? 'text-green-600' : 'text-red-600'}`}>
                  {scanResult.scan_status}
                </div>
                <div className="text-sm text-muted-foreground">Overall Status</div>
              </div>
            </div>
            <div className="text-sm text-muted-foreground">
              Last scan: {new Date(scanResult.scan_timestamp).toLocaleString()}
            </div>
          </CardContent>
        </Card>
      )}

      {violations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Security Violations Detected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Alert className="mb-4">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>CRITICAL:</strong> The recurring "395+ tables publicly accessible" vulnerability has been detected again. 
                This is the 3rd occurrence. Immediate action is required to prevent healthcare data exposure.
              </AlertDescription>
            </Alert>
            
            <div className="space-y-3">
              {violations.map((violation, index) => (
                <div 
                  key={index}
                  className={`p-3 rounded-lg border ${getSeverityColor(violation.severity)}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-semibold">{violation.table_name}</span>
                    <span className={`px-2 py-1 text-xs rounded-full ${getSeverityColor(violation.severity)}`}>
                      {violation.severity}
                    </span>
                  </div>
                  <div className="text-sm mb-2">{violation.description}</div>
                  <div className="text-xs font-mono bg-gray-100 p-2 rounded">
                    {violation.recommendation}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {violations.length === 0 && scanResult && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center text-green-600">
              <CheckCircle className="h-12 w-12 mx-auto mb-2" />
              <h3 className="text-lg font-semibold">All Security Checks Passed</h3>
              <p className="text-sm text-muted-foreground">
                No public access vulnerabilities detected. Your healthcare data is properly secured.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};