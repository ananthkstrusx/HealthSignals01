
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Shield, 
  Eye, 
  FileText, 
  Clock, 
  Users, 
  Download,
  CheckCircle,
  AlertTriangle,
  Lock,
  Key
} from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const CompliancePrivacy: React.FC = () => {
  const [selectedTimeframe, setSelectedTimeframe] = useState('last-30-days');

  // Mock consent data
  const consentMetrics = {
    totalUsers: 2847,
    optedIn: 2654,
    withdrawn: 98,
    partialConsent: 95,
    optInRate: 93.2,
    withdrawalRate: 3.4
  };

  const consentBreakdown = [
    { category: 'Full Data Access', count: 2456, percentage: 86.3 },
    { category: 'Health Metrics Only', count: 198, percentage: 7.0 },
    { category: 'Partial Consent', count: 95, percentage: 3.3 },
    { category: 'Withdrawn', count: 98, percentage: 3.4 }
  ];

  const accessLogs = [
    {
      id: 1,
      user: 'Dr. Sarah Johnson',
      role: 'Clinical Coordinator',
      accessType: 'Individual Health Report',
      dataAccessed: 'Patient ID: ***4567',
      timestamp: '2024-01-15T14:30:00Z',
      purpose: 'Risk assessment review',
      status: 'Authorized'
    },
    {
      id: 2,
      user: 'Michael Chen',
      role: 'HR Administrator',
      accessType: 'Aggregated Dashboard',
      dataAccessed: 'Department Analytics',
      timestamp: '2024-01-15T13:45:00Z',
      purpose: 'Monthly wellness report',
      status: 'Authorized'
    },
    {
      id: 3,
      user: 'Dr. Amanda Rodriguez',
      role: 'Chief Medical Officer',
      accessType: 'Cohort Analysis',
      dataAccessed: 'High-risk group data',
      timestamp: '2024-01-15T11:20:00Z',
      purpose: 'Intervention planning',
      status: 'Authorized'
    },
    {
      id: 4,
      user: 'System Automated',
      role: 'System',
      accessType: 'Automated Alert',
      dataAccessed: 'Aggregated risk scores',
      timestamp: '2024-01-15T10:15:00Z',
      purpose: 'Risk threshold monitoring',
      status: 'Automated'
    }
  ];

  const dataRetentionPolicies = [
    { dataType: 'Health Metrics', retentionPeriod: '7 years', lastReview: '2024-01-01', status: 'Compliant' },
    { dataType: 'Consent Records', retentionPeriod: 'Indefinite', lastReview: '2024-01-01', status: 'Compliant' },
    { dataType: 'Access Logs', retentionPeriod: '3 years', lastReview: '2023-12-15', status: 'Compliant' },
    { dataType: 'Aggregate Reports', retentionPeriod: '5 years', lastReview: '2024-01-10', status: 'Compliant' },
    { dataType: 'Biometric Data', retentionPeriod: '5 years', lastReview: '2023-11-20', status: 'Review Due' }
  ];

  const complianceChecklist = [
    { item: 'HIPAA Compliance Assessment', status: 'completed', lastCheck: '2024-01-01' },
    { item: 'GDPR Data Processing Review', status: 'completed', lastCheck: '2024-01-05' },
    { item: 'Consent Management Audit', status: 'completed', lastCheck: '2024-01-10' },
    { item: 'Data Encryption Verification', status: 'completed', lastCheck: '2024-01-12' },
    { item: 'Access Control Review', status: 'pending', lastCheck: '2023-12-01' },
    { item: 'Third-party Integration Audit', status: 'pending', lastCheck: '2023-11-15' }
  ];

  const exportAccessLogs = () => {
    console.log('Exporting access logs...');
  };

  const generateComplianceReport = () => {
    console.log('Generating compliance report...');
  };

  return (
    <div className="space-y-6">
      {/* Compliance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Consent Rate</p>
                <p className="text-2xl font-bold">{consentMetrics.optInRate}%</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Active Users</p>
                <p className="text-2xl font-bold">{consentMetrics.optedIn.toLocaleString()}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Withdrawals</p>
                <p className="text-2xl font-bold">{consentMetrics.withdrawn}</p>
              </div>
              <AlertTriangle className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Compliance Score</p>
                <p className="text-2xl font-bold">98%</p>
              </div>
              <Shield className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="consent" className="space-y-6">
        <TabsList className="grid grid-cols-4 w-full">
          <TabsTrigger value="consent" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Consent Dashboard
          </TabsTrigger>
          <TabsTrigger value="access" className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Access Logs
          </TabsTrigger>
          <TabsTrigger value="retention" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Data Retention
          </TabsTrigger>
          <TabsTrigger value="audit" className="flex items-center gap-2">
            <FileText className="h-4 w-4" />
            Audit Trail
          </TabsTrigger>
        </TabsList>

        <TabsContent value="consent" className="space-y-6">
          {/* Consent Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Consent Status Distribution
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {consentBreakdown.map((item, index) => (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">{item.category}</span>
                      <div className="text-right">
                        <span className="text-sm font-medium">{item.count.toLocaleString()}</span>
                        <span className="text-xs text-muted-foreground ml-2">({item.percentage}%)</span>
                      </div>
                    </div>
                    <Progress value={item.percentage} className="h-2" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Recent Consent Changes */}
          <Card>
            <CardHeader>
              <CardTitle>Recent Consent Changes</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 border rounded-lg">
                  <div>
                    <span className="font-medium">5 users opted in</span>
                    <p className="text-sm text-muted-foreground">Full data access consent</p>
                  </div>
                  <span className="text-xs text-muted-foreground">Today</span>
                </div>
                <div className="flex justify-between items-center p-3 border rounded-lg">
                  <div>
                    <span className="font-medium">2 users modified consent</span>
                    <p className="text-sm text-muted-foreground">Changed to health metrics only</p>
                  </div>
                  <span className="text-xs text-muted-foreground">Yesterday</span>
                </div>
                <div className="flex justify-between items-center p-3 border rounded-lg">
                  <div>
                    <span className="font-medium">1 user withdrew consent</span>
                    <p className="text-sm text-muted-foreground">Complete data deletion requested</p>
                  </div>
                  <span className="text-xs text-muted-foreground">2 days ago</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="access" className="space-y-6">
          {/* Access Controls */}
          <div className="flex justify-between items-center">
            <Alert className="flex-1 mr-4">
              <Key className="h-4 w-4" />
              <AlertDescription>
                All data access is logged and monitored. Only authorized personnel with valid reasons can access individual data.
              </AlertDescription>
            </Alert>
            <Button onClick={exportAccessLogs} className="flex items-center gap-2">
              <Download className="h-4 w-4" />
              Export Logs
            </Button>
          </div>

          {/* Access Logs Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Recent Access Log Entries
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3">User</th>
                      <th className="text-left p-3">Role</th>
                      <th className="text-left p-3">Access Type</th>
                      <th className="text-left p-3">Data Accessed</th>
                      <th className="text-left p-3">Purpose</th>
                      <th className="text-left p-3">Time</th>
                      <th className="text-left p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accessLogs.map((log) => (
                      <tr key={log.id} className="border-b hover:bg-muted/50">
                        <td className="p-3 font-medium">{log.user}</td>
                        <td className="p-3">{log.role}</td>
                        <td className="p-3">{log.accessType}</td>
                        <td className="p-3 font-mono text-sm">{log.dataAccessed}</td>
                        <td className="p-3">{log.purpose}</td>
                        <td className="p-3 text-sm">
                          {new Date(log.timestamp).toLocaleString()}
                        </td>
                        <td className="p-3">
                          <Badge variant={log.status === 'Authorized' ? 'default' : 'secondary'}>
                            {log.status}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="retention" className="space-y-6">
          {/* Data Retention Policies */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Data Retention Policies
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-3">Data Type</th>
                      <th className="text-left p-3">Retention Period</th>
                      <th className="text-left p-3">Last Review</th>
                      <th className="text-left p-3">Status</th>
                      <th className="text-left p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dataRetentionPolicies.map((policy, index) => (
                      <tr key={index} className="border-b hover:bg-muted/50">
                        <td className="p-3 font-medium">{policy.dataType}</td>
                        <td className="p-3">{policy.retentionPeriod}</td>
                        <td className="p-3">{new Date(policy.lastReview).toLocaleDateString()}</td>
                        <td className="p-3">
                          <Badge variant={policy.status === 'Compliant' ? 'default' : 'destructive'}>
                            {policy.status}
                          </Badge>
                        </td>
                        <td className="p-3">
                          <Button size="sm" variant="outline">
                            {policy.status === 'Review Due' ? 'Review Now' : 'Update'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit" className="space-y-6">
          {/* Compliance Checklist */}
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Compliance Audit Checklist
                </CardTitle>
                <Button onClick={generateComplianceReport} className="flex items-center gap-2">
                  <Download className="h-4 w-4" />
                  Generate Report
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {complianceChecklist.map((item, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {item.status === 'completed' ? (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      ) : (
                        <Clock className="h-5 w-5 text-orange-500" />
                      )}
                      <div>
                        <span className="font-medium">{item.item}</span>
                        <p className="text-sm text-muted-foreground">
                          Last checked: {new Date(item.lastCheck).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Badge variant={item.status === 'completed' ? 'default' : 'secondary'}>
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Compliance Score Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">HIPAA Compliance</span>
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  </div>
                  <Progress value={100} className="h-2" />
                  <p className="text-xs text-muted-foreground">100% compliant</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">GDPR Compliance</span>
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  </div>
                  <Progress value={98} className="h-2" />
                  <p className="text-xs text-muted-foreground">98% compliant</p>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">SOC 2 Compliance</span>
                    <AlertTriangle className="h-4 w-4 text-orange-500" />
                  </div>
                  <Progress value={85} className="h-2" />
                  <p className="text-xs text-muted-foreground">85% compliant</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CompliancePrivacy;
