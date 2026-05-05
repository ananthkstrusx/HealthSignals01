import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  AlertTriangle, 
  Activity, 
  Heart, 
  Droplets, 
  TrendingUp,
  CheckCircle,
  Info
} from 'lucide-react';

interface Finding {
  type: 'arrhythmia' | 'ischemia' | 'biomarker' | 'vitals';
  finding: string;
  severity: 'low' | 'moderate' | 'high';
  confidence: number;
}

interface KeyFindingsCardProps {
  findings: Finding[];
}

export const KeyFindingsCard: React.FC<KeyFindingsCardProps> = ({ findings }) => {
  const getIcon = (type: string) => {
    switch (type) {
      case 'arrhythmia':
        return <Activity className="h-4 w-4" />;
      case 'ischemia':
        return <Heart className="h-4 w-4" />;
      case 'biomarker':
        return <Droplets className="h-4 w-4" />;
      case 'vitals':
        return <TrendingUp className="h-4 w-4" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'moderate':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'low':
        return <CheckCircle className="h-3 w-3" />;
      case 'moderate':
      case 'high':
        return <AlertTriangle className="h-3 w-3" />;
      default:
        return <Info className="h-3 w-3" />;
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-united-navy dark:text-united-gold" />
          Key Findings
        </CardTitle>
      </CardHeader>
      <CardContent>
        {findings.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-green-700 mb-2">All Clear!</h3>
            <p className="text-muted-foreground">
              No significant cardiovascular findings detected in your latest assessment.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {findings.map((finding, index) => (
              <div 
                key={index}
                className="border rounded-lg p-4 space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    {getIcon(finding.type)}
                    <span className="font-medium capitalize">{finding.type}</span>
                  </div>
                  <Badge 
                    variant="outline" 
                    className={`${getSeverityColor(finding.severity)} flex items-center gap-1`}
                  >
                    {getSeverityIcon(finding.severity)}
                    {finding.severity}
                  </Badge>
                </div>
                
                <p className="text-sm text-muted-foreground">{finding.finding}</p>
                
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span>Confidence</span>
                    <span>{finding.confidence}%</span>
                  </div>
                  <Progress value={finding.confidence} className="h-1" />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};