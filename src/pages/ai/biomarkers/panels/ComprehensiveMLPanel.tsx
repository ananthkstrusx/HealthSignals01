import { Network, Cpu, Database, GitBranch } from 'lucide-react';
import { InfoBanner } from '../components/InfoBanner';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import ComprehensiveMLOrchestrationPanel from '@/components/biomarkers/ComprehensiveMLOrchestrationPanel';

export function ComprehensiveMLPanel() {
  return (
    <div className="space-y-6">
      <InfoBanner
        title="Comprehensive ML Orchestration"
        subtitle="End-to-end machine learning pipeline management with model training, validation, deployment, and monitoring capabilities."
        icon={Network}
        gradient="cyan"
      />

      <div className="flex flex-wrap gap-2 mb-4">
        <Badge variant="outline" className="gap-1">
          <Cpu className="h-3 w-3" />
          PyTorch Backend
        </Badge>
        <Badge variant="outline" className="gap-1">
          <Database className="h-3 w-3" />
          Real Data Training
        </Badge>
        <Badge variant="outline" className="gap-1">
          <GitBranch className="h-3 w-3" />
          Version Control
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-cyan-100 dark:bg-cyan-900/30">
                <Cpu className="h-5 w-5 text-cyan-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Active Models</p>
                <p className="font-semibold">12</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                <Database className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Training Samples</p>
                <p className="font-semibold">45.2K</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/30">
                <GitBranch className="h-5 w-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Model Versions</p>
                <p className="font-semibold">v2.4.1</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <ComprehensiveMLOrchestrationPanel />
    </div>
  );
}
