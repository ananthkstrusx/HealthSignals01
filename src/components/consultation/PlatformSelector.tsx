
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Video, Settings } from 'lucide-react';

interface PlatformSelectorProps {
  selectedPlatform: 'teams' | 'google_meet';
  onPlatformChange: (platform: 'teams' | 'google_meet') => void;
  onSavePreference: () => void;
}

export const PlatformSelector: React.FC<PlatformSelectorProps> = ({
  selectedPlatform,
  onPlatformChange,
  onSavePreference,
}) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Video Platform Preference
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div 
            className={`p-4 border rounded-lg cursor-pointer transition-colors ${
              selectedPlatform === 'teams' 
                ? 'border-united-gold bg-united-navy/5 dark:bg-united-navy/20' 
                : 'border-gray-200 hover:border-gray-300 dark:border-gray-700'
            }`}
            onClick={() => onPlatformChange('teams')}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Video className="h-5 w-5 text-united-navy dark:text-united-gold" />
                <span className="font-medium">Microsoft Teams</span>
              </div>
              {selectedPlatform === 'teams' && (
                <Badge variant="default">Selected</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Enterprise-grade video calling with advanced recording features
            </p>
          </div>
          
          <div 
            className={`p-4 border rounded-lg cursor-pointer transition-colors ${
              selectedPlatform === 'google_meet' 
                ? 'border-united-gold bg-united-navy/5 dark:bg-united-navy/20' 
                : 'border-gray-200 hover:border-gray-300 dark:border-gray-700'
            }`}
            onClick={() => onPlatformChange('google_meet')}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Video className="h-5 w-5 text-united-navy dark:text-united-gold" />
                <span className="font-medium">Google Meet</span>
              </div>
              {selectedPlatform === 'google_meet' && (
                <Badge variant="default">Selected</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Reliable video conferencing with seamless Google integration
            </p>
          </div>
        </div>
        
        <Button onClick={onSavePreference} className="w-full bg-united-navy hover:bg-united-navy/90 text-white">
          Save Platform Preference
        </Button>
      </CardContent>
    </Card>
  );
};
