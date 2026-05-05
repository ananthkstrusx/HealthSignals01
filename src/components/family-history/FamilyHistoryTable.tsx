
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Edit, Trash2 } from 'lucide-react';
import { FamilyHistoryEntry } from './data-models';

interface FamilyHistoryTableProps {
  entries: FamilyHistoryEntry[];
  isLoading: boolean;
  onUpdate: (id: string, updates: Partial<FamilyHistoryEntry>) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
}

const FamilyHistoryTable: React.FC<FamilyHistoryTableProps> = ({ 
  entries,
  isLoading,
  onUpdate,
  onDelete
}) => {
  if (isLoading) {
    return (
      <div className="flex justify-center items-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No family history entries found. Add your first entry.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Relationship</TableHead>
            <TableHead>Condition</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Age of Onset</TableHead>
            <TableHead>Age at End</TableHead>
            <TableHead>Notes</TableHead>
            <TableHead className="w-[100px]">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.map((entry) => (
            <TableRow key={entry.id}>
              <TableCell>{entry.relationship}</TableCell>
              <TableCell>{entry.condition || entry.condition_name}</TableCell>
              <TableCell>{entry.status}</TableCell>
              <TableCell>{entry.age_of_onset || 'N/A'}</TableCell>
              <TableCell>{entry.status === 'Deceased' ? (entry.age_of_end || 'N/A') : 'N/A'}</TableCell>
              <TableCell className="max-w-md truncate">{entry.notes || 'None'}</TableCell>
              <TableCell>
                <div className="flex space-x-2">
                  <Button 
                    variant="ghost" 
                    size="icon"
                    title="Edit"
                    onClick={() => onUpdate(entry.id, entry)}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon"
                    title="Delete"
                    onClick={() => onDelete(entry.id)}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default FamilyHistoryTable;
