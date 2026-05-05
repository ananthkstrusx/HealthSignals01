import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Download, Eye, EyeOff, FileText } from 'lucide-react';
import { VisibilityAuthorizationPanel } from './VisibilityAuthorizationPanel';
import ReactMarkdown from 'react-markdown';

interface ReportViewerProps {
  report: any;
  canAuthorizeVisibility?: boolean;
}

export const ReportViewer = ({ report, canAuthorizeVisibility }: ReportViewerProps) => {
  const [showVisibilityPanel, setShowVisibilityPanel] = useState(false);

  const formatReportType = (type: string) => {
    return type.split('_').map(word => 
      word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
  };

  const exportToPDF = () => {
    // This would integrate with a PDF library
    console.log('Export to PDF', report);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                {formatReportType(report.report_type)}
              </CardTitle>
              <CardDescription>
                Generated on {new Date(report.created_at).toLocaleDateString()} at{' '}
                {new Date(report.created_at).toLocaleTimeString()}
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={report.visible_to_patient ? "default" : "secondary"}>
                {report.visible_to_patient ? (
                  <>
                    <Eye className="h-3 w-3 mr-1" />
                    Visible to Patient
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3 w-3 mr-1" />
                    Not Visible
                  </>
                )}
              </Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex gap-4">
            <Button variant="outline" onClick={exportToPDF}>
              <Download className="h-4 w-4 mr-2" />
              Export PDF
            </Button>
            {canAuthorizeVisibility && (
              <Button
                variant="outline"
                onClick={() => setShowVisibilityPanel(!showVisibilityPanel)}
              >
                Manage Visibility
              </Button>
            )}
          </div>

          {showVisibilityPanel && canAuthorizeVisibility && (
            <VisibilityAuthorizationPanel
              reportId={report.id}
              patientId={report.patient_id}
              currentVisibility={report.visible_to_patient}
            />
          )}

          <Separator />

          <div className="prose dark:prose-invert max-w-none">
            <h2>Report Summary</h2>
            {report.report_content?.summary && (
              <ReactMarkdown>{report.report_content.summary}</ReactMarkdown>
            )}

            <Separator className="my-6" />

            <h2>Formatted Report</h2>
            {report.report_content?.formattedReport && (
              <ReactMarkdown>{report.report_content.formattedReport}</ReactMarkdown>
            )}

            {report.report_content?.narrative && (
              <>
                <Separator className="my-6" />
                <h2>Patient-Friendly Narrative</h2>
                <ReactMarkdown>{report.report_content.narrative}</ReactMarkdown>
              </>
            )}

            {report.report_content?.validation && (
              <>
                <Separator className="my-6" />
                <h2>Validation Results</h2>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="font-medium mb-2">
                    Compliant: {report.report_content.validation.compliant ? 'Yes' : 'No'}
                  </p>
                  {report.report_content.validation.issues?.length > 0 && (
                    <div className="mt-2">
                      <p className="font-medium mb-1">Issues:</p>
                      <ul className="list-disc list-inside space-y-1">
                        {report.report_content.validation.issues.map((issue: string, i: number) => (
                          <li key={i}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          <Separator />

          <div className="text-sm text-muted-foreground">
            <p>Report ID: {report.id}</p>
            {report.authorized_by && (
              <p>Authorized by: {report.authorized_by} on{' '}
                {new Date(report.authorization_timestamp).toLocaleString()}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
