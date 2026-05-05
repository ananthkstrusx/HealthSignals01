/**
 * PeriodSelectionGate
 * Mandatory step between tile click and data rendering.
 * User must select Latest or Date Range before any insights are shown.
 */

import React, { useState } from 'react';
import { format } from 'date-fns';
import { CalendarIcon, Clock, CalendarDays, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { PeriodSelection, PeriodType } from '@/services/clinical-oversight/governance/coaTypes';

interface PeriodSelectionGateProps {
  onPeriodSelected: (selection: PeriodSelection) => void;
  isValidating: boolean;
  children: React.ReactNode;
  periodConfirmed: boolean;
}

export function PeriodSelectionGate({
  onPeriodSelected,
  isValidating,
  children,
  periodConfirmed,
}: PeriodSelectionGateProps) {
  const [periodType, setPeriodType] = useState<PeriodType>('latest');
  const [startDate, setStartDate] = useState<Date | undefined>();
  const [endDate, setEndDate] = useState<Date | undefined>();

  const handleConfirm = () => {
    const selection: PeriodSelection = { type: periodType };
    if (periodType === 'date_range' && startDate && endDate) {
      selection.startDate = startDate;
      selection.endDate = endDate;
    }
    onPeriodSelected(selection);
  };

  // If validating, show validation message
  if (isValidating && !periodConfirmed) {
    return (
      <Card className="border-united-gold/30">
        <CardContent className="py-16 text-center">
          <Loader2 className="h-10 w-10 text-united-gold animate-spin mx-auto mb-4" />
          <p className="text-lg font-semibold text-united-navy dark:text-white">
            Validating your physiological insights…
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            Clinical Oversight Agent is reviewing your data
          </p>
        </CardContent>
      </Card>
    );
  }

  // If confirmed and not validating, render children
  if (periodConfirmed) {
    return <>{children}</>;
  }

  // Period selection UI
  const canConfirm = periodType === 'latest' || (startDate && endDate);

  return (
    <Card className="border-united-gold/30">
      <CardHeader>
        <CardTitle className="text-united-navy dark:text-white flex items-center gap-2">
          <Clock className="h-5 w-5 text-united-gold" />
          Select Viewing Period
        </CardTitle>
        <CardDescription>
          Choose a time period to view your physiological insights
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Period type selection */}
        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={() => setPeriodType('latest')}
            className={cn(
              'flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all min-h-[80px]',
              periodType === 'latest'
                ? 'bg-united-navy text-white border-united-gold shadow-lg'
                : 'bg-white dark:bg-card border-muted hover:border-united-gold'
            )}
          >
            <Clock className={cn('h-6 w-6 mb-1', periodType === 'latest' ? 'text-united-gold' : 'text-united-navy dark:text-white')} />
            <span className="font-semibold text-sm">Latest</span>
            <span className={cn('text-xs mt-0.5', periodType === 'latest' ? 'text-white/70' : 'text-muted-foreground')}>
              Most recent snapshot
            </span>
          </button>

          <button
            onClick={() => setPeriodType('date_range')}
            className={cn(
              'flex flex-col items-center justify-center p-4 rounded-lg border-2 transition-all min-h-[80px]',
              periodType === 'date_range'
                ? 'bg-united-navy text-white border-united-gold shadow-lg'
                : 'bg-white dark:bg-card border-muted hover:border-united-gold'
            )}
          >
            <CalendarDays className={cn('h-6 w-6 mb-1', periodType === 'date_range' ? 'text-united-gold' : 'text-united-navy dark:text-white')} />
            <span className="font-semibold text-sm">Date Range</span>
            <span className={cn('text-xs mt-0.5', periodType === 'date_range' ? 'text-white/70' : 'text-muted-foreground')}>
              Historical context
            </span>
          </button>
        </div>

        {/* Date pickers for date range */}
        {periodType === 'date_range' && (
          <div className="grid grid-cols-2 gap-3">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn('justify-start text-left font-normal', !startDate && 'text-muted-foreground')}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {startDate ? format(startDate, 'PPP') : 'Start date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={startDate}
                  onSelect={setStartDate}
                  disabled={(date) => date > new Date()}
                  initialFocus
                  className={cn('p-3 pointer-events-auto')}
                />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn('justify-start text-left font-normal', !endDate && 'text-muted-foreground')}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {endDate ? format(endDate, 'PPP') : 'End date'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={endDate}
                  onSelect={setEndDate}
                  disabled={(date) => date > new Date() || (startDate ? date < startDate : false)}
                  initialFocus
                  className={cn('p-3 pointer-events-auto')}
                />
              </PopoverContent>
            </Popover>
          </div>
        )}

        {/* Confirm button */}
        <Button
          onClick={handleConfirm}
          disabled={!canConfirm}
          className="w-full bg-united-navy hover:bg-united-navy/90 text-white"
        >
          View Insights
        </Button>
      </CardContent>
    </Card>
  );
}
