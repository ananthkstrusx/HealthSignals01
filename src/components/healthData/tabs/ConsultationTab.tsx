
import React, { useState } from 'react';
import { ConsultationRecordingsCard } from '@/components/consultation/ConsultationRecordingsCard';
import { TeamsIntegration } from '@/components/consultation/TeamsIntegration';
import { GoogleMeetIntegration } from '@/components/consultation/GoogleMeetIntegration';
import { PlatformSelector } from '@/components/consultation/PlatformSelector';
import { useToast } from '@/components/ui/use-toast';

const ConsultationTab: React.FC = () => {
  const { toast } = useToast();
  const [selectedPlatform, setSelectedPlatform] = useState<'teams' | 'google_meet'>('teams');

  const handleSavePreference = () => {
    // In a real implementation, this would save to user preferences
    toast({
      title: 'Preference Saved',
      description: `${selectedPlatform === 'teams' ? 'Microsoft Teams' : 'Google Meet'} set as preferred platform`,
    });
  };

  return (
    <div className="space-y-6">
      <PlatformSelector
        selectedPlatform={selectedPlatform}
        onPlatformChange={setSelectedPlatform}
        onSavePreference={handleSavePreference}
      />
      
      {selectedPlatform === 'teams' ? (
        <TeamsIntegration />
      ) : (
        <GoogleMeetIntegration />
      )}
      
      <ConsultationRecordingsCard />
    </div>
  );
};

export default ConsultationTab;
