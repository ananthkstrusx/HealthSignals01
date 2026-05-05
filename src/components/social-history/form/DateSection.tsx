
import React from 'react';
import DateField from './DateField';

interface DateSectionProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (value: string) => void;
  onEndDateChange: (value: string) => void;
  isSubmitting: boolean;
}

const DateSection: React.FC<DateSectionProps> = ({
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  isSubmitting
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {/* Start Date */}
      <DateField
        label="Start Date"
        value={startDate}
        onChange={onStartDateChange}
        disabled={isSubmitting}
      />

      {/* End Date */}
      <DateField
        label="End Date"
        value={endDate}
        onChange={onEndDateChange}
        disabled={isSubmitting}
      />
    </div>
  );
};

export default DateSection;
