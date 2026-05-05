import React from 'react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Activity, Heart, Thermometer, Wind, AlertCircle, User, Stethoscope, Cpu, FileInput } from 'lucide-react';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TimeframeFilter, VitalSignSourceType } from '@/hooks/health-data/types';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface VitalSignsHistoryAccordionProps {
  data: any[];
  timeframe: TimeframeFilter;
  onTimeframeChange: (timeframe: TimeframeFilter) => void;
}

const SourceBadge: React.FC<{ sourceType?: VitalSignSourceType; recorderName?: string }> = ({ 
  sourceType = 'self_test',
  recorderName 
}) => {
  const sourceConfig = {
    self_test: {
      label: 'Self-Test',
      icon: User,
      variant: 'secondary' as const,
      className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
    },
    nurse_provider: {
      label: 'Nurse/Provider',
      icon: Stethoscope,
      variant: 'default' as const,
      className: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
    },
    ai_scan: {
      label: 'AI Scan',
      icon: Cpu,
      variant: 'outline' as const,
      className: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
    },
    import: {
      label: 'Imported',
      icon: FileInput,
      variant: 'outline' as const,
      className: 'bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300'
    }
  };

  const config = sourceConfig[sourceType] || sourceConfig.self_test;
  const Icon = config.icon;

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger>
          <Badge variant={config.variant} className={`text-[10px] sm:text-xs gap-1 ${config.className}`}>
            <Icon className="h-3 w-3" />
            {config.label}
          </Badge>
        </TooltipTrigger>
        {recorderName && sourceType === 'nurse_provider' && (
          <TooltipContent>
            <p>Recorded by: {recorderName}</p>
          </TooltipContent>
        )}
      </Tooltip>
    </TooltipProvider>
  );
};

