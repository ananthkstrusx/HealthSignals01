import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  ShieldCheck, 
  ChevronDown, 
  ChevronUp, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle,
  Lightbulb,
  Loader2 
} from "lucide-react";
import { useValidateForecast, ValidationStatus } from "@/hooks/useForecastValidation";
import { MultiHorizonForecastData } from "@/hooks/useMultiHorizonForecast";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

interface PhysicianValidationPanelProps {
  patientId: string;
  forecast: MultiHorizonForecastData;
  isOpen: boolean;
  onToggle: () => void;
}

export function PhysicianValidationPanel({ 
  patientId, 
  forecast, 
  isOpen, 
  onToggle 
}: PhysicianValidationPanelProps) {
  const validateMutation = useValidateForecast();
  const [validationNotes, setValidationNotes] = useState('');
  const [selectedAction, setSelectedAction] = useState<ValidationStatus | null>(null);

  const handleValidate = async (status: ValidationStatus) => {
    setSelectedAction(status);
    
    try {
      // Validate all horizons at once
      for (const horizon of forecast.horizons) {
        await validateMutation.mutateAsync({
          patient_id: patientId,
          forecast_generated_at: forecast.generatedAt,
          horizon_hours: horizon.hours,
          watch_points: forecast.watchPoints,
          key_drivers: forecast.keyDrivers,
          prediction_text: horizon.prediction,
          risk_level: horizon.riskLevel,
          confidence: horizon.confidence,
          validation_status: status,
          validation_notes: validationNotes || undefined,
        });
      }

      toast.success(
        status === 'approved' 
          ? 'Forecast insights approved and visible to patient' 
          : 'Forecast insights rejected'
      );
      
      setValidationNotes('');
      setSelectedAction(null);
    } catch (error) {
      console.error('Validation error:', error);
      toast.error('Failed to submit validation');
      setSelectedAction(null);
    }
  };

  return (
    <div className="mt-4 border-2 border-blue-200 rounded-xl overflow-hidden">
      {/* Header Toggle */}
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between p-3 bg-blue-50 hover:bg-blue-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-blue-600" />
          <span className="font-medium text-sm text-blue-700">Physician Validation Required</span>
        </div>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-blue-600" />
        ) : (
          <ChevronDown className="h-4 w-4 text-blue-600" />
        )}
      </button>

      {/* Validation Content */}
      {isOpen && (
        <div className="p-4 space-y-4 bg-white">
          {/* AI-Generated Content Preview */}
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Review the AI-generated insights before releasing to patient:
            </p>

            {/* Watch Points Preview */}
            {forecast.watchPoints && forecast.watchPoints.length > 0 && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                <div className="flex items-center gap-1.5 text-xs font-medium text-amber-700 mb-2">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Watch Points (AI-Generated)
                </div>
                <ul className="text-xs text-amber-800 space-y-1">
                  {forecast.watchPoints.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-amber-500 mt-0.5">•</span>
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Key Drivers Preview */}
            {forecast.keyDrivers && forecast.keyDrivers.length > 0 && (
              <div className="p-3 rounded-lg bg-blue-50 border border-blue-200">
                <div className="flex items-center gap-1.5 text-xs font-medium text-blue-700 mb-2">
                  <Lightbulb className="h-3.5 w-3.5" />
                  Key Drivers (AI-Generated)
                </div>
                <ul className="text-xs text-blue-800 space-y-1">
                  {forecast.keyDrivers.map((driver, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-blue-500 mt-0.5">•</span>
                      {driver}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Validation Notes */}
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">
              Validation Notes (Optional)
            </label>
            <Textarea
              value={validationNotes}
              onChange={(e) => setValidationNotes(e.target.value)}
              placeholder="Add clinical notes or reasons for approval/rejection..."
              className="text-sm resize-none"
              rows={2}
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1 border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
              onClick={() => handleValidate('rejected')}
              disabled={validateMutation.isPending}
            >
              {selectedAction === 'rejected' && validateMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4 mr-1" />
              )}
              Reject Insights
            </Button>
            <Button
              size="sm"
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={() => handleValidate('approved')}
              disabled={validateMutation.isPending}
            >
              {selectedAction === 'approved' && validateMutation.isPending ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4 mr-1" />
              )}
              Approve & Release
            </Button>
          </div>

          {/* Compliance Note */}
          <p className="text-[10px] text-muted-foreground text-center">
            By approving, you confirm these AI-generated insights are clinically appropriate 
            for this patient. This action is logged for regulatory compliance.
          </p>
        </div>
      )}
    </div>
  );
}
