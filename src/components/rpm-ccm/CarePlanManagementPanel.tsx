
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Heart, Plus, Target } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';

const CARE_PLAN_TEMPLATES = {
  'E11.9': {
    name: 'Diabetes RPM',
    goals: ['Maintain HbA1c < 7%', 'Daily glucose monitoring', 'Regular medication adherence'],
    devices: ['Glucometer', 'BP Monitor']
  },
  'I10': {
    name: 'Hypertension CCM',
    goals: ['Maintain BP < 130/80', 'Daily weight monitoring', 'Medication compliance'],
    devices: ['BP Monitor', 'Weight Scale']
  }
};

export const CarePlanManagementPanel: React.FC = () => {
  const [carePlans, setCarePlans] = useState<any[]>([]);
  const [selectedDiagnosis, setSelectedDiagnosis] = useState('');
  const [customGoals, setCustomGoals] = useState('');
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadCarePlans();
  }, []);

  const loadCarePlans = async () => {
    try {
      const { data, error } = await supabase
        .from('care_plans')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setCarePlans(data || []);
    } catch (error) {
      console.error('Error loading care plans:', error);
    }
  };

  const createCarePlan = async () => {
    if (!selectedDiagnosis) {
      toast({
        title: 'Error',
        description: 'Please select a diagnosis code',
        variant: 'destructive',
      });
      return;
    }

    setIsCreating(true);
    try {
      const template = CARE_PLAN_TEMPLATES[selectedDiagnosis as keyof typeof CARE_PLAN_TEMPLATES];
      const goals = template.goals.concat(customGoals ? customGoals.split(',').map(g => g.trim()) : []);

      // Get the current user ID (in real app, this would be the patient ID)
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('care_plans')
        .insert({
          patient_id: user.id,
          care_plan_type: template.name,
          diagnosis_codes: [selectedDiagnosis],
          goals: goals,
          templates: {
            template_name: template.name,
            recommended_devices: template.devices,
            diagnosis_code: selectedDiagnosis
          },
          status: 'active'
        })
        .select()
        .single();

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Care plan created successfully',
      });

      setSelectedDiagnosis('');
      setCustomGoals('');
      loadCarePlans();
    } catch (error) {
      console.error('Error creating care plan:', error);
      toast({
        title: 'Error',
        description: 'Failed to create care plan',
        variant: 'destructive',
      });
    } finally {
      setIsCreating(false);
    }
  };

  const syncToThoroughCare = async (carePlanId: string) => {
    try {
      // Simulate ThoroughCare API sync
      const thoroughCareId = 'tc_' + Date.now();
      
      await supabase
        .from('care_plans')
        .update({ 
          thoroughcare_id: thoroughCareId,
          status: 'synced' 
        })
        .eq('id', carePlanId);

      toast({
        title: 'Success',
        description: 'Care plan synced to ThoroughCare',
      });

      loadCarePlans();
    } catch (error) {
      console.error('Error syncing to ThoroughCare:', error);
      toast({
        title: 'Error',
        description: 'Failed to sync to ThoroughCare',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Create Care Plan - CarePlanTriggerNode
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="diagnosis">Diagnosis Code</Label>
            <Select value={selectedDiagnosis} onValueChange={setSelectedDiagnosis}>
              <SelectTrigger>
                <SelectValue placeholder="Select diagnosis code" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="E11.9">E11.9 - Type 2 diabetes mellitus</SelectItem>
                <SelectItem value="I10">I10 - Essential hypertension</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {selectedDiagnosis && (
            <div className="bg-muted p-3 rounded-lg">
              <h4 className="font-semibold mb-2">Template: {CARE_PLAN_TEMPLATES[selectedDiagnosis as keyof typeof CARE_PLAN_TEMPLATES].name}</h4>
              <div className="space-y-2">
                <div>
                  <strong>Default Goals:</strong>
                  <ul className="list-disc list-inside text-sm mt-1">
                    {CARE_PLAN_TEMPLATES[selectedDiagnosis as keyof typeof CARE_PLAN_TEMPLATES].goals.map((goal, index) => (
                      <li key={index}>{goal}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <strong>Recommended Devices:</strong>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {CARE_PLAN_TEMPLATES[selectedDiagnosis as keyof typeof CARE_PLAN_TEMPLATES].devices.map((device, index) => (
                      <Badge key={index} variant="outline">{device}</Badge>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="custom-goals">Additional Goals (comma-separated)</Label>
            <Input
              id="custom-goals"
              value={customGoals}
              onChange={(e) => setCustomGoals(e.target.value)}
              placeholder="Enter additional goals..."
            />
          </div>

          <Button onClick={createCarePlan} disabled={isCreating} className="w-full">
            {isCreating ? 'Creating...' : 'Create Care Plan'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Heart className="h-5 w-5" />
            Active Care Plans
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {carePlans.map((plan) => (
              <Card key={plan.id} className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="font-semibold">{plan.care_plan_type}</h4>
                    <p className="text-sm text-muted-foreground">
                      Created: {new Date(plan.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={plan.status === 'synced' ? 'default' : 'secondary'}>
                      {plan.status}
                    </Badge>
                    {plan.thoroughcare_id && (
                      <Badge variant="outline">TC: {plan.thoroughcare_id}</Badge>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <div>
                    <strong className="text-sm">Diagnosis Codes:</strong>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {plan.diagnosis_codes.map((code: string, index: number) => (
                        <Badge key={index} variant="outline">{code}</Badge>
                      ))}
                    </div>
                  </div>

                  <div>
                    <strong className="text-sm">Goals:</strong>
                    <ul className="list-disc list-inside text-sm mt-1">
                      {plan.goals.map((goal: string, index: number) => (
                        <li key={index} className="flex items-center gap-2">
                          <Target className="h-3 w-3" />
                          {goal}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                {!plan.thoroughcare_id && (
                  <Button
                    size="sm"
                    onClick={() => syncToThoroughCare(plan.id)}
                    className="w-full mt-3"
                  >
                    Sync to ThoroughCare
                  </Button>
                )}
              </Card>
            ))}

            {carePlans.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No care plans found. Create one to get started.</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
