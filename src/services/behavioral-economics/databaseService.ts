
import { supabase } from '@/integrations/supabase/client';
import type { BehavioralNudge, BehavioralResponse, TeamReward } from './types';

// Service functions for database operations
export const createBehavioralNudge = async (nudge: Omit<BehavioralNudge, 'id'>): Promise<BehavioralNudge | null> => {
  try {
    console.log('Creating behavioral nudge with data:', nudge);
    
    const { data, error } = await supabase
      .from('ai_nudges')
      .insert({
        user_id: nudge.user_id,
        title: nudge.title,
        message: nudge.message,
        nudge_type: nudge.nudge_type,
        fogg_prompt_type: nudge.fogg_prompt_type,
        motivation_score: nudge.motivation_score,
        ability_score: nudge.ability_score,
        trigger_effectiveness: nudge.trigger_effectiveness,
        behavioral_model: nudge.behavioral_model,
        status: nudge.status,
        action_required: nudge.action_required || null
      })
      .select()
      .single();

    if (error) {
      console.error('Database error creating nudge:', error);
      throw error;
    }
    
    console.log('Nudge created successfully:', data);
    return data as unknown as BehavioralNudge;
  } catch (error) {
    console.error('Error creating behavioral nudge:', error);
    return null;
  }
};

export const recordBehavioralResponse = async (response: BehavioralResponse): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('behavioral_nudge_responses')
      .insert(response);

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error recording behavioral response:', error);
    return false;
  }
};

export const createTeamReward = async (reward: Omit<TeamReward, 'id'>): Promise<TeamReward | null> => {
  try {
    // First, get the current user's organization_id
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('organization_id')
      .eq('id', user.id)
      .single();

    if (profileError) {
      console.error('Error fetching user profile:', profileError);
      throw new Error('Could not fetch user profile');
    }

    if (!profile?.organization_id) {
      throw new Error('User does not have an organization assigned. Please contact your administrator.');
    }

    console.log('Creating team reward with organization_id:', profile.organization_id);

    const { data, error } = await supabase
      .from('team_rewards')
      .insert({
        organization_id: profile.organization_id,
        title: reward.title,
        description: reward.description,
        reward_type: reward.reward_type,
        value: reward.value,
        behavioral_trigger: reward.behavioral_trigger,
        motivation_type: reward.motivation_type,
        reward_frequency: reward.reward_frequency,
        effectiveness_metrics: reward.effectiveness_metrics,
        status: 'pending',
      })
      .select()
      .single();

    if (error) {
      console.error('Database error creating team reward:', error);
      throw error;
    }
    
    console.log('Team reward created successfully:', data);
    return data as unknown as TeamReward;
  } catch (error) {
    console.error('Error creating team reward:', error);
    throw error;
  }
};

export const calculateNudgeEffectiveness = async (nudgeId: string): Promise<number> => {
  try {
    const { data, error } = await supabase
      .rpc('calculate_nudge_effectiveness', { p_nudge_id: nudgeId });

    if (error) throw error;
    return data || 0;
  } catch (error) {
    console.error('Error calculating nudge effectiveness:', error);
    return 0;
  }
};
