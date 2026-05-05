
import React from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Plus } from 'lucide-react';
import ClinicalItem from './ClinicalItem';

interface ClinicalItem {
  id: string;
  name: string;
  details?: string;
  date?: string;
}

interface ClinicalSectionProps {
  title: string;
  subtitle?: string;
  type?: string;
  items?: ClinicalItem[];
  onAdd?: (type: string) => void;
  onRemove?: (type: string, id: string) => void;
  onChange?: (type: string, id: string, field: string, value: string) => void;
  isLoading: boolean;
  submitting: boolean;
  withDate?: boolean;
  formData?: any;
  handleChange?: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
  children?: React.ReactNode;
}

const ClinicalSection: React.FC<ClinicalSectionProps> = ({
  title,
  subtitle,
  type = "",
  items = [],
  onAdd,
  onRemove,
  onChange,
  isLoading,
  submitting,
  withDate = false,
  children
}) => {
  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-2">
        <div>
          <Label className="text-lg font-medium">{title}</Label>
          {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
        </div>
        
        {onAdd && (
          <Button 
            type="button" 
            variant="outline" 
            size="sm" 
            onClick={() => onAdd(type)}
            disabled={isLoading || submitting}
          >
            <Plus className="h-4 w-4 mr-1" /> Add
          </Button>
        )}
      </div>
      
      {items && items.length > 0 && items.map((item) => (
        <ClinicalItem
          key={item.id}
          id={item.id}
          name={item.name}
          details={item.details}
          date={item.date}
          type={type}
          onRemove={onRemove}
          onChange={onChange}
          isLoading={isLoading}
          submitting={submitting}
          withDate={withDate}
        />
      ))}
      
      {items && items.length === 0 && !children && (
        <p className="text-sm text-muted-foreground">No {title.toLowerCase()} added</p>
      )}
      
      {children}
    </div>
  );
};

export default ClinicalSection;
