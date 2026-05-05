
import React from 'react';
import { DataTable } from '@/components/ui/data-table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit, Trash2, Eye } from 'lucide-react';
import { Prescription } from '@/models/medicationTypes';

interface PrescriptionsTableProps {
  prescriptions: Prescription[];
  onEdit: (prescription: Prescription) => void;
  onDelete: (prescriptionId: string) => void;
  onView: (prescription: Prescription) => void;
}

const PrescriptionsTable: React.FC<PrescriptionsTableProps> = ({
  prescriptions,
  onEdit,
  onDelete,
  onView
}) => {
  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      active: 'default',
      completed: 'secondary',
      cancelled: 'destructive',
      expired: 'outline'
    };
    
    return (
      <Badge variant={variants[status] || 'outline'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const columns = [
    {
      accessorKey: 'medication_name',
      header: 'Medication',
    },
    {
      accessorKey: 'prescribed_by_name',
      header: 'Prescribed By',
    },
    {
      accessorKey: 'dosage',
      header: 'Dosage',
    },
    {
      accessorKey: 'frequency',
      header: 'Frequency',
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }: any) => getStatusBadge(row.getValue('status')),
    },
    {
      accessorKey: 'refills_remaining',
      header: 'Refills',
    },
    {
      accessorKey: 'prescription_date',
      header: 'Date',
      cell: ({ row }: any) => {
        const date = row.getValue('prescription_date');
        return date ? new Date(date).toLocaleDateString() : '-';
      },
    },
    {
      accessorKey: 'actions',
      header: 'Actions',
      cell: ({ row }: any) => {
        const prescription = prescriptions.find(p => p.id === row.original.id);
        if (!prescription) return null;
        
        return (
          <div className="flex space-x-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onView(prescription)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onEdit(prescription)}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(prescription.id)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={prescriptions}
      className="border rounded-lg"
    />
  );
};

export default PrescriptionsTable;
