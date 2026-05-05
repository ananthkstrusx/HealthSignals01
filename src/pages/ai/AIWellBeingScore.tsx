import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Settings, TrendingUp, Activity, Heart, Brain, Eye, Stethoscope, Microscope, User, Gamepad2, Users, FileText, ClipboardList, Database, Zap, Shield, Dna, BarChart3, Calculator, History } from 'lucide-react';
import WellBeingScoreCalculator from '@/components/ai-wellbeing/WellBeingScoreCalculator';
import WeightingConfiguration from '@/components/ai-wellbeing/WeightingConfiguration';
import ScoreHistory from '@/components/ai-wellbeing/ScoreHistory';
import ServiceContributions from '@/components/ai-wellbeing/ServiceContributions';
import { useAIWellBeingScores } from '@/hooks/useAIWellBeingScores';
import { useAuth } from '@/contexts/AuthContext';
import { useProprietaryAccess } from '@/hooks/useProprietaryAccess';
import { useLiveWellBeingScore } from '@/hooks/useLiveWellBeingScore';
import { TabWithPreamble } from '@/components/ai-biomarkers/TabWithPreamble';
import { wellbeingPreambles } from '@/components/ai-biomarkers/preambleDefinitions';

const AIWellbeingScore = () => {
  const [activeTab, setActiveTab] = useState('overview');

  // SECURITY FIX: Use server-validated access control
  const { user } = useAuth();
  const { hasFullAccess: isSuperuser } = useProprietaryAccess();

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">AI Wellbeing Score™</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-2">
            <strong>Patent-Defensible</strong> correlation-weighted ensemble model combining multimodal AI biomarkers with real diagnostic & clinical data
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="outline" className="text-sm px-3 py-2">
            <Database className="w-4 h-4 mr-2" />
            Real Data
          </Badge>
          <Badge variant="secondary" className="text-sm px-3 py-2">
            <TrendingUp className="w-4 h-4 mr-2" />
            Correlation-Weighted
          </Badge>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <div className="relative w-full overflow-hidden">
          <div className="overflow-x-auto scrollbar-hide">
            <TabsList className="inline-flex md:grid md:grid-cols-4 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
              <TabsTrigger value="overview" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Overview</TabsTrigger>
              <TabsTrigger value="calculator" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Calculator</TabsTrigger>
              {/* Only superusers see configuration tab */}
              {isSuperuser && (
                <TabsTrigger value="configuration" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">Configuration</TabsTrigger>
              )}
              <TabsTrigger value="history" className="px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">History</TabsTrigger>
            </TabsList>
          </div>
        </div>

        <TabsContent value="overview" className="space-y-4 sm:space-y-6">
          <TabWithPreamble preamble={wellbeingPreambles.overview} icon={<BarChart3 className="h-5 w-5" />}>
            {/* Real Data Sources Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-4">
              <ServiceCard
                icon={Microscope}
                title="AI Biomarkers"
                description="Real SpectraSense scan data: heart rate, blood pressure, glucose, cholesterol"
                status="High Evidence"
                variant="high"
                dataSource="SpectraSense Scans"
              />
              <ServiceCard
                icon={TrendingUp}
                title="AI Disease Progression"
                description="Real risk assessments from Apollo CVD, Liver, Prediabetes models"
                status="High Evidence"
                variant="high"
                dataSource="Risk Models"
              />
              <ServiceCard
                icon={FileText}
                title="Diagnostic Data"
                description="Real laboratory results, radiology reports, cancer markers"
                status="High Evidence"
                variant="high"
                dataSource="Lab Results"
              />
              <ServiceCard
                icon={ClipboardList}
                title="Clinical Data"
                description="Real healthcare encounters, clinical notes, treatment history"
                status="High Evidence"
                variant="high"
                dataSource="Medical Records"
              />
              <ServiceCard
                icon={Eye}
                title="AI Imaging"
                description="Real analysis from X-ray, CT, MRI, ultrasound using medical AI"
                status="Moderate-High"
                variant="moderate-high"
                dataSource="Medical Imaging"
              />
              <ServiceCard
                icon={Heart}
                title="AI ECG"
                description="Real ECG analysis: rhythm classification, heart rate variability"
                status="Moderate"
                variant="moderate"
                dataSource="ECG Analysis"
              />
              <ServiceCard
                icon={Brain}
                title="AI Cognitive"
                description="Real cognitive assessments: memory, attention, reasoning"
                status="Moderate"
                variant="moderate"
                dataSource="Cognitive Tests"
              />
              <ServiceCard
                icon={User}
                title="AI Dermatology"
                description="Real skin analysis using dermatology AI models"
                status="Supportive"
                variant="low-moderate"
                dataSource="Skin Analysis"
              />
              <ServiceCard
                icon={Stethoscope}
                title="AI Symptoms"
                description="Real symptom analysis and pattern recognition"
                status="Supportive"
                variant="low-moderate"
                dataSource="Symptom Checker"
              />
              <ServiceCard
                icon={Shield}
                title="AI Cancer Intelligence"
                description="Cancer risk assessment with family history integration"
                status="High Evidence"
                variant="high"
                dataSource="Cancer Risk Analysis"
              />
              <ServiceCard
                icon={Brain}
                title="AI ASD 360"
                description="Autism spectrum disorder screening and assessment"
                status="High Evidence"
                variant="high"
                dataSource="ASD Assessment"
              />
              <ServiceCard
                icon={Dna}
                title="AI Genomics"
                description="Genetic risk analysis and pharmacogenomics insights"
                status="Moderate-High"
                variant="moderate-high"
                dataSource="Genomic Analysis"
              />
              <ServiceCard
                icon={Eye}
                title="AI Eye Analysis"
                description="Eye health diagnostics and multimodal analysis"
                status="Moderate"
                variant="moderate"
                dataSource="Eye Health Analysis"
              />
              <ServiceCard
                icon={Activity}
                title="AI Lifestyle"
                description="Lifestyle data integration (configurable weight)"
                status="Configurable"
                variant="development"
                dataSource="Lifestyle Data"
              />
              <ServiceCard
                icon={Gamepad2}
                title="AI Nudging & Rewards"
                description="Behavioral compliance tracking (in development)"
                status="Development"
                variant="development"
                dataSource="Behavioral AI"
              />
              <ServiceCard
                icon={Users}
                title="AI Neuro Psychiatry"
                description="Mental health assessments (in development)"
                status="Development"
                variant="development"
                dataSource="Mental Health AI"
              />
            </div>
          </TabWithPreamble>
        </TabsContent>

        <TabsContent value="calculator">
          <TabWithPreamble preamble={wellbeingPreambles.calculator} icon={<Calculator className="h-5 w-5" />}>
            {user?.id ? (
              <WellBeingScoreCalculator userId={user.id} />
            ) : (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Please log in to calculate your well-being score.</p>
              </div>
            )}
          </TabWithPreamble>
        </TabsContent>

        {/* Only superusers see configuration tab content */}
        {isSuperuser && (
          <TabsContent value="configuration" className="space-y-6">
            <TabWithPreamble preamble={wellbeingPreambles.configuration} icon={<Settings className="h-5 w-5" />}>
              <WeightingConfiguration />
              <ServiceContributions />
            </TabWithPreamble>
          </TabsContent>
        )}

        <TabsContent value="history">
          <TabWithPreamble preamble={wellbeingPreambles.history} icon={<History className="h-5 w-5" />}>
            <ScoreHistory />
          </TabWithPreamble>
        </TabsContent>
      </Tabs>
    </div>
  );
};

