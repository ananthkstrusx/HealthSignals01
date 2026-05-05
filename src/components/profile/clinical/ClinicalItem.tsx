
import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash } from 'lucide-react';

interface ClinicalItemProps {
  id: string;
  name: string;
  details?: string;
  date?: string;
  type: string;
  onRemove: (type: string, id: string) => void;
  onChange: (type: string, id: string, field: string, value: string) => void;
  isLoading: boolean;
  submitting: boolean;
  withDate?: boolean;
}

const ClinicalItem: React.FC<ClinicalItemProps> = ({
  id,
  name,
  details,
  date,
  type,
  onRemove,
  onChange,
  isLoading,
  submitting,
  withDate = false
}) => {
  return (
    <div className="flex gap-3 items-start mb-2">
      <div className="flex-1">
        <Input
          placeholder={`${type === 'allergies' ? 'Allergen' : type === 'medications' ? 'Medication' : type === 'chronic_conditions' ? 'Condition' : 'Name'} name`}
          value={name}
          onChange={(e) => onChange(type, id, 'name', e.target.value)}
          disabled={isLoading || submitting}
          className="mb-1"
        />
        <div className={withDate ? "grid grid-cols-1 md:grid-cols-2 gap-2" : ""}>
          <Input
            placeholder={
              type === 'chronic_conditions' ? "ICD-10 Code (if known)" : 
              type === 'medications' ? "Dosage and frequency" :
              type === 'allergies' ? "Reaction details" :
              type === 'surgeries' ? "Notes" :
              "Details"
            }
            value={details || ''}
            onChange={(e) => onChange(type, id, 'details', e.target.value)}
            disabled={isLoading || submitting}
          />
          {withDate && (
            <Input
              type="date"
              placeholder={type === 'chronic_conditions' ? "Diagnosis date" : "Date"}
              value={date || ''}
              onChange={(e) => onChange(type, id, 'date', e.target.value)}
              disabled={isLoading || submitting}
            />
          )}
        </div>
      </div>
      <Button 
        type="button" 
        variant="ghost" 
        size="sm" 
        onClick={() => onRemove(type, id)}
        disabled={isLoading || submitting}
      >
        <Trash className="h-4 w-4 text-destructive" />
      </Button>
    </div>
  );
};

export default ClinicalItem;
