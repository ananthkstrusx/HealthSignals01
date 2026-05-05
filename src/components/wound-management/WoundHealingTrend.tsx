import React from 'react';
import { TrendingUp, TrendingDown, Calendar } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface WoundHealingTrendProps {
  patientName: string;
  woundLocation: string;
}

export const WoundHealingTrend: React.FC<WoundHealingTrendProps> = ({
  patientName,
  woundLocation,
}) => {
  // Mock data - replace with actual Supabase query
  const areaData = [
    { date: '11/20', area: 5.2, push: 14 },
    { date: '11/22', area: 4.8, push: 13 },
    { date: '11/24', area: 4.5, push: 12 },
    { date: '11/26', area: 4.1, push: 11 },
    { date: '11/27', area: 3.8, push: 10 },
  ];

  const tissueData = [
    { date: '11/20', epithelial: 15, granulation: 45, slough: 30, necrotic: 10 },
    { date: '11/22', epithelial: 20, granulation: 50, slough: 25, necrotic: 5 },
    { date: '11/24', epithelial: 25, granulation: 55, slough: 18, necrotic: 2 },
    { date: '11/26', epithelial: 30, granulation: 58, slough: 12, necrotic: 0 },
    { date: '11/27', epithelial: 35, granulation: 60, slough: 5, necrotic: 0 },
  ];

  const infectionData = [
    { date: '11/20', risk: 0.75 },
    { date: '11/22', risk: 0.68 },
    { date: '11/24', risk: 0.55 },
    { date: '11/26', risk: 0.42 },
    { date: '11/27', risk: 0.35 },
  ];

  const healingVelocity = ((areaData[0].area - areaData[areaData.length - 1].area) / 7 * 7).toFixed(2);
  const isImproving = Number(healingVelocity) > 0;

  return (
    <div className="space-y-4">
      {/* Header Info */}
      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-lg">{patientName}</CardTitle>
              <CardDescription>{woundLocation}</CardDescription>
            </div>
            <Badge variant={isImproving ? 'default' : 'destructive'} className="gap-1">
              {isImproving ? (
                <TrendingDown className="h-3 w-3" />
              ) : (
                <TrendingUp className="h-3 w-3" />
              )}
              {Math.abs(Number(healingVelocity))} cm²/week
            </Badge>
          </div>
        </CardHeader>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Current Area</p>
            <p className="text-2xl font-bold">{areaData[areaData.length - 1].area}</p>
            <p className="text-xs text-muted-foreground">cm²</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Area Reduction</p>
            <p className="text-2xl font-bold text-success">
              {((1 - areaData[areaData.length - 1].area / areaData[0].area) * 100).toFixed(0)}%
            </p>
            <p className="text-xs text-muted-foreground">vs baseline</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Current PUSH</p>
            <p className="text-2xl font-bold">{areaData[areaData.length - 1].push}</p>
            <p className="text-xs text-muted-foreground">/17</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">Infection Risk</p>
            <p className="text-2xl font-bold text-success">Low</p>
            <p className="text-xs text-muted-foreground">trending down</p>
          </CardContent>
        </Card>
      </div>

      {/* Wound Area Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Wound Area Over Time</CardTitle>
          <CardDescription>Area (cm²) and PUSH Score progression</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={areaData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis yAxisId="left" />
              <YAxis yAxisId="right" orientation="right" />
              <Tooltip />
              <Legend />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="area"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                name="Area (cm²)"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="push"
                stroke="hsl(var(--destructive))"
                strokeWidth={2}
                name="PUSH Score"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tissue Composition History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tissue Composition History</CardTitle>
          <CardDescription>Percentage distribution of tissue types</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={tissueData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="epithelial" stackId="a" fill="hsl(var(--success))" name="Epithelial" />
              <Bar dataKey="granulation" stackId="a" fill="hsl(var(--primary))" name="Granulation" />
              <Bar dataKey="slough" stackId="a" fill="hsl(var(--warning))" name="Slough" />
              <Bar dataKey="necrotic" stackId="a" fill="hsl(var(--destructive))" name="Necrotic" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Infection Risk Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Infection Risk Trend</CardTitle>
          <CardDescription>Risk score progression over time</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={infectionData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis domain={[0, 1]} />
              <Tooltip formatter={(value: number) => [(value * 100).toFixed(0) + '%', 'Risk Score']} />
              <Line
                type="monotone"
                dataKey="risk"
                stroke="hsl(var(--destructive))"
                strokeWidth={2}
                name="Infection Risk"
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Clinical Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="h-4 w-4" />
            Recent Sessions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex gap-3 pb-3 border-b">
              <div className="flex-shrink-0 w-16 text-sm text-muted-foreground">11/27</div>
              <div className="flex-1">
                <p className="text-sm font-medium">Good progress observed</p>
                <p className="text-xs text-muted-foreground">
                  Wound showing healthy granulation tissue. No signs of infection.
                </p>
              </div>
            </div>
            <div className="flex gap-3 pb-3 border-b">
              <div className="flex-shrink-0 w-16 text-sm text-muted-foreground">11/24</div>
              <div className="flex-1">
                <p className="text-sm font-medium">Slough reduction noted</p>
                <p className="text-xs text-muted-foreground">
                  Debridement performed. Increased epithelialization at edges.
                </p>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-16 text-sm text-muted-foreground">11/20</div>
              <div className="flex-1">
                <p className="text-sm font-medium">Initial assessment</p>
                <p className="text-xs text-muted-foreground">
                  Baseline measurements established. Treatment plan initiated.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