interface ServiceCardProps {
  icon: React.ElementType;
  title: string;
  description: string;
  status: string;
  variant: 'high' | 'moderate-high' | 'moderate' | 'low-moderate' | 'development';
  dataSource: string;
}

const ServiceCard: React.FC<ServiceCardProps> = ({
  icon: Icon,
  title,
  description,
  status,
  variant,
  dataSource
}) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'high':
        return 'border-green-200 bg-green-50 dark:border-green-800 dark:bg-green-950';
      case 'moderate-high':
        return 'border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950';
      case 'moderate':
        return 'border-yellow-200 bg-yellow-50 dark:border-yellow-800 dark:bg-yellow-950';
      case 'low-moderate':
        return 'border-orange-200 bg-orange-50 dark:border-orange-800 dark:bg-orange-950';
      case 'development':
        return 'border-muted bg-muted/50';
      default:
        return 'border-border bg-card';
    }
  };

  const getBadgeVariant = () => {
    switch (variant) {
      case 'high':
        return 'default';
      case 'moderate-high':
        return 'secondary';
      case 'moderate':
        return 'outline';
      case 'low-moderate':
        return 'outline';
      case 'development':
        return 'outline';
      default:
        return 'outline';
    }
  };

  return (
    <Card className={`${getVariantStyles()} transition-all hover:shadow-md`}>
      <CardHeader className="p-3 sm:p-4 pb-2">
        <div className="flex items-center justify-between">
          <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
        </div>
        <CardTitle className="text-sm sm:text-lg">{title}</CardTitle>
        <CardDescription className="text-xs sm:text-sm line-clamp-2">{description}</CardDescription>
      </CardHeader>
      <CardContent className="p-3 sm:p-4 pt-0">
        <div className="flex items-center justify-between mb-2 gap-2">
          <span className="text-xs sm:text-sm font-medium truncate">{dataSource}</span>
          <Badge 
            variant={variant === 'high' ? 'default' : 'secondary'}
            className="text-[10px] sm:text-xs flex-shrink-0"
          >
            {status}
          </Badge>
        </div>
        <div className="text-[10px] sm:text-xs text-muted-foreground">
          {variant === 'development' ? 'Coming Soon' : 'Real Data Integration'}
        </div>
      </CardContent>
    </Card>
  );
};

export default AIWellbeingScore;
