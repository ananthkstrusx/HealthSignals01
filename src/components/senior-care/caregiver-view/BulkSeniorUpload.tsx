import React, { useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Upload, Download, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { useSeniorManagement } from '@/hooks/useSeniorManagement';
import { useDropzone } from 'react-dropzone';
import Papa from 'papaparse';

export const BulkSeniorUpload: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { bulkAddSeniors } = useSeniorManagement();

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];
      setError(null);

      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          try {
            // Validate CSV structure
            const requiredColumns = ['email', 'relationshipType'];
            const headers = results.meta.fields || [];
            const missingColumns = requiredColumns.filter(
              (col) => !headers.includes(col)
            );

            if (missingColumns.length > 0) {
              setError(
                `Missing required columns: ${missingColumns.join(', ')}. Please use the template.`
              );
              return;
            }

            // Process the data
            const seniorsData = results.data
              .map((row: any) => ({
                email: row.email?.trim(),
                relationshipType: row.relationshipType?.trim() || 'professional',
              }))
              .filter((item) => item.email); // Filter out empty rows

            if (seniorsData.length === 0) {
              setError('No valid data found in the CSV file.');
              return;
            }

            setUploading(true);
            await bulkAddSeniors(seniorsData);
            setUploading(false);
            setOpen(false);
          } catch (err: any) {
            setError(err.message || 'Failed to process CSV file');
            setUploading(false);
          }
        },
        error: (err) => {
          setError(`Failed to parse CSV: ${err.message}`);
        },
      });
    },
    [bulkAddSeniors]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'text/csv': ['.csv'],
      'application/vnd.ms-excel': ['.csv'],
    },
    maxFiles: 1,
    disabled: uploading,
  });

  const downloadTemplate = () => {
    const csvContent = 'email,relationshipType\nsenior1@example.com,professional\nsenior2@example.com,family';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'seniors_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2">
          <Upload className="h-4 w-4" />
          Bulk Upload
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Bulk Upload Seniors</DialogTitle>
          <DialogDescription>
            Upload a CSV file to add multiple seniors at once
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Seniors must have existing accounts. Consent requests will be sent automatically.
            </AlertDescription>
          </Alert>

          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="h-5 w-5 text-primary" />
              <div>
                <p className="font-medium text-sm">Download CSV Template</p>
                <p className="text-xs text-muted-foreground">
                  Use this template for your bulk upload
                </p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={downloadTemplate}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>

          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragActive
                ? 'border-primary bg-primary/5'
                : 'border-muted-foreground/25 hover:border-primary/50'
            } ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <input {...getInputProps()} />
            <Upload className="h-10 w-10 mx-auto mb-4 text-muted-foreground" />
            {isDragActive ? (
              <p className="text-sm font-medium">Drop the CSV file here...</p>
            ) : (
              <>
                <p className="text-sm font-medium mb-1">
                  Drag & drop a CSV file here, or click to select
                </p>
                <p className="text-xs text-muted-foreground">
                  CSV format: email, relationshipType
                </p>
              </>
            )}
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {uploading && (
            <Alert>
              <AlertDescription>Processing seniors... Please wait.</AlertDescription>
            </Alert>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};
