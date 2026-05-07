
import React, { memo } from 'react';
import { useCVDDataAvailability } from '@/hooks/disease-progression/useCVDDataAvailability';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useProfileData } from '@/hooks/useProfileData';
import CVDFieldsList from './cvd/CVDFieldsList';
import CVDActions from './cvd/CVDActions';
import CVDDataSummary from './cvd/CVDDataSummary';
import { useCVDSubmission } from './cvd/useCVDSubmission';

const CVDDataAvailabilitySection = () => {
  const { user } = useAuth();
  const { profileData, isLoading: profileLoading } = useProfileData();
  const { cvdData, mandatoryFields, optionalFields, isLoading, persistCVDData } = useCVDDataAvailability();
  
  const { handleSubmit, handleClearData, isSubmitting, isClearing } = useCVDSubmission(persistCVDData);

  if (isLoading || profileLoading) {
    return <div>Loading data availability...</div>;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>CVD Risk Assessment Data</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <CVDFieldsList 
            mandatoryFields={mandatoryFields}
            optionalFields={optionalFields}
          />
          
          <CVDDataSummary cvdDataCount={cvdData.length} />
          
          <CVDActions
            onSubmit={handleSubmit}
            onClearData={handleClearData}
            isSubmitting={isSubmitting}
            isClearing={isClearing}
            disabled={!user}
          />
        </div>
      </CardContent>
    </Card>
  );
};

export default CVDDataAvailabilitySection;
