
import React, { memo } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue} from "@/components/ui/select";
import { DatePicker } from "@/components/ui/date-picker";

interface FilterBarProps {
  dataSource: string;
  setDataSource: (value: string) => void;
  selectedDate: Date | undefined;
  setSelectedDate: (date: Date | undefined) => void;
}

const FilterBar = ({ dataSource, setDataSource, selectedDate, setSelectedDate }: FilterBarProps) => {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div>
        <label className="text-sm font-medium block mb-2">Filter by Data Source</label>
        <Select value={dataSource} onValueChange={setDataSource}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Select data source" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sources</SelectItem>
            <SelectItem value="patient">Patient Entered</SelectItem>
            <SelectItem value="medical-team">Medical Team</SelectItem>
            <SelectItem value="emr">EMR Integration</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div>
        <label className="text-sm font-medium block mb-2">Filter by Date</label>
        <DatePicker 
          selected={selectedDate} 
          onSelect={setSelectedDate} 
          placeholder="Select a date" 
        />
      </div>
    </div>
  );
};

export default FilterBar;
