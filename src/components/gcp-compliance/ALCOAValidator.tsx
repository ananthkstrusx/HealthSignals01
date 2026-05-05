import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Shield, CheckCircle, AlertTriangle, XCircle, RefreshCw } from 'lucide-react';

interface ValidationResult {
  check: string;
  status: 'pass' | 'fail' | 'warning';
  details: string;
  record_count?: number;
}

const ALCOAValidator: React.FC = () => {
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastRun, setLastRun] = useState<Date | null>(null);

  useEffect(() => {
    runValidation();
  }, []);

  const runValidation = async () => {
    setLoading(true);
    try {
      const results: ValidationResult[] = [];

      // Check 1: Records have operator_id
      const { data: noOperatorRecords, error: e1 } = await supabase
        .from('alcoa_audit_logs')
        .select('id')
        .is('operator_id', null);

      results.push({
        check: 'Operator ID Present',
        status: noOperatorRecords?.length === 0 ? 'pass' : 'fail',
        details: noOperatorRecords?.length === 0
          ? 'All records have operator IDs'
          : `${noOperatorRecords?.length} records missing operator ID`,
        record_count: noOperatorRecords?.length,
      });

      // Check 2: Records have timestamps
      const { data: noTimestampRecords, error: e2 } = await supabase
        .from('alcoa_audit_logs')
        .select('id')
        .is('timestamp', null);

      results.push({
        check: 'Timestamp Present',
        status: noTimestampRecords?.length === 0 ? 'pass' : 'fail',
        details: noTimestampRecords?.length === 0
          ? 'All records have timestamps'
          : `${noTimestampRecords?.length} records missing timestamps`,
        record_count: noTimestampRecords?.length,
      });

      // Check 3: Records are immutable
      const { data: mutableRecords, error: e3 } = await supabase
        .from('alcoa_audit_logs')
        .select('id')
        .eq('immutable', false);

      results.push({
        check: 'Data Immutability',
        status: mutableRecords?.length === 0 ? 'pass' : 'warning',
        details: mutableRecords?.length === 0
          ? 'All audit logs are immutable'
          : `${mutableRecords?.length} records are mutable`,
        record_count: mutableRecords?.length,
      });

      // Check 4: Data hash present
      const { data: noHashRecords, error: e4 } = await supabase
        .from('alcoa_audit_logs')
        .select('id')
        .is('data_hash', null);

      results.push({
        check: 'Data Hash Present',
        status: noHashRecords?.length === 0 ? 'pass' : 'fail',
        details: noHashRecords?.length === 0
          ? 'All records have data hashes for integrity verification'
          : `${noHashRecords?.length} records missing data hash`,
        record_count: noHashRecords?.length,
      });

      // Check 5: Total audit log coverage
      const { count: totalLogs } = await supabase
        .from('alcoa_audit_logs')
        .select('*', { count: 'exact', head: true });

      results.push({
        check: 'Audit Trail Coverage',
        status: (totalLogs || 0) > 0 ? 'pass' : 'warning',
        details: `${totalLogs || 0} audit log entries recorded`,
        record_count: totalLogs || 0,
      });

      setValidationResults(results);
      setLastRun(new Date());

      const failedChecks = results.filter((r) => r.status === 'fail').length;
      if (failedChecks > 0) {
        toast({
          title: 'ALCOA+ Validation Issues',
          description: `${failedChecks} validation checks failed`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'ALCOA+ Validation Passed',
          description: 'All compliance checks passed successfully',
        });
      }
    } catch (error: any) {
      toast({
        title: 'Validation error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pass':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-600" />;
      case 'fail':
        return <XCircle className="h-5 w-5 text-red-600" />;
      default:
        return null;
    }
  };

  const passedChecks = validationResults.filter((r) => r.status === 'pass').length;
  const totalChecks = validationResults.length;
  const completionPercentage = totalChecks > 0 ? (passedChecks / totalChecks) * 100 : 0;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-6 w-6 text-purple-600" />
                ALCOA+ Compliance Validator
              </CardTitle>
              <CardDescription>
                Automated validation of Attributable, Legible, Contemporaneous, Original, and Accurate principles
              </CardDescription>
            </div>
            <Button onClick={runValidation} disabled={loading} className="gap-2">
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Run Validation
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-semibold">Compliance Score</span>
              <span className="text-sm text-muted-foreground">
                {passedChecks} / {totalChecks} checks passed
              </span>
            </div>
            <Progress value={completionPercentage} className="h-3" />
          </div>

          {lastRun && (
            <p className="text-sm text-muted-foreground">
              Last validation: {lastRun.toLocaleString()}
            </p>
          )}

          <div className="space-y-3">
            {validationResults.map((result, index) => (
              <Card key={index} className="border">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(result.status)}
                    <div className="flex-1">
                      <h4 className="font-semibold">{result.check}</h4>
                      <p className="text-sm text-muted-foreground mt-1">{result.details}</p>
                      {result.record_count !== undefined && (
                        <Badge variant="outline" className="mt-2">
                          {result.record_count} records
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border-dashed">
        <CardContent className="p-4">
          <h4 className="font-semibold mb-2">ALCOA+ Principles</h4>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li><strong>Attributable:</strong> All records have operator_id and user identification</li>
            <li><strong>Legible:</strong> Data stored in structured format with clear metadata</li>
            <li><strong>Contemporaneous:</strong> Timestamps recorded for all operations</li>
            <li><strong>Original:</strong> Data immutability enforced with versioning</li>
            <li><strong>Accurate:</strong> Data hash verification for integrity</li>
            <li><strong>Complete:</strong> 100% record traceability from ingestion to analysis</li>
            <li><strong>Consistent:</strong> Record count matches log count</li>
            <li><strong>Enduring:</strong> Long-term storage with retention policies</li>
            <li><strong>Available:</strong> Authorized access to audit trails</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

export default ALCOAValidator;
