import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, Heart, Brain, Shield, TrendingUp, Info } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface MetricData {
  name: string;
  range: string;
  meaning: string;
  lowImpact: string;
  highImpact: string;
}

const biomarkersData: MetricData[] = [
  {
    name: 'Hemoglobin',
    range: 'M: 13.5–17.5 g/dL\nF: 12.0–15.5 g/dL',
    meaning: 'Oxygen-carrying protein in blood',
    lowImpact: 'Fatigue, anemia, poor oxygen delivery',
    highImpact: 'Dehydration, blood thickening'
  },
  {
    name: 'HbA1c',
    range: '< 5.7% (normal)',
    meaning: '3-month average of blood sugar',
    lowImpact: 'Risk of hypoglycemia',
    highImpact: 'Diabetes risk, poor glucose control'
  },
  {
    name: 'Total Cholesterol',
    range: '< 200 mg/dL',
    meaning: 'Fat levels in blood',
    lowImpact: 'Hormonal imbalance, malnutrition',
    highImpact: 'Heart disease, clogged arteries'
  },
  {
    name: 'Blood Glucose',
    range: '74–106 mg/dL (fasting)',
    meaning: 'Current sugar level',
    lowImpact: 'Dizziness, confusion',
    highImpact: 'Diabetes, organ damage'
  },
  {
    name: 'Bilirubin',
    range: '0.1–1.2 mg/dL',
    meaning: 'Liver function marker',
    lowImpact: 'Rare concern',
    highImpact: 'Liver disease, jaundice'
  }
];

const vitalsData: MetricData[] = [
  {
    name: 'Heart Rate',
    range: '60–100 bpm',
    meaning: 'Beats per minute',
    lowImpact: 'Dizziness, fatigue',
    highImpact: 'Stress, heart strain'
  },
  {
    name: 'Blood Pressure',
    range: '~120/80 mmHg',
    meaning: 'Pressure in arteries',
    lowImpact: 'Fainting, poor circulation',
    highImpact: 'Stroke, heart disease'
  },
  {
    name: 'SpO₂ (Oxygen)',
    range: '95–100%',
    meaning: 'Oxygen saturation',
    lowImpact: 'Breathing issues, fatigue',
    highImpact: 'Rarely concerning'
  },
  {
    name: 'Respiration Rate',
    range: '12–20 breaths/min',
    meaning: 'Breaths per minute',
    lowImpact: 'Slowed metabolism, fatigue',
    highImpact: 'Anxiety, lung strain'
  },
  {
    name: 'Temperature',
    range: '97.0–99.0 ºF',
    meaning: 'Body heat',
    lowImpact: 'Hypothermia',
    highImpact: 'Fever, infection'
  }
];

const autonomicData: MetricData[] = [
  {
    name: 'HRV - RMSSD',
    range: '> 30 ms',
    meaning: 'Stress recovery ability',
    lowImpact: 'Poor resilience, chronic stress',
    highImpact: 'Good flexibility'
  },
  {
    name: 'HRV - SDNN',
    range: '> 50 ms',
    meaning: 'Heart rhythm variability',
    lowImpact: 'Cardiovascular risk',
    highImpact: 'Strong adaptability'
  },
  {
    name: 'LF/HF Ratio',
    range: '~1.0',
    meaning: 'Stress vs relaxation balance',
    lowImpact: 'Fatigue, burnout',
    highImpact: 'Anxiety, overdrive'
  },
  {
    name: 'Circadian RAI %',
    range: '> 40%',
    meaning: 'Daily rhythm strength',
    lowImpact: 'Sleep issues, low energy',
    highImpact: 'Healthy rhythm'
  }
];

const bioResilienceData: MetricData[] = [
  {
    name: 'Hydration',
    range: '~60–70% body water',
    meaning: 'Body water level',
    lowImpact: 'Fatigue, poor focus',
    highImpact: 'Electrolyte imbalance'
  },
  {
    name: 'Stress Level',
    range: '< 4/10 (subjective scale)',
    meaning: 'Body\'s tension level',
    lowImpact: 'Calm, regulated',
    highImpact: 'Sleep issues, hormonal imbalance'
  },
  {
    name: 'Fatigue',
    range: '< 4/10 (subjective scale)',
    meaning: 'Energy drain',
    lowImpact: 'High energy',
    highImpact: 'Burnout, poor recovery'
  },
  {
    name: 'Bio-resilience Score',
    range: '> 70',
    meaning: 'Overall adaptability',
    lowImpact: 'Vulnerability to stress',
    highImpact: 'Strong recovery capacity'
  }
];

