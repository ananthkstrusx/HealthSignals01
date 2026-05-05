
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Upload, FileSpreadsheet } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import Papa from 'papaparse';
import { validateRole } from './types';
import { supabase } from '@/integrations/supabase/client';

interface CsvImportProps {
  onUsersImported: () => void;
}

export const CsvImport: React.FC<CsvImportProps> = ({ onUsersImported }) => {
  const { toast } = useToast();
  const [csvData, setCsvData] = useState<any[]>([]);
  const [isImporting, setIsImporting] = useState(false);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    
    if (fileExtension === 'csv') {
      // Handle CSV files
      Papa.parse(file, {
        header: true,
        complete: (results) => {
          // Filter out rows with no email
          const validRows = results.data.filter((row: any) => row.email && row.email.trim() !== '');
          
          if (validRows.length === 0) {
            toast({
              title: 'No valid data found',
              description: 'CSV file must contain rows with email addresses',
              variant: 'destructive'
            });
            return;
          }
          
          setCsvData(validRows);
          toast({
            title: 'CSV Parsed',
            description: `Found ${validRows.length} valid records in CSV file.`,
          });
        },
        error: (error) => {
          toast({
            title: 'Error parsing CSV',
            description: error.message,
            variant: 'destructive'
          });
        }
      });
    } else if (fileExtension === 'xlsx' || fileExtension === 'xls') {
      toast({
        title: 'Excel format not supported',
        description: 'Please convert your Excel file to CSV format before uploading.',
        variant: 'destructive'
      });
    } else {
      toast({
        title: 'Invalid file type',
        description: 'Please upload a CSV or Excel (.xlsx, .xls) file',
        variant: 'destructive'
      });
    }
  };
  
  const importUsers = async () => {
    if (!csvData.length) {
      toast({
        title: 'No data to import',
        description: 'Please upload a CSV file first',
        variant: 'destructive'
      });
      return;
    }
    
    setIsImporting(true);
    let successCount = 0;
    let errorCount = 0;
    
    try {
      for (const row of csvData) {
        if (!row.email) continue; // Skip rows without email
        
        try {
          // Generate a more secure temporary password (16+ chars)
          const tempPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8);
          
          // Find organization by name if provided
          let orgId = null;
          if (row.organization) {
            const { data: orgData } = await supabase
              .from('organizations')
              .select('id')
              .eq('name', row.organization)
              .maybeSingle();
              
            orgId = orgData?.id;
          }
          
          // Make sure the role is valid 
          const userRole = validateRole(row.role || 'patient');
          
          // Prepare user data
          const userData = {
            first_name: row.first_name || null,
            last_name: row.last_name || null,
            role: userRole,
            organization_id: orgId
          };
          
          // SECURITY: Use supabase.functions.invoke instead of raw fetch
          const { data: createData, error: createError } = await supabase.functions.invoke('create_user', {
            body: {
              email: row.email,
              password: tempPassword,
              userData
            }
          });
          
          if (createError) {
            throw new Error(createError.message || 'Failed to create user');
          }
          
          successCount++;
        } catch (error) {
          console.error(`Error importing user ${row.email}:`, error);
          errorCount++;
        }
      }
      
      toast({
        title: 'Import Complete',
        description: `Successfully imported ${successCount} users with ${errorCount} errors.`,
      });
      
      onUsersImported(); // Refresh the user list
      setCsvData([]); // Clear CSV data
    } catch (error: any) {
      toast({
        title: 'Import Error',
        description: error.message || 'An unknown error occurred during import',
        variant: 'destructive'
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5" />
          Import Users from CSV or Excel
        </CardTitle>
        <CardDescription>
          Bulk import users from a CSV or Excel file (.csv, .xlsx, .xls)
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="csv-file">Upload CSV or Excel File</Label>
          <Input
            id="csv-file"
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={handleFileUpload}
          />
          <p className="text-xs text-muted-foreground mt-1">
            File should include columns: email, first_name, last_name, role, organization
          </p>
        </div>
        
        {csvData.length > 0 && (
          <div className="border rounded-md p-2 mt-4">
            <p className="font-medium">File Preview: {csvData.length} records</p>
            <div className="max-h-32 overflow-y-auto mt-2">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>First Name</TableHead>
                    <TableHead>Last Name</TableHead>
                    <TableHead>Role</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {csvData.slice(0, 5).map((row, i) => (
                    <TableRow key={i}>
                      <TableCell>{row.email}</TableCell>
                      <TableCell>{row.first_name}</TableCell>
                      <TableCell>{row.last_name}</TableCell>
                      <TableCell>{row.role}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {csvData.length > 5 && <p className="text-xs text-center mt-2">...and {csvData.length - 5} more</p>}
            </div>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <Button 
          onClick={importUsers} 
          disabled={isImporting || csvData.length === 0}
          className="w-full"
          variant="outline"
        >
          <Upload className="w-4 h-4 mr-2" />
          {isImporting ? 'Importing...' : `Import ${csvData.length} Users`}
        </Button>
      </CardFooter>
    </Card>
  );
};
