
export interface BehavioralNudge {
  id?: string;
  user_id: string;
  title: string;
  message: string;
  nudge_type: 'reminder' | 'encouragement' | 'milestone' | 'education';
  fogg_prompt_type: 'facilitator' | 'signal' | 'spark';
  motivation_score: number; // 1-10
  ability_score: number; // 1-10
  trigger_effectiveness: number; // 1-10
  behavioral_model: {
    model: 'fogg';
    parameters: {
      timing?: string;
      frequency?: string;
      personalization?: boolean;
      prompt_strategy?: string;
      complexity?: string;
    };
  };
  effectiveness_score?: number;
  status: 'pending' | 'delivered' | 'acknowledged' | 'completed' | 'ignored';
  action_required?: string | null;
}

export interface BehavioralResponse {
  nudge_id: string;
  user_id: string;
  response_type: 'acknowledged' | 'completed' | 'dismissed' | 'ignored';
  motivation_level: number;
  ability_level: number;
  response_time_seconds?: number;
  behavioral_context?: Record<string, any>;
}

export interface TeamReward {
  id?: string;
  organization_id: string;
  title: string;
  description?: string;
  reward_type: 'badge' | 'credit' | 'financial' | 'educational' | 'recognition';
  value?: number;
  behavioral_trigger: {
    type: 'achievement' | 'milestone' | 'social_proof' | 'competition';
    timing: 'immediate' | 'delayed' | 'variable';
    social_proof: boolean;
  };
  motivation_type: 'intrinsic' | 'extrinsic' | 'mixed';
  reward_frequency: 'fixed' | 'variable' | 'intermittent';
  effectiveness_metrics: {
    engagement_score: number;
    completion_rate: number;
  };
}
