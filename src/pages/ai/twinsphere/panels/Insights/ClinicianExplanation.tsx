import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stethoscope, FileText, ExternalLink } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface ClinicianExplanationProps {
  patientId: string;
}

export function ClinicianExplanation({ patientId }: ClinicianExplanationProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-blue-500/10">
            <Stethoscope className="h-4 w-4 text-blue-500" />
          </div>
          Clinical Interpretation
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-muted/50">
            <h4 className="font-medium mb-2">Key Clinical Findings</h4>
            <ul className="text-sm space-y-2 text-muted-foreground">
              <li>• Elevated systolic BP (142 mmHg) with suboptimal nocturnal dipping pattern</li>
              <li>• HbA1c trending upward (7.2% → 7.4%) over 3-month period</li>
              <li>• HRV indices suggest sympathetic predominance during daytime</li>
              <li>• SpO2 stable at 96-98% with no desaturation events</li>
            </ul>
          </div>
          
          <div className="p-4 rounded-lg border">
            <h4 className="font-medium mb-2 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Evidence-Based Recommendations
            </h4>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="bg-primary/10">1</Badge>
                <div className="text-sm">
                  <p>Consider uptitrating antihypertensive therapy</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Reference: JNC-8 Guidelines, 2023 AHA/ACC Update
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Badge variant="outline" className="bg-primary/10">2</Badge>
                <div className="text-sm">
                  <p>Review diabetes management plan with endocrinology</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Reference: ADA Standards of Care 2024
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          <Button variant="outline" size="sm" className="w-full">
            <ExternalLink className="h-4 w-4 mr-2" />
            View Full Clinical Report
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
