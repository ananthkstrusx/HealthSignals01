
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { useBloodWork } from '@/hooks/health-data/useBloodWork';
import HealthDataForm from '../components/HealthDataForm';
import HealthDataHistory from '../HealthDataHistory';
import { BloodWorkEntry, TimeframeFilter } from '@/hooks/health-data/types';

const BloodWorkTab: React.FC<{ userId?: string }> = ({ userId: propUserId }) => {
  const [showForm, setShowForm] = useState(false);
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('month');
  const { bloodWork, isLoading, addBloodWork } = useBloodWork(timeframe, propUserId);

  const handleSubmit = async (formData: any) => {
    try {
      // Convert form data to the appropriate format
      const bloodWorkData = {
        glucose_level: formData.glucose_level ? Number(formData.glucose_level) : undefined,
        a1c: formData.a1c ? Number(formData.a1c) : undefined,
        total_cholesterol: formData.total_cholesterol ? Number(formData.total_cholesterol) : undefined,
        hdl: formData.hdl ? Number(formData.hdl) : undefined,
        ldl: formData.ldl ? Number(formData.ldl) : undefined,
        triglycerides: formData.triglycerides ? Number(formData.triglycerides) : undefined,
        date: new Date().toISOString()
      };
      
      await addBloodWork(bloodWorkData);
      setShowForm(false);
      return true;
    } catch (error) {
      console.error('Error adding blood work:', error);
      return false;
    }
  };

  const renderBloodWorkDetail = (item: BloodWorkEntry) => (
    <div className="space-y-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-4">
        {item.glucose_level !== undefined && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1">
            <span className="text-xs sm:text-sm text-muted-foreground">Glucose: </span>
            <span className="font-medium text-sm sm:text-base">{item.glucose_level} mg/dL</span>
          </div>
        )}
        {item.a1c !== undefined && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1">
            <span className="text-xs sm:text-sm text-muted-foreground">A1C: </span>
            <span className="font-medium text-sm sm:text-base">{item.a1c}%</span>
          </div>
        )}
        {item.total_cholesterol !== undefined && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1">
            <span className="text-xs sm:text-sm text-muted-foreground">Total Cholesterol: </span>
            <span className="font-medium text-sm sm:text-base">{item.total_cholesterol} mg/dL</span>
          </div>
        )}
        {item.hdl !== undefined && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1">
            <span className="text-xs sm:text-sm text-muted-foreground">HDL: </span>
            <span className="font-medium text-sm sm:text-base">{item.hdl} mg/dL</span>
          </div>
        )}
        {item.ldl !== undefined && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1">
            <span className="text-xs sm:text-sm text-muted-foreground">LDL: </span>
            <span className="font-medium text-sm sm:text-base">{item.ldl} mg/dL</span>
          </div>
        )}
        {item.triglycerides !== undefined && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1">
            <span className="text-xs sm:text-sm text-muted-foreground">Triglycerides: </span>
            <span className="font-medium text-sm sm:text-base">{item.triglycerides} mg/dL</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
        <h2 className="text-lg sm:text-xl font-semibold">Blood Work</h2>
        <Button onClick={() => setShowForm(true)} size="sm" className="w-full sm:w-auto min-h-[44px] bg-united-navy hover:bg-united-navy-dark text-white">
          <Plus className="mr-1 h-4 w-4" />
          Add New
        </Button>
      </div>

      {showForm ? (
        <HealthDataForm
          title="Add Blood Work"
          onCancel={() => setShowForm(false)}
          onSubmit={handleSubmit}
          fields={[
            {
              name: 'glucose_level',
              label: 'Glucose Level (mg/dL)',
              type: 'number',
              step: '0.1',
              placeholder: 'Enter glucose level'
            },
            {
              name: 'a1c',
              label: 'A1C (%)',
              type: 'number',
              step: '0.1',
              placeholder: 'Enter A1C percentage'
            },
            {
              name: 'total_cholesterol',
              label: 'Total Cholesterol (mg/dL)',
              type: 'number',
              step: '0.1',
              placeholder: 'Enter total cholesterol'
            },
            {
              name: 'hdl',
              label: 'HDL (mg/dL)',
              type: 'number',
              step: '0.1',
              placeholder: 'Enter HDL'
            },
            {
              name: 'ldl',
              label: 'LDL (mg/dL)',
              type: 'number',
              step: '0.1',
              placeholder: 'Enter LDL'
            },
            {
              name: 'triglycerides',
              label: 'Triglycerides (mg/dL)',
              type: 'number',
              step: '0.1',
              placeholder: 'Enter triglycerides'
            }
          ]}
        />
      ) : (
        <HealthDataHistory
          title="Blood Work History"
          data={bloodWork}
          renderDetail={renderBloodWorkDetail}
          timeframe={timeframe}
          onTimeframeChange={setTimeframe}
        />
      )}
    </div>
  );
};

export default BloodWorkTab;