const riskScoresData: MetricData[] = [
  {
    name: 'Cardiovascular Risk',
    range: '< 10% (10-year risk)',
    meaning: 'Heart disease likelihood',
    lowImpact: 'Low future risk',
    highImpact: 'Lifestyle changes needed'
  },
  {
    name: 'Diabetes Risk',
    range: '< 5%',
    meaning: 'Type 2 diabetes chance',
    lowImpact: 'Low likelihood',
    highImpact: 'Monitor sugar and habits'
  },
  {
    name: 'Cardiac Event Risk',
    range: '< 10%',
    meaning: 'Sudden heart issue risk',
    lowImpact: 'Stable heart',
    highImpact: 'May need cardiac evaluation'
  },
  {
    name: 'Metabolic Risk',
    range: '< 10%',
    meaning: 'Risk of obesity-related conditions',
    lowImpact: 'Balanced metabolism',
    highImpact: 'Risk of insulin resistance'
  },
  {
    name: 'Overall Health Risk',
    range: '< 10%',
    meaning: 'Combined health score',
    lowImpact: 'Good system balance',
    highImpact: 'Multiple system vulnerabilities'
  }
];

const MetricCard: React.FC<{ metric: MetricData }> = ({ metric }) => (
  <Card className="hover:shadow-md transition-shadow">
    <CardHeader className="pb-3">
      <CardTitle className="text-base sm:text-lg flex items-center justify-between flex-wrap gap-2">
        <span>{metric.name}</span>
        <Badge variant="outline" className="text-xs whitespace-nowrap">
          {metric.range}
        </Badge>
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-3">
      <div className="flex items-start gap-2">
        <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
        <p className="text-sm text-muted-foreground">{metric.meaning}</p>
      </div>
      
      <div className="space-y-2">
        <div className="flex items-start gap-2 p-2 bg-blue-50 dark:bg-blue-950/20 rounded">
          <span className="text-lg">💡</span>
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">Low Value</p>
            <p className="text-xs text-blue-600 dark:text-blue-300">{metric.lowImpact}</p>
          </div>
        </div>
        
        <div className="flex items-start gap-2 p-2 bg-orange-50 dark:bg-orange-950/20 rounded">
          <span className="text-lg">⚠️</span>
          <div>
            <p className="text-xs font-semibold text-orange-700 dark:text-orange-400">High Value</p>
            <p className="text-xs text-orange-600 dark:text-orange-300">{metric.highImpact}</p>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
);

const CategorySection: React.FC<{
  title: string;
  icon: React.ComponentType<any>;
  emoji: string;
  data: MetricData[];
  defaultOpen?: boolean;
}> = ({ title, icon: Icon, emoji, data, defaultOpen = false }) => (
  <AccordionItem value={title} className="border rounded-lg mb-4 overflow-hidden">
    <AccordionTrigger className="px-4 sm:px-6 hover:bg-muted/50">
      <div className="flex items-center gap-2 sm:gap-3">
        <span className="text-xl sm:text-2xl">{emoji}</span>
        <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
        <span className="font-semibold text-sm sm:text-base">{title}</span>
      </div>
    </AccordionTrigger>
    <AccordionContent className="px-4 sm:px-6 pt-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.map((metric) => (
          <MetricCard key={metric.name} metric={metric} />
        ))}
      </div>
    </AccordionContent>
  </AccordionItem>
);

export const UnderstandingVitalsBiomarkers: React.FC = () => {
  return (
    <div className="space-y-6 pb-6">
      <Card className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/20 dark:to-purple-950/20 border-blue-200">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
            <Activity className="h-5 w-5 sm:h-6 sm:w-6" />
            Understanding Your Health Metrics
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm sm:text-base text-muted-foreground">
            Learn what each vital sign, biomarker, and health indicator means, including normal ranges 
            and the impact of values that are too low or too high. Tap each category to explore.
          </p>
        </CardContent>
      </Card>

      <Accordion type="single" collapsible defaultValue="Biomarkers – Internal Health Signals" className="w-full">
        <CategorySection
          title="Biomarkers – Internal Health Signals"
          icon={Activity}
          emoji="🧪"
          data={biomarkersData}
          defaultOpen={true}
        />
        
        <CategorySection
          title="Vital Signs – Real-Time Health Status"
          icon={Heart}
          emoji="❤️"
          data={vitalsData}
        />
        
        <CategorySection
          title="Autonomic & Circadian Metrics – Balance & Rhythm"
          icon={Brain}
          emoji="🧠"
          data={autonomicData}
        />
        
        <CategorySection
          title="Bio-Resilience Indicators – Recovery & Adaptability"
          icon={Shield}
          emoji="🧬"
          data={bioResilienceData}
        />
        
        <CategorySection
          title="Risk Scores – Future Health Forecast"
          icon={TrendingUp}
          emoji="📊"
          data={riskScoresData}
        />
      </Accordion>

      <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-blue-600 mt-0.5 flex-shrink-0" />
            <div className="space-y-2">
              <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                Important Note
              </p>
              <p className="text-xs sm:text-sm text-blue-700 dark:text-blue-200">
                These reference ranges are general guidelines. Individual optimal ranges may vary based on 
                age, gender, medical history, and other factors. Always consult with healthcare professionals 
                for personalized interpretation of your health metrics.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
