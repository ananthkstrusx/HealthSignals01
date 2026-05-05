import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Heart, Activity, TrendingUp, Database, FileText, Settings, Brain } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import CardioBioAgeAssessmentPanel from '@/components/ai-cardio-bio-age/CardioBioAgeAssessmentPanel';
import CardioBioAgeHistory from '@/components/ai-cardio-bio-age/CardioBioAgeHistory';
import CardioBioAgeTraining from '@/components/ai-cardio-bio-age/CardioBioAgeTraining';
import CardioBioAgeReports from '@/components/ai-cardio-bio-age/CardioBioAgeReports';
import CardioBioAgeSettings from '@/components/ai-cardio-bio-age/CardioBioAgeSettings';

const AICardioBioAge: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('assessment');

  if (!user) {
    return (
      <Card className="border-red-200">
        <CardHeader>
          <CardTitle>Authentication Required</CardTitle>
          <CardDescription>
            Please log in to access AI Cardio-Biological Age Assessment
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
            <Heart className="h-5 w-5 sm:h-6 sm:w-6 text-primary flex-shrink-0" />
            <span className="hidden sm:inline">AI Cardio-Biological Age Assessment</span>
            <span className="sm:hidden">AI Cardio-Bio Age</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">
            Advanced ML-powered cardiac and biological age estimation using SpectraSense, ECG, and biomarkers
          </p>
        </div>
      </div>

      <Card>
        <CardHeader className="p-4 sm:p-6">
          <CardTitle className="text-base sm:text-lg">Forecura Cardio-Biological Age Platform</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Predict cardiac age from SpectraSense/ECG signals, estimate biological age from biomarkers,
            and receive personalized health insights with explainable AI
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <div className="relative w-full overflow-hidden mb-4 sm:mb-6">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex gap-1 h-auto p-1 min-w-full">
              <TabsTrigger value="assessment" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <Heart className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span className="hidden sm:inline">Assessment</span>
                <span className="sm:hidden">Assess</span>
              </TabsTrigger>
              <TabsTrigger value="history" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span>History</span>
              </TabsTrigger>
              <TabsTrigger value="reports" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <FileText className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span>Reports</span>
              </TabsTrigger>
              <TabsTrigger value="training" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <Database className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span className="hidden sm:inline">ML Training</span>
                <span className="sm:hidden">Training</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-2 text-xs sm:text-sm whitespace-nowrap min-h-[44px]">
                <Settings className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0" />
                <span>Settings</span>
              </TabsTrigger>
            </TabsList>
          </div>
        </div>

        <TabsContent value="assessment">
          <CardioBioAgeAssessmentPanel userId={user.id} />
        </TabsContent>

        <TabsContent value="history">
          <CardioBioAgeHistory userId={user.id} />
        </TabsContent>

        <TabsContent value="reports">
          <CardioBioAgeReports userId={user.id} />
        </TabsContent>

        <TabsContent value="training">
          <CardioBioAgeTraining userId={user.id} />
        </TabsContent>

        <TabsContent value="settings">
          <CardioBioAgeSettings userId={user.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AICardioBioAge;