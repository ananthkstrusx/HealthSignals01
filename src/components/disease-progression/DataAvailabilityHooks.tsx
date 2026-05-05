
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, AlertTriangle, Database } from 'lucide-react';
import { FieldAvailability } from '@/hooks/disease-progression/types';

interface DataAvailabilityHooksProps {
  bloodWorkAvailable: { id: string; name: string; available: boolean }[];
  vitalSignsAvailable: { id: string; name: string; available: boolean }[];
  biometricsAvailable: { id: string; name: string; available: boolean }[];
  cvdMandatoryFields: FieldAvailability[];
  cvdOptionalFields: FieldAvailability[];
  liverMandatoryFields: FieldAvailability[];
  liverOptionalFields: FieldAvailability[];
  prediabetesMandatoryFields: FieldAvailability[];
  prediabetesOptionalFields: FieldAvailability[];
  copdMandatoryFields: FieldAvailability[];
  copdOptionalFields: FieldAvailability[];
  loading: boolean;
}

const DataAvailabilityHooks: React.FC<DataAvailabilityHooksProps> = ({
  bloodWorkAvailable,
  vitalSignsAvailable,
  biometricsAvailable,
  cvdMandatoryFields,
  cvdOptionalFields,
  liverMandatoryFields,
  liverOptionalFields,
  prediabetesMandatoryFields,
  prediabetesOptionalFields,
  copdMandatoryFields,
  copdOptionalFields,
  loading
}) => {
  const diseaseModules = [
    {
      name: 'CVD Risk Assessment',
      mandatoryFields: cvdMandatoryFields,
      optionalFields: cvdOptionalFields,
      color: 'border-red-200 bg-red-50'
    },
    {
      name: 'Liver Risk Assessment',
      mandatoryFields: liverMandatoryFields,
      optionalFields: liverOptionalFields,
      color: 'border-orange-200 bg-orange-50'
    },
    {
      name: 'Prediabetes Risk Assessment',
      mandatoryFields: prediabetesMandatoryFields,
      optionalFields: prediabetesOptionalFields,
      color: 'border-blue-200 bg-blue-50'
    },
    {
      name: 'COPD Risk Assessment',
      mandatoryFields: copdMandatoryFields,
      optionalFields: copdOptionalFields,
      color: 'border-purple-200 bg-purple-50'
    }
  ];

  const renderFieldBadge = (field: FieldAvailability) => (
    <Badge 
      key={field.id}
      variant={field.available ? "default" : "secondary"}
      className={`flex items-center gap-1 ${field.available ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'}`}
    >
      {field.available ? (
        <CheckCircle className="h-3 w-3" />
      ) : (
        <AlertTriangle className="h-3 w-3" />
      )}
      <span className="text-xs">{field.name}</span>
      {field.available && field.value && (
        <span className="text-xs opacity-75">
          ({field.value}{field.unit ? ` ${field.unit}` : ''})
        </span>
      )}
    </Badge>
  );

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <Database className="h-6 w-6 animate-pulse mr-2" />
            Checking data availability...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Data Availability Summary
        </CardTitle>
        <CardDescription>
          Overview of available data from existing health records for disease risk assessments
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {diseaseModules.map((module) => {
          const availableMandatory = module.mandatoryFields.filter(f => f.available).length;
          const totalMandatory = module.mandatoryFields.length;
          const availabilityPercentage = totalMandatory > 0 ? Math.round((availableMandatory / totalMandatory) * 100) : 0;

          return (
            <div key={module.name} className={`border rounded-lg p-4 ${module.color}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-lg">{module.name}</h3>
                <Badge variant={availabilityPercentage >= 80 ? "default" : availabilityPercentage >= 50 ? "secondary" : "destructive"}>
                  {availableMandatory}/{totalMandatory} Required Fields
                </Badge>
              </div>
              
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-1">
                  <span>Data Completeness</span>
                  <span>{availabilityPercentage}%</span>
                </div>
                <Progress value={availabilityPercentage} className="h-2" />
              </div>

              <div className="space-y-3">
                <div>
                  <h4 className="text-sm font-medium mb-2">Required Fields</h4>
                  <div className="flex flex-wrap gap-2">
                    {module.mandatoryFields.map(renderFieldBadge)}
                  </div>
                </div>

                {module.optionalFields.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium mb-2">Optional Fields</h4>
                    <div className="flex flex-wrap gap-2">
                      {module.optionalFields.map(renderFieldBadge)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
};

export default DataAvailabilityHooks;
