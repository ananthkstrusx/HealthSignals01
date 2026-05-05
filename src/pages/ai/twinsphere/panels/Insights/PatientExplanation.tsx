import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { User, ThumbsUp, AlertCircle, Target } from "lucide-react";

interface PatientExplanationProps {
  patientId: string;
}

export function PatientExplanation({ patientId }: PatientExplanationProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-green-500/10">
            <User className="h-4 w-4 text-green-500" />
          </div>
          Your Health Summary
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-green-500/10 border border-green-200">
            <div className="flex items-start gap-3">
              <ThumbsUp className="h-5 w-5 text-green-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-green-700">What's Going Well</h4>
                <ul className="text-sm text-green-600 mt-2 space-y-1">
                  <li>• Your heart rhythm is regular and healthy</li>
                  <li>• Your oxygen levels are excellent</li>
                  <li>• You've been more active this week</li>
                </ul>
              </div>
            </div>
          </div>
          
          <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-200">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-yellow-700">Areas to Watch</h4>
                <ul className="text-sm text-yellow-600 mt-2 space-y-1">
                  <li>• Your blood pressure has been a bit high this week</li>
                  <li>• Your blood sugar is slightly elevated</li>
                </ul>
              </div>
            </div>
          </div>
          
          <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
            <div className="flex items-start gap-3">
              <Target className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <h4 className="font-medium">Simple Steps You Can Take</h4>
                <ul className="text-sm text-muted-foreground mt-2 space-y-1">
                  <li>1. Try to reduce salt in your meals</li>
                  <li>2. Take a 15-minute walk after dinner</li>
                  <li>3. Drink more water throughout the day</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
