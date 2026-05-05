import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Droplet, Activity, TrendingUp, TrendingDown } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface MetabolicTabProps {
  userId?: string;
  readOnly?: boolean;
}

export const MetabolicTab: React.FC<MetabolicTabProps> = ({ userId: propUserId, readOnly = false }) => {
  const { user } = useAuth();
  const effectiveUserId = propUserId || user?.id;
  const [metabolicData, setMetabolicData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!effectiveUserId) return;
      
      try {
        // Legacy vitalFusionStorage removed - data from AcuVital pipeline
        setMetabolicData(null);
      } catch (error) {
        console.error('Error loading metabolic data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();

    const handleUpdate = () => loadData();
    window.addEventListener('vitalfusion-pipeline-complete', handleUpdate);
    return () => window.removeEventListener('vitalfusion-pipeline-complete', handleUpdate);
  }, [effectiveUserId]);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Droplet className="h-5 w-5" />
            Metabolic Biomarkers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading metabolic data...</p>
        </CardContent>
      </Card>
    );
  }

  if (!metabolicData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Droplet className="h-5 w-5" />
            Metabolic Biomarkers
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No metabolic scan data available yet. Complete an AI health scan to see your metabolic biomarkers.</p>
        </CardContent>
      </Card>
    );
  }

  const biomarkers = [
    { label: 'Hemoglobin', value: metabolicData.hemoglobin?.toFixed(1), unit: 'g/dL', range: '12.0-17.0' },
    { label: 'HbA1c', value: metabolicData.hbA1c?.toFixed(1), unit: '%', range: '4.0-5.6' },
    { label: 'Blood Glucose', value: metabolicData.bloodGlucose?.toFixed(0), unit: 'mg/dL', range: '70-100' },
    { label: 'Total Cholesterol', value: metabolicData.totalCholesterol?.toFixed(0), unit: 'mg/dL', range: '<200' },
    { label: 'Bilirubin', value: metabolicData.bilirubin?.toFixed(1), unit: 'mg/dL', range: '0.1-1.2' },
    { label: 'Sodium (Na⁺)', value: metabolicData.sodium?.toFixed(1), unit: 'mmol/L', range: '136-145' },
    { label: 'Potassium (K⁺)', value: metabolicData.potassium?.toFixed(1), unit: 'mmol/L', range: '3.5-5.0' },
    { label: 'Calcium (Ca²⁺)', value: metabolicData.calcium?.toFixed(1), unit: 'mg/dL', range: '8.5-10.5' },
    { label: 'Magnesium (Mg²⁺)', value: metabolicData.magnesium?.toFixed(1), unit: 'mg/dL', range: '1.7-2.3' },
    { label: 'Chloride (Cl⁻)', value: metabolicData.chloride?.toFixed(0), unit: 'mmol/L', range: '96-106' },
    { label: 'Creatinine', value: metabolicData.creatinine?.toFixed(2), unit: 'mg/dL', range: '0.6-1.2' },
    { label: 'Urea', value: metabolicData.urea?.toFixed(0), unit: 'mg/dL', range: '7-20' },
    { label: 'CRP', value: metabolicData.crp?.toFixed(1), unit: 'mg/L', range: '<3.0' },
    { label: 'Hydration', value: metabolicData.hydration?.toFixed(0), unit: '%', range: '60-75' },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Droplet className="h-5 w-5 text-united-navy dark:text-united-gold" />
          Metabolic Biomarkers
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          AI-generated biomarkers from facial scan analysis
        </p>
        {metabolicData.apcCorrectionApplied && (
          <Badge variant="secondary" className="w-fit">
            <Activity className="h-3 w-3 mr-1" />
            APC Correction Applied
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {biomarkers.map((biomarker, index) => (
            <div key={index} className="flex justify-between items-center p-3 bg-muted/50 rounded-lg">
              <div>
                <p className="font-medium text-sm">{biomarker.label}</p>
                <p className="text-xs text-muted-foreground">Normal: {biomarker.range}</p>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-foreground">
                  {biomarker.value} <span className="text-sm font-normal">{biomarker.unit}</span>
                </p>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-4 p-3 bg-info/10 border border-info/20 rounded-lg">
          <p className="text-sm text-info-foreground">
            ℹ️ These values are AI-generated estimates using proprietary facial analysis algorithms. 
            Always confirm with laboratory testing for clinical decisions.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

export default MetabolicTab;
