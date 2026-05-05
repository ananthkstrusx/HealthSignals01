import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Settings, Activity, History, Check } from 'lucide-react';
import { InteroperabilityMobileLayout } from '@/components/interoperability/InteroperabilityMobileLayout';
import GoogleHealthDashboard from '@/components/wearables/GoogleHealthDashboard';

const GoogleHealthPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('connect');
  const [connection, setConnection] = useState({
    isConnected: false,
    email: '',
    lastSync: null as Date | null
  });

  const handleConnect = () => {
    // Simulate Google OAuth connection
    setConnection({
      isConnected: true,
      email: 'user@gmail.com',
      lastSync: new Date()
    });
    setActiveTab('dashboard');
  };

  return (
    <InteroperabilityMobileLayout
      title="Google Health Connect"
      description="Sync health data from Google Fit, Fitbit, and Android Health Connect"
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
          {!connection.isConnected ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-gradient-to-br from-blue-500 via-red-500 to-yellow-500 flex items-center justify-center">
                    <span className="text-white font-bold text-sm sm:text-lg">G</span>
                  </div>
                  Connect to Google Health
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Securely sync your health data from Google Fit, Fitbit, and Health Connect
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={handleConnect} className="w-full min-h-[44px] touch-manipulation">
                  <span className="mr-2">🔗</span>
                  Connect with Google
                </Button>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                  <FeatureCard
                    title="Google Fit"
                    description="Sync activity, sleep, and nutrition data from Google Fit"
                    features={['Steps & distance', 'Calories', 'Sleep tracking', 'Heart points']}
                  />
                  <FeatureCard
                    title="Fitbit Integration"
                    description="Connect your Fitbit device through Google"
                    features={['Heart rate', 'SpO2 monitoring', 'Sleep stages', 'Active zone minutes']}
                  />
                  <FeatureCard
                    title="Health Connect"
                    description="Android's unified health data platform"
                    features={['Multi-app sync', 'Workout data', 'Body measurements', 'Vitals']}
                  />
                  <FeatureCard
                    title="Privacy First"
                    description="Your data is protected with enterprise-grade security"
                    features={['OAuth 2.0', 'End-to-end encryption', 'Granular permissions', 'Data portability']}
                  />
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-green-600">
                  <Check className="h-5 w-5" />
                  Connected to Google Health
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  Connected as: {connection.email}
                </p>
                <p className="text-sm text-muted-foreground">
                  Last synced: {connection.lastSync?.toLocaleString()}
                </p>
                <Button variant="outline" className="mt-4" onClick={() => setConnection({ isConnected: false, email: '', lastSync: null })}>
                  Disconnect
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="dashboard">
          <GoogleHealthDashboard />
        </TabsContent>

        <TabsContent value="history">
          <HistoryView />
        </TabsContent>
      </Tabs>
    </InteroperabilityMobileLayout>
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

const HistoryView: React.FC = () => {
  const mockHistory = [
    { id: '1', type: 'steps', value: 8500, unit: 'steps', timestamp: new Date().toISOString() },
    { id: '2', type: 'heart_rate', value: 72, unit: 'bpm', timestamp: new Date(Date.now() - 3600000).toISOString() },
    { id: '3', type: 'calories', value: 450, unit: 'kcal', timestamp: new Date(Date.now() - 7200000).toISOString() },
  ];

  const groupedData = mockHistory.reduce((acc, item) => {
    const date = new Date(item.timestamp).toLocaleDateString();
    if (!acc[date]) acc[date] = [];
    acc[date].push(item);
    return acc;
  }, {} as Record<string, typeof mockHistory>);

  return (
    <div className="space-y-3 sm:space-y-4">
      {Object.entries(groupedData).map(([date, items]) => (
        <div key={date} className="border rounded-lg overflow-hidden">
          <div className="bg-muted px-3 sm:px-4 py-2 font-medium text-sm sm:text-base">{date}</div>
          <div className="divide-y">
            {items.map((item) => (
              <div key={item.id} className="px-3 sm:px-4 py-2.5 sm:py-3 flex justify-between items-center gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium capitalize text-sm sm:text-base truncate">{item.type.replace(/_/g, ' ')}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(item.timestamp).toLocaleTimeString()}
                  </p>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="font-medium text-sm sm:text-base">{item.value}</p>
                  <p className="text-xs text-muted-foreground">{item.unit}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

export default GoogleHealthPage;
