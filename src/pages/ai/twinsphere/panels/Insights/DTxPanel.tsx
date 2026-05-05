import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pill, Calendar, CheckCircle2, Clock, AlertCircle } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

interface DTxPanelProps {
  patientId: string;
}

export function DTxPanel({ patientId }: DTxPanelProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-teal-500/10">
            <Pill className="h-4 w-4 text-teal-500" />
          </div>
          Digital Therapeutics Plan
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-muted/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">Weekly Progress</span>
              <span className="text-sm text-primary font-medium">68%</span>
            </div>
            <Progress value={68} className="h-2" />
          </div>
          
          <div className="space-y-2">
            <h4 className="text-sm font-medium flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Today's DTx Activities
            </h4>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between p-2 rounded-lg border">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <span className="text-sm">Morning BP logging</span>
                </div>
                <Badge variant="outline" className="bg-green-500/10 text-green-600">Done</Badge>
              </div>
              
              <div className="flex items-center justify-between p-2 rounded-lg border">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-yellow-600" />
                  <span className="text-sm">Stress reduction exercise</span>
                </div>
                <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600">2:00 PM</Badge>
              </div>
              
              <div className="flex items-center justify-between p-2 rounded-lg border">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm">Evening medication reminder</span>
                </div>
                <Badge variant="outline">8:00 PM</Badge>
              </div>
            </div>
          </div>
          
          <div className="text-xs text-muted-foreground text-center pt-2">
            Powered by Forecura DTx Engine
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
