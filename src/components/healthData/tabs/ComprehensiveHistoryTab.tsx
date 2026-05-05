import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useComprehensiveHealthHistory } from '@/hooks/health-data/useComprehensiveHealthHistory';
import { TimeframeFilter } from '@/hooks/health-data/types';
import { 
  Heart, 
  Activity, 
  Droplet, 
  Stethoscope, 
  Calendar,
  TrendingUp,
  TrendingDown,
  AlertCircle,
  Bell,
  CheckCircle
} from 'lucide-react';

interface ComprehensiveHistoryTabProps {
  timeframe: TimeframeFilter;
  onTimeframeChange: (timeframe: TimeframeFilter) => void;
  userId?: string;
}

const ComprehensiveHistoryTab: React.FC<ComprehensiveHistoryTabProps> = ({
  timeframe,
  onTimeframeChange,
  userId
}) => {
  const { entries, loading } = useComprehensiveHealthHistory(timeframe, userId);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'vitals':
        return <Heart className="h-4 w-4" />;
      case 'measurements':
        return <Activity className="h-4 w-4" />;
      case 'bloodwork':
        return <Droplet className="h-4 w-4" />;
      case 'symptoms':
        return <Stethoscope className="h-4 w-4" />;
      case 'alert':
        return <Bell className="h-4 w-4" />;
      default:
        return <Calendar className="h-4 w-4" />;
    }
  };

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      vitals: 'bg-united-navy/10 text-united-navy dark:bg-united-navy/30 dark:text-united-navy-lighter',
      measurements: 'bg-united-blue/10 text-united-blue dark:bg-united-blue/30 dark:text-blue-300',
      bloodwork: 'bg-united-gold/10 text-united-navy dark:bg-united-gold/20 dark:text-united-gold-light',
      symptoms: 'bg-united-gold/20 text-united-navy dark:bg-united-gold/30 dark:text-united-gold-light',
      provider: 'bg-united-navy/15 text-united-navy dark:bg-united-navy/30 dark:text-united-navy-lighter',
      consultation: 'bg-united-blue/15 text-united-blue dark:bg-united-blue/30 dark:text-blue-300',
      alert: 'bg-united-gold/30 text-united-navy dark:bg-united-gold/40 dark:text-united-gold-light',
    };

    return (
      <Badge variant="outline" className={colors[type] || ''}>
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </Badge>
    );
  };

  const renderVitals = (data: any) => (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {data.heart_rate && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Heart Rate</p>
          <p className="font-medium">{data.heart_rate} bpm</p>
        </div>
      )}
      {data.blood_pressure_systolic && data.blood_pressure_diastolic && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Blood Pressure</p>
          <p className="font-medium">{data.blood_pressure_systolic}/{data.blood_pressure_diastolic} mmHg</p>
        </div>
      )}
      {data.temperature && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Temperature</p>
          <p className="font-medium">{data.temperature}°F</p>
        </div>
      )}
      {data.oxygen_saturation && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">O₂ Saturation</p>
          <p className="font-medium">{data.oxygen_saturation}%</p>
        </div>
      )}
      {data.respiratory_rate && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Respiratory Rate</p>
          <p className="font-medium">{data.respiratory_rate} /min</p>
        </div>
      )}
      {data.pulse_rhythm && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Pulse Rhythm</p>
          <p className="font-medium">{data.pulse_rhythm}</p>
        </div>
      )}
    </div>
  );

  const renderMeasurements = (data: any) => (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {data.weight && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Weight</p>
          <p className="font-medium flex items-center gap-2">
            {data.weight} kg
            {data.weight_changed && data.weight_change_amount && (
              <span className="text-xs">
                {data.weight_change_amount > 0 ? (
                  <TrendingUp className="h-3 w-3 text-red-500 inline" />
                ) : (
                  <TrendingDown className="h-3 w-3 text-green-500 inline" />
                )}
                {Math.abs(data.weight_change_amount)} {data.weight_change_unit}
              </span>
            )}
          </p>
        </div>
      )}
      {data.height && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Height</p>
          <p className="font-medium">{data.height} cm</p>
        </div>
      )}
      {data.bmi && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">BMI</p>
          <p className="font-medium">{data.bmi}</p>
        </div>
      )}
      {data.waist_circumference && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Waist</p>
          <p className="font-medium">{data.waist_circumference} cm</p>
        </div>
      )}
      {data.body_fat_percentage && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Body Fat</p>
          <p className="font-medium">{data.body_fat_percentage}%</p>
        </div>
      )}
    </div>
  );

  const renderBloodWork = (data: any) => (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      {data.glucose_level && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Glucose</p>
          <p className="font-medium">{data.glucose_level} mg/dL</p>
        </div>
      )}
      {data.a1c && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">A1C</p>
          <p className="font-medium">{data.a1c}%</p>
        </div>
      )}
      {data.total_cholesterol && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Total Cholesterol</p>
          <p className="font-medium">{data.total_cholesterol} mg/dL</p>
        </div>
      )}
      {data.hdl && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">HDL</p>
          <p className="font-medium">{data.hdl} mg/dL</p>
        </div>
      )}
      {data.ldl && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">LDL</p>
          <p className="font-medium">{data.ldl} mg/dL</p>
        </div>
      )}
      {data.triglycerides && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Triglycerides</p>
          <p className="font-medium">{data.triglycerides} mg/dL</p>
        </div>
      )}
    </div>
  );

  const renderSymptoms = (data: any) => (
    <div className="space-y-3">
      {data.notes && (
        <div>
          <p className="text-sm font-medium mb-1">Details:</p>
          <p className="text-sm text-muted-foreground">{data.notes}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {data.heart_symptoms === 'Yes' && (
          <Badge variant="outline" className="bg-red-50 dark:bg-red-950">Heart Symptoms</Badge>
        )}
        {data.prediabetes_symptoms === 'Positive' && (
          <Badge variant="outline" className="bg-yellow-50 dark:bg-yellow-950">Prediabetes</Badge>
        )}
        {data.copd_symptoms && (
          <Badge variant="outline" className="bg-united-navy/10 dark:bg-united-navy/30">Respiratory</Badge>
        )}
        {data.ckd_symptoms && (
          <Badge variant="outline" className="bg-united-navy/15 dark:bg-united-navy/30">Kidney-related</Badge>
        )}
        {data.urgency_level && (
          <Badge 
            variant={data.urgency_level === 'high' ? 'destructive' : data.urgency_level === 'medium' ? 'default' : 'secondary'}
          >
            {data.urgency_level} urgency
          </Badge>
        )}
      </div>
    </div>
  );

  const renderAlert = (data: any) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <p className="text-sm font-medium">{data.title}</p>
          <p className="text-sm text-muted-foreground">{data.description}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <Badge 
            variant={data.severity === 'critical' ? 'destructive' : data.severity === 'warning' ? 'default' : 'secondary'}
          >
            {data.severity?.toUpperCase() || 'INFO'}
          </Badge>
          {data.resolved_at && (
            <div className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="h-3 w-3" />
              <span>Resolved</span>
            </div>
          )}
        </div>
      </div>
      {data.resolved_at && (
        <div className="pt-2 border-t space-y-1">
          <p className="text-xs text-muted-foreground">
            Resolved on: {new Date(data.resolved_at).toLocaleString()}
          </p>
          {data.resolved_by && (
            <p className="text-xs text-muted-foreground">
              Resolved by: Care Team
            </p>
          )}
        </div>
      )}
      {data.update_type && (
        <div className="pt-2">
          <Badge variant="outline" className="text-xs">
            Type: {data.update_type}
          </Badge>
        </div>
      )}
    </div>
  );

  const renderEntryContent = (entry: any) => {
    switch (entry.type) {
      case 'vitals':
        return renderVitals(entry.data);
      case 'measurements':
        return renderMeasurements(entry.data);
      case 'bloodwork':
        return renderBloodWork(entry.data);
      case 'symptoms':
        return renderSymptoms(entry.data);
      case 'alert':
        return renderAlert(entry.data);
      default:
        return <p className="text-sm text-muted-foreground">No details available</p>;
    }
  };

  return (
    <Card>
      <CardHeader className="px-3 py-4 sm:px-6 sm:py-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
          <div className="space-y-1">
            <CardTitle className="text-base sm:text-lg">Health Prescreening History</CardTitle>
            <CardDescription className="text-xs sm:text-sm">
              View your historical health data entries across all categories
            </CardDescription>
          </div>
          <Select value={timeframe} onValueChange={onTimeframeChange}>
            <SelectTrigger className="w-full sm:w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="week">Week</SelectItem>
              <SelectItem value="month">Month</SelectItem>
              <SelectItem value="year">Year</SelectItem>
              <SelectItem value="all">All Time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="px-3 py-4 sm:px-6 sm:py-6">
        {loading ? (
          <div className="text-center py-6 sm:py-8 text-muted-foreground text-sm">
            Loading health history...
          </div>
        ) : entries.length === 0 ? (
          <div className="text-center py-6 sm:py-8 text-muted-foreground">
            <AlertCircle className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 opacity-50" />
            <p className="text-sm">No health data recorded for the selected timeframe.</p>
            <p className="text-xs sm:text-sm mt-2">Use the tabs above to record your health information.</p>
          </div>
        ) : (
          <Accordion type="single" collapsible className="w-full">
            {entries.map((entry) => (
              <AccordionItem key={`${entry.type}-${entry.id}`} value={`${entry.type}-${entry.id}`}>
                <AccordionTrigger className="hover:no-underline py-3 sm:py-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full pr-4 gap-2 sm:gap-0">
                    <div className="flex items-center gap-2 sm:gap-3">
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
                        {getTypeIcon(entry.type)}
                        <Calendar className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-muted-foreground" />
                      </div>
                      <span className="font-medium text-sm sm:text-base">
                        {new Date(entry.date).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <div className="self-start sm:self-auto">
                      {getTypeBadge(entry.type)}
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="pt-3 sm:pt-4 space-y-3 sm:space-y-4">
                    {renderEntryContent(entry)}
                    <div className="pt-2 sm:pt-3 border-t">
                      <p className="text-[10px] sm:text-xs text-muted-foreground">
                        Recorded: {new Date(entry.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
      </CardContent>
    </Card>
  );
};

export default ComprehensiveHistoryTab;
