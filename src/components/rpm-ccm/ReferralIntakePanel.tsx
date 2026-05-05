
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { FileText, Upload, CheckCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

export const ReferralIntakePanel: React.FC = () => {
  const [referralText, setReferralText] = useState('');
  const [referralSource, setReferralSource] = useState('Forecura');
  const [isProcessing, setIsProcessing] = useState(false);
  const [parsedData, setParsedData] = useState<any>(null);
  const { toast } = useToast();

  const handleReferralSubmit = async () => {
    if (!referralText.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter referral text',
        variant: 'destructive',
      });
      return;
    }

    setIsProcessing(true);
    try {
      // Get the current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Simulate ReferralParserNode processing
      const mockParsedData = {
        patient: {
          id: 'pat_' + Date.now(),
          name: 'John Doe',
          age: 65,
          gender: 'Male'
        },
        referralRequest: {
          type: 'RPM/CCM',
          priority: 'Standard',
          requestedServices: ['Remote Patient Monitoring', 'Chronic Care Management']
        },
        conditions: [
          { code: 'E11.9', description: 'Type 2 diabetes mellitus without complications' },
          { code: 'I10', description: 'Essential hypertension' }
        ]
      };

      // Store in Supabase with user_id
      const { data, error } = await supabase
        .from('rpm_ccm_referrals')
        .insert({
          user_id: user.id,
          referral_source: referralSource,
          raw_referral_text: referralText,
          parsed_data: mockParsedData,
          status: 'processed'
        })
        .select()
        .single();

      if (error) throw error;

      setParsedData(mockParsedData);
      toast({
        title: 'Success',
        description: 'Referral processed successfully',
      });
    } catch (error) {
      console.error('Error processing referral:', error);
      toast({
        title: 'Error',
        description: 'Failed to process referral',
        variant: 'destructive',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Referral Intake - ReferralParserNode
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="source">Referral Source</Label>
            <Input
              id="source"
              value={referralSource}
              onChange={(e) => setReferralSource(e.target.value)}
              placeholder="Enter referral source"
            />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="referral">Raw Referral Text</Label>
            <Textarea
              id="referral"
              value={referralText}
              onChange={(e) => setReferralText(e.target.value)}
              placeholder="Enter raw referral text for FHIR extraction..."
              rows={6}
            />
          </div>

          <Button 
            onClick={handleReferralSubmit} 
            disabled={isProcessing}
            className="w-full"
          >
            {isProcessing ? (
              <>Processing Referral...</>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Process Referral
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Parsed FHIR Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          {parsedData ? (
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">Patient Information</h4>
                <div className="bg-muted p-3 rounded-lg space-y-1">
                  <p><strong>Name:</strong> {parsedData.patient.name}</p>
                  <p><strong>Age:</strong> {parsedData.patient.age}</p>
                  <p><strong>Gender:</strong> {parsedData.patient.gender}</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Referral Request</h4>
                <div className="bg-muted p-3 rounded-lg space-y-1">
                  <p><strong>Type:</strong> {parsedData.referralRequest.type}</p>
                  <p><strong>Priority:</strong> {parsedData.referralRequest.priority}</p>
                  <div>
                    <strong>Services:</strong>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {parsedData.referralRequest.requestedServices.map((service: string, index: number) => (
                        <Badge key={index} variant="secondary">{service}</Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Conditions</h4>
                <div className="space-y-2">
                  {parsedData.conditions.map((condition: any, index: number) => (
                    <div key={index} className="bg-muted p-2 rounded-lg">
                      <Badge variant="outline" className="mr-2">{condition.code}</Badge>
                      {condition.description}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-muted-foreground">No parsed data available. Process a referral to see results.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
