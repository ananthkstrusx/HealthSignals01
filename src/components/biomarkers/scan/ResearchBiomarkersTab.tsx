
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ResearchBiomarkers, RESEARCH_BIOMARKER_REFERENCES } from '@/types/researchBiomarkers';
import { Microscope, TrendingUp, Activity, AlertTriangle, Info } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getMetricExplanation } from '@/utils/metricExplanations';

interface ResearchBiomarkersTabProps {
  researchBiomarkers: ResearchBiomarkers;
}

export const ResearchBiomarkersTab: React.FC<ResearchBiomarkersTabProps> = ({ 
  researchBiomarkers 
}) => {
  const getValueStatus = (value: number, key: string) => {
    const ref = RESEARCH_BIOMARKER_REFERENCES[key];
    if (!ref) return 'normal';
    
    if (value < ref.normalRange.min) return 'low';
    if (value > ref.normalRange.max) return 'high';
    return 'normal';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'high': return 'text-red-600 bg-red-50 border-red-200';
      default: return 'text-green-600 bg-green-50 border-green-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'low': return <TrendingUp className="h-4 w-4 rotate-180" />;
      case 'high': return <AlertTriangle className="h-4 w-4" />;
      default: return <Activity className="h-4 w-4" />;
    }
  };

  const renderBiomarkerCard = (key: string, value: number | undefined) => {
    if (value === undefined) return null;
    
    const ref = RESEARCH_BIOMARKER_REFERENCES[key];
    if (!ref) return null;
    
    const status = getValueStatus(value, key);
    const statusColor = getStatusColor(status);
    const explanation = getMetricExplanation(key, 'research');
    
    return (
      <Card key={key} className="border-l-4 border-l-purple-400">
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-1">
              <CardTitle className="text-sm font-medium">{ref.name}</CardTitle>
              {explanation && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className="h-4 w-4 text-gray-400 hover:text-gray-600 cursor-help flex-shrink-0" />
                    </TooltipTrigger>
                    <TooltipContent className="max-w-sm p-4 bg-white border-2 border-gray-200 shadow-lg">
                      <div className="space-y-2">
                        <h4 className="font-semibold text-sm text-gray-900">{explanation.name}</h4>
                        <p className="text-xs text-gray-700 leading-relaxed">{explanation.description}</p>
                        <div className="pt-2 border-t border-gray-200">
                          <p className="text-xs font-medium text-gray-900">Normal Range:</p>
                          <p className="text-xs text-gray-700">{explanation.normalRange}</p>
                        </div>
                        <div className="pt-2 border-t border-gray-200">
                          <p className="text-xs font-medium text-gray-900">Clinical Significance:</p>
                          <p className="text-xs text-gray-700 leading-relaxed">{explanation.clinicalSignificance}</p>
                        </div>
                        <div className="pt-2 border-t border-gray-200">
                          <p className="text-xs font-medium text-gray-900">What It Means:</p>
                          <p className="text-xs text-gray-700 leading-relaxed">{explanation.whatItMeans}</p>
                        </div>
                      </div>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
            <div className={`flex items-center gap-1 px-2 py-1 rounded-md border ${statusColor}`}>
              {getStatusIcon(status)}
              <span className="text-xs font-medium capitalize">{status}</span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-gray-900">
                {value !== null && value !== undefined && !isNaN(value) ? value : 'NaN'}
              </span>
              <span className="text-sm text-gray-500">{ref.unit}</span>
            </div>
            <div className="text-xs text-gray-600">
              Normal: {ref.normalRange.min} - {ref.normalRange.max} {ref.unit}
            </div>
            <div className="text-xs text-gray-500 border-t pt-2">
              <div className="font-medium">{ref.description}</div>
              <div className="text-gray-400 mt-1">{ref.useCase}</div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  const multimodalFusion = Object.entries(researchBiomarkers || {})
    .filter(([key]) => RESEARCH_BIOMARKER_REFERENCES[key]?.category === 'multimodal_fusion');
  
  const compositeIndices = Object.entries(researchBiomarkers || {})
    .filter(([key]) => RESEARCH_BIOMARKER_REFERENCES[key]?.category === 'composite_indices');

  const hasAnyBiomarkers = multimodalFusion.length > 0 || compositeIndices.length > 0;

  return (
    <div className="space-y-6">
      <Card className="border-purple-200 bg-gradient-to-r from-purple-50 to-indigo-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Microscope className="h-6 w-6 text-purple-600" />
            <div>
              <h3 className="font-semibold text-purple-900">Other Biomarkers - Early Research</h3>
              <p className="text-sm text-purple-700">
                Advanced biomarkers inferred from multimodal SpectraSense fusion and proprietary composite indices
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {!hasAnyBiomarkers ? (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-6 text-center">
            <Info className="h-8 w-8 text-blue-600 mx-auto mb-3" />
            <h3 className="font-semibold text-blue-900 mb-2">No Research Biomarkers Available</h3>
            <p className="text-sm text-blue-700 mb-4">
              Research biomarkers are generated during advanced scans with enhanced spectral analysis. 
              Complete more scans to generate these advanced parameters.
            </p>
            <Badge variant="outline" className="bg-blue-100 text-blue-800 border-blue-300">
              Advanced Feature
            </Badge>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Inferred from Multimodal Fusion */}
          {multimodalFusion.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  Inferred from Multimodal Fusion
                </Badge>
                <span className="text-sm text-gray-600">
                  {multimodalFusion.length} parameters detected
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {multimodalFusion.map(([key, value]) => 
                  renderBiomarkerCard(key, value as number)
                )}
              </div>
            </div>
          )}

          {/* Inferred Composite Indices */}
          {compositeIndices.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  Inferred Composite Indices
                </Badge>
                <span className="text-sm text-gray-600">
                  {compositeIndices.length} indices calculated
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {compositeIndices.map(([key, value]) => 
                  renderBiomarkerCard(key, value as number)
                )}
              </div>
            </div>
          )}
        </>
      )}

      <Card className="bg-amber-50 border-amber-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-amber-800">
              <div className="font-medium mb-1">Research Parameters Disclaimer</div>
              <div>
                These biomarkers are derived from proprietary algorithms and are intended for research purposes. 
                Clinical decisions should not be based solely on these values. Consult healthcare professionals 
                for medical interpretation and guidance.
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
