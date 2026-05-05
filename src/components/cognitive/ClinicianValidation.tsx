import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Save, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface Assessment {
  id: string;
  user_id: string;
  cas_plus_plus: number;
  domain_scores: any;
  confidence_score: number;
  status: string;
  created_at: string;
  clinician_validated: boolean;
  clinician_notes: string | null;
  clinician_override_score: number | null;
}

export const ClinicianValidation: React.FC = () => {
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [selectedAssessment, setSelectedAssessment] = useState<Assessment | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [clinicianNotes, setClinicianNotes] = useState('');
  const [overrideScore, setOverrideScore] = useState<number | null>(null);
  const [mmseScore, setMmseScore] = useState('');
  const [mocaScore, setMocaScore] = useState('');
  const [medications, setMedications] = useState('');
  const [stressFactors, setStressFactors] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    loadPendingAssessments();
  }, []);

  const loadPendingAssessments = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('cognitive_composite_scores')
        .select('*')
        .eq('clinician_validated', false)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      
      // Transform to match Assessment interface
      const transformedData = (data || []).map(item => ({
        id: item.id,
        user_id: item.user_id,
        cas_plus_plus: item.composite_index,
        domain_scores: {
          memory: item.memory_index,
          attention: item.attention_index,
          language: item.language_index,
          executive: item.executive_index
        },
        confidence_score: 0.85,
        status: 'completed',
        created_at: item.created_at,
        clinician_validated: item.clinician_validated,
        clinician_notes: item.clinician_notes,
        clinician_override_score: item.clinician_override_score
      }));
      
      setAssessments(transformedData);
    } catch (error) {
      console.error('Error loading assessments:', error);
      toast({
        title: "Error",
        description: "Failed to load pending assessments",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const selectAssessment = (assessment: Assessment) => {
    setSelectedAssessment(assessment);
    setClinicianNotes(assessment.clinician_notes || '');
    setOverrideScore(assessment.clinician_override_score || assessment.cas_plus_plus);
  };

  const validateAssessment = async () => {
    if (!selectedAssessment) return;

    setIsSaving(true);
    try {
      const validationData = {
        clinician_validated: true,
        clinician_notes: clinicianNotes,
        clinician_override_score: overrideScore,
        validation_timestamp: new Date().toISOString(),
        status: 'validated' as const
      };

      const { data: currentUser } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('cognitive_composite_scores')
        .update({
          clinician_validated: true,
          clinician_notes: clinicianNotes,
          clinician_override_score: overrideScore,
          validated_by: currentUser.user?.id,
          validated_at: new Date().toISOString()
        })
        .eq('id', selectedAssessment.id);

      if (error) throw error;

      toast({
        title: "Validation Complete",
        description: "Assessment has been successfully validated"
      });

      // Reload assessments and clear selection
      await loadPendingAssessments();
      setSelectedAssessment(null);
      setClinicianNotes('');
      setOverrideScore(null);
      setMmseScore('');
      setMocaScore('');
      setMedications('');
      setStressFactors('');
    } catch (error) {
      console.error('Error validating assessment:', error);
      toast({
        title: "Error",
        description: "Failed to validate assessment",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-blue-600" />
            Clinician Validation Portal
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
              <div>
                <h4 className="font-semibold text-blue-900">Pending Validations</h4>
                <p className="text-sm text-blue-700">
                  {assessments.length} assessments awaiting clinical review
                </p>
              </div>
              <Badge variant="secondary">{assessments.length}</Badge>
            </div>

            {assessments.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <CheckCircle className="h-12 w-12 mx-auto mb-4 text-green-500" />
                <p>No pending assessments to validate</p>
              </div>
            ) : (
              <div className="space-y-2">
                {assessments.map((assessment) => (
                  <div
                    key={assessment.id}
                    onClick={() => selectAssessment(assessment)}
                    className={`p-4 border rounded-lg cursor-pointer hover:bg-muted transition-colors ${
                      selectedAssessment?.id === assessment.id ? 'border-primary bg-primary/5' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium">Patient: {assessment.user_id.slice(0, 8)}...</div>
                        <div className="text-sm text-muted-foreground">
                          {new Date(assessment.created_at).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold text-primary">
                          {Math.round(assessment.cas_plus_plus)}
                        </div>
                        <div className="text-xs text-muted-foreground">CAS++ Score</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {selectedAssessment && (
        <Card>
          <CardHeader>
            <CardTitle>Validation Form</CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="overview" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="clinical">Clinical Input</TabsTrigger>
                <TabsTrigger value="validation">Validation</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="text-sm text-muted-foreground">CAS++ Score</div>
                    <div className="text-3xl font-bold">{Math.round(selectedAssessment.cas_plus_plus)}</div>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <div className="text-sm text-muted-foreground">Confidence</div>
                    <div className="text-3xl font-bold">
                      {Math.round((selectedAssessment.confidence_score || 0) * 100)}%
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-semibold">Domain Scores</h4>
                  {Object.entries(selectedAssessment.domain_scores || {}).map(([domain, score]) => (
                    <div key={domain} className="flex items-center justify-between p-3 bg-muted rounded">
                      <span className="capitalize">{domain.replace('_', ' ')}</span>
                      <Badge>{Math.round(score as number)}</Badge>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="clinical" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="mmse">MMSE Score (Optional)</Label>
                  <Input
                    id="mmse"
                    type="number"
                    placeholder="0-30"
                    value={mmseScore}
                    onChange={(e) => setMmseScore(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="moca">MoCA Score (Optional)</Label>
                  <Input
                    id="moca"
                    type="number"
                    placeholder="0-30"
                    value={mocaScore}
                    onChange={(e) => setMocaScore(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="medications">Current Medications</Label>
                  <Textarea
                    id="medications"
                    placeholder="List any relevant medications..."
                    value={medications}
                    onChange={(e) => setMedications(e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stress">Stress Factors</Label>
                  <Textarea
                    id="stress"
                    placeholder="Note any stress or environmental factors..."
                    value={stressFactors}
                    onChange={(e) => setStressFactors(e.target.value)}
                    rows={3}
                  />
                </div>
              </TabsContent>

              <TabsContent value="validation" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label>Score Override (±10%)</Label>
                    <Badge variant="outline">
                      {overrideScore || Math.round(selectedAssessment.cas_plus_plus)}
                    </Badge>
                  </div>
                  <Slider
                    value={[overrideScore || selectedAssessment.cas_plus_plus]}
                    onValueChange={([value]) => setOverrideScore(value)}
                    min={Math.max(0, selectedAssessment.cas_plus_plus - 10)}
                    max={Math.min(100, selectedAssessment.cas_plus_plus + 10)}
                    step={1}
                  />
                  <p className="text-xs text-muted-foreground">
                    Original: {Math.round(selectedAssessment.cas_plus_plus)} | 
                    Override: {overrideScore || Math.round(selectedAssessment.cas_plus_plus)}
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Clinical Notes</Label>
                  <Textarea
                    id="notes"
                    placeholder="Add your clinical observations and rationale for validation..."
                    value={clinicianNotes}
                    onChange={(e) => setClinicianNotes(e.target.value)}
                    rows={6}
                  />
                </div>

                <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-600 mt-0.5" />
                  <div className="text-sm text-amber-900">
                    <strong>Regulatory Compliance:</strong> Your validation and notes will be logged
                    for audit purposes and become part of the patient's permanent medical record.
                  </div>
                </div>

                <Button onClick={validateAssessment} disabled={isSaving} className="w-full">
                  {isSaving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Validating...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Validate & Save
                    </>
                  )}
                </Button>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
