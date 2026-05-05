import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Brain, GitBranch, Sparkles, Users, Lock } from 'lucide-react';
import { RECHOmmendPanel } from './RECHOmmendPanel';
import { MCMEDPanel } from './MCMEDPanel';
import { GenECGPanel } from './GenECGPanel';
import { DemographicAnalyticsPanel } from './DemographicAnalyticsPanel';
import { useAuth } from '@/contexts/AuthContext';
import { useRestrictedFeatureAccess } from '@/hooks/useRestrictedFeatureAccess';

export function EcgBiomarkerIntegrationHub() {
  const { user } = useAuth();
  
  // SECURITY FIX: Use role-based authorization instead of hardcoded emails
  const { hasRestrictedAccess } = useRestrictedFeatureAccess();

  if (!hasRestrictedAccess) {
    return (
      <Card className="border-red-200">
        <CardContent className="pt-6">
          <div className="flex flex-col items-center justify-center text-center space-y-4 py-8">
            <Lock className="h-12 w-12 text-red-500" />
            <div>
              <h3 className="text-lg font-semibold">Restricted Access</h3>
              <p className="text-sm text-muted-foreground mt-1">
                This feature is restricted to authorized users only.
              </p>
              <p className="text-xs text-muted-foreground mt-2">
                Contact your administrator for access.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6" />
            ECG-Biomarker Integration Hub
            <Badge variant="destructive">Restricted Access</Badge>
          </CardTitle>
          <CardDescription>
            Advanced integration combining AI ECG analysis with SpectraSense biomarkers using rECHOmmend, MCMED, and synthetic data augmentation
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="rechommend" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="rechommend">
                <Brain className="h-4 w-4 mr-2" />
                rECHOmmend
              </TabsTrigger>
              <TabsTrigger value="mcmed">
                <GitBranch className="h-4 w-4 mr-2" />
                MCMED
              </TabsTrigger>
              <TabsTrigger value="genecg">
                <Sparkles className="h-4 w-4 mr-2" />
                GenECG
              </TabsTrigger>
              <TabsTrigger value="demographics">
                <Users className="h-4 w-4 mr-2" />
                Demographics
              </TabsTrigger>
            </TabsList>

            <TabsContent value="rechommend" className="mt-6">
              <RECHOmmendPanel />
            </TabsContent>

            <TabsContent value="mcmed" className="mt-6">
              <MCMEDPanel />
            </TabsContent>

            <TabsContent value="genecg" className="mt-6">
              <GenECGPanel />
            </TabsContent>

            <TabsContent value="demographics" className="mt-6">
              <DemographicAnalyticsPanel />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <Card className="border-blue-200 bg-blue-50/50">
        <CardHeader>
          <CardTitle className="text-lg">Integration Objectives</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <h3 className="font-medium text-sm flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" />
              1. Predict Biomarkers from ECG (rECHOmmend)
            </h3>
            <p className="text-sm text-muted-foreground">
              Train AI to predict Hb, HbA1c, cholesterol, bilirubin from 12-lead ECG patterns using deep learning models.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-medium text-sm flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-primary" />
              2. Integrate SpectraSense + ECG Signals (MCMED)
            </h3>
            <p className="text-sm text-muted-foreground">
              Combine ECG and SpectraSense signals for improved cardiovascular biomarker predictions with cross-modal features.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-medium text-sm flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              3. Augment Rare Patterns with Synthetic Data (GenECG)
            </h3>
            <p className="text-sm text-muted-foreground">
              Generate synthetic ECG data for rare biomarker ranges and longitudinal trends across demographics.
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="font-medium text-sm flex items-center gap-2">
              <Users className="h-4 w-4 text-primary" />
              4. Demographic Stratification
            </h3>
            <p className="text-sm text-muted-foreground">
              Analyze performance across age groups, genders, ethnicities (Fitzpatrick I-VI), regions, and chronic conditions.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
