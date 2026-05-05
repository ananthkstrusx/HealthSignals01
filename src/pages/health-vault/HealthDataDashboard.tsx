
import React from 'react';
import { 
  ClipboardList, 
  FlaskConical,
  Pill,
  Heart,
  Calendar,
  FileText,
  AlertCircle,
  Scissors,
  Syringe,
  Database,
  Smartphone
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { HealthMobileLayout } from '@/components/health/HealthMobileLayout';

interface CategoryTileProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  path: string;
  highlights?: {
    label: string;
    value: string;
  }[];
}

const CategoryTile: React.FC<CategoryTileProps> = ({ 
  title, 
  description, 
  icon, 
  path,
  highlights = [] 
}) => {
  const navigate = useNavigate();

  return (
    <Card 
      className="cursor-pointer hover:shadow-md transition-shadow border-l-4 border-l-united-navy" 
      onClick={() => navigate(path)}
    >
      <CardHeader className="pb-2">
        <div className="flex justify-between items-center">
          <CardTitle className="text-lg flex items-center gap-2">
            {icon}
            <span>{title}</span>
          </CardTitle>
        </div>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        {highlights.length > 0 ? (
          <div className="space-y-2">
            {highlights.map((highlight, index) => (
              <div key={index} className="flex justify-between">
                <span className="text-sm font-medium text-muted-foreground">{highlight.label}:</span>
                <span className="text-sm">{highlight.value}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-muted-foreground italic">
            Click to manage your {title.toLowerCase()}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Sub-category tiles for Clinical Data section
const ClinicalDataTiles: React.FC = () => {
  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-united-navy dark:text-white">Clinical Data</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <CategoryTile
          title="Diagnoses" 
          description="Manage your medical conditions and diagnoses"
          icon={<ClipboardList className="h-5 w-5 text-united-navy" />}
          path="/health-vault/clinical?tab=diagnoses"
          highlights={[
            { label: "Active conditions", value: "3" },
            { label: "Recent update", value: "2 days ago" }
          ]}
        />
        <CategoryTile
          title="Allergies" 
          description="Track allergies and adverse reactions"
          icon={<AlertCircle className="h-5 w-5 text-united-navy" />}
          path="/health-vault/clinical?tab=allergies"
          highlights={[
            { label: "Total allergies", value: "2" }
          ]}
        />
        <CategoryTile
          title="Procedures" 
          description="Record of medical procedures and surgeries"
          icon={<Scissors className="h-5 w-5 text-united-navy" />}
          path="/health-vault/clinical?tab=procedures"
          highlights={[
            { label: "Recent procedure", value: "Appendectomy (2023)" }
          ]}
        />
        <CategoryTile
          title="Immunizations" 
          description="Vaccination and immunization records"
          icon={<Syringe className="h-5 w-5 text-united-navy" />}
          path="/health-vault/clinical?tab=immunizations"
        />
        <CategoryTile
          title="Encounters" 
          description="History of healthcare visits"
          icon={<Calendar className="h-5 w-5 text-united-navy" />}
          path="/health-vault/clinical?tab=encounters"
          highlights={[
            { label: "Last visit", value: "Sep 22, 2023" }
          ]}
        />
        <CategoryTile
          title="Clinical Notes" 
          description="Medical notes and documentation"
          icon={<FileText className="h-5 w-5 text-united-navy" />}
          path="/health-vault/clinical?tab=notes"
        />
      </div>
    </div>
  );
};

const HealthDataDashboard: React.FC = () => {
  return (
    <HealthMobileLayout
      title="Health Data Management"
      description="Comprehensive personal health wallet for managing your medical information"
      icon={Heart}
      badges={[
        { label: 'Personal Health Wallet', variant: 'secondary', icon: Database },
        { label: 'Secure', variant: 'outline' }
      ]}
    >
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <CategoryTile
            title="AI Cardiovascular Health Intelligence" 
            description="Unified AI intelligence integrating ECG analysis, biomarkers, SpectraSense vitals, and risk assessment for comprehensive cardiovascular monitoring"
            icon={<Heart className="h-5 w-5 text-united-navy" />}
            path="/health-vault/ai-cardiovascular"
            highlights={[
              { label: "CV Health Score", value: "78/100" },
              { label: "Risk Level", value: "Moderate" }
            ]}
          />
          <CategoryTile
            title="Clinical Data" 
            description="Medical conditions, allergies, procedures, immunizations and visits"
            icon={<ClipboardList className="h-5 w-5 text-united-navy" />}
            path="/health-vault/clinical"
            highlights={[
              { label: "Active conditions", value: "3" },
              { label: "Allergies", value: "2" }
            ]}
          />
          <CategoryTile
            title="Diagnostic Data" 
            description="Lab results, imaging reports and specialist opinions"
            icon={<FlaskConical className="h-5 w-5 text-united-navy" />}
            path="/health-vault/diagnostic"
            highlights={[
              { label: "Recent labs", value: "Complete Blood Count" },
              { label: "Last updated", value: "1 month ago" }
            ]}
          />
          <CategoryTile
            title="Medication & Treatment" 
            description="Current and past medications, treatment plans and refill tracking"
            icon={<Pill className="h-5 w-5 text-united-navy" />}
            path="/health-vault/medication"
            highlights={[
              { label: "Active medications", value: "2" }
            ]}
          />
        </div>
        
        <ClinicalDataTiles />
      </div>
    </HealthMobileLayout>
  );
};

export default HealthDataDashboard;
