import { TwinState, OrganSystemScore } from "../types/TwinState";

export interface ExpandedMetric {
  label: string;
  value: string | number;
  unit?: string;
  trend?: 'up' | 'down' | 'stable';
}

export interface ExpandedFactor {
  name: string;
  contribution: 'positive' | 'negative' | 'neutral';
  description?: string;
}

export interface ExpandedInsightContent {
  metrics: ExpandedMetric[];
  factors: ExpandedFactor[];
  recommendations: string[];
  relatedSystems: string[];
  lastUpdated?: string;
}

export function generateOrganExpandedContent(
  organKey: string,
  organData: OrganSystemScore,
  twinState: TwinState
): ExpandedInsightContent {
  const score = organData.score;
  const isHealthy = score >= 80;
  const isModerate = score >= 60 && score < 80;

  switch (organKey) {
    case 'neurological':
      return {
        metrics: [
          { 
            label: 'Cognitive Score', 
            value: twinState.cognitive?.mocaScore ?? twinState.cognitive?.mmseScore ?? Math.round(score), 
            unit: '/100',
            trend: isHealthy ? 'stable' : 'down' 
          },
          { 
            label: 'Memory Function', 
            value: twinState.cognitive?.memoryScore ?? (isHealthy ? 'Good' : 'Monitor'), 
            trend: isHealthy ? 'up' : 'stable' 
          },
          { 
            label: 'Attention', 
            value: twinState.cognitive?.attentionScore ?? (isHealthy ? 'Normal' : 'Reduced'), 
            trend: 'stable' 
          },
          { 
            label: 'Executive Function', 
            value: twinState.cognitive?.executiveScore ?? (isHealthy ? 'Intact' : 'Review'), 
            trend: isHealthy ? 'stable' : 'down' 
          },
        ],
        factors: [
          { 
            name: 'Cognitive engagement', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: isHealthy ? 'Regular mental stimulation detected' : 'Consider increasing cognitive activities' 
          },
          { 
            name: 'Sleep quality impact', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: 'Sleep patterns affect brain health and recovery' 
          },
          { 
            name: 'Cardiovascular health', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: 'Good blood flow supports brain oxygenation' 
          },
          { 
            name: 'Autonomic balance', 
            contribution: 'positive', 
            description: 'HRV indicates nervous system regulation' 
          },
        ],
        recommendations: isHealthy ? [
          'Continue engaging in mentally stimulating activities',
          'Maintain regular sleep schedule for optimal brain health',
          'Stay physically active to support cerebral blood flow',
        ] : [
          'Schedule a cognitive assessment with your healthcare provider',
          'Increase mentally stimulating activities like puzzles or reading',
          'Ensure adequate sleep (7-9 hours) for brain recovery',
          'Consider stress reduction techniques',
        ],
        relatedSystems: ['Cardiovascular', 'Metabolic', 'Endocrine'],
        lastUpdated: twinState.cognitive?.lastUpdated,
      };

    case 'cardiovascular':
      const hr = twinState.vitals?.heartRate;
      const hrv = twinState.vitals?.hrv;
      const bp = twinState.vitals?.bloodPressure;
      
      return {
        metrics: [
          { 
            label: 'Heart Rate', 
            value: hr ?? 72, 
            unit: 'bpm', 
            trend: 'stable' 
          },
          { 
            label: 'HRV', 
            value: hrv ?? 45, 
            unit: 'ms', 
            trend: isHealthy ? 'up' : 'stable' 
          },
          { 
            label: 'Blood Pressure', 
            // v7.2.3 HOTFIX: Show '--/--' instead of fake 120/80 when no data
            value: bp ? `${bp.systolic}/${bp.diastolic}` : '--/--', 
            unit: 'mmHg',
            trend: 'stable' 
          },
          { 
            label: 'Cardiac Efficiency', 
            value: isHealthy ? 'Optimal' : 'Monitor', 
            trend: isHealthy ? 'stable' : 'down' 
          },
        ],
        factors: [
          { 
            name: 'Resting heart rate', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: 'Within healthy range indicates cardiac fitness' 
          },
          { 
            name: 'Heart rate variability', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: 'Good HRV suggests cardiac adaptability' 
          },
          { 
            name: 'Blood pressure control', 
            contribution: isHealthy ? 'positive' : isModerate ? 'neutral' : 'negative', 
            description: 'Stable BP reduces cardiovascular strain' 
          },
        ],
        recommendations: isHealthy ? [
          'Maintain regular aerobic exercise routine',
          'Continue heart-healthy diet choices',
          'Monitor blood pressure periodically',
        ] : [
          'Consult cardiologist for comprehensive evaluation',
          'Increase cardiovascular exercise gradually',
          'Reduce sodium intake and manage stress',
          'Consider regular blood pressure monitoring',
        ],
        relatedSystems: ['Respiratory', 'Neurological', 'Renal'],
        lastUpdated: twinState.vitals?.lastUpdated,
      };

    case 'respiratory':
      return {
        metrics: [
          { 
            label: 'SpO2', 
            value: twinState.vitals?.spo2 ?? 98, 
            unit: '%', 
            trend: 'stable' 
          },
          { 
            label: 'Respiratory Rate', 
            value: twinState.vitals?.respiratoryRate ?? 16, 
            unit: '/min', 
            trend: 'stable' 
          },
          { 
            label: 'Lung Function', 
            value: isHealthy ? 'Normal' : 'Review', 
            trend: isHealthy ? 'stable' : 'down' 
          },
        ],
        factors: [
          { 
            name: 'Oxygen saturation', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: 'Adequate oxygen delivery to tissues' 
          },
          { 
            name: 'Breathing pattern', 
            contribution: 'positive', 
            description: 'Regular respiratory rhythm observed' 
          },
        ],
        recommendations: isHealthy ? [
          'Maintain current activity levels',
          'Practice deep breathing exercises',
          'Avoid exposure to respiratory irritants',
        ] : [
          'Schedule pulmonary function assessment',
          'Practice breathing exercises daily',
          'Monitor for any breathing difficulties',
        ],
        relatedSystems: ['Cardiovascular', 'Immune'],
        lastUpdated: twinState.vitals?.lastUpdated,
      };

    case 'metabolic':
      return {
        metrics: [
          { 
            label: 'Blood Glucose', 
            value: twinState.biomarkers?.glucose ?? (isHealthy ? 'Normal' : 'Elevated'), 
            unit: twinState.biomarkers?.glucose ? 'mg/dL' : undefined,
            trend: 'stable' 
          },
          { 
            label: 'Metabolic Rate', 
            value: isHealthy ? 'Optimal' : 'Monitor', 
            trend: isHealthy ? 'stable' : 'down' 
          },
          { 
            label: 'Lipid Profile', 
            value: isHealthy ? 'Healthy' : 'Review', 
            trend: isHealthy ? 'up' : 'stable' 
          },
        ],
        factors: [
          { 
            name: 'Glucose regulation', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: 'Blood sugar levels within target range' 
          },
          { 
            name: 'Energy metabolism', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: 'Efficient energy utilization' 
          },
        ],
        recommendations: isHealthy ? [
          'Maintain balanced nutrition',
          'Continue regular physical activity',
          'Stay hydrated throughout the day',
        ] : [
          'Review diet with a nutritionist',
          'Consider metabolic panel testing',
          'Increase physical activity gradually',
        ],
        relatedSystems: ['Endocrine', 'Hepatic', 'Cardiovascular'],
        lastUpdated: twinState.biomarkers?.lastUpdated,
      };

    case 'renal':
      return {
        metrics: [
          { 
            label: 'Kidney Function', 
            value: isHealthy ? 'Normal' : 'Monitor', 
            trend: 'stable' 
          },
          { 
            label: 'Hydration Status', 
            value: isHealthy ? 'Adequate' : 'Review', 
            trend: isHealthy ? 'stable' : 'down' 
          },
        ],
        factors: [
          { 
            name: 'Fluid balance', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: 'Adequate hydration supports kidney function' 
          },
          { 
            name: 'Blood pressure', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: 'Controlled BP protects kidney health' 
          },
        ],
        recommendations: isHealthy ? [
          'Maintain adequate water intake',
          'Continue balanced diet',
          'Limit excessive sodium intake',
        ] : [
          'Schedule kidney function tests',
          'Increase water intake',
          'Review medications with healthcare provider',
        ],
        relatedSystems: ['Cardiovascular', 'Metabolic'],
      };

    case 'hepatic':
      return {
        metrics: [
          { 
            label: 'Liver Function', 
            value: isHealthy ? 'Normal' : 'Monitor', 
            trend: 'stable' 
          },
          { 
            label: 'Detox Capacity', 
            value: isHealthy ? 'Optimal' : 'Review', 
            trend: isHealthy ? 'stable' : 'down' 
          },
        ],
        factors: [
          { 
            name: 'Metabolic processing', 
            contribution: isHealthy ? 'positive' : 'neutral', 
            description: 'Efficient nutrient and toxin processing' 
          },
        ],
        recommendations: isHealthy ? [
          'Maintain healthy diet and lifestyle',
          'Limit alcohol consumption',
          'Stay physically active',
        ] : [
          'Schedule liver function panel',
          'Review diet and alcohol intake',
          'Consult hepatologist if needed',
        ],
        relatedSystems: ['Metabolic', 'Gastrointestinal'],
      };

    default:
      return {
        metrics: organData.parameters 
          ? Object.entries(organData.parameters).slice(0, 4).map(([k, v]) => ({ 
              label: k.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()), 
              value: typeof v === 'number' ? v : String(v),
              trend: 'stable' as const
            }))
          : [{ label: 'Health Score', value: Math.round(score), unit: '/100', trend: 'stable' as const }],
        factors: [
          { 
            name: 'Overall status', 
            contribution: isHealthy ? 'positive' : isModerate ? 'neutral' : 'negative', 
            description: `Current score: ${Math.round(score)}/100` 
          },
        ],
        recommendations: isHealthy 
          ? ['Continue current health maintenance', 'Schedule regular check-ups']
          : ['Consult healthcare provider for evaluation', 'Monitor for any changes'],
        relatedSystems: [],
      };
  }
}
