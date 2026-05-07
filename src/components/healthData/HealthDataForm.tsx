
import React, { memo } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { HealthTileNavigator, HealthTileId } from './components/TabsList';
import { HealthDataHeader } from './components/HealthDataHeader';
import VitalSignsTab from './tabs/VitalSignsTab';
import MeasurementsTab from './tabs/MeasurementsTab';
import BloodWorkTab from './tabs/BloodWorkTab';
import SymptomAssessmentTab from './tabs/SymptomAssessmentTab';
import ProviderInformationTab from './tabs/ProviderInformationTab';
import ConsultationTab from './tabs/ConsultationTab';
import ComprehensiveHistoryTab from './tabs/ComprehensiveHistoryTab';
import { TimeframeFilter } from '@/hooks/health-data/types';

const HealthDataForm = () => {
  const [date, setDate] = React.useState<Date>(new Date());
  const [timeframe, setTimeframe] = React.useState<TimeframeFilter>('month');
  const [selectedTile, setSelectedTile] = React.useState<HealthTileId | null>('vitals');

  const renderContent = () => {
    switch (selectedTile) {
      case 'vitals': return <VitalSignsTab />;
      case 'measurements': return <MeasurementsTab />;
      case 'bloodwork': return <BloodWorkTab />;
      case 'symptoms': return <SymptomAssessmentTab />;
      case 'provider': return <ProviderInformationTab />;
      case 'consultation': return <ConsultationTab />;
      case 'history': return <ComprehensiveHistoryTab timeframe={timeframe} onTimeframeChange={setTimeframe} />;
      default: return null;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="space-y-1 sm:space-y-2">
        <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-united-navy dark:text-white">Health Prescreening</h1>
        <p className="text-sm sm:text-base text-muted-foreground">Record and track your health metrics and prescreening information</p>
      </div>

      <Card>
        <CardHeader className="px-3 py-4 sm:px-6 sm:py-6">
          <HealthDataHeader 
            title="Data Entry & Management"
            description="Select a category below to enter or view your health information"
            date={date}
            setDate={setDate}
          />
        </CardHeader>
        <CardContent className="px-3 py-4 sm:px-6 sm:py-6 space-y-6">
          <HealthTileNavigator
            selectedTile={selectedTile}
            onTileSelect={setSelectedTile}
          />
          {selectedTile && renderContent()}
        </CardContent>
      </Card>
    </div>
  );
};

export default HealthDataForm;
