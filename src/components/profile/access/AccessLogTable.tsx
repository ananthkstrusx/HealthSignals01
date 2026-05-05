
import React from 'react';
import { Loader2, User } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';

interface AccessLog {
  id: string;
  accessed_at: string;
  accessed_by: string;
  data_type: string;
}

interface AccessLogTableProps {
  accessLogs: AccessLog[];
  loadingLogs: boolean;
}

const AccessLogTable: React.FC<AccessLogTableProps> = ({ accessLogs, loadingLogs }) => {
  // Format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'PPP p');
    } catch (error) {
      return dateString;
    }
  };

  if (loadingLogs) {
    return (
      <div className="flex justify-center p-4">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }
  
  if (accessLogs.length === 0) {
    return (
      <div className="text-center p-4 border rounded-md bg-muted/50">
        <p className="text-sm text-muted-foreground">No access logs available</p>
      </div>
    );
  }

  return (
    <div className="border rounded-md">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Date & Time</TableHead>
            <TableHead>Accessed By</TableHead>
            <TableHead>Data Type</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {accessLogs.map((log) => (
            <TableRow key={log.id}>
              <TableCell>{formatDate(log.accessed_at)}</TableCell>
              <TableCell>
                <div className="flex items-center">
                  <User className="h-3 w-3 mr-2" />
                  {log.accessed_by || 'System'}
                </div>
              </TableCell>
              <TableCell>{log.data_type}</TableCell>
              <TableCell>Viewed</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default AccessLogTable;