export const VitalSignsHistoryAccordion: React.FC<VitalSignsHistoryAccordionProps> = ({
  data,
  timeframe,
  onTimeframeChange
}) => {
  const getVitalStatus = (value: number | undefined, normal: [number, number]) => {
    if (!value) return 'outline';
    if (value < normal[0] || value > normal[1]) return 'destructive';
    return 'outline';
  };

  const getStatusIcon = (value: number | undefined, normal: [number, number]) => {
    if (!value) return null;
    if (value < normal[0] || value > normal[1]) {
      return <AlertCircle className="h-3 w-3 text-destructive ml-1" />;
    }
    return null;
  };

  return (
    <Card>
      <CardHeader className="px-3 py-4 sm:px-6 sm:py-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
          <div className="space-y-1">
            <CardTitle className="text-base sm:text-lg">Vital Signs History</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              View your historical health data entries
            </CardDescription>
          </div>
          <Select value={timeframe} onValueChange={onTimeframeChange}>
            <SelectTrigger className="w-full sm:w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Week</SelectItem>
              <SelectItem value="month">Month</SelectItem>
              <SelectItem value="quarter">Quarter</SelectItem>
              <SelectItem value="year">Year</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="px-3 py-4 sm:px-6 sm:py-6">
        {data.length === 0 ? (
          <div className="text-center py-6 sm:py-8 text-muted-foreground text-sm">
            No historical data available for the selected timeframe.
          </div>
        ) : (
          <Accordion type="single" collapsible className="w-full space-y-2">
            {data.map((reading, index) => (
              <AccordionItem 
                key={reading.id} 
                value={reading.id}
                className="border border-border rounded-lg px-3 sm:px-4"
              >
                <AccordionTrigger className="hover:no-underline py-3 sm:py-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full pr-2 gap-2 sm:gap-0">
                    <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                      <Badge variant={index === 0 ? 'default' : 'outline'} className="text-[10px] sm:text-xs">
                        {index === 0 ? 'Latest' : format(new Date(reading.date), 'MMM d')}
                      </Badge>
                      <SourceBadge 
                        sourceType={reading.source_type} 
                        recorderName={reading.recorder_name}
                      />
                      <span className="text-xs sm:text-sm font-medium">
                        {format(new Date(reading.date), 'PPp')}
                      </span>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pb-3 sm:pb-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                    {/* Blood Pressure */}
                    {(reading.blood_pressure_systolic !== null || reading.blood_pressure_diastolic !== null) && (
                      <div className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/30 rounded-lg">
                        <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Blood Pressure</p>
                          <p className="text-base sm:text-lg font-semibold flex items-center flex-wrap gap-1">
                            {reading.blood_pressure_systolic}/{reading.blood_pressure_diastolic} mmHg
                            {getStatusIcon(reading.blood_pressure_systolic, [90, 140])}
                          </p>
                          <Badge 
                            variant={getVitalStatus(reading.blood_pressure_systolic, [90, 140])}
                            className="text-[10px] sm:text-xs mt-1"
                          >
                            {reading.blood_pressure_systolic > 140 || reading.blood_pressure_systolic < 90 
                              ? reading.blood_pressure_systolic > 140 ? 'High' : 'Low'
                              : 'Normal'}
                          </Badge>
                        </div>
                      </div>
                    )}

                    {/* Heart Rate */}
                    {reading.heart_rate !== null && (
                      <div className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/30 rounded-lg">
                        <Heart className="h-4 w-4 sm:h-5 sm:w-5 text-red-500 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Heart Rate</p>
                          <p className="text-base sm:text-lg font-semibold flex items-center flex-wrap gap-1">
                            {reading.heart_rate} bpm
                            {getStatusIcon(reading.heart_rate, [60, 100])}
                          </p>
                          <Badge 
                            variant={getVitalStatus(reading.heart_rate, [60, 100])}
                            className="text-[10px] sm:text-xs mt-1"
                          >
                            {reading.pulse_rhythm || (reading.heart_rate > 100 || reading.heart_rate < 60 
                              ? reading.heart_rate > 100 ? 'Elevated' : 'Low'
                              : 'Normal')}
                          </Badge>
                        </div>
                      </div>
                    )}

                    {reading.respiratory_rate !== null && (
                      <div className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/30 rounded-lg">
                        <Wind className="h-4 w-4 sm:h-5 sm:w-5 text-cyan-500 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Respiratory Rate</p>
                          <p className="text-base sm:text-lg font-semibold flex items-center flex-wrap gap-1">
                            {reading.respiratory_rate} /min
                            {getStatusIcon(reading.respiratory_rate, [12, 20])}
                          </p>
                          <Badge 
                            variant={getVitalStatus(reading.respiratory_rate, [12, 20])}
                            className="text-[10px] sm:text-xs mt-1"
                          >
                            {reading.respiratory_rate > 20 || reading.respiratory_rate < 12
                              ? reading.respiratory_rate > 20 ? 'Elevated' : 'Low'
                              : 'Normal'}
                          </Badge>
                        </div>
                      </div>
                    )}

                    {reading.oxygen_saturation !== null && (
                      <div className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/30 rounded-lg">
                        <Activity className="h-4 w-4 sm:h-5 sm:w-5 text-green-500 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] sm:text-xs text-muted-foreground">SpO₂</p>
                          <p className="text-base sm:text-lg font-semibold flex items-center flex-wrap gap-1">
                            {reading.oxygen_saturation}%
                            {getStatusIcon(reading.oxygen_saturation, [95, 100])}
                          </p>
                          <Badge 
                            variant={getVitalStatus(reading.oxygen_saturation, [95, 100])}
                            className="text-[10px] sm:text-xs mt-1"
                          >
                            {reading.oxygen_saturation < 95 ? 'Low' : 'Normal'}
                          </Badge>
                        </div>
                      </div>
                    )}

                    {reading.temperature !== null && (
                      <div className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/30 rounded-lg">
                        <Thermometer className="h-4 w-4 sm:h-5 sm:w-5 text-orange-500 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Temperature</p>
                          <p className="text-base sm:text-lg font-semibold flex items-center flex-wrap gap-1">
                            {reading.temperature}°C
                            {getStatusIcon(reading.temperature, [36.1, 37.2])}
                          </p>
                          <Badge 
                            variant={getVitalStatus(reading.temperature, [36.1, 37.2])}
                            className="text-[10px] sm:text-xs mt-1"
                          >
                            {reading.temperature > 37.2 || reading.temperature < 36.1
                              ? reading.temperature > 37.2 ? 'Elevated' : 'Low'
                              : 'Normal'}
                          </Badge>
                        </div>
                      </div>
                    )}

                    {reading.pulse_rhythm && (
                      <div className="flex items-start gap-2 sm:gap-3 p-2 sm:p-3 bg-muted/30 rounded-lg">
                        <Heart className="h-4 w-4 sm:h-5 sm:w-5 text-purple-500 mt-0.5 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-[10px] sm:text-xs text-muted-foreground">Pulse Rhythm</p>
                          <p className="text-base sm:text-lg font-semibold">{reading.pulse_rhythm}</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Notes section */}
                  {reading.notes && (
                    <div className="mt-3 p-2 sm:p-3 bg-muted/20 rounded-lg border border-muted">
                      <p className="text-[10px] sm:text-xs text-muted-foreground mb-1">Notes</p>
                      <p className="text-sm">{reading.notes}</p>
                    </div>
                  )}

                  {/* Device info */}
                  {reading.device_type && (
                    <div className="mt-2 text-xs text-muted-foreground">
                      Device: {reading.device_type.replace('_', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase())}
                    </div>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </CardContent>
    </Card>
  );
};
