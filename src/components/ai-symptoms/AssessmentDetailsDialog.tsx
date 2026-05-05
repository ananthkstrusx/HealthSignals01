
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Brain, Stethoscope } from "lucide-react";
import SymptomResults from "./SymptomResults";
import { formatForResults } from "./symptomHistoryUtils";

function getAIModelBadge(aiModel: string, enhanced: boolean) {
  if (enhanced || aiModel === 'medalpaca-enhanced') {
    return (
      <Badge variant="secondary" className="bg-blue-100 text-blue-700 flex items-center gap-1">
        <Stethoscope className="h-3 w-3" />
        Medalpaca
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="flex items-center gap-1">
      <Brain className="h-3 w-3" />
      Standard AI
    </Badge>
  );
}

interface AssessmentDetailsDialogProps {
  assessment: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AssessmentDetailsDialog: React.FC<AssessmentDetailsDialogProps> = ({
  assessment,
  open,
  onOpenChange,
}) => {
  const handleReset = () => {
    onOpenChange(false);
  };

  if (!assessment) return null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Symptom Assessment Details
            {getAIModelBadge(
              assessment.ai_model || "standard_ai",
              assessment.enhanced_analysis || false
            )}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="text-sm text-muted-foreground">
            <p>
              Date:{" "}
              {assessment.assessment_date
                ? format(new Date(assessment.assessment_date), "PPpp")
                : "N/A"}
            </p>
            <p>
              Symptoms: {assessment.symptoms.list?.join(", ") || "Not available"}
            </p>
            {assessment.symptoms.additionalNotes && (
              <p>Additional notes: {assessment.symptoms.additionalNotes}</p>
            )}
            {assessment.confidence_score && (
              <p>Confidence: {assessment.confidence_score}%</p>
            )}
          </div>
          <SymptomResults results={formatForResults(assessment)} onReset={handleReset} />
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AssessmentDetailsDialog;
