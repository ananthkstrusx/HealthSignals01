
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Palette, Download, Database } from 'lucide-react';

interface BiomarkerRange {
  name: string;
  low: number;
  normal: [number, number];
  high: number;
  unit: string;
}

const BIOMARKER_RANGES: BiomarkerRange[] = [
  { name: 'systolic_bp', low: 80, normal: [90, 120], high: 180, unit: 'mmHg' },
  { name: 'diastolic_bp', low: 50, normal: [60, 80], high: 120, unit: 'mmHg' },
  { name: 'hemoglobin', low: 8, normal: [12, 17], high: 22, unit: 'g/dL' },
  { name: 'hbA1c', low: 3.5, normal: [4.0, 5.7], high: 12, unit: '%' },
  { name: 'total_cholesterol', low: 100, normal: [125, 200], high: 350, unit: 'mg/dL' },
  { name: 'blood_glucose', low: 40, normal: [70, 99], high: 400, unit: 'mg/dL' }
];

const FITZPATRICK_SCALES = [
  { type: 'I', description: 'Very Fair (Celtic)', melaninIndex: 0.1, odAdjustment: { R: 1.15, G: 1.10, B: 1.05 } },
  { type: 'II', description: 'Fair (Germanic)', melaninIndex: 0.2, odAdjustment: { R: 1.10, G: 1.05, B: 1.02 } },
  { type: 'III', description: 'Medium (European)', melaninIndex: 0.35, odAdjustment: { R: 1.0, G: 1.0, B: 1.0 } },
  { type: 'IV', description: 'Olive (Mediterranean)', melaninIndex: 0.5, odAdjustment: { R: 0.95, G: 0.98, B: 1.02 } },
  { type: 'V', description: 'Brown (Middle Eastern)', melaninIndex: 0.7, odAdjustment: { R: 0.85, G: 0.90, B: 1.05 } },
  { type: 'VI', description: 'Dark Brown/Black (African)', melaninIndex: 0.9, odAdjustment: { R: 0.75, G: 0.80, B: 1.10 } }
];

