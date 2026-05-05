import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart3, TrendingUp, AlertCircle, Download, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const AnalyticsReports: React.FC = () => {
  const weeklyTrends = [
    { metric: 'Vitals Stability', current: 95, previous: 92, trend: 'up' },
    { metric: 'Activity Level', current: 87, previous: 85, trend: 'up' },
    { metric: 'Cognitive Score', current: 83, previous: 80, trend: 'up' },
    { metric: 'Medication Adherence', current: 98, previous: 95, trend: 'up' },
    { metric: 'Social Engagement', current: 92, previous: 88, trend: 'up' },
  ];

  const aiAlerts = [
    {
      type: 'info',
      title: 'Positive Health Trend',
      message: 'Overall health metrics showing 5% improvement this week',
      priority: 'low',
    },
    {
      type: 'warning',
      title: 'Activity Pattern Change',
      message: 'Slight decrease in morning activity. Consider scheduling earlier exercises.',
      priority: 'medium',
    },
  ];

  const summaryData = {
    weeklyHighlights: [
      'Completed all scheduled activities',
      'Maintained 98% medication adherence',
      'Improved cognitive scores by 3 points',
      'Participated in 5 social activities',
    ],
    areasToWatch: [
      'Monitor blood pressure readings',
      'Encourage more afternoon activities',
    ],
  };

  return (
    <Card>
      <CardHeader className="pb-3 md:pb-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <CardTitle className="text-base md:text-lg flex items-center gap-2">
              <BarChart3 className="h-4 w-4 md:h-5 md:w-5" />
              Health Analytics & Reports
            </CardTitle>
            <CardDescription className="text-xs md:text-sm">
              AI-powered insights and trend analysis
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" className="flex-shrink-0">
            <Download className="h-3 w-3 md:h-4 md:w-4 mr-2" />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <Tabs defaultValue="weekly" className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-auto p-1">
            <TabsTrigger value="weekly" className="text-xs md:text-sm py-2">
              <Calendar className="h-3 w-3 md:h-4 md:w-4 mr-2" />
              Weekly
            </TabsTrigger>
            <TabsTrigger value="monthly" className="text-xs md:text-sm py-2">
              <Calendar className="h-3 w-3 md:h-4 md:w-4 mr-2" />
              Monthly
            </TabsTrigger>
          </TabsList>

          <TabsContent value="weekly" className="space-y-4 mt-4">
            {/* Weekly Trends */}
            <div className="space-y-3">
              <h4 className="text-sm md:text-base font-semibold">Weekly Trends</h4>
              {weeklyTrends.map((trend) => (
                <div
                  key={trend.metric}
                  className="p-3 md:p-4 rounded-lg border bg-card"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm md:text-base font-medium">{trend.metric}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-xs md:text-sm text-muted-foreground">
                        {trend.previous}% → {trend.current}%
                      </span>
                      <TrendingUp className="h-3 w-3 md:h-4 md:w-4 text-green-600" />
                    </div>
                  </div>
                  <div className="flex gap-2 items-center">
                    <div className="flex-1 bg-secondary rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{ width: `${trend.current}%` }}
                      />
                    </div>
                    <span className="text-xs md:text-sm font-bold text-primary flex-shrink-0">
                      {trend.current}%
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* AI Risk Alerts */}
            <div className="space-y-3">
              <h4 className="text-sm md:text-base font-semibold flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                AI Health Insights
              </h4>
              {aiAlerts.map((alert, idx) => (
                <div
                  key={idx}
                  className={`p-3 md:p-4 rounded-lg border ${
                    alert.priority === 'medium'
                      ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'
                      : 'bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h5 className="text-sm md:text-base font-medium">{alert.title}</h5>
                    <Badge
                      variant={alert.priority === 'medium' ? 'default' : 'secondary'}
                      className="text-xs flex-shrink-0"
                    >
                      {alert.priority}
                    </Badge>
                  </div>
                  <p className="text-xs md:text-sm text-muted-foreground">{alert.message}</p>
                </div>
              ))}
            </div>

            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-3 md:p-4 rounded-lg border bg-green-50 dark:bg-green-950/20">
                <h5 className="text-sm md:text-base font-semibold mb-3 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4" />
                  Weekly Highlights
                </h5>
                <ul className="space-y-2">
                  {summaryData.weeklyHighlights.map((highlight, idx) => (
                    <li key={idx} className="text-xs md:text-sm flex items-start gap-2">
                      <span className="text-green-600 flex-shrink-0">✓</span>
                      <span>{highlight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-3 md:p-4 rounded-lg border bg-amber-50 dark:bg-amber-950/20">
                <h5 className="text-sm md:text-base font-semibold mb-3 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  Areas to Watch
                </h5>
                <ul className="space-y-2">
                  {summaryData.areasToWatch.map((area, idx) => (
                    <li key={idx} className="text-xs md:text-sm flex items-start gap-2">
                      <span className="text-amber-600 flex-shrink-0">•</span>
                      <span>{area}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="monthly" className="space-y-4 mt-4">
            <div className="p-8 md:p-12 text-center border rounded-lg bg-muted/50">
              <BarChart3 className="h-12 w-12 md:h-16 md:w-16 mx-auto mb-4 text-muted-foreground" />
              <p className="text-sm md:text-base text-muted-foreground">
                Monthly analytics available with premium subscription
              </p>
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
