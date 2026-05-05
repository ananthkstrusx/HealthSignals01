
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Apple, Activity, Settings, History } from 'lucide-react';
import { AppleHealthConnect } from '@/components/wearables/AppleHealthConnect';
import { AppleHealthDashboard } from '@/components/wearables/AppleHealthDashboard';
import { useAppleHealthKit } from '@/hooks/useAppleHealthKit';
import { HealthMobileLayout } from '@/components/health/HealthMobileLayout';

const AppleHealthPage: React.FC = () => {
  const { connection, loading } = useAppleHealthKit();
  const [activeTab, setActiveTab] = useState(connection.isConnected ? 'dashboard' : 'connect');

  const handleConnected = () => {
    setActiveTab('dashboard');
  };

  return (
    <HealthMobileLayout
      title="Apple Health Integration"
      description="Sync your health data from iPhone, Apple Watch, and other Apple devices"
      icon={Apple}
      badges={[
        { 
          label: connection.isConnected ? 'Connected' : 'Not Connected', 
          variant: connection.isConnected ? 'default' : 'outline' 
        }
      ]}
    >
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 h-auto p-1">
          <TabsTrigger value="connect" className="flex items-center justify-center gap-1 sm:gap-2 min-h-[44px] px-2 sm:px-4 touch-manipulation">
            <Settings className="h-4 w-4 flex-shrink-0" />
            <span className="text-xs sm:text-sm truncate">Connect</span>
          </TabsTrigger>
          <TabsTrigger value="dashboard" className="flex items-center justify-center gap-1 sm:gap-2 min-h-[44px] px-2 sm:px-4 touch-manipulation" disabled={!connection.isConnected}>
            <Activity className="h-4 w-4 flex-shrink-0" />
            <span className="text-xs sm:text-sm truncate">Dashboard</span>
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center justify-center gap-1 sm:gap-2 min-h-[44px] px-2 sm:px-4 touch-manipulation" disabled={!connection.isConnected}>
            <History className="h-4 w-4 flex-shrink-0" />
            <span className="text-xs sm:text-sm truncate">History</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="connect" className="space-y-4">
          <AppleHealthConnect onConnected={handleConnected} />
          
          {/* Features list */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <FeatureCard
              title="Real-Time Sync"
              description="Automatically sync health data as it's recorded on your Apple devices"
              features={['Heart rate', 'Steps & distance', 'Active calories', 'Blood oxygen']}
            />
            <FeatureCard
              title="2-Lead ECG"
              description="View ECG recordings from Apple Watch with rhythm classification"
              features={['Sinus rhythm detection', 'AFib alerts', 'PDF export', 'Share with doctor']}
            />
            <FeatureCard
              title="Comprehensive Health Data"
              description="Access all your health metrics in one place"
              features={['Sleep analysis', 'HRV tracking', 'Respiratory rate', 'Blood pressure']}
            />
            <FeatureCard
              title="HIPAA Compliant"
              description="Your health data is protected with enterprise-grade security"
              features={['End-to-end encryption', 'Access controls', 'Audit logs', 'Data portability']}
            />
          </div>
        </TabsContent>

        <TabsContent value="dashboard">
          <AppleHealthDashboard />
        </TabsContent>

        <TabsContent value="history">
          <HistoryTab />
        </TabsContent>
      </Tabs>
    </HealthMobileLayout>
  );
};

const FeatureCard: React.FC<{
  title: string;
  description: string;
  features: string[];
}> = ({ title, description, features }) => (
  <div className="border rounded-lg p-3 sm:p-4 bg-card">
    <h3 className="font-semibold mb-1 text-sm sm:text-base">{title}</h3>
    <p className="text-xs sm:text-sm text-muted-foreground mb-2 sm:mb-3">{description}</p>
    <ul className="space-y-1">
      {features.map((feature, i) => (
        <li key={i} className="text-xs sm:text-sm flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />
          {feature}
        </li>
      ))}
    </ul>
  </div>
);

const HistoryTab: React.FC = () => {
  const { healthData, loading } = useAppleHealthKit();

  // Group by date
  const groupedData = healthData.reduce((acc, item) => {
    const date = new Date(item.timestamp).toDateString();
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push(item);
    return acc;
  }, {} as Record<string, typeof healthData>);

  return (
    <div className="space-y-3 sm:space-y-4">
      {Object.entries(groupedData).map(([date, items]) => (
        <div key={date} className="border rounded-lg overflow-hidden">
          <div className="bg-muted px-3 sm:px-4 py-2 font-medium text-sm sm:text-base">{date}</div>
          <div className="divide-y">
            {items.slice(0, 10).map((item) => (
              <div key={item.id} className="px-3 sm:px-4 py-2.5 sm:py-3 flex justify-between items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium capitalize text-sm sm:text-base truncate">{item.type.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-medium text-sm sm:text-base">{typeof item.value === 'number' ? item.value.toFixed(1) : item.value}</p>
                  <p className="text-xs text-muted-foreground">{item.unit}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      {Object.keys(groupedData).length === 0 && !loading && (
        <div className="text-center py-8 text-muted-foreground">
          No health data history available
        </div>
      )}
    </div>
  );
};

export default AppleHealthPage;
