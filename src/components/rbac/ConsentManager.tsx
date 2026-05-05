
import React from 'react';
import { ConsentCreationForm } from './consent/ConsentCreationForm';
import { ActiveConsentsList } from './consent/ActiveConsentsList';

export const ConsentManager: React.FC = () => {
  const [refreshKey, setRefreshKey] = React.useState(0);

  const handleConsentCreated = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <div className="space-y-6">
      <ConsentCreationForm onConsentCreated={handleConsentCreated} />
      <ActiveConsentsList key={refreshKey} />
    </div>
  );
};
