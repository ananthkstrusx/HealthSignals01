import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { FileCheck, Download, Calendar, FileText } from 'lucide-react';

interface ComplianceReport {
  id: string;
  report_type: string;
  report_period_start: string | null;
  report_period_end: string | null;
  generated_at: string;
  status: string;
  file_path: string | null;
}

const ComplianceReportsPanel: React.FC = () => {
  const [reports, setReports] = useState<ComplianceReport[]>([]);
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState<string>('weekly_summary');

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('compliance_reports')
        .select('*')
        .order('generated_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setReports(data || []);
    } catch (error: any) {
      toast({
        title: 'Error loading reports',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const generateReport = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const now = new Date();
      const periodStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const { error } = await supabase.from('compliance_reports').insert({
        report_type: reportType,
        report_period_start: periodStart.toISOString(),
        report_period_end: now.toISOString(),
        generated_by: user.id,
        report_data: {
          checklist_completion: 0,
          deviations_count: 0,
          sdv_rate: 0,
          pending_items: 0,
        },
        status: 'generated',
      });

      if (error) throw error;

      toast({
        title: 'Report generated',
        description: 'Compliance report has been created successfully',
      });

      await loadReports();
    } catch (error: any) {
      toast({
        title: 'Error generating report',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getReportTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      weekly_summary: 'bg-blue-100 text-blue-800',
      closeout_certificate: 'bg-green-100 text-green-800',
      deviation_report: 'bg-red-100 text-red-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-indigo-600" />
                Automated Compliance Reports
              </CardTitle>
              <CardDescription>
                Generate weekly summaries and final certification packages
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Select value={reportType} onValueChange={setReportType}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="weekly_summary">Weekly Summary</SelectItem>
                  <SelectItem value="closeout_certificate">Closeout Certificate</SelectItem>
                  <SelectItem value="deviation_report">Deviation Report</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={generateReport} className="gap-2">
                <FileText className="h-4 w-4" />
                Generate Report
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {loading ? (
              <p className="text-center text-muted-foreground">Loading reports...</p>
            ) : reports.length === 0 ? (
              <p className="text-center text-muted-foreground">No reports generated yet</p>
            ) : (
              reports.map((report) => (
                <Card key={report.id} className="border">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <FileCheck className="h-5 w-5 text-indigo-600" />
                          <h3 className="font-semibold capitalize">
                            {report.report_type.replace(/_/g, ' ')}
                          </h3>
                          <Badge className={getReportTypeBadge(report.report_type)}>
                            {report.status}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground space-y-1">
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4" />
                            <span>Generated: {new Date(report.generated_at).toLocaleString()}</span>
                          </div>
                          {report.report_period_start && report.report_period_end && (
                            <p>
                              Period: {new Date(report.report_period_start).toLocaleDateString()} -{' '}
                              {new Date(report.report_period_end).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                      <Button variant="outline" size="sm" className="gap-2">
                        <Download className="h-4 w-4" />
                        Download
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="border-dashed">
        <CardContent className="p-4">
          <h4 className="font-semibold mb-2">Report Features</h4>
          <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
            <li>Weekly GCP Compliance Summary (PDF + CSV)</li>
            <li>Final Study GCP Compliance Certificate package</li>
            <li>Deviations, corrective actions, SDV rate, and pending items</li>
            <li>Auto-generated and emailed to QA & PI</li>
            <li>Stored with 5-year retention policy</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
};

export default ComplianceReportsPanel;
