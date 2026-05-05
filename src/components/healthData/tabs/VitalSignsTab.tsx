import React, { useState } from 'react';
import { useVitalSigns } from '@/hooks/health-data/useVitalSigns';
import { useLatestVitalFusionScan } from '@/hooks/health-data/useLatestVitalFusionScan';
import { useAuth } from '@/contexts/AuthContext';
import { VitalSignsHistoryAccordion } from '../VitalSignsHistoryAccordion';
import { ManualVitalSignsForm } from '../components/ManualVitalSignsForm';
import { TimeframeFilter, ManualVitalSignsInput } from '@/hooks/health-data/types';
import { Button } from '@/components/ui/button';
import { Download, Plus, AlertCircle } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { format } from 'date-fns';

interface VitalSignsTabProps {
  userId?: string;
  readOnly?: boolean;
}

const VitalSignsTab: React.FC<VitalSignsTabProps> = ({ userId: propUserId, readOnly = false }) => {
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('month');
  const [isImporting, setIsImporting] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { user } = useAuth();
  const effectiveUserId = propUserId || user?.id;
  const { vitalSigns, loading, addVitalSigns, addManualVitalSigns } = useVitalSigns(timeframe);
  const { vitals: latestVitalFusionVitals, hasData: hasVitalFusionData, latestScan } = useLatestVitalFusionScan(effectiveUserId);
  const { toast } = useToast();

  const handleImportFromAIScan = async () => {
    if (!latestVitalFusionVitals) {
      toast({
        title: 'No AcuVital One Scan Data',
        description: 'No recent AcuVital One scan found. Please complete a scan first.',
        variant: 'destructive'
      });
      return;
    }

    setIsImporting(true);
    try {
      const vitalsData = {
        heartRate: latestVitalFusionVitals.heart_rate?.toString() || '',
        bloodPressureSystolic: latestVitalFusionVitals.systolic_bp?.toString() || '',
        bloodPressureDiastolic: latestVitalFusionVitals.diastolic_bp?.toString() || '',
        respiratoryRate: latestVitalFusionVitals.respiratory_rate?.toString() || '',
        oxygenSaturation: latestVitalFusionVitals.oxygen_saturation?.toString() || '',
        temperature: latestVitalFusionVitals.temperature?.toString() || '',
        pulseRhythm: 'Regular'
      };

      const success = await addVitalSigns(vitalsData, { sourceType: 'ai_scan' });
      
      if (success) {
        toast({
          title: 'Success',
          description: 'AcuVital One scan data imported successfully',
        });
      }
    } catch (error) {
      console.error('Error importing AcuVital One scan data:', error);
      toast({
        title: 'Error',
        description: 'Failed to import AcuVital One scan data',
        variant: 'destructive'
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleManualSubmit = async (data: ManualVitalSignsInput): Promise<boolean> => {
    setIsSubmitting(true);
    try {
      const success = await addManualVitalSigns(data);
      return success;
    } finally {
      setIsSubmitting(false);
    }
  };

  // Format the latest scan date for display
  const latestScanInfo = latestScan?.created_at 
    ? `Latest scan: ${format(new Date(latestScan.created_at), 'MMM d, yyyy h:mm a')}`
    : null;

  return (
    <div className="space-y-3 sm:space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
        <h2 className="text-lg sm:text-xl font-semibold">Vital Signs</h2>
        {!readOnly && (
          <div className="flex flex-col sm:flex-row gap-2">
            <Button 
              onClick={() => setShowManualForm(true)}
              disabled={showManualForm}
              size="sm"
              className="gap-2 w-full sm:w-auto min-h-[44px] bg-united-navy hover:bg-united-navy-dark text-white"
            >
              <Plus className="h-4 w-4 flex-shrink-0" />
              <span className="text-sm">Add Manual Reading</span>
            </Button>
            <Button 
              onClick={handleImportFromAIScan}
              disabled={isImporting || !hasVitalFusionData}
              size="sm"
              variant="outline"
              className="gap-2 w-full sm:w-auto min-h-[44px] border-united-navy text-united-navy hover:bg-united-navy/10"
            >
              <Download className="h-4 w-4 flex-shrink-0" />
              <span className="text-sm">{isImporting ? 'Importing...' : 'Import from AcuVital One'}</span>
            </Button>
          </div>
        )}
      </div>

      {!readOnly && !showManualForm && (
        <div className="bg-united-navy/5 dark:bg-united-navy/20 border border-united-navy/20 dark:border-united-navy-lighter/30 rounded-lg p-3 text-xs sm:text-sm">
          <p className="text-united-navy dark:text-united-navy-lighter">
            📊 Enter vital signs from your BP monitor, pulse oximeter, or other devices. 
            {hasVitalFusionData && latestScanInfo && (
              <span className="block mt-1 font-medium">
                {latestScanInfo} — Click "Import from AcuVital One" to add.
              </span>
            )}
            {!hasVitalFusionData && (
              <span className="block mt-1 text-muted-foreground">
                No AcuVital One scan available. Complete a scan to enable import.
              </span>
            )}
          </p>
        </div>
      )}

      {/* Show preview of what will be imported */}
      {!readOnly && !showManualForm && hasVitalFusionData && latestVitalFusionVitals && (
        <div className="bg-united-navy/10 dark:bg-united-navy/30 border border-united-navy/30 dark:border-united-navy-lighter rounded-lg p-3 text-xs sm:text-sm">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="h-4 w-4 text-united-navy dark:text-united-gold-light" />
            <span className="font-medium text-united-navy dark:text-white">Available AcuVital One Data:</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-united-navy/80 dark:text-white/80">
            {latestVitalFusionVitals.systolic_bp && latestVitalFusionVitals.diastolic_bp && (
              <span>BP: {Math.round(latestVitalFusionVitals.systolic_bp)}/{Math.round(latestVitalFusionVitals.diastolic_bp)} mmHg</span>
            )}
            {latestVitalFusionVitals.heart_rate && (
              <span>HR: {Math.round(latestVitalFusionVitals.heart_rate)} bpm</span>
            )}
            {latestVitalFusionVitals.oxygen_saturation && (
              <span>SpO₂: {Math.round(latestVitalFusionVitals.oxygen_saturation)}%</span>
            )}
          </div>
        </div>
      )}

      {showManualForm && (
        <ManualVitalSignsForm
          onSubmit={handleManualSubmit}
          onCancel={() => setShowManualForm(false)}
          isSubmitting={isSubmitting}
        />
      )}

      <VitalSignsHistoryAccordion
        data={vitalSigns}
        timeframe={timeframe}
        onTimeframeChange={setTimeframe}
      />
    </div>
  );
};

export default VitalSignsTab;
