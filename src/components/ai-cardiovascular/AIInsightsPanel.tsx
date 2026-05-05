import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Brain, 
  Zap,
  FileText,
  User,
  Stethoscope,
  Download,
  Share
} from 'lucide-react';

interface AIInsight {
  id: string;
  type: 'summary' | 'alert' | 'recommendation' | 'trend';
  title: string;
  content: string;
  confidence: number;
  priority: 'low' | 'medium' | 'high';
  timestamp: string;
  targetAudience: 'patient' | 'physician' | 'both';
}

export const AIInsightsPanel: React.FC = () => {
  const [selectedAudience, setSelectedAudience] = useState<'patient' | 'physician' | 'both'>('patient');
  const [isGenerating, setIsGenerating] = useState(false);

  const mockInsights: AIInsight[] = [
    {
      id: '1',
      type: 'summary',
      title: 'Cardiovascular Health Summary',
      content: 'Your recent cardiovascular assessment shows moderate risk with HbA1c of 7.2% and occasional PACs detected on ECG. Blood pressure variability is above normal range. Overall cardiovascular health score is 78/100, indicating good health with room for improvement.',
      confidence: 92,
      priority: 'medium',
      timestamp: new Date().toISOString(),
      targetAudience: 'patient'
    },
    {
      id: '2',
      type: 'alert',
      title: 'Elevated Blood Pressure Variability',
      content: 'Patient demonstrates increased blood pressure variability (8.5 mmHg) which may indicate autonomic dysfunction. Combined with HbA1c elevation and ECG findings, this warrants close monitoring and possible medication review.',
      confidence: 85,
      priority: 'high',
      timestamp: new Date().toISOString(),
      targetAudience: 'physician'
    },
    {
      id: '3',
      type: 'recommendation',
      title: 'Lifestyle Optimization',
      content: 'Based on your cardiovascular risk profile, implementing a Mediterranean-style diet, regular aerobic exercise (150 min/week), and stress management techniques could significantly improve your cardiovascular health score.',
      confidence: 88,
      priority: 'medium',
      timestamp: new Date().toISOString(),
      targetAudience: 'both'
    },
    {
      id: '4',
      type: 'trend',
      title: 'Improving HRV Trends',
      content: 'Your heart rate variability has shown gradual improvement over the past month (SDNN increased from 38ms to 42ms), suggesting better autonomic balance. Continue current stress management and exercise routine.',
      confidence: 94,
      priority: 'low',
      timestamp: new Date().toISOString(),
      targetAudience: 'patient'
    }
  ];

  const generateInsights = async () => {
    setIsGenerating(true);
    await new Promise(resolve => setTimeout(resolve, 3000));
    setIsGenerating(false);
  };

  const getInsightIcon = (type: string) => {
    switch (type) {
      case 'summary':
        return <FileText className="h-4 w-4" />;
      case 'alert':
        return <Zap className="h-4 w-4" />;
      case 'recommendation':
        return <Brain className="h-4 w-4" />;
      case 'trend':
        return <FileText className="h-4 w-4" />;
      default:
        return <Brain className="h-4 w-4" />;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'high':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getAudienceIcon = (audience: string) => {
    switch (audience) {
      case 'patient':
        return <User className="h-3 w-3" />;
      case 'physician':
        return <Stethoscope className="h-3 w-3" />;
      case 'both':
        return <Brain className="h-3 w-3" />;
      default:
        return <Brain className="h-3 w-3" />;
    }
  };

  const filteredInsights = mockInsights.filter(insight => 
    selectedAudience === 'both' || insight.targetAudience === selectedAudience || insight.targetAudience === 'both'
  );

  return (
    <div className="space-y-6">
      {/* Control Panel */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-united-navy dark:text-united-gold" />
            AI-Generated Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium">View insights for:</span>
              <div className="flex space-x-1">
                {(['patient', 'physician', 'both'] as const).map(audience => (
                  <Button
                    key={audience}
                    variant={selectedAudience === audience ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedAudience(audience)}
                    className="flex items-center gap-1"
                  >
                    {getAudienceIcon(audience)}
                    {audience === 'both' ? 'All' : audience.charAt(0).toUpperCase() + audience.slice(1)}
                  </Button>
                ))}
              </div>
            </div>
            
            <Button 
              onClick={generateInsights} 
              disabled={isGenerating}
              className="flex items-center gap-2"
            >
              <Zap className="h-4 w-4" />
              {isGenerating ? 'Generating...' : 'Refresh Insights'}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Insights List */}
      <div className="space-y-4">
        {filteredInsights.map(insight => (
          <Card key={insight.id}>
            <CardHeader className="pb-2">
              <div className="flex items-start justify-between">
                <CardTitle className="text-lg flex items-center gap-2">
                  {getInsightIcon(insight.type)}
                  {insight.title}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge 
                    variant="outline" 
                    className={getPriorityColor(insight.priority)}
                  >
                    {insight.priority}
                  </Badge>
                  <Badge variant="outline" className="flex items-center gap-1">
                    {getAudienceIcon(insight.targetAudience)}
                    {insight.targetAudience}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground leading-relaxed">
                {insight.content}
              </p>
              
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="text-xs text-muted-foreground">
                    Confidence: {insight.confidence}%
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(insight.timestamp).toLocaleString()}
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="flex items-center gap-1">
                    <Download className="h-3 w-3" />
                    Export
                  </Button>
                  <Button variant="outline" size="sm" className="flex items-center gap-1">
                    <Share className="h-3 w-3" />
                    Share
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {filteredInsights.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No insights available</h3>
            <p className="text-muted-foreground mb-4">
              Complete your cardiovascular assessments to generate AI-powered insights.
            </p>
            <Button onClick={generateInsights} className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Generate Insights
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
};