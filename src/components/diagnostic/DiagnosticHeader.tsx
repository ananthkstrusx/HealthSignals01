
import React from 'react';
import { Button } from "@/components/ui/button";
import { Plus, ListFilter, Grid, TableProperties } from "lucide-react";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";

interface StatusOption {
  value: string;
  label: string;
}

interface DiagnosticHeaderProps {
  title: string;
  addButtonText: string;
  onAddNew: () => void;
  statusFilter?: string;
  onStatusFilterChange?: (status: string) => void;
  statusOptions?: StatusOption[];
  viewMode?: 'cards' | 'table';
  onViewModeChange?: (mode: 'cards' | 'table') => void;
}

const DiagnosticHeader: React.FC<DiagnosticHeaderProps> = ({
  title,
  addButtonText,
  onAddNew,
  statusFilter,
  onStatusFilterChange,
  statusOptions,
  viewMode,
  onViewModeChange,
}) => {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-2 sm:space-y-0">
      <h2 className="text-2xl font-bold text-united-navy dark:text-white">{title}</h2>
      
      <div className="flex items-center space-x-2">
        {statusFilter && onStatusFilterChange && statusOptions && (
          <div className="flex items-center space-x-2">
            <ListFilter className="h-4 w-4 text-united-navy dark:text-white" />
            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="Filter" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Results</SelectItem>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        
        {viewMode && onViewModeChange && (
          <div className="flex border rounded-md">
            <Button
              variant={viewMode === 'cards' ? 'default' : 'outline'} 
              size="sm"
              className={`rounded-r-none px-2 ${viewMode === 'cards' ? 'bg-united-navy text-white hover:bg-united-navy/90' : 'border-united-navy/30 text-united-navy hover:bg-united-navy/10'}`}
              onClick={() => onViewModeChange('cards')}
            >
              <Grid className="h-4 w-4" />
            </Button>
            <Button
              variant={viewMode === 'table' ? 'default' : 'outline'}
              size="sm"
              className={`rounded-l-none px-2 ${viewMode === 'table' ? 'bg-united-navy text-white hover:bg-united-navy/90' : 'border-united-navy/30 text-united-navy hover:bg-united-navy/10'}`}
              onClick={() => onViewModeChange('table')}
            >
              <TableProperties className="h-4 w-4" />
            </Button>
          </div>
        )}
        
        <Button onClick={onAddNew} className="bg-united-navy hover:bg-united-navy/90 text-white">
          <Plus className="mr-2 h-4 w-4" /> {addButtonText}
        </Button>
      </div>
    </div>
  );
};

export default DiagnosticHeader;
