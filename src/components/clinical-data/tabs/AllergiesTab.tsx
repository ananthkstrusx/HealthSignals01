
import React, { memo,  useState  } from 'react';
import { AlertCircle, Plus } from 'lucide-react';
import DataCard from '../DataCard';
import { DataSource } from '../DataSourceBadge';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';
import AllergyForm from '../allergies/AllergyForm';
import { AllergyStatus, AllergySeverity } from '../allergies/allergen-data';

interface Allergy {
  id: string;
  name: string; // Changed from allergen to name to match DB
  reaction: string;
  severity: string;
  onset_date: string; // Changed from identified to onset_date to match DB
  source: DataSource;
  status?: AllergyStatus;
  type?: string;
  notes?: string;
}

interface AllergiesTabProps {
  allergies: Allergy[];
}

const AllergiesTab = ({ allergies }: AllergiesTabProps) => {
  const [showAllergyForm, setShowAllergyForm] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleAddSuccess = () => {
    // Trigger a refresh of the allergies list
    setRefreshTrigger(prev => prev + 1);
  };

  // Get severity color based on severity level
  const getSeverityColor = (severity: string) => {
    switch(severity) {
      case 'Mild': return 'bg-green-100 text-green-800';
      case 'Mild to Moderate': return 'bg-green-200 text-green-800';
      case 'Moderate': return 'bg-yellow-100 text-yellow-800';
      case 'Moderate to Severe': return 'bg-orange-100 text-orange-800';
      case 'Severe': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Get status color based on status
  const getStatusColor = (status?: string) => {
    switch(status) {
      case 'Active': return 'text-red-500';
      case 'Resolved': return 'text-green-500';
      case 'Inactive': return 'text-gray-500';
      default: return 'text-blue-500';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-semibold text-united-navy dark:text-white">Allergies</h2>
        <Button 
          onClick={() => setShowAllergyForm(true)}
          size="sm" 
          className="flex items-center gap-1 bg-united-navy hover:bg-united-navy/90 text-white"
        >
          <Plus className="h-4 w-4" />
          Add Allergy
        </Button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {allergies.length > 0 ? (
          allergies.map((allergy) => (
            <DataCard 
              key={allergy.id}
              id={allergy.id}
              title={allergy.name}
              description={allergy.reaction}
              source={allergy.source}
              footer={`Identified: ${allergy.onset_date ? format(new Date(allergy.onset_date), 'PP') : 'Unknown date'}`}
            >
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Severity:</span>
                  <span className={`text-sm px-2 py-0.5 rounded-full ${getSeverityColor(allergy.severity)}`}>
                    {allergy.severity}
                  </span>
                </div>
                
                {allergy.type && (
                  <div className="flex justify-between">
                    <span className="text-sm font-medium">Category:</span>
                    <span className="text-sm">{allergy.type}</span>
                  </div>
                )}
                
                <div className="flex justify-between">
                  <span className="text-sm font-medium">Status:</span>
                  <span className={`text-sm font-medium ${getStatusColor(allergy.status)}`}>
                    {allergy.status || 'Active'}
                  </span>
                </div>
                
                {allergy.notes && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <p className="text-sm text-gray-600">{allergy.notes}</p>
                  </div>
                )}
              </div>
            </DataCard>
          ))
        ) : (
          <div className="col-span-full flex flex-col items-center justify-center p-8 bg-gray-50 rounded-lg border border-dashed border-gray-200">
            <AlertCircle className="h-10 w-10 text-amber-400 mb-3" />
            <h3 className="font-medium text-lg mb-1">No allergies recorded</h3>
            <p className="text-sm text-gray-500 text-center mb-4">
              Add your allergies to ensure healthcare providers are aware of potential reactions.
            </p>
            <Button 
              variant="outline"
              onClick={() => setShowAllergyForm(true)}
              className="flex items-center gap-1"
            >
              <Plus className="h-4 w-4" />
              Add Allergy
            </Button>
          </div>
        )}
      </div>

      <AllergyForm 
        isOpen={showAllergyForm} 
        onClose={() => setShowAllergyForm(false)} 
        onSuccess={handleAddSuccess}
      />
    </div>
  );
};

export default AllergiesTab;
