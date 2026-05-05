import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { FileText, Save, Download, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ClinicianNote {
  anomalies: string;
  interpretation: string;
  classification: 'normal' | 'mild' | 'abnormal';
  timestamp?: string;
  clinicianName?: string;
}

interface EEGClinicianNotesProps {
  sessionId: string;
  onSave?: (notes: ClinicianNote) => void;
}

export const EEGClinicianNotes: React.FC<EEGClinicianNotesProps> = ({ sessionId, onSave }) => {
  const [notes, setNotes] = useState<ClinicianNote>({
    anomalies: '',
    interpretation: '',
    classification: 'normal'
  });
  const [isSigning, setIsSigning] = useState(false);
  const { toast } = useToast();

  const handleSave = () => {
    const savedNotes: ClinicianNote = {
      ...notes,
      timestamp: new Date().toISOString(),
      clinicianName: 'Dr. Smith' // In real app, get from auth context
    };

    onSave?.(savedNotes);
    
    toast({
      title: "Notes saved",
      description: "Clinical notes have been saved successfully"
    });
  };

  const handleSign = () => {
    setIsSigning(true);
    
    // Simulate digital signature process
    setTimeout(() => {
      const signedNotes: ClinicianNote = {
        ...notes,
        timestamp: new Date().toISOString(),
        clinicianName: 'Dr. Smith'
      };

      onSave?.(signedNotes);
      setIsSigning(false);
      
      toast({
        title: "Report signed",
        description: "EEG report has been digitally signed",
        action: (
          <Button variant="outline" size="sm" onClick={handleExportPDF}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        )
      });
    }, 1500);
  };

  const handleExportPDF = () => {
    toast({
      title: "Generating PDF",
      description: "Your EEG report is being prepared for download"
    });
    
    // Simulate PDF generation
    setTimeout(() => {
      toast({
        title: "PDF ready",
        description: "EEG_Report_" + sessionId + ".pdf downloaded"
      });
    }, 2000);
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg flex items-center gap-2">
          <FileText className="h-4 w-4 sm:h-5 sm:w-5" />
          Clinical Review & Notes
        </CardTitle>
        <CardDescription className="text-sm">
          Professional interpretation and sign-off
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Classification */}
        <div className="space-y-3">
          <Label className="text-sm font-medium">Clinical Classification</Label>
          <RadioGroup 
            value={notes.classification} 
            onValueChange={(value: any) => setNotes({ ...notes, classification: value })}
            className="flex flex-col sm:flex-row gap-3 sm:gap-4"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="normal" id="normal" />
              <Label htmlFor="normal" className="font-normal cursor-pointer">Normal</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="mild" id="mild" />
              <Label htmlFor="mild" className="font-normal cursor-pointer">Mild Abnormality</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="abnormal" id="abnormal" />
              <Label htmlFor="abnormal" className="font-normal cursor-pointer">Abnormal</Label>
            </div>
          </RadioGroup>
        </div>

        {/* Observed Anomalies */}
        <div className="space-y-2">
          <Label htmlFor="anomalies" className="text-sm font-medium">
            Observed Anomalies
          </Label>
          <Textarea
            id="anomalies"
            placeholder="Document any observed anomalies, epileptiform discharges, or desynchrony patterns..."
            value={notes.anomalies}
            onChange={(e) => setNotes({ ...notes, anomalies: e.target.value })}
            className="min-h-[100px] text-sm"
          />
        </div>

        {/* Interpretation Remarks */}
        <div className="space-y-2">
          <Label htmlFor="interpretation" className="text-sm font-medium">
            Clinical Interpretation
          </Label>
          <Textarea
            id="interpretation"
            placeholder="Enter your clinical interpretation and recommendations..."
            value={notes.interpretation}
            onChange={(e) => setNotes({ ...notes, interpretation: e.target.value })}
            className="min-h-[120px] text-sm"
          />
        </div>

        {/* Session Info */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-lg bg-muted text-sm">
          <div>
            <p className="text-muted-foreground text-xs mb-1">Session ID</p>
            <p className="font-mono font-medium">{sessionId}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs mb-1">Review Date</p>
            <p className="font-medium">{new Date().toLocaleDateString()}</p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2">
          <Button 
            onClick={handleSave} 
            variant="outline"
            className="flex-1"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Notes
          </Button>
          <Button 
            onClick={handleSign}
            disabled={isSigning || !notes.interpretation}
            className="flex-1"
          >
            {isSigning ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-background border-t-transparent mr-2" />
                Signing...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Sign & Approve
              </>
            )}
          </Button>
          <Button 
            onClick={handleExportPDF}
            variant="secondary"
            className="flex-1 sm:flex-initial"
          >
            <Download className="h-4 w-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
