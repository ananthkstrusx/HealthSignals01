import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { FileText, FileCheck, Heart, TrendingUp, FlaskConical } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ReportType } from '@/services/reportGenerationService';

interface ReportTypeSelectorProps {
  selectedType: string;
  onSelectType: (type: string) => void;
  allowedTypes: string[];
}

const reportTypes = [
  {
    id: 'clinical_summary',
    title: 'Clinical Summary',
    description: 'Physician-ready overview with vitals, biomarkers, and interventions',
    icon: FileText,
    color: 'from-blue-500 to-cyan-500',
  },
  {
    id: 'regulatory_filing',
    title: 'Regulatory Filing',
    description: 'CDSCO/FDA/ISO-compatible summaries for device trials',
    icon: FileCheck,
    color: 'from-purple-500 to-pink-500',
  },
  {
    id: 'patient_narrative',
    title: 'Patient Narrative',
    description: 'Layered explanations of vitals, biomarkers, and trends',
    icon: Heart,
    color: 'from-rose-500 to-red-500',
  },
  {
    id: 'advisor_brief',
    title: 'Advisor Brief',
    description: 'Financial, operational, and compliance metrics',
    icon: TrendingUp,
    color: 'from-green-500 to-emerald-500',
  },
  {
    id: 'biomarker_narrative',
    title: 'Biomarker Narrative',
    description: 'Risk stratification with layman-friendly interpretation',
    icon: FlaskConical,
    color: 'from-amber-500 to-orange-500',
  },
];

export const ReportTypeSelector = ({ selectedType, onSelectType, allowedTypes }: ReportTypeSelectorProps) => {
  return (
    <div>
      <h3 className="text-lg font-semibold mb-4">Select Report Type</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reportTypes.map((type) => {
          const Icon = type.icon;
          const isAllowed = allowedTypes.includes(type.id);
          const isSelected = selectedType === type.id;

          return (
            <Card
              key={type.id}
              className={cn(
                "cursor-pointer transition-all hover:shadow-lg",
                isSelected && "ring-2 ring-primary",
                !isAllowed && "opacity-50 cursor-not-allowed"
              )}
              onClick={() => isAllowed && onSelectType(type.id)}
            >
              <CardHeader>
                <div className={cn(
                  "w-12 h-12 rounded-lg bg-gradient-to-br flex items-center justify-center mb-2",
                  type.color
                )}>
                  <Icon className="h-6 w-6 text-white" />
                </div>
                <CardTitle className="text-lg">{type.title}</CardTitle>
                <CardDescription className="text-sm">
                  {type.description}
                </CardDescription>
              </CardHeader>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
