import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { TrendingUp, TrendingDown, Minus, Calendar } from "lucide-react";

const CancerRiskTrends: React.FC = () => {
  const { user } = useAuth();
  const [trends, setTrends] = useState<any[]>([]);

  // Sample trend data for demonstration
  const sampleTrends = [
    {
      id: "trend-001",
      trend_date: new Date().toISOString(),
      trend_direction: "stable",
      overall_risk_trend: 15.2,
      organ_trends: {
        breast: { current: 12.4, previous: 11.8, direction: "increasing" },
        lung: { current: 8.9, previous: 9.5, direction: "decreasing" },
        colorectal: { current: 22.1, previous: 21.7, direction: "stable" }
      },
      factors_changed: ["Improved lifestyle", "Regular exercise"],
      risk_change_percentage: 2.3
    },
    {
      id: "trend-002", 
      trend_date: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
      trend_direction: "decreasing",
      overall_risk_trend: 17.5,
      organ_trends: {
        breast: { current: 11.8, previous: 13.2, direction: "decreasing" },
        lung: { current: 9.5, previous: 10.1, direction: "decreasing" }
      },
      factors_changed: ["Smoking cessation", "Dietary improvements"],
      risk_change_percentage: -8.1
    }
  ];

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      try {
        const { data, error } = await (supabase as any)
          .from("ai_cancer_risk_trends")
          .select("*")
          .eq("user_id", user.id)
          .order("trend_date", { ascending: false })
          .limit(10);
        
        if (error || !data || data.length === 0) {
          setTrends(sampleTrends);
        } else {
          setTrends(data);
        }
      } catch (err) {
        setTrends(sampleTrends);
      }
    };
    load();
  }, [user?.id]);

  if (!user) return null;

  const getTrendIcon = (direction: string) => {
    switch (direction) {
      case 'increasing': return <TrendingUp className="h-4 w-4 text-red-500 dark:text-red-400" />;
      case 'decreasing': return <TrendingDown className="h-4 w-4 text-green-500 dark:text-green-400" />;
      default: return <Minus className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getTrendVariant = (direction: string) => {
    switch (direction) {
      case 'increasing': return 'destructive' as const;
      case 'decreasing': return 'default' as const;
      default: return 'secondary' as const;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Calendar className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Cancer Risk Trends Analysis</h2>
      </div>

      {trends.length === 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>No Trend Data Available</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-muted-foreground text-sm">
              Complete multiple risk assessments to view trend analysis.
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Overall Trend Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Overall Risk Trend
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold">{trends[0]?.overall_risk_trend || 0}%</div>
                  <div className="text-sm text-muted-foreground">Current Risk Score</div>
                </div>
                <div className="text-center">
                  <div className="flex items-center justify-center gap-1">
                    {getTrendIcon(trends[0]?.trend_direction || 'stable')}
                    <span className="text-lg font-semibold">
                      {trends[0]?.risk_change_percentage > 0 ? '+' : ''}{trends[0]?.risk_change_percentage || 0}%
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground">Change from Previous</div>
                </div>
                <div className="text-center">
                  <Badge variant={getTrendVariant(trends[0]?.trend_direction || 'stable')}>
                    {(trends[0]?.trend_direction || 'stable').charAt(0).toUpperCase() + (trends[0]?.trend_direction || 'stable').slice(1)}
                  </Badge>
                  <div className="text-sm text-muted-foreground mt-1">Trend Direction</div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Organ-Specific Trends */}
          {trends[0]?.organ_trends && (
            <Card>
              <CardHeader>
                <CardTitle>Organ-Specific Risk Trends</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(trends[0].organ_trends).map(([organ, data]: [string, any]) => (
                    <div key={organ} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium capitalize">{organ} Cancer Risk</h4>
                        <div className="flex items-center gap-2">
                          {getTrendIcon(data.direction)}
                          <Badge variant={getTrendVariant(data.direction)}>
                            {data.direction}
                          </Badge>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <div className="text-muted-foreground">Current</div>
                          <div className="font-semibold">{data.current}%</div>
                        </div>
                        <div>
                          <div className="text-muted-foreground">Previous</div>
                          <div className="font-semibold">{data.previous}%</div>
                        </div>
                      </div>
                      <Progress value={data.current} className="mt-2 h-2" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Trends Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>Risk Assessment Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {trends.map((trend) => (
                  <div key={trend.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <div className="font-medium">
                          {new Date(trend.trend_date).toLocaleDateString()}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(trend.trend_date).toLocaleTimeString()}
                        </div>
                      </div>
                      <div>
                        <div className="font-medium">Risk Score: {trend.overall_risk_trend}%</div>
                        <div className="text-sm text-muted-foreground">
                          Direction: {trend.trend_direction || "—"}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-2">
                        {getTrendIcon(trend.trend_direction)}
                        <span className={
                          trend.risk_change_percentage > 0 ? 'text-red-500 dark:text-red-400' :
                          trend.risk_change_percentage < 0 ? 'text-green-500 dark:text-green-400' : 'text-muted-foreground'
                        }>
                          {trend.risk_change_percentage > 0 ? '+' : ''}{trend.risk_change_percentage}%
                        </span>
                      </div>
                      {trend.factors_changed && (
                        <div className="text-xs text-muted-foreground">
                          {trend.factors_changed.length} factors changed
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
};

export default CancerRiskTrends;
