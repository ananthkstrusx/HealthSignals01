
import React from 'react';
import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';

interface HealthDataHeaderProps {
  title: string;
  description: string;
  date: Date | undefined;
  setDate: (date: Date | undefined) => void;
}

export const HealthDataHeader: React.FC<HealthDataHeaderProps> = ({
  title,
  description,
  date,
  setDate
}) => {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <h2 className="text-base sm:text-lg font-semibold">{title}</h2>
        <p className="text-xs sm:text-sm text-muted-foreground">{description}</p>
      </div>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full sm:w-[200px] lg:w-[240px] justify-start text-left font-normal text-sm">
            <CalendarIcon className="mr-2 h-4 w-4 flex-shrink-0" />
            {date ? format(date, 'PPP') : <span>Pick a date</span>}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            mode="single"
            selected={date}
            onSelect={setDate}
            initialFocus
          />
        </PopoverContent>
      </Popover>
    </div>
  );
};
