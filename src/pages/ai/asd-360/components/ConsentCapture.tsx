import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Shield, FileText, Clock, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ConsentCaptureProps {
  sessionId: string | null;
  onConsentCompleted: () => void;
  disabled?: boolean;
}

const ConsentCapture: React.FC<ConsentCaptureProps> = ({
  sessionId,
  onConsentCompleted,
  disabled = false
}) => {
  const [consentGiven, setConsentGiven] = useState(false);
  const [childAssentGiven, setChildAssentGiven] = useState(false);
  const [privacyLevel, setPrivacyLevel] = useState<'features_only' | 'media_upload'>('features_only');
  const [retentionPeriod, setRetentionPeriod] = useState<number>(365);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleConsentSubmission = async () => {
    if (!sessionId || !consentGiven) {
      toast.error('Please provide consent before proceeding');
      return;
    }

    setIsSubmitting(true);

    try {
      console.log('Updating consent for session:', sessionId);
      
      const { data, error } = await supabase
        .from('asd_sessions')
        .update({
          consent_given: true,
          consent_timestamp: new Date().toISOString(),
          consent_version: '1.0',
          child_assent_given: childAssentGiven,
          privacy_level: privacyLevel,
          retention_period: retentionPeriod,
          session_metadata: {
            additional_notes: additionalNotes,
            consent_details: {
              privacy_level: privacyLevel,
              retention_period: retentionPeriod,
              child_assent: childAssentGiven
            }
          }
        })
        .eq('id', sessionId)
        .select();

      if (error) {
        console.error('Database error updating consent:', error);
        throw new Error(`Database error: ${error.message}`);
      }

      if (!data || data.length === 0) {
        throw new Error('Session not found or access denied');
      }

      console.log('Consent updated successfully:', data[0]);
      toast.success('Consent recorded successfully');
      onConsentCompleted();
    } catch (error) {
      console.error('Error updating consent:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      toast.error(`Failed to record consent: ${errorMessage}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (disabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Consent & Privacy Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Please complete session setup first.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Informed Consent for ASD 360° Screening
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Study Purpose</h3>
            <p className="text-sm text-muted-foreground">
              This screening assessment uses artificial intelligence to analyze behavioral patterns 
              that may be associated with autism spectrum disorder (ASD). The assessment includes 
              video analysis, audio processing, physiological monitoring, and behavioral questionnaires.
            </p>

            <h3 className="text-lg font-semibold">What We Collect</h3>
            <ul className="text-sm text-muted-foreground space-y-2">
              <li>• Video recordings of structured play activities and movement tasks</li>
              <li>• Audio recordings for speech and communication analysis</li>
              <li>• Physiological data via camera-based SpectraSense technology</li>
              <li>• Responses to validated autism screening questionnaires</li>
              <li>• Observer-reported behavioral observations</li>
            </ul>

            <h3 className="text-lg font-semibold">Privacy & Data Use</h3>
            <p className="text-sm text-muted-foreground">
              Your data will be processed using secure AI systems. You can choose whether to upload 
              raw media files or only processed features. All data is encrypted and stored securely 
              in compliance with HIPAA regulations.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Privacy Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label className="text-base font-semibold">Data Processing Level</Label>
            <RadioGroup value={privacyLevel} onValueChange={(value: 'features_only' | 'media_upload') => setPrivacyLevel(value)}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="features_only" id="features-only" />
                <Label htmlFor="features-only" className="text-sm">
                  Features Only (Recommended) - Only processed features are stored, not raw media
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="media_upload" id="media-upload" />
                <Label htmlFor="media-upload" className="text-sm">
                  Include Media - Raw audio/video files are also stored for validation purposes
                </Label>
              </div>
            </RadioGroup>
          </div>

          <div>
            <Label className="text-base font-semibold flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Data Retention Period
            </Label>
            <RadioGroup value={retentionPeriod.toString()} onValueChange={(value) => setRetentionPeriod(parseInt(value))}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="30" id="30-days" />
                <Label htmlFor="30-days" className="text-sm">30 days</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="90" id="90-days" />
                <Label htmlFor="90-days" className="text-sm">90 days</Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="365" id="365-days" />
                <Label htmlFor="365-days" className="text-sm">1 year (Recommended for research)</Label>
              </div>
            </RadioGroup>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Consent & Assent
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center space-x-2">
            <Checkbox 
              id="parent-consent" 
              checked={consentGiven}
              onCheckedChange={(checked) => setConsentGiven(checked === true)}
            />
            <Label htmlFor="parent-consent" className="text-sm">
              I consent to participate in this ASD screening assessment and understand that this is 
              a research screening tool, not a diagnostic evaluation. I understand the procedures, 
              risks, and benefits described above.
            </Label>
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox 
              id="child-assent" 
              checked={childAssentGiven}
              onCheckedChange={(checked) => setChildAssentGiven(checked === true)}
            />
            <Label htmlFor="child-assent" className="text-sm">
              Child assent obtained (for children 7+ years) - Child agrees to participate in the activities
            </Label>
          </div>

          <div>
            <Label htmlFor="additional-notes" className="text-sm font-semibold">
              Additional Notes (Optional)
            </Label>
            <Textarea
              id="additional-notes"
              placeholder="Any additional information or concerns..."
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              className="mt-2"
            />
          </div>

          <Button 
            onClick={handleConsentSubmission}
            disabled={!consentGiven || isSubmitting}
            className="w-full"
          >
            {isSubmitting ? 'Recording Consent...' : 'Provide Consent & Continue'}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-orange-200 bg-orange-50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-orange-600 mt-0.5" />
            <div>
              <h4 className="font-semibold text-orange-800">Important Disclaimer</h4>
              <p className="text-sm text-orange-700 mt-1">
                This screening assessment is for research purposes only and is not a substitute for 
                professional medical diagnosis. Results should always be discussed with qualified 
                healthcare professionals. If you have immediate concerns about your child's development, 
                please consult with your pediatrician.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ConsentCapture;