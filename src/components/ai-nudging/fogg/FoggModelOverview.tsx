
import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Brain, 
  Target, 
  Zap, 
  Star,
  TrendingUp,
  Users,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';

const FoggModelOverview: React.FC = () => {
  // Example data for demonstration
  const foggComponents = [
    {
      component: 'Motivation',
      icon: <Star className="h-5 w-5" />,
      description: 'The user\'s desire to perform the behavior',
      score: 7.2,
      color: 'bg-blue-500',
      factors: ['Personal relevance', 'Pleasure/pain', 'Social acceptance', 'Hope/fear'],
      examples: ['Health improvement goals', 'Social recognition', 'Fear of consequences']
    },
    {
      component: 'Ability',
      icon: <Zap className="h-5 w-5" />,
      description: 'The user\'s capacity to perform the behavior',
      score: 8.1,
      color: 'bg-green-500',
      factors: ['Time', 'Money', 'Physical effort', 'Brain cycles', 'Social deviance', 'Non-routine'],
      examples: ['Simple one-click actions', 'Clear instructions', 'Minimal cognitive load']
    },
    {
      component: 'Trigger',
      icon: <Target className="h-5 w-5" />,
      description: 'The prompt that initiates the behavior',
      score: 6.8,
      color: 'bg-purple-500',
      factors: ['Facilitator', 'Signal', 'Spark'],
      examples: ['Push notifications', 'Visual cues', 'Email reminders', 'Social prompts']
    }
  ];

  const promptTypes = [
    {
      type: 'Facilitator',
      description: 'Makes the behavior easier to do',
      whenToUse: 'High motivation, low ability',
      icon: <Zap className="h-4 w-4" />,
      color: 'bg-blue-100 text-blue-700',
      examples: ['Step-by-step guides', 'Auto-fill forms', 'One-click actions']
    },
    {
      type: 'Signal',
      description: 'Simple reminder or cue',
      whenToUse: 'High motivation, high ability',
      icon: <Target className="h-4 w-4" />,
      color: 'bg-green-100 text-green-700',
      examples: ['Calendar reminders', 'Visual indicators', 'Brief notifications']
    },
    {
      type: 'Spark',
      description: 'Motivates behavior change',
      whenToUse: 'Low motivation, high ability',
      icon: <Star className="h-4 w-4" />,
      color: 'bg-purple-100 text-purple-700',
      examples: ['Success stories', 'Emotional appeals', 'Reward previews']
    }
  ];

  const behaviorProbability = (7.2 * 8.1 * 6.8) / 100; // Simplified calculation

  return (
    <div className="space-y-6">
      {/* Fogg Formula */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Brain className="h-6 w-6 text-purple-600" />
            The Fogg Behavior Model: B = M × A × T
          </CardTitle>
          <CardDescription>
            Behavior occurs when Motivation, Ability, and Trigger converge at the same moment
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {foggComponents.map((component) => (
              <Card key={component.component} className="border-l-4" style={{ borderLeftColor: component.color.replace('bg-', '#') }}>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    {component.icon}
                    {component.component}
                  </CardTitle>
                  <CardDescription>{component.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-sm font-medium">Current Score</span>
                        <span className="text-sm text-muted-foreground">{component.score}/10</span>
                      </div>
                      <Progress value={component.score * 10} className="h-2" />
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium mb-2">Key Factors:</h4>
                      <div className="flex flex-wrap gap-1">
                        {component.factors.map((factor, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {factor}
                          </Badge>
                        ))}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium mb-2">Examples:</h4>
                      <ul className="text-xs text-muted-foreground space-y-1">
                        {component.examples.map((example, index) => (
                          <li key={index} className="flex items-start gap-1">
                            <div className="w-1 h-1 bg-gray-400 rounded-full mt-2 flex-shrink-0" />
                            {example}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          
          <div className="mt-6 p-4 bg-gray-50 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-medium">Behavior Probability</h3>
                <p className="text-sm text-muted-foreground">
                  Calculated using M × A × T formula
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-purple-600">
                  {behaviorProbability.toFixed(1)}%
                </div>
                <div className="text-sm text-muted-foreground">
                  {behaviorProbability > 50 ? 'High likelihood' : 'Needs optimization'}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Prompt Types */}
      <Card>
        <CardHeader>
          <CardTitle>Fogg Prompt Types</CardTitle>
          <CardDescription>
            Different types of triggers based on user motivation and ability levels
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {promptTypes.map((prompt) => (
              <Card key={prompt.type} className="border">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Badge className={prompt.color}>
                      {prompt.icon}
                      {prompt.type}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <p className="text-sm">{prompt.description}</p>
                    
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-1">
                        When to use:
                      </h4>
                      <p className="text-sm">{prompt.whenToUse}</p>
                    </div>
                    
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-2">
                        Examples:
                      </h4>
                      <ul className="text-xs space-y-1">
                        {prompt.examples.map((example, index) => (
                          <li key={index} className="flex items-start gap-1">
                            <CheckCircle className="h-3 w-3 text-green-500 mt-0.5 flex-shrink-0" />
                            {example}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Implementation Guidelines */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5" />
            Implementation Guidelines
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="font-medium mb-3 flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                Best Practices
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                  Start with high-ability behaviors to build momentum
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                  Use facilitators when motivation is high but ability is low
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                  Test different trigger timings for optimal effectiveness
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-green-500 rounded-full mt-2 flex-shrink-0" />
                  Personalize based on individual motivation profiles
                </li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-medium mb-3 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                Common Pitfalls
              </h3>
              <ul className="space-y-2 text-sm">
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                  Overwhelming users with too many triggers
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                  Using sparks when ability is already low
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                  Ignoring the importance of timing in triggers
                </li>
                <li className="flex items-start gap-2">
                  <div className="w-1.5 h-1.5 bg-orange-500 rounded-full mt-2 flex-shrink-0" />
                  Not measuring and iterating on effectiveness
                </li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default FoggModelOverview;