export const EnhancedFitzpatrickBiomarkerGenerator: React.FC = () => {
  const [selectedScale, setSelectedScale] = useState<string>('III');
  const [selectedRange, setSelectedRange] = useState<'low' | 'normal' | 'high'>('normal');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedData, setGeneratedData] = useState<any>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  const generateSyntheticBiomarkers = (scaleType: string, range: 'low' | 'normal' | 'high') => {
    const scale = FITZPATRICK_SCALES.find(s => s.type === scaleType);
    if (!scale) return null;

    const biomarkers: any = {};
    const odValues: any = { R: [], G: [], B: [], Y: [] };

    // Generate base OD signals (300 samples for 10 seconds at 30fps)
    const baseR = 175 + (Math.random() - 0.5) * 20;
    const baseG = 182 + (Math.random() - 0.5) *20;
    const baseB = 190 + (Math.random() - 0.5) * 20;

    for (let i = 0; i < 300; i++) {
      const variation = Math.sin(i * 0.1) * 5 + (Math.random() - 0.5) * 3;
      
      odValues.R.push((baseR + variation) * scale.odAdjustment.R);
      odValues.G.push((baseG + variation) * scale.odAdjustment.G);
      odValues.B.push((baseB + variation) * scale.odAdjustment.B);
      odValues.Y.push(((baseR + baseG) / 2 + variation) * ((scale.odAdjustment.R + scale.odAdjustment.G) / 2));
    }

    // Generate biomarkers based on selected range
    BIOMARKER_RANGES.forEach(biomarker => {
      let value: number;
      
      switch (range) {
        case 'low':
          value = biomarker.low + Math.random() * (biomarker.normal[0] - biomarker.low);
          break;
        case 'high':
          value = biomarker.normal[1] + Math.random() * (biomarker.high - biomarker.normal[1]);
          break;
        default: // normal
          value = biomarker.normal[0] + Math.random() * (biomarker.normal[1] - biomarker.normal[0]);
      }

      // Apply Fitzpatrick-specific adjustments
      if (biomarker.name === 'hemoglobin') {
        // Melanin affects light absorption, impacting hemoglobin readings
        value *= (1 - scale.melaninIndex * 0.1);
      }

      biomarkers[biomarker.name] = biomarker.name.includes('glucose') || biomarker.name.includes('cholesterol') 
        ? Math.round(value) 
        : Number(value.toFixed(1));
    });

    return {
      fitzpatrickType: scaleType,
      melaninIndex: scale.melaninIndex,
      description: scale.description,
      biomarkers,
      odValues,
      confidence: 85 + Math.random() * 10,
      range: range,
      generatedAt: new Date().toISOString()
    };
  };

  const handleGenerateData = async () => {
    setIsGenerating(true);
    
    try {
      const syntheticData = generateSyntheticBiomarkers(selectedScale, selectedRange);
      if (!syntheticData) throw new Error('Failed to generate synthetic data');

      setGeneratedData(syntheticData);
      
      toast({
        title: "Synthetic Data Generated",
        description: `Generated ${selectedRange} range biomarkers for Fitzpatrick Type ${selectedScale}`,
      });

    } catch (error) {
      console.error('Error generating synthetic data:', error);
      toast({
        title: "Generation Failed",
        description: "Failed to generate synthetic biomarker data.",
        variant: "destructive"
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveToDatabase = async () => {
    if (!user?.id || !generatedData) {
      toast({
        title: "Error",
        description: "Please log in and generate data first.",
        variant: "destructive"
      });
      return;
    }

    try {
      const scanResults = {
        user_id: user.id,
        scan_date: new Date().toISOString(),
        scan_type: 'synthetic_fitzpatrick',
        scan_duration: 10,
        confidence_score: Math.round(generatedData.confidence),
        biomarkers: generatedData.biomarkers,
        od_values: {
          ...generatedData.odValues,
          fs: 30,
          fitzType: generatedData.fitzpatrickType,
          melaninIndex: generatedData.melaninIndex,
          syntheticRange: generatedData.range
        },
        vitals: {
          heart_rate: 72 + Math.round((Math.random() - 0.5) * 20),
          systolic_bp: generatedData.biomarkers.systolic_bp,
          diastolic_bp: generatedData.biomarkers.diastolic_bp,
          respiration_rate: 16 + Math.round((Math.random() - 0.5) * 6)
        },
        notes: `Synthetic ${generatedData.range} range data for Fitzpatrick Type ${generatedData.fitzpatrickType} (${generatedData.description})`
      };

      const { error } = await supabase
        .from('ai_biomarker_readings')
        .insert([scanResults]);

      if (error) throw error;

      toast({
        title: "Data Saved",
        description: "Synthetic biomarker data saved to database successfully.",
      });

    } catch (error) {
      console.error('Error saving synthetic data:', error);
      toast({
        title: "Save Failed",
        description: "Failed to save synthetic data to database.",
        variant: "destructive"
      });
    }
  };

  const handleExportData = () => {
    if (!generatedData) return;

    const dataStr = JSON.stringify(generatedData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `fitzpatrick_${selectedScale}_${selectedRange}_${Date.now()}.json`;
    link.click();
    
    URL.revokeObjectURL(url);
    
    toast({
      title: "Data Exported",
      description: "Synthetic data exported as JSON file.",
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-purple-600" />
          Enhanced Fitzpatrick Biomarker Generator
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Configuration */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-2">Fitzpatrick Skin Type</label>
            <Select value={selectedScale} onValueChange={setSelectedScale}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FITZPATRICK_SCALES.map(scale => (
                  <SelectItem key={scale.type} value={scale.type}>
                    Type {scale.type} - {scale.description}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div>
            <label className="block text-sm font-medium mb-2">Biomarker Range</label>
            <Select value={selectedRange} onValueChange={(value: 'low' | 'normal' | 'high') => setSelectedRange(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low Range</SelectItem>
                <SelectItem value="normal">Normal Range</SelectItem>
                <SelectItem value="high">High Range</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Generate Button */}
        <Button 
          onClick={handleGenerateData} 
          disabled={isGenerating}
          className="w-full"
        >
          {isGenerating ? 'Generating...' : 'Generate Synthetic Data'}
        </Button>

        {/* Generated Data Display */}
        {generatedData && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 mb-3">
              <Badge variant="outline">
                Fitzpatrick Type {generatedData.fitzpatrickType}
              </Badge>
              <Badge variant={
                generatedData.range === 'low' ? 'destructive' : 
                generatedData.range === 'high' ? 'destructive' : 'default'
              }>
                {generatedData.range.toUpperCase()} Range
              </Badge>
              <Badge variant="secondary">
                Confidence: {Math.round(generatedData.confidence)}%
              </Badge>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium mb-3">Generated Biomarkers</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
                {Object.entries(generatedData.biomarkers).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="capitalize">{key.replace('_', ' ')}:</span>
                    <span className="font-mono">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-blue-50 rounded-lg p-4">
              <h4 className="font-medium mb-3">OD Signal Summary</h4>
              <div className="grid grid-cols-4 gap-3 text-sm">
                <div className="text-center">
                  <div className="text-red-600 font-bold">Red</div>
                  <div className="font-mono">{generatedData.odValues.R.length} samples</div>
                </div>
                <div className="text-center">
                  <div className="text-green-600 font-bold">Green</div>
                  <div className="font-mono">{generatedData.odValues.G.length} samples</div>
                </div>
                <div className="text-center">
                  <div className="text-blue-600 font-bold">Blue</div>
                  <div className="font-mono">{generatedData.odValues.B.length} samples</div>
                </div>
                <div className="text-center">
                  <div className="text-yellow-600 font-bold">Yellow</div>
                  <div className="font-mono">{generatedData.odValues.Y.length} samples</div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button onClick={handleSaveToDatabase} variant="default" className="flex items-center gap-2">
                <Database className="h-4 w-4" />
                Save to Database
              </Button>
              <Button onClick={handleExportData} variant="outline" className="flex items-center gap-2">
                <Download className="h-4 w-4" />
                Export JSON
              </Button>
            </div>
          </div>
        )}

        {/* Biomarker Reference Information */}
        <div className="bg-green-50 rounded-lg p-4">
          <h4 className="font-medium mb-3">Biomarker Reference Ranges</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {BIOMARKER_RANGES.map(range => (
              <div key={range.name} className="border rounded p-2">
                <div className="font-medium capitalize">{range.name.replace('_', ' ')}</div>
                <div className="text-gray-600">
                  Low: {range.low} | Normal: {range.normal[0]}-{range.normal[1]} | High: {range.high} {range.unit}
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EnhancedFitzpatrickBiomarkerGenerator;
