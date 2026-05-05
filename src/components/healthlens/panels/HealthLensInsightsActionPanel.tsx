import { type HealthLensData } from '@/hooks/useHealthLensData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, Lightbulb, GitBranch, CheckCircle } from 'lucide-react';

interface Props {
  data: HealthLensData;
}

export function HealthLensInsightsActionPanel({ data }: Props) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-muted-foreground" />
            System Impact
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {data.systemImpacts.map((impact, i) => (
            <div key={i} className="flex items-start gap-2 py-1.5 min-h-[44px]">
              <div className="w-1.5 h-1.5 rounded-full bg-[hsl(var(--united-gold))] mt-2 shrink-0" />
              <span className="text-sm text-muted-foreground">{impact}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-muted-foreground" />
            Insights
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {data.insights.map((insight) => (
            <div key={insight.id} className="flex items-start gap-2 py-1.5 min-h-[44px]">
              <div className={`w-1.5 h-1.5 rounded-full mt-2 shrink-0 ${
                insight.severity === 'risk' ? 'bg-red-500' : insight.severity === 'watch' ? 'bg-yellow-500' : 'bg-green-500'
              }`} />
              <span className="text-sm">{insight.text}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Recommended Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {data.actions.map((action, i) => (
            <div key={i} className="flex items-center gap-2 py-1.5 min-h-[44px]">
              <CheckCircle className="h-4 w-4 text-green-500 shrink-0" />
              <span className="text-sm">{action}</span>
            </div>
          ))}
          <Button className="w-full mt-3 min-h-[44px] bg-[hsl(var(--united-navy))] hover:bg-[hsl(var(--united-navy))]/90 text-white">
            Follow Plan
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
            Consent & Governance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="flex items-center justify-between min-h-[44px]">
            <span className="text-sm">HealthLens Consent</span>
            <Badge variant="outline" className="text-green-600 border-green-500">Active</Badge>
          </div>
          <div className="flex items-center justify-between min-h-[44px]">
            <span className="text-sm">Research NOC</span>
            <Badge variant="outline">Optional</Badge>
          </div>
          <p className="text-[10px] text-muted-foreground pt-1">
            Auto-revokes on care team change. Manage in Settings → Consent.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
