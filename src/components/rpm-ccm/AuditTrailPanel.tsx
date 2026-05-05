
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, FileText, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export const AuditTrailPanel: React.FC = () => {
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const loadAuditLogs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('integration_audit_trails')
        .select(`
          *,
          rpm_ccm_referrals (
            referral_source,
            status
          )
        `)
        .order('timestamp', { ascending: false });

      if (error) throw error;
      setAuditLogs(data || []);
    } catch (error) {
      console.error('Error loading audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const createSampleAuditLogs = async () => {
    try {
      // Get existing referrals to link audit logs to
      const { data: referrals } = await supabase
        .from('rpm_ccm_referrals')
        .select('id')
        .limit(1);

      if (!referrals?.length) return;

      const sampleLogs = [
        {
          referral_id: referrals[0].id,
          event_name: 'Referral → RPM/CCM Activation',
          event_data: {
            workflow_step: 'ReferralParserNode',
            patient_id: 'pat_' + Date.now(),
            processed_fields: ['patient_info', 'diagnosis_codes', 'referral_request']
          },
          actors: ['Forecura', 'Lovable', 'ThoroughCare'],
          status: 'Complete'
        },
        {
          referral_id: referrals[0].id,
          event_name: 'Eligibility Check Completed',
          event_data: {
            workflow_step: 'EligibilityCheckNode',
            payer: 'Medicare',
            eligibility_result: 'Approved',
            services_approved: ['RPM', 'CCM']
          },
          actors: ['Lovable', 'ThoroughCare API'],
          status: 'Complete'
        },
        {
          referral_id: referrals[0].id,
          event_name: 'Care Plan Generated',
          event_data: {
            workflow_step: 'CarePlanTriggerNode',
            diagnosis_codes: ['E11.9', 'I10'],
            care_plan_template: 'Diabetes RPM + Hypertension CCM',
            goals_count: 5
          },
          actors: ['Lovable', 'ThoroughCare'],
          status: 'Complete'
        },
        {
          referral_id: referrals[0].id,
          event_name: 'Device Provisioning Initiated',
          event_data: {
            workflow_step: 'DeviceProvisionNode',
            devices: ['BP Cuff', 'Glucometer'],
            vendor: 'SMARTMETER',
            order_id: 'ORD_' + Date.now()
          },
          actors: ['ThoroughCare', 'SMARTMETER'],
          status: 'In Progress'
        },
        {
          referral_id: referrals[0].id,
          event_name: 'Billing Preparation Complete',
          event_data: {
            workflow_step: 'BillingPrepNode',
            cpt_codes: ['99453', '99454', '99490'],
            billing_amount: 126.83,
            billing_month: '2025-01'
          },
          actors: ['Lovable', 'ThoroughCare Billing'],
          status: 'Complete'
        }
      ];

      for (const log of sampleLogs) {
        await supabase
          .from('integration_audit_trails')
          .insert(log);
      }

      loadAuditLogs();
    } catch (error) {
      console.error('Error creating sample logs:', error);
    }
  };

  const filteredLogs = auditLogs.filter(log => {
    const matchesSearch = !searchTerm || 
      log.event_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.actors.some((actor: string) => actor.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'all' || log.status.toLowerCase() === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'complete': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'in progress': return <Clock className="h-4 w-4 text-blue-500" />;
      case 'error': return <AlertCircle className="h-4 w-4 text-red-500" />;
      default: return <FileText className="h-4 w-4 text-gray-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      complete: 'default',
      'in progress': 'secondary',
      error: 'destructive'
    } as const;
    return colors[status.toLowerCase() as keyof typeof colors] || 'outline';
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">Loading audit logs...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Audit Trail - AuditTrailNode
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1">
              <Input
                placeholder="Search events, actors, or details..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="complete">Complete</SelectItem>
                <SelectItem value="in progress">In Progress</SelectItem>
                <SelectItem value="error">Error</SelectItem>
              </SelectContent>
            </Select>
            {auditLogs.length === 0 && (
              <Button onClick={createSampleAuditLogs} variant="outline">
                Create Sample Logs
              </Button>
            )}
          </div>

          <div className="space-y-4">
            {filteredLogs.map((log) => (
              <Card key={log.id} className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(log.status)}
                    <div>
                      <h4 className="font-semibold">{log.event_name}</h4>
                      <p className="text-sm text-muted-foreground">
                        {new Date(log.timestamp).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <Badge variant={getStatusColor(log.status)}>
                    {log.status}
                  </Badge>
                </div>

                <div className="space-y-3">
                  <div>
                    <strong className="text-sm">Actors:</strong>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {log.actors.map((actor: string, index: number) => (
                        <Badge key={index} variant="outline">{actor}</Badge>
                      ))}
                    </div>
                  </div>

                  {log.event_data && Object.keys(log.event_data).length > 0 && (
                    <div>
                      <strong className="text-sm">Event Data:</strong>
                      <div className="mt-1 bg-muted p-3 rounded-lg">
                        <pre className="text-xs overflow-x-auto">
                          {JSON.stringify(log.event_data, null, 2)}
                        </pre>
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            ))}

            {filteredLogs.length === 0 && auditLogs.length > 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No audit logs match your search criteria.</p>
              </div>
            )}

            {auditLogs.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">
                  No audit logs found. Process some referrals or create sample logs to see audit trail.
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
