import React, { useState } from 'react';
import { Activity, Plus, Camera, TrendingUp, Users, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useNavigate } from 'react-router-dom';
import { MedicalServiceMobileLayout } from '@/components/medical-services/MedicalServiceMobileLayout';
import { WoundPatientList } from '@/components/wound-management/WoundPatientList';
import { WoundSessionList } from '@/components/wound-management/WoundSessionList';
import { useWoundStats } from '@/hooks/useWoundStats';

const AIWoundManagement: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('patients');
  const { data: stats, isLoading: statsLoading } = useWoundStats();

  return (
    <MedicalServiceMobileLayout
      title="AI Wound Management"
      description="Advanced wound assessment, tracking, and healing prediction using AI-powered analysis"
      icon={Activity}
      badges={[
        { label: 'AI Powered', variant: 'default', icon: Activity },
        { label: 'Mobile Ready', variant: 'secondary', icon: Camera },
        { label: 'HIPAA Compliant', variant: 'outline' }
      ]}
      headerActions={
        <Button 
          onClick={() => navigate('/wound-management/capture')}
          size="sm"
          className="gap-2"
        >
          <Camera className="h-4 w-4" />
          <span className="hidden sm:inline">New Assessment</span>
          <span className="sm:hidden">New</span>
        </Button>
      }
    >
      {/* Quick Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Active Patients
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats?.activePatients ?? 0}</div>
                <p className="text-xs text-muted-foreground mt-1">+{stats?.newPatientsThisWeek ?? 0} this week</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Assessments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats?.totalSessions ?? 0}</div>
                <p className="text-xs text-muted-foreground mt-1">+{stats?.sessionsToday ?? 0} today</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Healing Rate
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl font-bold">{stats?.healingRate ?? 0}%</div>
                <p className="text-xs text-green-500 dark:text-green-400 mt-1">Good progress</p>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              High Risk
            </CardTitle>
          </CardHeader>
          <CardContent>
            {statsLoading ? (
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            ) : (
              <>
                <div className="text-2xl font-bold text-destructive">{stats?.highRiskCount ?? 0}</div>
                <p className="text-xs text-muted-foreground mt-1">Require attention</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-4">
          <TabsTrigger value="patients" className="gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Patients</span>
          </TabsTrigger>
          <TabsTrigger value="sessions" className="gap-2">
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Recent Sessions</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="patients" className="space-y-4">
          <WoundPatientList />
        </TabsContent>

        <TabsContent value="sessions" className="space-y-4">
          <WoundSessionList />
        </TabsContent>
      </Tabs>

      {/* System Capabilities */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">AI Capabilities</CardTitle>
          <CardDescription>
            Advanced features powered by computer vision and machine learning
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Automated Segmentation</h4>
              <p className="text-xs text-muted-foreground">
                Precise wound boundary detection and tissue classification
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Healing Prediction</h4>
              <p className="text-xs text-muted-foreground">
                7-14 day trajectory forecasting with velocity tracking
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Infection Detection</h4>
              <p className="text-xs text-muted-foreground">
                Early warning system for infection risk indicators
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Measurement Automation</h4>
              <p className="text-xs text-muted-foreground">
                Accurate area, perimeter, and volume calculations
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Clinical Scoring</h4>
              <p className="text-xs text-muted-foreground">
                PUSH, TIME/TIMERS automated assessment
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold text-sm">Mobile Optimized</h4>
              <p className="text-xs text-muted-foreground">
                Works on phones and tablets with standard cameras
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Getting Started Guide */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Quick Start Guide</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="space-y-3 text-sm">
            <li className="flex gap-3">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                1
              </span>
              <div>
                <p className="font-medium">Add Patient</p>
                <p className="text-xs text-muted-foreground">Create a patient record with relevant comorbidities</p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                2
              </span>
              <div>
                <p className="font-medium">Capture Wound Image</p>
                <p className="text-xs text-muted-foreground">Use mobile camera with measurement marker (30-40cm distance)</p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                3
              </span>
              <div>
                <p className="font-medium">Review AI Analysis</p>
                <p className="text-xs text-muted-foreground">View segmentation, measurements, and healing predictions</p>
              </div>
            </li>
            <li className="flex gap-3">
              <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold">
                4
              </span>
              <div>
                <p className="font-medium">Track Progress</p>
                <p className="text-xs text-muted-foreground">Monitor healing trends and adjust care plans as needed</p>
              </div>
            </li>
          </ol>
        </CardContent>
      </Card>
    </MedicalServiceMobileLayout>
  );
};

export default AIWoundManagement;
