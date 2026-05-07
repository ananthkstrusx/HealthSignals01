
import React, { memo,  useState  } from 'react';
import { AlertCircle, Plus, Syringe } from 'lucide-react';
import { format } from 'date-fns';
import DataCard from '../DataCard';
import { DataSource } from '../DataSourceBadge';
import { Button } from '@/components/ui/button';
import ImmunizationForm from '../immunizations/ImmunizationForm';

interface Immunization {
  id: string;
  name: string;
  icd_code?: string;
  dose_number: number;
  date: string;
  reaction?: string;
  manufacturer?: string;
  lot_number?: string;
  notes?: string;
  source: DataSource;
}

interface ImmunizationsTabProps {
  immunizations: Immunization[];
}

const ImmunizationsTab = ({ immunizations = [] }: ImmunizationsTabProps) => {
  const [showImmunizationForm, setShowImmunizationForm] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleAddSuccess = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-united-navy dark:text-white">Immunizations</h2>
        <Button 
          onClick={() => setShowImmunizationForm(true)}
          size="sm" 
          className="flex items-center gap-1 bg-united-navy hover:bg-united-navy/90 text-white"
        >
          <Plus className="h-4 w-4" />
          Add Immunization
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {immunizations.length > 0 ? (
          immunizations.map((immunization) => (
            <DataCard 
              key={immunization.id}
              id={immunization.id}
              title={immunization.name}
              description={`Dose #${immunization.dose_number} on ${format(new Date(immunization.date), 'PP')}`}
              source={immunization.source}
              footer={immunization.icd_code ? `ICD-10: ${immunization.icd_code}` : undefined}
            >
              <div className="space-y-2">
                <div className="p-2 bg-gray-50 rounded-md">
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Dose:</span>
                    <span className="text-sm">#{immunization.dose_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Date:</span>
                    <span className="text-sm">{format(new Date(immunization.date), 'PP')}</span>
                  </div>
                  
                  {immunization.reaction && (
                    <div className="flex justify-between mt-1">
                      <span className="text-sm font-medium">Reaction:</span>
                      <span className="text-sm">{immunization.reaction}</span>
                    </div>
                  )}
                  
                  {immunization.manufacturer && (
                    <div className="flex justify-between mt-1">
                      <span className="text-sm font-medium">Manufacturer:</span>
                      <span className="text-sm">{immunization.manufacturer}</span>
                    </div>
                  )}

                  {immunization.lot_number && (
                    <div className="flex justify-between mt-1">
                      <span className="text-sm font-medium">Lot Number:</span>
                      <span className="text-sm">{immunization.lot_number}</span>
                    </div>
                  )}
                </div>
                
                {immunization.notes && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <p className="text-sm text-gray-600">{immunization.notes}</p>
                  </div>
                )}
              </div>
            </DataCard>
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg border border-dashed border-gray-200">
            <Syringe className="h-10 w-10 text-blue-400 mb-3" />
            <h3 className="font-medium text-lg mb-1">No immunizations recorded</h3>
            <p className="text-sm text-gray-500 text-center mb-4">
              Add your vaccination history to keep track of your immunization status.
            </p>
            <Button 
              variant="outline"
              onClick={() => setShowImmunizationForm(true)}
              className="flex items-center gap-1"
            >
              <Plus className="h-4 w-4" />
              Add Immunization
            </Button>
          </div>
        )}
      </div>

      <ImmunizationForm 
        isOpen={showImmunizationForm} 
        onClose={() => setShowImmunizationForm(false)} 
        onSuccess={handleAddSuccess}
      />
    </div>
  );
};

export default ImmunizationsTab;
