import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Check, Edit, AlertTriangle, X } from "lucide-react";
import { type ValidationRecord } from "@/services/monitoringService";

interface ClinicianConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  validation: ValidationRecord | null;
  onConfirm: (eventType: 'confirm' | 'override' | 'flag' | 'reject', data: any) => void;
}

const QUALITY_ISSUES = [
  { value: 'motion_artifact', label: 'Motion Artifact' },
  { value: 'poor_perfusion', label: 'Poor Perfusion' },
  { value: 'ambient_light', label: 'Ambient Light Interference' },
  { value: 'device_malfunction', label: 'Device Malfunction' },
  { value: 'patient_condition', label: 'Patient Condition Change' },
  { value: 'other', label: 'Other' },
];

const ClinicianConfirmDialog = ({ open, onOpenChange, validation, onConfirm }: ClinicianConfirmDialogProps) => {
  const [action, setAction] = useState<'confirm' | 'override' | 'flag' | 'reject'>('confirm');
  const [overrideValue, setOverrideValue] = useState<string>('');
  const [qualityIssue, setQualityIssue] = useState<string>('');
  const [notes, setNotes] = useState<string>('');

  if (!validation) return null;

  const handleSubmit = () => {
    const data: any = { notes };
    
    if (action === 'override') {
      data.override_value = parseFloat(overrideValue);
    }
    if (action === 'flag') {
      data.quality_issue_type = qualityIssue;
    }

    onConfirm(action, data);
    resetForm();
  };

  const resetForm = () => {
    setAction('confirm');
    setOverrideValue('');
    setQualityIssue('');
    setNotes('');
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Clinician Validation Review</DialogTitle>
          <DialogDescription>
            Review and confirm the AI prediction against the clinical device reading
          </DialogDescription>
        </DialogHeader>

        {/* Validation Summary */}
        <div className="p-4 rounded-lg bg-muted/50 space-y-3">
          <div className="flex items-center justify-between">
            <Badge variant="outline">{validation.biomarker_name}</Badge>
            <Badge variant={validation.within_threshold ? "default" : "destructive"}>
              {validation.within_threshold ? "Within threshold" : "Outside threshold"}
            </Badge>
          </div>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-sm text-muted-foreground">AI Prediction</p>
              <p className="text-xl font-bold">{validation.screening_value.toFixed(2)}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Difference</p>
              <p className={`text-xl font-bold ${Math.abs(validation.difference) > (validation.threshold_value || 5) ? 'text-destructive' : 'text-green-600'}`}>
                {validation.difference > 0 ? '+' : ''}{validation.difference.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Device Reading</p>
              <p className="text-xl font-bold">{validation.device_value.toFixed(2)}</p>
            </div>
          </div>
        </div>

        {/* Action Selection */}
        <div className="space-y-4">
          <Label>Select Action</Label>
          <RadioGroup value={action} onValueChange={(v) => setAction(v as any)} className="grid grid-cols-2 gap-2">
            <div className={`flex items-center space-x-2 p-3 rounded-lg border cursor-pointer ${action === 'confirm' ? 'border-green-500 bg-green-50 dark:bg-green-950/20' : ''}`}>
              <RadioGroupItem value="confirm" id="confirm" />
              <Label htmlFor="confirm" className="flex items-center gap-2 cursor-pointer">
                <Check className="h-4 w-4 text-green-600" />
                Confirm
              </Label>
            </div>
            <div className={`flex items-center space-x-2 p-3 rounded-lg border cursor-pointer ${action === 'override' ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/20' : ''}`}>
              <RadioGroupItem value="override" id="override" />
              <Label htmlFor="override" className="flex items-center gap-2 cursor-pointer">
                <Edit className="h-4 w-4 text-blue-600" />
                Override
              </Label>
            </div>
            <div className={`flex items-center space-x-2 p-3 rounded-lg border cursor-pointer ${action === 'flag' ? 'border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20' : ''}`}>
              <RadioGroupItem value="flag" id="flag" />
              <Label htmlFor="flag" className="flex items-center gap-2 cursor-pointer">
                <AlertTriangle className="h-4 w-4 text-yellow-600" />
                Flag Issue
              </Label>
            </div>
            <div className={`flex items-center space-x-2 p-3 rounded-lg border cursor-pointer ${action === 'reject' ? 'border-red-500 bg-red-50 dark:bg-red-950/20' : ''}`}>
              <RadioGroupItem value="reject" id="reject" />
              <Label htmlFor="reject" className="flex items-center gap-2 cursor-pointer">
                <X className="h-4 w-4 text-red-600" />
                Reject
              </Label>
            </div>
          </RadioGroup>

          {/* Override Value Input */}
          {action === 'override' && (
            <div className="space-y-2">
              <Label htmlFor="override-value">Corrected Value</Label>
              <Input
                id="override-value"
                type="number"
                step="0.01"
                value={overrideValue}
                onChange={(e) => setOverrideValue(e.target.value)}
                placeholder="Enter the correct clinical value"
              />
            </div>
          )}

          {/* Quality Issue Selection */}
          {action === 'flag' && (
            <div className="space-y-2">
              <Label>Quality Issue Type</Label>
              <RadioGroup value={qualityIssue} onValueChange={setQualityIssue} className="grid grid-cols-2 gap-2">
                {QUALITY_ISSUES.map((issue) => (
                  <div key={issue.value} className={`flex items-center space-x-2 p-2 rounded border cursor-pointer ${qualityIssue === issue.value ? 'border-primary bg-primary/5' : ''}`}>
                    <RadioGroupItem value={issue.value} id={issue.value} />
                    <Label htmlFor={issue.value} className="cursor-pointer text-sm">{issue.label}</Label>
                  </div>
                ))}
              </RadioGroup>
            </div>
          )}

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add any additional observations or comments..."
              rows={3}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button 
            onClick={handleSubmit}
            disabled={action === 'override' && !overrideValue}
          >
            Submit {action.charAt(0).toUpperCase() + action.slice(1)}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default ClinicianConfirmDialog;
