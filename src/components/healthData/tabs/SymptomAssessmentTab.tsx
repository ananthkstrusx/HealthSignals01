import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { useSymptomAssessmentPrescreening } from '@/hooks/useSymptomAssessmentPrescreening';
import { Calendar, AlertCircle } from 'lucide-react';
const SymptomAssessmentTab = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { assessments, loading, refreshAssessments } = useSymptomAssessmentPrescreening();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    symptoms: '',
    severity: '',
    duration: '',
    triggers: '',
    notes: ''
  });

  const handleInputChange = (name: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!user?.id) {
      toast({
        title: 'Error',
        description: 'You must be logged in to submit symptoms',
        variant: 'destructive',
      });
      return;
    }

    if (!formData.symptoms.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Please describe your symptoms',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Map the form data to the actual database schema with correct types
      const assessmentData = {
        user_id: user.id,
        assessment_date: new Date().toISOString(),
        // Store symptoms in the notes field since there's no generic symptoms field
        notes: `Symptoms: ${formData.symptoms}${formData.severity ? ` | Severity: ${formData.severity}/10` : ''}${formData.duration ? ` | Duration: ${formData.duration}` : ''}${formData.triggers ? ` | Triggers: ${formData.triggers}` : ''}${formData.notes ? ` | Additional Notes: ${formData.notes}` : ''}`,
        // Use available fields from the schema with correct types
        heart_symptoms: (formData.symptoms.toLowerCase().includes('heart') || formData.symptoms.toLowerCase().includes('chest')) ? 'Yes' as const : 'No' as const,
        heart_symptoms_details: (formData.symptoms.toLowerCase().includes('heart') || formData.symptoms.toLowerCase().includes('chest')) ? formData.symptoms : null,
        liver_disease_details: formData.symptoms.toLowerCase().includes('liver') ? formData.symptoms : null,
        prediabetes_symptoms: (formData.symptoms.toLowerCase().includes('diabetes') || formData.symptoms.toLowerCase().includes('sugar')) ? 'Positive' as const : null,
        copd_symptoms: (formData.symptoms.toLowerCase().includes('breathing') || formData.symptoms.toLowerCase().includes('cough')) ? formData.symptoms : null,
        ckd_symptoms: formData.symptoms.toLowerCase().includes('kidney') ? formData.symptoms : null,
        urgency_level: formData.severity && parseInt(formData.severity) >= 8 ? 'high' as const : formData.severity && parseInt(formData.severity) >= 5 ? 'medium' as const : 'low' as const,
        ai_analysis: {
          confidence_score: null,
          recommendations: [],
          risk_assessment: 'pending'
        },
        confidence_score: null
      };

      console.log('Submitting symptom assessment:', assessmentData);

      const { data, error } = await supabase
        .from('symptom_assessments_prescreening')
        .insert([assessmentData])
        .select();

      if (error) {
        console.error('Error adding symptom assessment:', error);
        throw error;
      }

      console.log('Successfully added symptom assessment:', data);

      toast({
        title: 'Success',
        description: 'Symptom assessment recorded successfully',
      });

      // Reset form
      setFormData({
        symptoms: '',
        severity: '',
        duration: '',
        triggers: '',
        notes: ''
      });

      // Refresh the assessments list
      refreshAssessments();

    } catch (error: any) {
      console.error('Error submitting symptom assessment:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to record symptom assessment',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getUrgencyBadge = (level?: string) => {
    if (!level) return null;
    const variant = level === 'high' ? 'destructive' : level === 'medium' ? 'default' : 'secondary';
    return <Badge variant={variant}>{level}</Badge>;
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <Card>
        <CardHeader className="px-3 py-4 sm:px-6 sm:py-6">
          <CardTitle className="text-base sm:text-lg">Symptom Assessment</CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            Record any symptoms you're experiencing for tracking and analysis
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 py-4 sm:px-6 sm:py-6">
          <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="symptoms" className="text-sm">Symptoms *</Label>
              <Textarea
                id="symptoms"
                placeholder="Describe your symptoms (separate multiple symptoms with commas)"
                value={formData.symptoms}
                onChange={(e) => handleInputChange('symptoms', e.target.value)}
                required
                disabled={isSubmitting}
                className="min-h-[80px] sm:min-h-[100px] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="severity" className="text-sm">Severity (1-10)</Label>
                <Select
                  value={formData.severity}
                  onValueChange={(value) => handleInputChange('severity', value)}
                  disabled={isSubmitting}
                >
                  <SelectTrigger className="min-h-[44px]">
                    <SelectValue placeholder="Rate severity" />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                      <SelectItem key={num} value={num.toString()}>
                        {num} - {num <= 3 ? 'Mild' : num <= 6 ? 'Moderate' : num <= 8 ? 'Severe' : 'Very Severe'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <Label htmlFor="duration" className="text-sm">Duration</Label>
                <Input
                  id="duration"
                  placeholder="e.g., 2 days, 1 week"
                  value={formData.duration}
                  onChange={(e) => handleInputChange('duration', e.target.value)}
                  disabled={isSubmitting}
                  className="min-h-[44px]"
                />
              </div>
            </div>

            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="triggers" className="text-sm">Triggers</Label>
              <Input
                id="triggers"
                placeholder="What seems to trigger these symptoms?"
                value={formData.triggers}
                onChange={(e) => handleInputChange('triggers', e.target.value)}
                disabled={isSubmitting}
                className="min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5 sm:space-y-2">
              <Label htmlFor="notes" className="text-sm">Additional Notes</Label>
              <Textarea
                id="notes"
                placeholder="Any additional information about your symptoms"
                value={formData.notes}
                onChange={(e) => handleInputChange('notes', e.target.value)}
                disabled={isSubmitting}
                className="min-h-[80px] sm:min-h-[100px] text-sm"
              />
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto min-h-[44px] bg-united-navy hover:bg-united-navy-dark text-white">
              {isSubmitting ? 'Recording...' : 'Record Symptoms'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Historical Symptom Assessments */}
      <Card>
        <CardHeader className="px-3 py-4 sm:px-6 sm:py-6">
          <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
            <Calendar className="h-4 w-4 sm:h-5 sm:w-5" />
            Symptom History
          </CardTitle>
          <CardDescription className="text-xs sm:text-sm">
            View your past symptom assessments over time
          </CardDescription>
        </CardHeader>
        <CardContent className="px-3 py-4 sm:px-6 sm:py-6">
          {loading ? (
            <div className="text-center py-6 sm:py-8 text-muted-foreground text-sm">
              Loading assessments...
            </div>
          ) : assessments.length === 0 ? (
            <div className="text-center py-6 sm:py-8 text-muted-foreground">
              <AlertCircle className="h-10 w-10 sm:h-12 sm:w-12 mx-auto mb-3 sm:mb-4 opacity-50" />
              <p className="text-sm">No symptom assessments recorded yet.</p>
              <p className="text-xs sm:text-sm mt-2">Use the form above to record your first assessment.</p>
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full">
              {assessments.map((assessment) => (
                <AccordionItem key={assessment.id} value={assessment.id}>
                  <AccordionTrigger className="hover:no-underline py-3 sm:py-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between w-full pr-4 gap-2 sm:gap-0">
                      <div className="flex items-center gap-2 sm:gap-3">
                        <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground flex-shrink-0" />
                        <span className="font-medium text-sm sm:text-base">
                          {new Date(assessment.assessment_date).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </span>
                      </div>
                      {assessment.urgency_level && (
                        <div className="self-start sm:self-auto">
                          {getUrgencyBadge(assessment.urgency_level)}
                        </div>
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="space-y-4 pt-4">
                      {assessment.notes && (
                        <div>
                          <h4 className="font-semibold text-sm mb-2">Details:</h4>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                            {assessment.notes}
                          </p>
                        </div>
                      )}

                      {assessment.heart_symptoms && (
                        <div>
                          <h4 className="font-semibold text-sm mb-1">Heart Symptoms:</h4>
                          <Badge variant="outline" className="mb-2">{assessment.heart_symptoms}</Badge>
                          {assessment.heart_symptoms_details && (
                            <p className="text-sm text-muted-foreground">{assessment.heart_symptoms_details}</p>
                          )}
                        </div>
                      )}

                      {assessment.liver_disease_details && (
                        <div>
                          <h4 className="font-semibold text-sm mb-1">Liver-related:</h4>
                          <p className="text-sm text-muted-foreground">{assessment.liver_disease_details}</p>
                        </div>
                      )}

                      {assessment.prediabetes_symptoms && (
                        <div>
                          <h4 className="font-semibold text-sm mb-1">Prediabetes Symptoms:</h4>
                          <Badge variant="outline">{assessment.prediabetes_symptoms}</Badge>
                        </div>
                      )}

                      {assessment.copd_symptoms && (
                        <div>
                          <h4 className="font-semibold text-sm mb-1">Respiratory:</h4>
                          <p className="text-sm text-muted-foreground">{assessment.copd_symptoms}</p>
                        </div>
                      )}

                      {assessment.ckd_symptoms && (
                        <div>
                          <h4 className="font-semibold text-sm mb-1">Kidney-related:</h4>
                          <p className="text-sm text-muted-foreground">{assessment.ckd_symptoms}</p>
                        </div>
                      )}

                      <div className="pt-2 border-t">
                        <p className="text-xs text-muted-foreground">
                          Recorded: {new Date(assessment.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default SymptomAssessmentTab;
