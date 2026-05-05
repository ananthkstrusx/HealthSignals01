import { type HealthLensData } from '@/hooks/useHealthLensData';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle } from 'lucide-react';

interface Props {
  data: HealthLensData;
}

export function HealthLensActionsPanel({ data }: Props) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <CheckCircle className="h-4 w-4 text-[hsl(var(--united-gold))]" />
          Recommended Actions
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {data.actions.map((action, idx) => (
          <div key={idx} className="flex items-start gap-3 py-2 border-b border-border last:border-0 min-h-[44px]">
            <span className="text-green-500 mt-0.5">✓</span>
            <span className="text-sm">{action}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
