import { Workflow } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export function PipelinePanel() {
  return (
    <div className="space-y-6">
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <Workflow className="h-6 w-6 text-primary" />
            <div>
              <CardTitle className="text-lg">AcuVital One Pipeline</CardTitle>
              <CardDescription>
                AcuVital One processing pipeline is now integrated directly into the scan interface.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <Badge variant="outline">Pipeline runs automatically during scans</Badge>
        </CardContent>
      </Card>
    </div>
  );
}
