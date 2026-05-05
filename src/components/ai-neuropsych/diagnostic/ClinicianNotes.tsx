import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { FileEdit, Save, FileCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export const ClinicianNotes: React.FC = () => {
  const { toast } = useToast();
  const [observations, setObservations] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [icdCode, setIcdCode] = useState('');
  const [followUpInterval, setFollowUpInterval] = useState('2-weeks');
  const [includeInReport, setIncludeInReport] = useState(true);
  const [isSigned, setIsSigned] = useState(false);

  const handleSave = () => {
    toast({
      title: "Notes Saved",
      description: "Clinical notes have been saved successfully.",
    });
  };

  const handleSign = () => {
    setIsSigned(true);
    toast({
      title: "Document Signed",
      description: "Diagnostic report has been digitally signed and timestamped.",
    });
  };

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg flex items-center gap-2">
          <FileEdit className="h-5 w-5 text-primary" />
          Clinician Notes & Confirmation
        </CardTitle>
        <CardDescription className="text-xs sm:text-sm">
          Review and finalize diagnostic assessment
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Observations */}
        <div className="space-y-2">
          <Label htmlFor="observations" className="text-sm font-medium">
            Clinical Observations
          </Label>
          <Textarea
            id="observations"
            placeholder="Enter your clinical observations and notes..."
            value={observations}
            onChange={(e) => setObservations(e.target.value)}
            className="min-h-[100px] text-sm resize-none"
          />
        </div>

        {/* Diagnosis */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="diagnosis" className="text-sm font-medium">
              Confirmed Diagnosis
            </Label>
            <Input
              id="diagnosis"
              placeholder="Enter diagnosis..."
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="icd-code" className="text-sm font-medium">
              ICD-10 Code
            </Label>
            <Input
              id="icd-code"
              placeholder="e.g., F41.1"
              value={icdCode}
              onChange={(e) => setIcdCode(e.target.value)}
              className="text-sm"
            />
          </div>
        </div>

        {/* Follow-up */}
        <div className="space-y-2">
          <Label htmlFor="follow-up" className="text-sm font-medium">
            Follow-up Interval
          </Label>
          <Select value={followUpInterval} onValueChange={setFollowUpInterval}>
            <SelectTrigger id="follow-up" className="text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1-week">1 Week</SelectItem>
              <SelectItem value="2-weeks">2 Weeks</SelectItem>
              <SelectItem value="1-month">1 Month</SelectItem>
              <SelectItem value="3-months">3 Months</SelectItem>
              <SelectItem value="6-months">6 Months</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Include in Report */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <div className="space-y-0.5">
            <Label htmlFor="include-report" className="text-sm font-medium">
              Include in Patient Report
            </Label>
            <p className="text-xs text-muted-foreground">
              Make these notes visible in the patient's report
            </p>
          </div>
          <Switch
            id="include-report"
            checked={includeInReport}
            onCheckedChange={setIncludeInReport}
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-2 pt-2">
          <Button 
            onClick={handleSave}
            className="flex-1 text-sm"
            variant="outline"
          >
            <Save className="h-4 w-4 mr-2" />
            Save Notes
          </Button>
          <Button 
            onClick={handleSign}
            className="flex-1 text-sm"
            disabled={isSigned}
          >
            <FileCheck className="h-4 w-4 mr-2" />
            {isSigned ? 'Signed & Timestamped' : 'Sign & Finalize'}
          </Button>
        </div>

        {isSigned && (
          <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
            <p className="text-xs text-green-700 dark:text-green-400 text-center">
              ✓ Document signed on {new Date().toLocaleString()}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
