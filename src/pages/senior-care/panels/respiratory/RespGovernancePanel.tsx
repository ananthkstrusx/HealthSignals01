import { Shield, FileText, Clock, AlertTriangle, CheckCircle, Download, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function RespGovernancePanel() {
  // Mock governance data
  const governanceData = {
    modelVersion: '2.4.1',
    deploymentDate: '2024-01-10',
    totalInferences: 45892,
    confidenceThreshold: 0.75,
    biasMetrics: {
      age: 'Within tolerance',
      gender: 'Within tolerance',
      ethnicity: 'Monitoring required'
    },
    driftDetection: 'No significant drift',
    auditTrail: [
      { date: '2024-01-15 10:30', action: 'Model inference', user: 'System', status: 'success' },
      { date: '2024-01-15 09:45', action: 'Bias check completed', user: 'System', status: 'success' },
      { date: '2024-01-14 16:20', action: 'Model retraining', user: 'admin@forecura.ai', status: 'success' },
      { date: '2024-01-14 14:00', action: 'Threshold adjustment', user: 'admin@forecura.ai', status: 'success' },
    ]
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-slate-500/10 to-gray-500/10 border-slate-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-slate-600" />
                Model Governance
              </CardTitle>
              <CardDescription>
                FRDE™ compliance, audit trail, and bias monitoring
              </CardDescription>
            </div>
            <Badge className="bg-slate-100 text-slate-700">Super User Only</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Model Overview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <p className="text-xl font-bold">v{governanceData.modelVersion}</p>
                <p className="text-xs text-muted-foreground">Model Version</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <p className="text-xl font-bold">{governanceData.deploymentDate}</p>
                <p className="text-xs text-muted-foreground">Deployed</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <p className="text-xl font-bold">{governanceData.totalInferences.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">Inferences</p>
              </CardContent>
            </Card>
            <Card className="bg-muted/30">
              <CardContent className="p-4 text-center">
                <p className="text-xl font-bold">{(governanceData.confidenceThreshold * 100)}%</p>
                <p className="text-xs text-muted-foreground">Conf. Threshold</p>
              </CardContent>
            </Card>
          </div>

          {/* Bias Metrics */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" />
                Bias Metrics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {Object.entries(governanceData.biasMetrics).map(([category, status]) => (
                <div key={category} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                  <span className="capitalize font-medium text-sm">{category}</span>
                  <Badge className={status === 'Within tolerance' 
                    ? 'bg-green-100 text-green-700' 
                    : 'bg-yellow-100 text-yellow-700'
                  }>
                    {status === 'Within tolerance' 
                      ? <CheckCircle className="h-3 w-3 mr-1" /> 
                      : <AlertTriangle className="h-3 w-3 mr-1" />
                    }
                    {status}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Drift Detection */}
          <Card className="bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-800">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-6 w-6 text-green-600" />
                <div>
                  <h4 className="font-semibold text-sm">Model Drift Detection</h4>
                  <p className="text-xs text-muted-foreground">{governanceData.driftDetection}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Audit Trail */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base flex items-center gap-2">
                  <FileText className="h-4 w-4" />
                  Audit Trail
                </CardTitle>
                <Button variant="outline" size="sm">
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {governanceData.auditTrail.map((entry, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-muted/30 rounded-lg text-sm">
                    <div className="flex items-center gap-3">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <div>
                        <p className="font-medium">{entry.action}</p>
                        <p className="text-xs text-muted-foreground">{entry.user}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge className="bg-green-100 text-green-700">{entry.status}</Badge>
                      <p className="text-xs text-muted-foreground mt-1">{entry.date}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}