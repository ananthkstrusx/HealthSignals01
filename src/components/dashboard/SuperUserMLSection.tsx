/**
 * Super User ML Training Section
 * Quick access cards for ML Training, Synthetic Pipeline, Fairness Audit
 * Visible only to super_user role
 */

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Brain, 
  Beaker, 
  Shield, 
  FileCheck, 
  Activity,
  Database,
  Settings2,
  ArrowRight
} from 'lucide-react';

interface QuickAccessCardProps {
  title: string;
  description: string;
  path: string;
  icon: React.ElementType;
  badge?: string;
  badgeVariant?: 'default' | 'secondary' | 'destructive' | 'outline';
}

const QuickAccessCard: React.FC<QuickAccessCardProps> = ({
  title,
  description,
  path,
  icon: Icon,
  badge,
  badgeVariant = 'secondary'
}) => {
  const navigate = useNavigate();
  
  return (
    <Card 
      className="cursor-pointer hover:shadow-lg transition-all duration-200 border-united-gold/30 hover:border-united-gold group bg-white dark:bg-card"
      onClick={() => navigate(path)}
    >
      <CardContent className="p-4 flex items-start gap-3">
        <div className="p-2 rounded-lg bg-united-gold/10 text-united-gold group-hover:bg-united-gold group-hover:text-white transition-colors">
          <Icon className="h-5 w-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h3 className="font-semibold text-sm text-united-navy dark:text-white truncate">
              {title}
            </h3>
            {badge && (
              <Badge variant={badgeVariant} className="text-[10px] px-1.5 py-0">
                {badge}
              </Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground line-clamp-2">
            {description}
          </p>
        </div>
        <ArrowRight className="h-4 w-4 text-muted-foreground group-hover:text-united-gold transition-colors flex-shrink-0 mt-1" />
      </CardContent>
    </Card>
  );
};

export const SuperUserMLSection: React.FC = () => {
  const mlQuickAccessItems: QuickAccessCardProps[] = [
    {
      title: 'ML Training Spec',
      description: 'View synthetic data ratios, curriculum strategy, and training configuration',
      path: '/aibvm',
      icon: Brain,
      badge: 'Spec',
      badgeVariant: 'outline'
    },
    {
      title: 'Synthetic Pipeline',
      description: 'Generate synthetic population data for model training with fairness constraints',
      path: '/vital-signals/acuvital-one',
      icon: Beaker,
      badge: 'Pipeline'
    },
    {
      title: 'Fairness Audit',
      description: 'Review subgroup performance deltas and bias monitoring reports',
      path: '/vital-signals/acuvital-one',
      icon: Shield,
      badge: 'Audit'
    },
    {
      title: 'AI Biomarkers Validation',
      description: 'Validate AI-derived biomarker accuracy and clinical correlation',
      path: '/aibvm',
      icon: Activity,
      badge: 'Validation'
    },
    {
      title: 'Learned Coefficients',
      description: 'View deployed PTT coefficients, HR correction factors, and fairness reports',
      path: '/vital-signals/acuvital-one',
      icon: Database,
      badge: 'Active'
    },
    {
      title: 'Calibration Governance',
      description: 'Audit calibration parameter changes and deployment history',
      path: '/vital-signals/acuvital-one',
      icon: Settings2,
      badge: 'Gov'
    }
  ];

  return (
    <Card className="border-2 border-united-gold/50 bg-gradient-to-br from-united-blue-muted/30 to-white dark:from-slate-900 dark:to-slate-800">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-united-gold text-white">
            <Brain className="h-6 w-6" />
          </div>
          <div>
            <CardTitle className="text-lg text-united-navy dark:text-white flex items-center gap-2">
              ML Training & Governance
              <Badge variant="outline" className="text-xs border-united-gold text-united-gold">
                Super User
              </Badge>
            </CardTitle>
            <CardDescription className="text-xs">
              Quick access to ML training dashboards, synthetic data pipelines, and fairness audits
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {mlQuickAccessItems.map((item) => (
            <QuickAccessCard key={item.title} {...item} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default SuperUserMLSection;
