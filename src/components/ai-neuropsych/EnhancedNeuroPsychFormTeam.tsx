
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Users, Save, AlertTriangle } from 'lucide-react';
import NeuroPsychiatryDataFormTeam from './NeuroPsychiatryDataFormTeam';

interface EnhancedNeuroPsychFormTeamProps {
  onSubmit: () => void;
}

const EnhancedNeuroPsychFormTeam: React.FC<EnhancedNeuroPsychFormTeamProps> = ({ onSubmit }) => {
  const { user } = useAuth();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleFormSubmit = async () => {
    if (!user) return;

    setIsSubmitting(true);
    setSubmitStatus('idle');

    try {
      setSubmitStatus('success');
      onSubmit();
    } catch (error) {
      console.error('Error submitting team assessment:', error);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Clinical Team Neuropsychiatric Assessment
          </CardTitle>
          <div className="flex gap-2">
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
              Professional Assessment
            </Badge>
            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
              Enhanced Clinical Interface
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-blue-600 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">Clinical Assessment Guidelines</p>
                <p>This form is designed for medical professionals to conduct comprehensive neuropsychiatric evaluations. All measurements should follow established clinical protocols and safety standards.</p>
              </div>
            </div>
          </div>

          <NeuroPsychiatryDataFormTeam onSubmit={handleFormSubmit} />

          {submitStatus === 'success' && (
            <div className="mt-4 p-4 bg-green-50 rounded-lg border border-green-200">
              <p className="text-sm text-green-800 font-medium">
                ✓ Clinical assessment submitted successfully
              </p>
            </div>
          )}

          {submitStatus === 'error' && (
            <div className="mt-4 p-4 bg-red-50 rounded-lg border border-red-200">
              <p className="text-sm text-red-800 font-medium">
                ✗ Error submitting assessment. Please try again.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EnhancedNeuroPsychFormTeam;
