
import React from 'react';
import TextField from './TextField';
import { SocialHistorySubcategory } from '../data-models';

interface QuantityFrequencySectionProps {
  quantity: string;
  frequency: string;
  subcategory: SocialHistorySubcategory;
  onQuantityChange: (value: string) => void;
  onFrequencyChange: (value: string) => void;
  isSubmitting: boolean;
}

const QuantityFrequencySection: React.FC<QuantityFrequencySectionProps> = ({
  quantity,
  frequency,
  subcategory,
  onQuantityChange,
  onFrequencyChange,
  isSubmitting
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {/* Quantity */}
      <TextField
        label="Quantity"
        value={quantity}
        onChange={onQuantityChange}
        placeholder={subcategory.includes('tobacco') ? "e.g. 1 pack, 10 sticks, 2 pouches" : "e.g. 1 pack, 2 drinks"}
        disabled={isSubmitting}
      />

      {/* Frequency */}
      <TextField
        label="Frequency"
        value={frequency}
        onChange={onFrequencyChange}
        placeholder="e.g. Daily, Weekly"
        disabled={isSubmitting}
      />
    </div>
  );
};

export default QuantityFrequencySection;
