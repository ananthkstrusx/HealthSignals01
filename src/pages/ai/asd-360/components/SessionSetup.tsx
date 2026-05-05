import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, User, Calendar, UserCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface SessionSetupProps {
  onSessionCreated: (sessionId: string) => void;
  sessionStatus: 'setup' | 'consent' | 'assessment' | 'completed';
}

const SessionSetup: React.FC<SessionSetupProps> = ({
  onSessionCreated,
  sessionStatus
}) => {
  const [sessionName, setSessionName] = useState('ASD 360° Screening');
  const [childAge, setChildAge] = useState<number | undefined>(undefined);
  const [childGender, setChildGender] = useState<string>('');
  const [diagnosisStatus, setDiagnosisStatus] = useState<string>('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateSession = async () => {
    if (!childAge || !childGender || !diagnosisStatus) {
      toast.error('Please fill in all required fields');
      return;
    }

    setIsCreating(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      console.log('Creating ASD session for user:', user.id);
      
      const { data: session, error } = await supabase
        .from('asd_sessions')
        .insert({
          user_id: user.id,
          session_name: sessionName,
          child_age: childAge,
          child_gender: childGender,
          diagnosis_status: diagnosisStatus,
          session_status: 'pending',
          session_metadata: {
            created_via: 'web_interface',
            setup_timestamp: new Date().toISOString()
          }
        })
        .select()
        .single();

      if (error) {
        console.error('Database error:', error);
        throw new Error(`Database error: ${error.message}`);
      }

      if (!session) {
        throw new Error('Session was not created - no data returned');
      }

      console.log('Session created successfully:', session);
      toast.success('Session created successfully');
      onSessionCreated(session.id);
    } catch (error) {
      console.error('Error creating session:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      toast.error(`Failed to create session: ${errorMessage}`);
    } finally {
      setIsCreating(false);
    }
  };

  const getStatusIndicator = () => {
    switch (sessionStatus) {
      case 'setup':
        return <div className="w-3 h-3 bg-yellow-500 rounded-full" />;
      case 'consent':
        return <div className="w-3 h-3 bg-blue-500 rounded-full" />;
      case 'assessment':
        return <div className="w-3 h-3 bg-green-500 rounded-full" />;
      case 'completed':
        return <div className="w-3 h-3 bg-primary rounded-full" />;
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create New ASD 360° Screening Session
            {getStatusIndicator()}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <Label htmlFor="session-name" className="text-sm font-semibold">
              Session Name
            </Label>
            <Input
              id="session-name"
              value={sessionName}
              onChange={(e) => setSessionName(e.target.value)}
              placeholder="Enter session name"
              className="mt-2"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="child-age" className="text-sm font-semibold flex items-center gap-2">
                <Calendar className="h-4 w-4" />
                Child's Age (years) *
              </Label>
              <Input
                id="child-age"
                type="number"
                min="1"
                max="18"
                value={childAge || ''}
                onChange={(e) => setChildAge(e.target.value ? parseInt(e.target.value) : undefined)}
                placeholder="Enter age"
                className="mt-2"
              />
            </div>

            <div>
              <Label className="text-sm font-semibold flex items-center gap-2">
                <User className="h-4 w-4" />
                Child's Gender *
              </Label>
              <Select value={childGender} onValueChange={setChildGender}>
                <SelectTrigger className="mt-2">
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="non-binary">Non-binary</SelectItem>
                  <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-sm font-semibold flex items-center gap-2">
              <UserCheck className="h-4 w-4" />
              Current Diagnosis Status *
            </Label>
            <RadioGroup value={diagnosisStatus} onValueChange={setDiagnosisStatus} className="mt-2">
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="diagnosed_asd" id="diagnosed-asd" />
                <Label htmlFor="diagnosed-asd" className="text-sm">
                  Diagnosed with ASD - Child has been formally diagnosed with autism spectrum disorder
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="suspected_asd" id="suspected-asd" />
                <Label htmlFor="suspected-asd" className="text-sm">
                  Suspected ASD - Concerns have been raised about possible autism
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="undiagnosed" id="undiagnosed" />
                <Label htmlFor="undiagnosed" className="text-sm">
                  Undiagnosed - No previous autism assessment or concerns
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="neurotypical" id="neurotypical" />
                <Label htmlFor="neurotypical" className="text-sm">
                  Neurotypical Control - Typically developing child (for research comparison)
                </Label>
              </div>
            </RadioGroup>
          </div>

          <Button 
            onClick={handleCreateSession}
            disabled={isCreating || sessionStatus !== 'setup'}
            className="w-full"
          >
            {isCreating ? 'Creating Session...' : 'Create Session'}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex items-start gap-3">
            <UserCheck className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-semibold text-blue-800">Assessment Customization</h4>
              <p className="text-sm text-blue-700 mt-1">
                The AI system will automatically adapt its analysis and reporting based on the 
                diagnosis status you select. This ensures appropriate interpretation of behaviors 
                and contextual reporting for different participant groups.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Session Workflow</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className={`flex items-center gap-3 p-3 rounded-lg ${sessionStatus === 'setup' ? 'bg-yellow-50 border border-yellow-200' : 'bg-gray-50'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${sessionStatus === 'setup' ? 'bg-yellow-500 text-white' : 'bg-gray-300 text-gray-600'}`}>
                1
              </div>
              <span className="text-sm">Session Setup & Child Information</span>
            </div>
            
            <div className={`flex items-center gap-3 p-3 rounded-lg ${sessionStatus === 'consent' ? 'bg-blue-50 border border-blue-200' : 'bg-gray-50'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${sessionStatus === 'consent' ? 'bg-blue-500 text-white' : 'bg-gray-300 text-gray-600'}`}>
                2
              </div>
              <span className="text-sm">Consent & Privacy Settings</span>
            </div>
            
            <div className={`flex items-center gap-3 p-3 rounded-lg ${sessionStatus === 'assessment' ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${sessionStatus === 'assessment' ? 'bg-green-500 text-white' : 'bg-gray-300 text-gray-600'}`}>
                3
              </div>
              <span className="text-sm">Multimodal Assessment Activities</span>
            </div>
            
            <div className={`flex items-center gap-3 p-3 rounded-lg ${sessionStatus === 'completed' ? 'bg-primary/10 border border-primary/20' : 'bg-gray-50'}`}>
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${sessionStatus === 'completed' ? 'bg-primary text-white' : 'bg-gray-300 text-gray-600'}`}>
                4
              </div>
              <span className="text-sm">AI Analysis & Report Generation</span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default SessionSetup;