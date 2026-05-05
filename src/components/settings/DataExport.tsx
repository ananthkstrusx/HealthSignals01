import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Download, FileJson, FileText, FileSpreadsheet, Lock, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface DataExportProps {
  userId: string;
  userEmail: string;
}

export const DataExport: React.FC<DataExportProps> = ({ userId, userEmail }) => {
  const [exportFormat, setExportFormat] = useState<'json' | 'csv' | 'pdf'>('json');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  const { toast } = useToast();

  const formatDescriptions = {
    json: {
      icon: FileJson,
      title: 'JSON (Machine-Readable)',
      description: 'Complete data export including all structured information. Best for importing into other systems or technical analysis.',
      fileSize: '~1-5 MB',
    },
    csv: {
      icon: FileSpreadsheet,
      title: 'CSV (Spreadsheet)',
      description: 'Health metrics, appointments, and test results in spreadsheet format. Open in Excel, Google Sheets, etc.',
      fileSize: '~500 KB - 2 MB',
    },
    pdf: {
      icon: FileText,
      title: 'PDF (Human-Readable)',
      description: 'Formatted medical records summary with charts and visualizations. Best for sharing with doctors or personal records.',
      fileSize: '~2-10 MB',
    },
  };

  const handleExport = async () => {
    if (!confirmPassword) {
      toast({
        title: 'Password Required',
        description: 'Please enter your password to confirm data export',
        variant: 'destructive',
      });
      return;
    }

    setIsExporting(true);

    try {
      // Verify password first
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: userEmail,
        password: confirmPassword,
      });

      if (authError) {
        toast({
          title: 'Authentication Failed',
          description: 'Incorrect password. Please try again.',
          variant: 'destructive',
        });
        setIsExporting(false);
        return;
      }

      // Call edge function to generate export
      const { data, error } = await supabase.functions.invoke('export-user-data', {
        body: {
          userId,
          format: exportFormat,
        },
      });

      if (error) throw error;

      // Download the file
      const blob = new Blob([data.content], { type: data.mimeType });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast({
        title: 'Export Successful',
        description: `Your ${exportFormat.toUpperCase()} data export has been downloaded.`,
      });

      setConfirmPassword('');
    } catch (error) {
      console.error('Export error:', error);
      toast({
        title: 'Export Failed',
        description: error instanceof Error ? error.message : 'Failed to export data',
        variant: 'destructive',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const FormatIcon = formatDescriptions[exportFormat].icon;

  return (
    <Card>
      <CardHeader className="px-3 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4">
        <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
          <Download className="h-4 w-4 sm:h-5 sm:w-5 flex-shrink-0" />
          <span className="truncate">Download My Data (Right to Portability)</span>
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          Export all your personal health information. Complies with PDPA, DPDPA, and HIPAA.
        </CardDescription>
      </CardHeader>
      <CardContent className="px-3 sm:px-6 pb-4 sm:pb-6 space-y-4 sm:space-y-6">
        {/* What's Included */}
        <Alert>
          <AlertDescription className="text-xs sm:text-sm">
            <strong className="block mb-1 sm:mb-2">Your Export Will Include:</strong>
            <ul className="list-disc list-inside space-y-0.5 sm:space-y-1 ml-1 sm:ml-2 text-[10px] sm:text-sm">
              <li>Profile information and contact details</li>
              <li>Medical history, diagnoses, and test results</li>
              <li>Vital signs and biometric readings</li>
              <li>AI analysis results and health scores</li>
              <li>Appointments and prescriptions</li>
              <li>Consent history and access audit trail</li>
              <li>Documents and medical images</li>
            </ul>
          </AlertDescription>
        </Alert>

        {/* Format Selection */}
        <div className="space-y-3 sm:space-y-4">
          <Label className="text-xs sm:text-sm">Select Export Format</Label>
          <RadioGroup value={exportFormat} onValueChange={(value: any) => setExportFormat(value)}>
            {(Object.keys(formatDescriptions) as Array<keyof typeof formatDescriptions>).map((format) => {
              const Icon = formatDescriptions[format].icon;
              return (
                <div key={format} className="flex items-start space-x-2 sm:space-x-3 border rounded-lg p-3 sm:p-4 cursor-pointer hover:bg-muted/50">
                  <RadioGroupItem value={format} id={format} className="mt-0.5" />
                  <label htmlFor={format} className="flex-1 cursor-pointer">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2 mb-1">
                      <div className="flex items-center gap-2">
                        <Icon className="h-4 w-4 sm:h-5 sm:w-5 text-primary flex-shrink-0" />
                        <span className="font-medium text-xs sm:text-sm">{formatDescriptions[format].title}</span>
                      </div>
                      <span className="text-[10px] sm:text-xs text-muted-foreground sm:ml-auto">
                        {formatDescriptions[format].fileSize}
                      </span>
                    </div>
                    <p className="text-[10px] sm:text-sm text-muted-foreground">
                      {formatDescriptions[format].description}
                    </p>
                  </label>
                </div>
              );
            })}
          </RadioGroup>
        </div>

        {/* Security Notice */}
        <Alert>
          <Lock className="h-3 w-3 sm:h-4 sm:w-4" />
          <AlertDescription className="text-xs sm:text-sm">
            <strong>Security Notice:</strong> Your exported file will contain sensitive health information. 
            Store it securely and delete when no longer needed.
          </AlertDescription>
        </Alert>

        {/* Response Time Notice */}
        <Alert>
          <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
          <AlertDescription className="text-xs sm:text-sm">
            <strong>Processing Time:</strong> Small datasets export instantly. Large datasets may take up to 2 minutes.
          </AlertDescription>
        </Alert>

        {/* Password Confirmation */}
        <div className="space-y-1.5 sm:space-y-2 pt-3 sm:pt-4 border-t">
          <Label htmlFor="password" className="text-xs sm:text-sm">Confirm Your Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="Enter your password to confirm"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="min-h-[44px] text-sm"
          />
        </div>

        <Button
          className="w-full min-h-[44px]"
          onClick={handleExport}
          disabled={!confirmPassword || isExporting}
        >
          {isExporting ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
              Generating Export...
            </>
          ) : (
            <>
              <FormatIcon className="h-4 w-4 mr-2" />
              Download as {exportFormat.toUpperCase()}
            </>
          )}
        </Button>

        <p className="text-[10px] sm:text-xs text-center text-muted-foreground">
          This export is logged in your audit trail for security purposes.
        </p>
      </CardContent>
    </Card>
  );
};
