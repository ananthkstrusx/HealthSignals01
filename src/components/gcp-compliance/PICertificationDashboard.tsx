import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Award, CheckCircle, FileText, Download, QrCode } from 'lucide-react';

interface Certification {
  id: string;
  completion_percentage: number;
  training_complete: boolean;
  sdv_complete: boolean;
  deviations_resolved: boolean;
  ae_logs_complete: boolean;
  status: string;
  digital_signature: string | null;
  certificate_file_path: string | null;
}

const PICertificationDashboard: React.FC = () => {
  const [certification, setCertification] = useState<Certification | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadCertification();
  }, []);

  const loadCertification = async () => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('pi_certifications')
        .select('*')
        .eq('pi_id', user.id)
        .maybeSingle();

      if (error) throw error;
      setCertification(data);
    } catch (error: any) {
      toast({
        title: 'Error loading certification',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const signCertificate = async () => {
    if (!certification) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Check if all requirements are met
      if (certification.completion_percentage < 100) {
        toast({
          title: 'Cannot certify',
          description: 'All checklist items must be completed before certification',
          variant: 'destructive',
        });
        return;
      }

      const { error } = await supabase
        .from('pi_certifications')
        .update({
          digital_signature: `PI-SIGNATURE-${user.id}-${Date.now()}`,
          signature_timestamp: new Date().toISOString(),
          status: 'certified',
          certification_date: new Date().toISOString(),
        })
        .eq('id', certification.id);

      if (error) throw error;

      toast({
        title: 'Certificate signed',
        description: 'GCP Compliance Certificate has been digitally signed',
      });

      await loadCertification();
    } catch (error: any) {
      toast({
        title: 'Error signing certificate',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const downloadCertificate = () => {
    toast({
      title: 'Download initiated',
      description: 'Generating certificate PDF with QR code...',
    });
    // PDF generation logic would be implemented here
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Award className="h-6 w-6 text-amber-600" />
            Lead Investigator Certification Dashboard
          </CardTitle>
          <CardDescription>
            Digital certification workflow for ICH-GCP and ISO 14155 compliance
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-center text-muted-foreground">Loading certification data...</p>
          ) : !certification ? (
            <div className="text-center text-muted-foreground">
              <p>No certification record found</p>
              <p className="text-sm mt-2">Contact admin to initialize your certification</p>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold">Overall Compliance Progress</h3>
                  <Badge
                    variant={certification.status === 'certified' ? 'default' : 'secondary'}
                    className="gap-1"
                  >
                    {certification.status === 'certified' && <CheckCircle className="h-3 w-3" />}
                    {certification.status.toUpperCase()}
                  </Badge>
                </div>
                <Progress value={certification.completion_percentage || 0} className="h-3" />
                <p className="text-sm text-muted-foreground mt-1">
                  {certification.completion_percentage || 0}% Complete
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <ComplianceItem
                  label="Training Status"
                  complete={certification.training_complete}
                />
                <ComplianceItem
                  label="SDV Completion"
                  complete={certification.sdv_complete}
                />
                <ComplianceItem
                  label="Deviations Resolved"
                  complete={certification.deviations_resolved}
                />
                <ComplianceItem
                  label="AE Logs Complete"
                  complete={certification.ae_logs_complete}
                />
              </div>

              {certification.status === 'pending' && certification.completion_percentage === 100 && (
                <Card className="bg-amber-50 border-amber-200">
                  <CardContent className="p-4">
                    <h4 className="font-semibold text-amber-900 mb-2">Ready for Certification</h4>
                    <p className="text-sm text-amber-800 mb-4">
                      All requirements have been met. Please review and digitally sign the GCP Compliance Certificate.
                    </p>
                    <Button onClick={signCertificate} className="w-full gap-2">
                      <FileText className="h-4 w-4" />
                      Sign GCP Compliance Certificate
                    </Button>
                  </CardContent>
                </Card>
              )}

              {certification.status === 'certified' && (
                <Card className="bg-green-50 border-green-200">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3 mb-4">
                      <CheckCircle className="h-8 w-8 text-green-600" />
                      <div>
                        <h4 className="font-semibold text-green-900">Certification Complete</h4>
                        <p className="text-sm text-green-800">
                          Certificate signed on {certification.digital_signature ? new Date().toLocaleDateString() : 'N/A'}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={downloadCertificate} variant="outline" className="flex-1 gap-2">
                        <Download className="h-4 w-4" />
                        Download Certificate
                      </Button>
                      <Button variant="outline" className="gap-2">
                        <QrCode className="h-4 w-4" />
                        View QR Code
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card className="border-dashed">
                <CardContent className="p-4">
                  <h4 className="font-semibold mb-2">Certification Statement</h4>
                  <p className="text-sm text-muted-foreground italic">
                    "I, Principal Investigator, certify that Forecura Validation activities conducted at this site
                    comply with ICH Good Clinical Practice (GCP) guidelines and ISO 14155 standards for clinical
                    investigation of medical devices."
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

interface ComplianceItemProps {
  label: string;
  complete: boolean;
}

const ComplianceItem: React.FC<ComplianceItemProps> = ({ label, complete }) => (
  <Card className={complete ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-200'}>
    <CardContent className="p-4 flex items-center justify-between">
      <span className="font-medium text-sm">{label}</span>
      {complete ? (
        <CheckCircle className="h-5 w-5 text-green-600" />
      ) : (
        <div className="h-5 w-5 rounded-full border-2 border-gray-400" />
      )}
    </CardContent>
  </Card>
);

export default PICertificationDashboard;
