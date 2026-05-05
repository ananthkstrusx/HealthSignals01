/**
 * AcuVital Patient View
 * 
 * Full-featured patient dashboard with:
 * - Own vitals access (always available)
 * - Consent management
 * - Audit trail visibility
 * - Pending consent requests
 */

import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  Activity, 
  Shield, 
  Bell,
  TrendingUp,
  Scan,
  BarChart3
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AcuVitalConsentManager } from '../consent/AcuVitalConsentManager';
import { AcuVitalPendingRequests } from '../consent/AcuVitalPendingRequests';
import { AcuVitalHistoricalTrends } from '../AcuVitalHistoricalTrends';

export function AcuVitalPatientView() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('vitals');

  if (!user?.id) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Please log in to view your health data.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <Card className="bg-gradient-to-r from-united-navy to-united-blue-dark text-white border-0">
        <CardContent className="py-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Welcome to AcuVital One</h2>
              <p className="text-white/80 mt-1">
                Your personal health intelligence dashboard
              </p>
            </div>
            <Badge className="bg-white/20 text-white hover:bg-white/30">
              Patient View
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Pending Consent Requests Alert */}
      <AcuVitalPendingRequests patientId={user.id} variant="alert" />

      {/* Main Navigation Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="vitals" className="flex items-center gap-1">
            <Activity className="h-4 w-4" />
            My Vitals
          </TabsTrigger>
          <TabsTrigger value="trends" className="flex items-center gap-1">
            <TrendingUp className="h-4 w-4" />
            Trends
          </TabsTrigger>
          <TabsTrigger value="consent" className="flex items-center gap-1">
            <Shield className="h-4 w-4" />
            Consent
          </TabsTrigger>
          <TabsTrigger value="requests" className="flex items-center gap-1">
            <Bell className="h-4 w-4" />
            Requests
          </TabsTrigger>
        </TabsList>

        <TabsContent value="vitals" className="mt-6">
          <div className="grid gap-6">
            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-4">
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="py-4 flex items-center gap-3">
                  <div className="p-3 rounded-lg bg-united-gold/10">
                    <Scan className="h-6 w-6 text-united-gold" />
                  </div>
                  <div>
                    <p className="font-medium">Start New Scan</p>
                    <p className="text-sm text-muted-foreground">
                      Capture latest vitals
                    </p>
                  </div>
                </CardContent>
              </Card>
              <Card className="cursor-pointer hover:shadow-md transition-shadow">
                <CardContent className="py-4 flex items-center gap-3">
                  <div className="p-3 rounded-lg bg-united-navy/10">
                    <BarChart3 className="h-6 w-6 text-united-navy" />
                  </div>
                  <div>
                    <p className="font-medium">View Analytics</p>
                    <p className="text-sm text-muted-foreground">
                      Detailed insights
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Latest Vitals Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-united-gold" />
                  Latest Vitals
                </CardTitle>
                <CardDescription>
                  Your most recent health measurements
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-center py-8">
                  Complete a scan to see your vitals here
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trends" className="mt-6">
          <AcuVitalHistoricalTrends userId={user.id} />
        </TabsContent>

        <TabsContent value="consent" className="mt-6">
          <AcuVitalConsentManager 
            patientId={user.id}
            showGrantButton={true}
            showAuditTrail={true}
          />
        </TabsContent>

        <TabsContent value="requests" className="mt-6">
          <AcuVitalPendingRequests patientId={user.id} variant="full" />
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default AcuVitalPatientView;
