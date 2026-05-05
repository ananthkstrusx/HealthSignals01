
import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Clock, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';

interface ConsentExpiryProps {
  formData: {
    consent_valid_until: string;
  };
  isLoading: boolean;
  submitting: boolean;
  onValidUntilChange: (value: string) => void;
}

const ConsentExpiry: React.FC<ConsentExpiryProps> = ({
  formData,
  isLoading,
  submitting,
  onValidUntilChange
}) => {
  // Calculate expiry date based on selection
  const getExpiryDate = (option: string) => {
    if (option === 'never') return null;
    
    const today = new Date();
    
    if (option === '1_year') {
      today.setFullYear(today.getFullYear() + 1);
      return today.toISOString().split('T')[0];
    }
    
    if (option === '2_years') {
      today.setFullYear(today.getFullYear() + 2);
      return today.toISOString().split('T')[0];
    }
    
    if (option === '5_years') {
      today.setFullYear(today.getFullYear() + 5);
      return today.toISOString().split('T')[0];
    }
    
    return null;
  };

  // Format date for display
  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    try {
      return format(new Date(dateString), 'PPP p');
    } catch (error) {
      return dateString;
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center">
        <Clock className="h-4 w-4 mr-2 text-united-navy dark:text-united-gold" />
        <Label htmlFor="consent_valid_until">Consent Valid Until</Label>
      </div>
      
      <Select
        value={formData.consent_valid_until || 'never'}
        onValueChange={onValidUntilChange}
        disabled={isLoading || submitting}
      >
        <SelectTrigger>
          <SelectValue placeholder="Select Duration" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="1_year">1 Year</SelectItem>
          <SelectItem value="2_years">2 Years</SelectItem>
          <SelectItem value="5_years">5 Years</SelectItem>
          <SelectItem value="never">No Expiry</SelectItem>
        </SelectContent>
      </Select>
      
      {formData.consent_valid_until && formData.consent_valid_until !== 'never' && (
        <p className="text-sm text-muted-foreground">
          Your consent will expire on: {formatDate(getExpiryDate(formData.consent_valid_until) || '')}
        </p>
      )}
      
      {!formData.consent_valid_until && (
        <p className="text-sm text-muted-foreground flex items-center">
          <AlertTriangle className="h-3 w-3 mr-1 text-amber-500" />
          Your consent has no expiry date. You can change this at any time.
        </p>
      )}
    </div>
  );
};

export default ConsentExpiry;
