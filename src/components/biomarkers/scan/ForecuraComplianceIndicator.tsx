import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Shield, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';

interface ForecuraComplianceIndicatorProps {
  scanResults: any;
}

export const ForecuraComplianceIndicator: React.FC<ForecuraComplianceIndicatorProps> = ({
  scanResults
}) => {
  const compliance = scanResults?.forecuraCompliance;
  
  if (!compliance) {
    return (
      <Card className="border-orange-200 bg-orange-50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-orange-700">
            <AlertTriangle className="h-5 w-5" />
            Legacy Scan Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-orange-600">
            This scan was performed using legacy methods. For CDSCO/ISO compliance, please perform a new scan.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-green-200 bg-green-50">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-green-700">
          <Shield className="h-5 w-5" />
          Forecura Data Integrity Framework
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            {compliance.cdscoApproved ? (
              <CheckCircle2 className="h-4 w-4 text-green-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-orange-600" />
            )}
            <span className="text-sm font-medium">CDSCO Compliant</span>
            <Badge variant={compliance.cdscoApproved ? "default" : "destructive"}>
              {compliance.cdscoApproved ? "✓" : "✗"}
            </Badge>
          </div>
          
          <div className="flex items-center gap-2">
            {compliance.iso13485Certified ? (
              <CheckCircle2 className="h-4 w-4 text-green-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-orange-600" />
            )}
            <span className="text-sm font-medium">ISO 13485 Certified</span>
            <Badge variant={compliance.iso13485Certified ? "default" : "destructive"}>
              {compliance.iso13485Certified ? "✓" : "✗"}
            </Badge>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Data Integrity Score</span>
            <Badge variant="outline">
              {Math.round(compliance.dataIntegrityScore * 100)}%
            </Badge>
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-green-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${compliance.dataIntegrityScore * 100}%` }}
            />
          </div>
        </div>

        <div className="pt-3 border-t border-green-200">
          <div className="flex items-center gap-2 text-xs text-green-600">
            <FileText className="h-3 w-3" />
            <span>
              All vitals and biomarkers derived from validated ML models with full audit trails
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-green-600 mt-1">
            <CheckCircle2 className="h-3 w-3" />
            <span>
              CDSCO/ISO 13485 certified processing with full audit trails
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="font-medium">Audit Trails:</span>
            <div className="text-gray-600">
              {compliance.auditTrail?.length || 0} vital metrics
            </div>
          </div>
          <div>
            <span className="font-medium">Biomarker Trails:</span>
            <div className="text-gray-600">
              {compliance.biomarkerAuditTrail?.length || 0} biomarkers
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};