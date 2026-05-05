
import React from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export interface ChartPeriodSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

export function ChartPeriodSelector({ value, onChange }: ChartPeriodSelectorProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-gray-500">Chart Period:</span>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-[140px]">
          <SelectValue placeholder="Select period" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="week">1 Week</SelectItem>
          <SelectItem value="month">1 Month</SelectItem>
          <SelectItem value="3months">3 Months</SelectItem>
          <SelectItem value="year">1 Year</SelectItem>
          <SelectItem value="all">All Time</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
