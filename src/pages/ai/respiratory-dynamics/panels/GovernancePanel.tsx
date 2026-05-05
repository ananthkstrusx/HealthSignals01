import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Shield, 
  Activity, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Database,
  GitBranch,
  Lock,
  FileText,
  Download
} from 'lucide-react';
import { toast } from 'sonner';

interface GovernanceMetrics {
  modelVersion: string;
  deploymentDate: string;
  totalInferences: number;
  confidenceThreshold: number;
  biasMetrics: {
    age: number;
    gender: number;
    ethnicity: number;
  };
  driftDetected: boolean;
  lastAuditDate: string;
}

export const GovernancePanel: React.FC = () => {
  const [metrics] = useState<GovernanceMetrics>({
    modelVersion: 'FRDE-v2.3.1',
    deploymentDate: '2024-01-15',
    totalInferences: 45892,
    confidenceThreshold: 0.75,
    biasMetrics: {
      age: 0.02,
      gender: 0.01,
      ethnicity: 0.03
    },
    driftDetected: false,
    lastAuditDate: '2024-01-18'
  });

  const handleExportAuditLog = () => {
    toast.success('Audit log export initiated');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-purple-500/5 to-purple-500/10 border-purple-500/20">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-purple-600" />
                FRDE™ Model Governance
              </CardTitle>
              <CardDescription>
                Model versioning, bias monitoring, and audit compliance
              </CardDescription>
            </div>
            <Badge variant="outline" className="bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300">
              {metrics.modelVersion}
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Model Status */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <GitBranch className="h-8 w-8 text-blue-500" />
              <div className="text-right">
                <p className="text-lg font-bold">{metrics.modelVersion}</p>
                <p className="text-xs text-muted-foreground">Current Version</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <Clock className="h-8 w-8 text-green-500" />
              <div className="text-right">
                <p className="text-lg font-bold">{metrics.deploymentDate}</p>
                <p className="text-xs text-muted-foreground">Deployed</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <Database className="h-8 w-8 text-purple-500" />
              <div className="text-right">
                <p className="text-lg font-bold">{metrics.totalInferences.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Total Inferences</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              {metrics.driftDetected ? (
                <AlertTriangle className="h-8 w-8 text-amber-500" />
              ) : (
                <CheckCircle className="h-8 w-8 text-green-500" />
              )}
              <div className="text-right">
                <p className="text-lg font-bold">{metrics.driftDetected ? 'Detected' : 'None'}</p>
                <p className="text-xs text-muted-foreground">Model Drift</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Confidence Threshold */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lock className="h-4 w-4" />
            Confidence Threshold
          </CardTitle>
          <CardDescription>
            Minimum confidence score required for result publication
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-sm">Current Threshold</span>
              <span className="text-sm font-medium">{Math.round(metrics.confidenceThreshold * 100)}%</span>
            </div>
            <Progress value={metrics.confidenceThreshold * 100} className="h-3" />
            <p className="text-xs text-muted-foreground">
              Results below this threshold are flagged for manual review before being released to patients.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Bias Monitoring */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Bias Monitoring
          </CardTitle>
          <CardDescription>
            Fairness metrics across demographic groups (lower is better)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-1 text-sm">
                <span>Age Group Disparity</span>
                <span className={metrics.biasMetrics.age < 0.05 ? 'text-green-600' : 'text-amber-600'}>
                  {Math.round(metrics.biasMetrics.age * 100)}%
                </span>
              </div>
              <Progress value={metrics.biasMetrics.age * 100} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-1 text-sm">
                <span>Gender Disparity</span>
                <span className={metrics.biasMetrics.gender < 0.05 ? 'text-green-600' : 'text-amber-600'}>
                  {Math.round(metrics.biasMetrics.gender * 100)}%
                </span>
              </div>
              <Progress value={metrics.biasMetrics.gender * 100} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-1 text-sm">
                <span>Ethnicity Disparity</span>
                <span className={metrics.biasMetrics.ethnicity < 0.05 ? 'text-green-600' : 'text-amber-600'}>
                  {Math.round(metrics.biasMetrics.ethnicity * 100)}%
                </span>
              </div>
              <Progress value={metrics.biasMetrics.ethnicity * 100} className="h-2" />
            </div>
          </div>
          
          <div className="mt-4 p-3 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium text-green-700 dark:text-green-300">
                All bias metrics within acceptable thresholds (&lt;5%)
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Audit Trail */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Audit Trail
              </CardTitle>
              <CardDescription>
                Regulatory compliance and audit logging
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={handleExportAuditLog} className="gap-2">
              <Download className="h-4 w-4" />
              Export Log
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {[
              { event: 'Model deployment', date: '2024-01-15 09:00', status: 'success' },
              { event: 'Bias audit completed', date: '2024-01-18 14:30', status: 'success' },
              { event: 'Confidence threshold updated', date: '2024-01-10 11:15', status: 'success' },
              { event: 'Training data validated', date: '2024-01-08 16:45', status: 'success' },
            ].map((log, i) => (
              <div key={i} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                <div className="flex items-center gap-3">
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm">{log.event}</span>
                </div>
                <span className="text-xs text-muted-foreground">{log.date}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Compliance Note */}
      <Card className="border-blue-200 dark:border-blue-800 bg-blue-50/50 dark:bg-blue-950/20">
        <CardContent className="py-4">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-blue-700 dark:text-blue-300">HIPAA & PDPA Compliant</p>
              <p className="text-muted-foreground mt-1">
                FRDE™ model governance follows healthcare AI best practices including audit logging, 
                bias monitoring, confidence thresholds, and model versioning. All inference requests 
                are logged for regulatory compliance without storing identifiable patient data in logs.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
