
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { BodyAreaMappingService } from '@/services/bodyAreaMappingService';
import { BodyAreaSelector } from './BodyAreaSelector';
import { BodyAreaMappingHistory } from './BodyAreaMappingHistory';
import { DermatologyUploadForm } from './DermatologyUploadForm';
import { Camera, MapPin, Upload } from 'lucide-react';

interface BodyAreaData {
  body_region: string;
  specific_area: string;
  coordinates?: { x: number; y: number };
  area_description?: string;
  lesion_count?: number;
  area_size_cm2?: number;
}

interface DermatologyUploadFormWithBodyAreaProps {
  onAnalysisComplete?: (analysis: any) => void;
}

export const DermatologyUploadFormWithBodyArea: React.FC<DermatologyUploadFormWithBodyAreaProps> = ({
  onAnalysisComplete
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedBodyArea, setSelectedBodyArea] = useState<BodyAreaData | null>(null);
  const [bodyAreaMappingId, setBodyAreaMappingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('body-area');

  const handleBodyAreaSelected = async (areaData: BodyAreaData) => {
    if (!user?.id) return;

    try {
      const mapping = await BodyAreaMappingService.createBodyAreaMapping(user.id, areaData);
      setSelectedBodyArea(areaData);
      setBodyAreaMappingId(mapping.id);
      setActiveTab('upload');
      
      toast({
        title: "Body Area Selected",
        description: `Selected ${areaData.body_region} - ${areaData.specific_area}`
      });
    } catch (error) {
      console.error('Error saving body area:', error);
      toast({
        title: "Error",
        description: "Failed to save body area selection",
        variant: "destructive"
      });
    }
  };

  const handleAnalysisComplete = async (analysis: any) => {
    console.log('DermatologyUploadFormWithBodyArea - Analysis completed:', analysis);
    
    if (bodyAreaMappingId && analysis?.id) {
      try {
        await BodyAreaMappingService.linkToAnalysis(bodyAreaMappingId, analysis.id);
        toast({
          title: "Analysis Complete",
          description: "Body area has been linked to analysis results"
        });
      } catch (error) {
        console.error('Error linking analysis:', error);
      }
    }
    
    // Always call the parent callback to update the main state
    if (onAnalysisComplete) {
      console.log('Calling parent onAnalysisComplete with:', analysis);
      onAnalysisComplete(analysis);
    }
  };

  const resetSelection = () => {
    setSelectedBodyArea(null);
    setBodyAreaMappingId(null);
    setActiveTab('body-area');
  };

  return (
    <div className="space-y-6">
      {/* Progress Indicator */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-center space-x-8">
            <div className={`flex items-center gap-2 ${activeTab === 'body-area' ? 'text-blue-600' : selectedBodyArea ? 'text-green-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                selectedBodyArea ? 'bg-green-100 border-green-500' : activeTab === 'body-area' ? 'bg-blue-100 border-blue-500' : 'border-gray-300'
              }`}>
                <MapPin className="h-4 w-4" />
              </div>
              <span className="text-sm font-medium">Body Area</span>
            </div>
            
            <div className={`h-px w-16 ${selectedBodyArea ? 'bg-green-500' : 'bg-gray-300'}`} />
            
            <div className={`flex items-center gap-2 ${activeTab === 'upload' ? 'text-blue-600' : 'text-gray-400'}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                activeTab === 'upload' ? 'bg-blue-100 border-blue-500' : 'border-gray-300'
              }`}>
                <Camera className="h-4 w-4" />
              </div>
              <span className="text-sm font-medium">Image Upload</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Selected Area Summary */}
      {selectedBodyArea && (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-green-600" />
                <div>
                  <p className="font-medium text-green-900">
                    Selected Area: {selectedBodyArea.body_region.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} - {' '}
                    {selectedBodyArea.specific_area.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </p>
                  {selectedBodyArea.area_description && (
                    <p className="text-sm text-green-700">{selectedBodyArea.area_description}</p>
                  )}
                </div>
              </div>
              <Button size="sm" variant="outline" onClick={resetSelection}>
                Change Area
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="body-area">
            <MapPin className="h-4 w-4 mr-2 sm:inline hidden" />
            Body Area
          </TabsTrigger>
          <TabsTrigger value="upload" disabled={!selectedBodyArea}>
            <Upload className="h-4 w-4 mr-2 sm:inline hidden" />
            Upload & Analyze
          </TabsTrigger>
          <TabsTrigger value="history">
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="body-area" className="mt-6">
          <BodyAreaSelector
            onAreaSelected={handleBodyAreaSelected}
            selectedArea={selectedBodyArea}
          />
        </TabsContent>

        <TabsContent value="upload" className="mt-6">
          {selectedBodyArea ? (
            <DermatologyUploadForm 
              preSelectedBodyLocation={`${selectedBodyArea.body_region} - ${selectedBodyArea.specific_area}`}
              onAnalysisComplete={handleAnalysisComplete}
            />
          ) : (
            <Card>
              <CardContent className="p-8 text-center text-gray-500">
                Please select a body area first
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="history" className="mt-6">
          <BodyAreaMappingHistory />
        </TabsContent>
      </Tabs>
    </div>
  );
};
