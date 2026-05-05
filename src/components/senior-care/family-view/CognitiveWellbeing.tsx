import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, Smile, TrendingUp, Award } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

export const CognitiveWellbeing: React.FC = () => {
  const cognitiveMetrics = [
    { label: 'Memory Score', value: 85, trend: 'up', change: '+3%' },
    { label: 'Attention', value: 78, trend: 'stable', change: '0%' },
    { label: 'Executive Function', value: 82, trend: 'up', change: '+5%' },
  ];

  const moodData = {
    overall: 'Positive',
    recentEmotions: ['Happy', 'Engaged', 'Calm'],
    socialEngagement: 92,
  };

  const activities = [
    { name: 'Memory Games', completed: 12, total: 15, progress: 80 },
    { name: 'Word Puzzles', completed: 8, total: 10, progress: 80 },
    { name: 'Social Activities', completed: 5, total: 7, progress: 71 },
  ];

  const achievements = [
    { title: 'Memory Master', description: 'Completed 10 memory exercises', icon: Award },
    { title: 'Social Butterfly', description: '5 social activities this week', icon: Smile },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
      {/* Cognitive Metrics */}
      <Card>
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <Brain className="h-4 w-4 md:h-5 md:w-5" />
            Cognitive Health
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            AI-powered cognitive monitoring
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {cognitiveMetrics.map((metric) => (
            <div key={metric.label} className="p-3 md:p-4 rounded-lg border bg-card">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm md:text-base font-medium">{metric.label}</span>
                <div className="flex items-center gap-2">
                  <span className="text-lg md:text-xl font-bold">{metric.value}</span>
                  <Badge
                    variant={metric.trend === 'up' ? 'default' : 'secondary'}
                    className="text-xs"
                  >
                    {metric.change}
                  </Badge>
                </div>
              </div>
              <div className="w-full bg-secondary rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all"
                  style={{ width: `${metric.value}%` }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Mood & Engagement */}
      <Card>
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <Smile className="h-4 w-4 md:h-5 md:w-5" />
            Mood & Engagement
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            Emotional wellbeing insights
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3 md:p-4 rounded-lg border bg-card">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm md:text-base font-medium">Overall Mood</span>
              <Badge className="text-xs">{moodData.overall}</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {moodData.recentEmotions.map((emotion) => (
                <span
                  key={emotion}
                  className="px-2 py-1 rounded-full bg-primary/10 text-xs md:text-sm"
                >
                  {emotion}
                </span>
              ))}
            </div>
          </div>

          <div className="p-3 md:p-4 rounded-lg border bg-card">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm md:text-base font-medium">Social Engagement</span>
              <span className="text-lg md:text-xl font-bold text-primary">
                {moodData.socialEngagement}%
              </span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${moodData.socialEngagement}%` }}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Activity Progress */}
      <Card>
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <TrendingUp className="h-4 w-4 md:h-5 md:w-5" />
            Activity Progress
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            Cognitive exercises completed
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {activities.map((activity) => (
            <div key={activity.name} className="p-3 md:p-4 rounded-lg border bg-card">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm md:text-base font-medium">{activity.name}</span>
                <span className="text-xs md:text-sm text-muted-foreground">
                  {activity.completed}/{activity.total}
                </span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all"
                  style={{ width: `${activity.progress}%` }}
                />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Achievements */}
      <Card>
        <CardHeader className="pb-3 md:pb-4">
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <Award className="h-4 w-4 md:h-5 md:w-5" />
            Recent Achievements
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            Celebrate milestones together
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {achievements.map((achievement, idx) => {
            const Icon = achievement.icon;
            return (
              <div
                key={idx}
                className="p-3 md:p-4 rounded-lg border bg-gradient-to-r from-primary/10 to-primary/5"
              >
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-lg bg-primary/20">
                    <Icon className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm md:text-base font-medium mb-1">
                      {achievement.title}
                    </h4>
                    <p className="text-xs md:text-sm text-muted-foreground">
                      {achievement.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
};
