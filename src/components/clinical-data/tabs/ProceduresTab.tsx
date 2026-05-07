
import React, { memo,  useState  } from 'react';
import { AlertCircle, Plus } from 'lucide-react';
import DataCard from '../DataCard';
import AddNewCard from '../AddNewCard';
import { DataSource } from '../DataSourceBadge';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import ProcedureForm from '../procedures/ProcedureForm';

interface Procedure {
  id: string;
  name: string;
  code: string;
  date: string;
  provider: string;
  source: DataSource;
  status?: string;
  specialty?: string;
  notes?: string;
}

interface ProceduresTabProps {
  procedures: Procedure[];
}

const ProceduresTab = ({ procedures }: ProceduresTabProps) => {
  const [showProcedureForm, setShowProcedureForm] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleAddSuccess = () => {
    // Trigger a refresh of the procedures list
    setRefreshTrigger(prev => prev + 1);
  };

  // Get status color based on status
  const getStatusColor = (status?: string) => {
    switch(status) {
      case 'Completed': return 'text-green-500';
      case 'Scheduled': return 'text-blue-500';
      case 'Canceled': return 'text-gray-500';
      case 'In Progress': return 'text-orange-500';
      default: return 'text-blue-500';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-united-navy dark:text-white">Procedures</h2>
        <Button 
          onClick={() => setShowProcedureForm(true)}
          size="sm" 
          className="flex items-center gap-1 bg-united-navy hover:bg-united-navy/90 text-white"
        >
          <Plus className="h-4 w-4" />
          Add Procedure
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {procedures.length > 0 ? (
          procedures.map((procedure) => (
            <DataCard 
              key={procedure.id}
              id={procedure.id}
              title={procedure.name}
              description={`CPT Code: ${procedure.code}`}
              source={procedure.source}
              footer={`Date: ${procedure.date ? format(new Date(procedure.date), 'PP') : 'Unknown date'}`}
            >
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Status:</span>
                  <span className={`text-sm font-medium ${getStatusColor(procedure.status)}`}>
                    {procedure.status || 'Completed'}
                  </span>
                </div>
                
                {procedure.specialty && (
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Category:</span>
                    <span className="text-sm">{procedure.specialty}</span>
                  </div>
                )}
                
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Provider:</span>
                  <span className="text-sm truncate">{procedure.provider}</span>
                </div>
                
                {procedure.notes && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <p className="text-sm text-gray-600">{procedure.notes}</p>
                  </div>
                )}
              </div>
            </DataCard>
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg border border-dashed border-gray-200">
            <AlertCircle className="h-10 w-10 text-blue-400 mb-3" />
            <h3 className="font-medium text-lg mb-1">No procedures recorded</h3>
            <p className="text-sm text-gray-500 text-center mb-4">
              Add your medical procedures to keep track of your healthcare history.
            </p>
            <Button 
              variant="outline"
              onClick={() => setShowProcedureForm(true)}
              className="flex items-center gap-1"
            >
              <Plus className="h-4 w-4" />
              Add Procedure
            </Button>
          </div>
        )}
      </div>

      <ProcedureForm 
        isOpen={showProcedureForm} 
        onClose={() => setShowProcedureForm(false)} 
        onSuccess={handleAddSuccess}
      />
    </div>
  );
};

export default ProceduresTab;
