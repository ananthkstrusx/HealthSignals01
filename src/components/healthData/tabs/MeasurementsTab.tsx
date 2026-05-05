
import React from 'react';
import { useHealthData } from '@/hooks/useHealthData';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { DataTable } from '@/components/ui/data-table';
import HealthDataForm from '../components/HealthDataForm';
import OutOfRangeIndicator from '../components/OutOfRangeIndicator';

const MeasurementsTab: React.FC<{ userId?: string }> = ({ userId: propUserId }) => {
  const { user } = useAuth();
  const effectiveUserId = propUserId || user?.id;
  const { measurements, loading, addMeasurement } = useHealthData(effectiveUserId);
  const [showForm, setShowForm] = React.useState(false);

  if (loading) {
    return <div>Loading...</div>;
  }

  const columns = [
    {
      accessorKey: 'date',
      header: 'Date',
      cell: ({ row }: any) => {
        const date = new Date(row.getValue('date')).toLocaleDateString();
        return <div>{date}</div>;
      },
    },
    {
      accessorKey: 'height',
      header: 'Height (cm)',
    },
    {
      accessorKey: 'weight',
      header: 'Weight (kg)',
    },
    {
      accessorKey: 'weight_changed',
      header: 'Weight Changed',
      cell: ({ row }: any) => {
        const weightChanged = row.getValue('weight_changed');
        return <div>{weightChanged ? 'Yes' : 'No'}</div>;
      },
    },
    {
      accessorKey: 'weight_change_amount',
      header: 'Weight Change',
      cell: ({ row }: any) => {
        const amount = row.getValue('weight_change_amount');
        const rowData = row.original;
        const unit = rowData?.weight_change_unit || 'kg';
        const weightChanged = row.getValue('weight_changed');
        
        if (!weightChanged || amount === null || amount === undefined) {
          return <div>-</div>;
        }
        
        const sign = amount > 0 ? '+' : '';
        return <div>{sign}{amount} {unit}</div>;
      },
    },
    {
      accessorKey: 'waist_circumference',
      header: 'Waist (cm)',
    },
    {
      accessorKey: 'body_fat_percentage',
      header: 'Body Fat (%)',
    },
    {
      accessorKey: 'bmi',
      header: 'BMI',
      cell: ({ row }: any) => {
        const bmi = row.getValue('bmi');
        return (
          <div className="flex items-center">
            {bmi ? bmi.toFixed(1) : 'N/A'}
            {bmi && <OutOfRangeIndicator value={bmi} minRange={18.5} maxRange={24.9} />}
          </div>
        );
      },
    },
  ];

  const handleAddMeasurement = async (formData: any) => {
    const result = await addMeasurement({
      ...formData,
      date: new Date().toISOString(),
    });
    setShowForm(false);
    return !!result; // Convert to boolean
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
        <h2 className="text-lg sm:text-xl font-semibold">Measurements</h2>
        <Button onClick={() => setShowForm(!showForm)} className="w-full sm:w-auto min-h-[44px] bg-united-navy hover:bg-united-navy-dark text-white">
          <Plus className="mr-2 h-4 w-4" />
          Add Measurement
        </Button>
      </div>

      <Separator />

      {showForm && (
        <Card className="mb-3 sm:mb-4">
          <CardContent className="p-3 sm:p-6 pt-4 sm:pt-6">
            <HealthDataForm
              onSubmit={handleAddMeasurement}
              onCancel={() => setShowForm(false)}
              fields={[
                {
                  name: 'height',
                  label: 'Height (cm)',
                  type: 'number',
                  placeholder: 'Enter height',
                  step: '0.1',
                  required: true
                },
                {
                  name: 'weight',
                  label: 'Weight (kg)',
                  type: 'number',
                  placeholder: 'Enter weight',
                  step: '0.1',
                  required: true
                },
                {
                  name: 'weight_changed',
                  label: 'Weight Changed',
                  type: 'checkbox',
                  placeholder: ''
                },
                {
                  name: 'weight_change_amount',
                  label: 'Weight Change Amount',
                  type: 'number',
                  placeholder: 'Enter weight change (+/-)',
                  step: '0.1'
                },
                {
                  name: 'weight_change_unit',
                  label: 'Weight Change Unit',
                  type: 'select',
                  placeholder: 'Select unit',
                  options: [
                    { value: 'kg', label: 'kg' },
                    { value: 'lb', label: 'lb' }
                  ]
                },
                {
                  name: 'waist_circumference',
                  label: 'Waist Circumference (cm)',
                  type: 'number',
                  placeholder: 'Enter waist measurement',
                  step: '0.1'
                },
                {
                  name: 'body_fat_percentage',
                  label: 'Body Fat Percentage (%)',
                  type: 'number',
                  placeholder: 'Enter body fat percentage',
                  step: '0.1'
                },
              ]}
            />
          </CardContent>
        </Card>
      )}

      <div className="overflow-x-auto -mx-3 sm:mx-0">
        <div className="min-w-[600px] sm:min-w-0 px-3 sm:px-0">
          <DataTable columns={columns} data={measurements || []} />
        </div>
      </div>
    </div>
  );
};

export default MeasurementsTab;
