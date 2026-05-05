
import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { useSecurePermissions } from '@/hooks/useSecurePermissions';
import { formSchema, FormValues } from './CreateNudgeFormSchema';
import { BehavioralNudgeGenerator, FoggBehaviorModel, createBehavioralNudge } from '@/services/behavioralEconomicsService';

export const useCreateNudgeLogic = (
  open: boolean,
  onOpenChange: (open: boolean) => void,
  onNudgeCreated: () => void
) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { hasRole } = useSecurePermissions(user?.id);
  const [foggConfig, setFoggConfig] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('basic');
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nudge_type: 'reminder',
      title: '',
      message: '',
      action_required: '',
      action_complexity: 'medium',
      timing_preference: 'optimal',
    },
  });

  // Check if user is super user
  const isSuperUser = hasRole('super_user');

  // Fetch patients: super users see all enrolled seniors, care team sees only their assigned seniors
  const { data: users = [] } = useQuery({
    queryKey: ['senior-care-nudge-patients', user?.id, isSuperUser],
    queryFn: async () => {
      if (!user?.id) return [];
      
      try {
        if (isSuperUser) {
          // Super users can see ALL enrolled seniors
          const { data: allSeniors, error: seniorsError } = await supabase
            .from('senior_consent_management')
            .select('senior_id, senior_name, consent_status')
            .eq('consent_status', 'approved')
            .order('senior_name', { ascending: true });
            
          if (seniorsError) {
            console.error('Error fetching all seniors:', seniorsError);
            toast({
              variant: "destructive",
              title: "Error fetching seniors",
              description: seniorsError.message,
            });
            return [];
          }
          
          return (allSeniors || []).map(senior => ({
            id: senior.senior_id,
            first_name: senior.senior_name || 'Unknown',
            last_name: '' // Senior name is stored as full name
          }));
        } else {
          // Regular care team members only see their assigned seniors
          const { data: careTeamData, error: teamError } = await supabase
            .from('senior_care_team')
            .select(`
              senior_id,
              can_view_health_data
            `)
            .eq('care_provider_id', user.id)
            .eq('can_view_health_data', true);
            
          if (teamError) {
            console.error('Error fetching care team:', teamError);
            toast({
              variant: "destructive",
              title: "Error fetching assigned seniors",
              description: teamError.message,
            });
            return [];
          }

          if (!careTeamData || careTeamData.length === 0) {
            return [];
          }

          const seniorIds = careTeamData.map(ct => ct.senior_id);

          // Get senior details from consent management
          const { data: seniors, error: seniorsError } = await supabase
            .from('senior_consent_management')
            .select('senior_id, senior_name, consent_status')
            .in('senior_id', seniorIds)
            .eq('consent_status', 'approved')
            .eq('caregiver_id', user.id)
            .order('senior_name', { ascending: true });
            
          if (seniorsError) {
            console.error('Error fetching seniors:', seniorsError);
            toast({
              variant: "destructive",
              title: "Error fetching senior details",
              description: seniorsError.message,
            });
            return [];
          }
          
          // Format for the selector
          return (seniors || []).map(senior => ({
            id: senior.senior_id,
            first_name: senior.senior_name || 'Unknown',
            last_name: '' // Senior name is stored as full name in senior_consent_management
          }));
        }
      } catch (error) {
        console.error('Unexpected error fetching seniors:', error);
        return [];
      }
    },
    enabled: open && !!user?.id
  });

  const watchedValues = form.watch();

  const motivationScore = foggConfig?.motivationScore || 
    BehavioralNudgeGenerator.generateMotivationScore({}, watchedValues.nudge_type);
  
  const abilityScore = foggConfig?.abilityScore || 
    BehavioralNudgeGenerator.generateAbilityScore(watchedValues.action_complexity);
  
  const triggerScore = BehavioralNudgeGenerator.generateTriggerEffectiveness(
    'push_notification',
    watchedValues.timing_preference
  );

  const behaviorProbability = FoggBehaviorModel.calculateBehaviorProbability(
    motivationScore,
    abilityScore,
    triggerScore
  );

  const promptType = foggConfig?.promptType || 
    FoggBehaviorModel.determineOptimalPromptType(motivationScore, abilityScore);

  useEffect(() => {
    if (foggConfig?.suggestedMessage && !form.getValues('message')) {
      form.setValue('message', foggConfig.suggestedMessage);
    }
  }, [foggConfig, form]);

  const onSubmit = async (values: FormValues) => {
    try {
      console.log('Submitting nudge with values:', values);
      
      // Validate required fields
      if (!values.user_id) {
        toast({
          variant: "destructive",
          title: "Validation Error",
          description: "Please select a user",
        });
        return;
      }

      if (!values.title || !values.message) {
        toast({
          variant: "destructive",
          title: "Validation Error", 
          description: "Title and message are required",
        });
        return;
      }

      // Prepare the nudge data with proper typing
      const nudgeData = {
        user_id: values.user_id,
        nudge_type: values.nudge_type as 'reminder' | 'encouragement' | 'milestone' | 'education',
        title: values.title.trim(),
        message: values.message.trim(),
        action_required: values.action_required?.trim() || null,
        fogg_prompt_type: promptType as 'facilitator' | 'signal' | 'spark',
        motivation_score: motivationScore,
        ability_score: abilityScore,
        trigger_effectiveness: triggerScore,
        behavioral_model: {
          model: 'fogg' as const,
          parameters: {
            timing: values.timing_preference,
            complexity: values.action_complexity,
            prompt_strategy: foggConfig?.strategy?.strategy || 'default',
          },
        },
        status: 'pending' as const,
      };

      console.log('Creating nudge with data:', nudgeData);

      const result = await createBehavioralNudge(nudgeData);
      
      if (!result) {
        throw new Error('Failed to create nudge - no data returned');
      }

      console.log('Nudge created successfully:', result);
      
      toast({
        title: "Behavioral Nudge Created",
        description: `${promptType.toUpperCase()} nudge created with ${behaviorProbability.toFixed(1)}% predicted effectiveness`,
      });
      
      form.reset();
      setFoggConfig(null);
      onOpenChange(false);
      onNudgeCreated();
      
    } catch (error: any) {
      console.error('Error creating nudge:', error);
      toast({
        variant: "destructive",
        title: "Failed to Create Nudge",
        description: error.message || 'An unexpected error occurred while creating the nudge',
      });
    }
  };

  return {
    form,
    users,
    foggConfig,
    setFoggConfig,
    activeTab,
    setActiveTab,
    watchedValues,
    onSubmit,
  };
};
