
import React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';

interface LaboratoryTestTableProps {
  results: any[];
  tests: any[];
  groups: any[];
  categories: any[];
}

const LaboratoryTestTable: React.FC<LaboratoryTestTableProps> = ({
  results,
  tests,
  groups,
  categories,
}) => {
  // Sort results by test date (most recent first)
  const sortedResults = [...results].sort((a, b) => 
    new Date(b.test_date).getTime() - new Date(a.test_date).getTime()
  );

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Test Name</TableHead>
            <TableHead>Category/Group</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Result</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Notes</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedResults.length === 0 ? (
            <TableRow>
              <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                No laboratory results found
              </TableCell>
            </TableRow>
          ) : (
            sortedResults.map(result => {
              const test = tests.find(t => t.id === result.test_id);
              if (!test) return null;
              
              const group = groups.find(g => g.id === test.group_id);
              if (!group) return null;
              
              const category = categories.find(c => c.id === group.category_id);
              if (!category) return null;

              // Auto-determine status based on value and reference ranges
              const getComputedStatus = () => {
                // If there's no numeric value, check for explicit status or show pending
                if (result.numeric_value === null || result.numeric_value === undefined) {
                  if (result.result_text) return 'Normal'; // Text results are considered confirmed
                  return result.status?.toLowerCase() || 'pending';
                }
                
                // If we have a numeric value, determine status based on reference ranges
                const value = result.numeric_value;
                const refLow = test.reference_low;
                const refHigh = test.reference_high;
                
                // If we have reference ranges, compute status
                if (refLow !== null && refHigh !== null) {
                  if (value < refLow || value > refHigh) {
                    return 'abnormal';
                  }
                  return 'normal';
                }
                
                // If no reference ranges but we have a value, it's confirmed (normal by default)
                return 'normal';
              };

              const computedStatus = getComputedStatus();
              
              const getBadgeVariant = (status?: string) => {
                if (!status) return "secondary";
                
                const statusLower = status.toLowerCase();
                if (statusLower === "normal") return "success";
                if (statusLower === "abnormal") return "destructive";
                return "secondary";
              };

              const isAbnormal = computedStatus === 'abnormal';

              return (
                <TableRow key={result.id}>
                  <TableCell className="font-medium">{test.name}</TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="text-xs text-muted-foreground">{category.name}</span>
                      <span>{group.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {result.test_date ? format(new Date(result.test_date), 'MMM d, yyyy') : 'N/A'}
                  </TableCell>
                  <TableCell>
                    <span className={isAbnormal ? 'text-red-500 font-bold' : ''}>
                      {result.numeric_value 
                        ? `${result.numeric_value} ${result.unit || test.unit || ''}`
                        : result.result_text || "N/A"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <Badge variant={getBadgeVariant(computedStatus) as any}>
                      {computedStatus === 'abnormal' ? 'Abnormal' : 
                       computedStatus === 'normal' ? 'Normal' : 'Pending'}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {result.notes || "None"}
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
};

export default LaboratoryTestTable;
