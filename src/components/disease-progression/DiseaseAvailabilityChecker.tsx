
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CheckCircle, XCircle, TestTube2, Database } from 'lucide-react';
import { FieldAvailability } from '@/hooks/disease-progression/types';

interface DiseaseAvailabilityCheckerProps {
  title: string;
  description: string;
  mandatoryFields: FieldAvailability[];
  optionalFields: FieldAvailability[];
  enabled: boolean;
  onToggle: () => void;
  onTestConnection?: () => Promise<void>;
  persistData?: (data?: any) => Promise<{success: boolean, message?: string}>;
}

const DiseaseAvailabilityChecker: React.FC<DiseaseAvailabilityCheckerProps> = ({
  title,
  description,
  mandatoryFields,
  optionalFields,
  enabled,
  onToggle,
  onTestConnection,
  persistData
}) => {
  const mandatoryAvailable = mandatoryFields.filter(field => field.available).length;
  const mandatoryTotal = mandatoryFields.length;
  const optionalAvailable = optionalFields.filter(field => field.available).length;
  const optionalTotal = optionalFields.length;
  
  const mandatoryComplete = mandatoryAvailable === mandatoryTotal;
  const canPersist = mandatoryComplete && persistData;

  const handlePersistData = async () => {
    if (!persistData) return;
    
    try {
      // Create a data object from available fields
      const data: any = {};
      
      // Add available mandatory fields
      mandatoryFields.forEach(field => {
        if (field.available && field.value !== undefined) {
          data[field.id] = field.value;
        }
      });
      
      // Add available optional fields
      optionalFields.forEach(field => {
        if (field.available && field.value !== undefined) {
          data[field.id] = field.value;
        }
      });
      
      const result = await persistData(data);
      console.log('Persist result:', result);
    } catch (error) {
      console.error('Error persisting data:', error);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">{title}</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          </div>
          <Switch checked={enabled} onCheckedChange={onToggle} />
        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Mandatory Fields Summary */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-sm">Required Data Fields</h4>
            <Badge variant={mandatoryComplete ? "default" : "destructive"}>
              {mandatoryAvailable}/{mandatoryTotal}
            </Badge>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {mandatoryFields.map((field) => (
              <div key={field.id} className="flex items-center space-x-2 text-sm">
                {field.available ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
                <span className={field.available ? "text-green-700" : "text-red-700"}>
                  {field.name}
                </span>
                {field.available && field.value && (
                  <span className="text-xs text-muted-foreground">
                    ({field.value} {field.unit})
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Optional Fields Summary */}
        {optionalFields.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-sm">Optional Data Fields</h4>
              <Badge variant="outline">
                {optionalAvailable}/{optionalTotal}
              </Badge>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {optionalFields.map((field) => (
                <div key={field.id} className="flex items-center space-x-2 text-sm">
                  {field.available ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-gray-400" />
                  )}
                  <span className={field.available ? "text-green-700" : "text-gray-500"}>
                    {field.name}
                  </span>
                  {field.available && field.value && (
                    <span className="text-xs text-muted-foreground">
                      ({field.value} {field.unit})
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex space-x-2 pt-2">
          {onTestConnection && (
            <Button
              variant="outline"
              size="sm"
              onClick={onTestConnection}
              disabled={!enabled}
            >
              <TestTube2 className="mr-2 h-4 w-4" />
              Test Connection
            </Button>
          )}
          
          {canPersist && (
            <Button
              variant="default"
              size="sm"
              onClick={handlePersistData}
              disabled={!enabled}
            >
              <Database className="mr-2 h-4 w-4" />
              Save Data
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default DiseaseAvailabilityChecker;
