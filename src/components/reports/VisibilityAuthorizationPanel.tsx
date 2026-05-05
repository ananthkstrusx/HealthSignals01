import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { reportGenerationService } from '@/services/reportGenerationService';
import { useToast } from '@/hooks/use-toast';

interface VisibilityAuthorizationPanelProps {
  reportId: string;
  patientId: string;
  currentVisibility: boolean;
}

export const VisibilityAuthorizationPanel = ({
  reportId,
  patientId,
  currentVisibility
}: VisibilityAuthorizationPanelProps) => {
  const [visibility, setVisibility] = useState(currentVisibility);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleToggle = async () => {
    setLoading(true);
    try {
      await reportGenerationService.authorizeReportVisibility(
        reportId,
        patientId,
        !visibility
      );
      setVisibility(!visibility);
      toast({
        title: "Visibility Updated",
        description: `Report is now ${!visibility ? 'visible' : 'hidden'} to patient.`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update visibility",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Patient Visibility Authorization</CardTitle>
        <CardDescription>
          Control whether this report is visible to the patient
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="visibility-toggle">Make visible to patient</Label>
          <Switch
            id="visibility-toggle"
            checked={visibility}
            onCheckedChange={handleToggle}
            disabled={loading}
          />
        </div>
      </CardContent>
    </Card>
  );
};
