import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface CohortDashboardProps {
  patientId: string;
}

export function CohortDashboard({ patientId }: CohortDashboardProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-blue-500/10">
            <Users className="h-4 w-4 text-blue-500" />
          </div>
          Population Health Dashboard
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-muted/50 text-center">
              <div className="text-2xl font-bold">1,247</div>
              <div className="text-xs text-muted-foreground">Active Patients</div>
            </div>
            <div className="p-3 rounded-lg bg-green-500/10 text-center">
              <div className="text-2xl font-bold text-green-600">892</div>
              <div className="text-xs text-muted-foreground">Stable</div>
            </div>
            <div className="p-3 rounded-lg bg-yellow-500/10 text-center">
              <div className="text-2xl font-bold text-yellow-600">298</div>
              <div className="text-xs text-muted-foreground">At Risk</div>
            </div>
            <div className="p-3 rounded-lg bg-red-500/10 text-center">
              <div className="text-2xl font-bold text-red-600">57</div>
              <div className="text-xs text-muted-foreground">Critical</div>
            </div>
          </div>
          
          <div className="space-y-3">
            <h4 className="text-sm font-medium">Risk Distribution by Condition</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <span className="text-xs w-24">Hypertension</span>
                <Progress value={65} className="flex-1 h-2" />
                <span className="text-xs w-10 text-right">65%</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs w-24">Diabetes T2</span>
                <Progress value={42} className="flex-1 h-2" />
                <span className="text-xs w-10 text-right">42%</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs w-24">Cardiac</span>
                <Progress value={28} className="flex-1 h-2" />
                <span className="text-xs w-10 text-right">28%</span>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
            <div className="flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-green-600" />
              12% improvement this month
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
