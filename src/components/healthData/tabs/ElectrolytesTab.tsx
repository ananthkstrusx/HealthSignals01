import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Droplet, Activity } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface ElectrolytesTabProps {
  userId?: string;
  readOnly?: boolean;
}

export const ElectrolytesTab: React.FC<ElectrolytesTabProps> = ({ userId: propUserId, readOnly = false }) => {
  const { user } = useAuth();
  const effectiveUserId = propUserId || user?.id;
  const [electrolyteData, setElectrolyteData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!effectiveUserId) return;
      
      try {
        // Legacy vitalFusionStorage removed - data from AcuVital pipeline
        setElectrolyteData(null);
      } catch (error) {
        console.error('Error loading electrolyte data:', error);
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
            Electrolytes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Loading electrolyte data...</p>
        </CardContent>
      </Card>
    );
  }

  if (!electrolyteData) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Droplet className="h-5 w-5" />
            Electrolytes
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No electrolyte data available yet. Complete an AI health scan to see your electrolyte levels.</p>
        </CardContent>
      </Card>
    );
  }

  const electrolytes = [
    { label: 'Sodium (Na⁺)', value: electrolyteData.sodium?.value?.toFixed(1), unit: 'mmol/L', range: '136-145', confidence: electrolyteData.sodium?.confidence },
    { label: 'Potassium (K⁺)', value: electrolyteData.potassium?.value?.toFixed(1), unit: 'mmol/L', range: '3.5-5.0', confidence: electrolyteData.potassium?.confidence },
    { label: 'Calcium (Ca²⁺)', value: electrolyteData.calcium?.value?.toFixed(1), unit: 'mg/dL', range: '8.5-10.5', confidence: electrolyteData.calcium?.confidence },
    { label: 'Magnesium (Mg²⁺)', value: electrolyteData.magnesium?.value?.toFixed(1), unit: 'mg/dL', range: '1.7-2.3', confidence: electrolyteData.magnesium?.confidence },
    { label: 'Chloride (Cl⁻)', value: electrolyteData.chloride?.value?.toFixed(0), unit: 'mmol/L', range: '96-106', confidence: electrolyteData.chloride?.confidence },
  ];

  const getStatusVariant = (value: number, range: string) => {
    const [min, max] = range.split('-').map(Number);
    if (value < min || value > max) return 'destructive';
    return 'default';
  };

  return (
    <Card className="border-slate-200 bg-white shadow-sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Droplet className="h-5 w-5 text-blue-500" />
          Electrolytes
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {electrolytes.map((item) => (
            <div key={item.label} className="p-4 rounded-lg border border-slate-200 bg-gradient-to-br from-slate-50 to-blue-50">
              <div className="flex items-start justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">{item.label}</span>
                {item.confidence && (
                  <Badge variant="outline" className="text-xs">
                    {(item.confidence * 100).toFixed(0)}%
                  </Badge>
                )}
              </div>
              <div className="flex items-baseline gap-2 mb-2">
                <span className="text-2xl font-bold text-slate-800">
                  {item.value || 'N/A'}
                </span>
                {item.value && (
                  <span className="text-sm text-slate-600">{item.unit}</span>
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Range: {item.range}</span>
                {item.value && (
                  <Badge variant={getStatusVariant(parseFloat(item.value), item.range)} className="text-xs">
                    {getStatusVariant(parseFloat(item.value), item.range) === 'destructive' ? 'Out of Range' : 'Normal'}
                  </Badge>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default ElectrolytesTab;
