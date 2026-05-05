
import React, { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, Download, AlertCircle } from 'lucide-react';
import { CreateMedicalTeamMember } from '@/hooks/useMedicalTeams';
import Papa from 'papaparse';

interface BulkUploadTeamsProps {
  onUpload: (teams: CreateMedicalTeamMember[]) => Promise<void>;
  loading?: boolean;
}

export const BulkUploadTeams: React.FC<BulkUploadTeamsProps> = ({
  onUpload,
  loading = false,
}) => {
  const [csvData, setCsvData] = useState('');
  const [parsedData, setParsedData] = useState<CreateMedicalTeamMember[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  const handleFileUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      complete: (results) => {
        setCsvData(results.data.map(row => 
          Object.entries(row as any).map(([key, value]) => `${key}: ${value}`).join(', ')
        ).join('\n'));
        
        const processedData = processCsvData(results.data as any[]);
        setParsedData(processedData.validData);
        setErrors(processedData.errors);
      },
      error: (error) => {
        setErrors([`CSV parsing error: ${error.message}`]);
      }
    });
  }, []);

  const handleTextareaChange = useCallback((value: string) => {
    setCsvData(value);
    
    // Try to parse as CSV
    Papa.parse(value, {
      header: true,
      complete: (results) => {
        const processedData = processCsvData(results.data as any[]);
        setParsedData(processedData.validData);
        setErrors(processedData.errors);
      },
      error: (error) => {
        setErrors([`CSV parsing error: ${error.message}`]);
      }
    });
  }, []);

  const processCsvData = (data: any[]): { validData: CreateMedicalTeamMember[], errors: string[] } => {
    const validData: CreateMedicalTeamMember[] = [];
    const errors: string[] = [];

    data.forEach((row, index) => {
      const rowNumber = index + 1;
      
      // Required fields validation
      if (!row.name || !row.specialty || !row.role) {
        errors.push(`Row ${rowNumber}: Missing required fields (name, specialty, role)`);
        return;
      }

      // Email validation
      if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
        errors.push(`Row ${rowNumber}: Invalid email format`);
        return;
      }

      // URL validation for image_url
      if (row.image_url && !/^https?:\/\/.+/.test(row.image_url)) {
        errors.push(`Row ${rowNumber}: Invalid image URL format`);
        return;
      }

      validData.push({
        name: row.name.trim(),
        specialty: row.specialty.trim(),
        role: row.role.trim(),
        email: row.email?.trim() || undefined,
        phone: row.phone?.trim() || undefined,
        region: row.region?.trim() || undefined,
        country: row.country?.trim() || undefined,
        state: row.state?.trim() || undefined,
        city: row.city?.trim() || undefined,
        availability: row.availability?.trim() || undefined,
        image_url: row.image_url?.trim() || undefined,
        is_online: row.is_online === 'true' || row.is_online === '1',
      });
    });

    return { validData, errors };
  };

  const handleUpload = async () => {
    if (parsedData.length === 0) {
      setErrors(['No valid data to upload']);
      return;
    }

    await onUpload(parsedData);
    setCsvData('');
    setParsedData([]);
    setErrors([]);
  };

  const downloadTemplate = () => {
    const template = `name,specialty,role,email,phone,region,country,state,city,availability,image_url,is_online
Dr. Jane Smith,Cardiology,Doctor,jane.smith@hospital.com,+1-555-0123,North America,United States,California,Los Angeles,Mon-Fri 9AM-5PM,https://example.com/jane.jpg,true
Nurse John Doe,Emergency Medicine,Nurse,john.doe@hospital.com,+1-555-0124,North America,United States,California,Los Angeles,24/7 Shifts,https://example.com/john.jpg,false`;

    const blob = new Blob([template], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = url;
    a.download = 'medical-teams-template.csv';
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Upload className="h-5 w-5" />
          Bulk Upload Team Members
        </CardTitle>
        <CardDescription>
          Upload multiple team members at once using CSV format
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={downloadTemplate}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download Template
          </Button>
          
          <div className="flex-1">
            <Label htmlFor="csv-file">Upload CSV File</Label>
            <Input
              id="csv-file"
              type="file"
              accept=".csv"
              onChange={handleFileUpload}
              className="mt-1"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="csv-data">Or Paste CSV Data</Label>
          <Textarea
            id="csv-data"
            placeholder="Paste your CSV data here..."
            value={csvData}
            onChange={(e) => handleTextareaChange(e.target.value)}
            rows={8}
            className="mt-1"
          />
        </div>

        {errors.length > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-1">
                <div className="font-medium">Validation Errors:</div>
                {errors.map((error, index) => (
                  <div key={index} className="text-sm">{error}</div>
                ))}
              </div>
            </AlertDescription>
          </Alert>
        )}

        {parsedData.length > 0 && (
          <Alert>
            <AlertDescription>
              Ready to upload {parsedData.length} team member(s)
            </AlertDescription>
          </Alert>
        )}

        <div className="flex gap-2">
          <Button
            onClick={handleUpload}
            disabled={loading || parsedData.length === 0}
          >
            {loading ? 'Uploading...' : `Upload ${parsedData.length} Team Members`}
          </Button>
        </div>

        <div className="text-sm text-muted-foreground">
          <div className="font-medium">Required columns:</div>
          <div>name, specialty, role</div>
          <div className="font-medium mt-2">Optional columns:</div>
          <div>email, phone, region, country, state, city, availability, image_url, is_online</div>
        </div>
      </CardContent>
    </Card>
  );
};
