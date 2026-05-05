
import { supabase } from '@/integrations/supabase/client';
import type { SpecializedAgent } from '@/types/specializedAgents';
import { createBehavioralNudge } from './behavioralEconomicsService';

export class SpecializedAgentsService {
  static async getActiveAgents(): Promise<SpecializedAgent[]> {
    // Mock specialized agents data
    const mockAgents: SpecializedAgent[] = [
      {
        id: 'fall-sentinel',
        name: 'Fall Sentinel',
        category: 'safety_monitor',
        prompt: 'Monitor elderly patients for fall risk indicators and provide immediate alerts.',
        description: 'AI agent that monitors gait patterns, balance metrics, and environmental hazards to prevent falls in elderly patients.',
        isActive: true,
        targetDemographic: ['elderly', 'mobility_impaired'],
        safetyLevel: 'critical',
        languages: ['en', 'es'],
        familyEngagement: true
      },
      {
        id: 'medi-track',
        name: 'MediTrack Assistant',
        category: 'behavioral_activator',
        prompt: 'Provide medication reminders and track adherence patterns for better health outcomes.',
        description: 'Intelligent medication management system that sends personalized reminders and tracks compliance patterns.',
        isActive: true,
        targetDemographic: ['chronic_conditions', 'elderly'],
        safetyLevel: 'high',
        languages: ['en', 'es', 'fr'],
        familyEngagement: true
      },
      {
        id: 'mind-bloom',
        name: 'Mind Bloom',
        category: 'mental_wellness_companion',
        prompt: 'Provide cognitive stimulation and emotional support for mental wellness.',
        description: 'AI companion focused on cognitive health, providing brain exercises and emotional support.',
        isActive: true,
        targetDemographic: ['elderly', 'dementia_risk'],
        safetyLevel: 'medium',
        languages: ['en', 'es', 'zh'],
        familyEngagement: true
      },
      {
        id: 'noor-guide',
        name: 'Noor Guide',
        category: 'cultural_nudge_engine',
        prompt: 'Provide culturally sensitive health guidance integrated with Islamic practices.',
        description: 'Cultural health companion that respects Islamic traditions while promoting health behaviors.',
        isActive: true,
        targetDemographic: ['muslim_patients'],
        culturalContext: 'Islamic',
        safetyLevel: 'high',
        languages: ['en', 'ar', 'ur'],
        familyEngagement: true
      },
      {
        id: 'lingua-care',
        name: 'LinguaCare',
        category: 'ux_personalizer',
        prompt: 'Adapt user interface and communication based on language preferences and cultural context.',
        description: 'Multilingual health interface that personalizes communication style and cultural references.',
        isActive: true,
        targetDemographic: ['non_english_speakers'],
        safetyLevel: 'low',
        languages: ['en', 'es', 'zh', 'hi', 'ar', 'fr'],
        familyEngagement: false
      },
      {
        id: 'care-circle',
        name: 'Care Circle',
        category: 'engagement_relay',
        prompt: 'Facilitate family engagement and communication in patient care coordination.',
        description: 'Family engagement platform that coordinates care communication and updates across family members.',
        isActive: true,
        targetDemographic: ['family_caregivers'],
        safetyLevel: 'medium',
        languages: ['en', 'es', 'zh'],
        familyEngagement: true
      }
    ];

    return mockAgents;
  }

  static async createSpecializedNudge(agentId: string, context: string): Promise<any> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('Authentication required');
      }

      const agent = await this.getAgentById(agentId);
      if (!agent) {
        throw new Error('Agent not found');
      }

      const nudgeData = {
        user_id: user.id,
        title: `${agent.name} Alert`,
        message: `${agent.name} has detected: ${context}. Please review and take appropriate action.`,
        nudge_type: 'reminder' as const,
        fogg_prompt_type: 'signal' as const,
        motivation_score: 6,
        ability_score: 7,
        trigger_effectiveness: 8,
        behavioral_model: {
          model: 'fogg' as const,
          parameters: {
            agent_id: agentId,
            context: context,
            safety_level: agent.safetyLevel,
            personalization: true
          }
        },
        status: 'delivered' as const,
        action_required: 'review_alert'
      };

      const result = await createBehavioralNudge(nudgeData);
      console.log('Specialized nudge created:', result);
      
      return result;
    } catch (error) {
      console.error('Error creating specialized nudge:', error);
      throw error;
    }
  }

  /**
   * Send AI-generated nudges to one or more seniors with faith-based filtering
   */
  static async createAgenticNudgeForSeniors(
    agentId: string, 
    seniorIds: string[], 
    context: string
  ): Promise<any> {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      
      if (authError || !user) {
        throw new Error('Authentication required');
      }

      const agent = await this.getAgentById(agentId);
      if (!agent) {
        throw new Error('Agent not found');
      }

      // Call edge function to generate and send nudges
      const { data, error } = await supabase.functions.invoke('agentic-senior-nudge', {
        body: {
          agentId,
          seniorIds,
          context,
          agentPrompt: agent.prompt,
          agentName: agent.name,
          culturalContext: agent.culturalContext,
        },
      });

      if (error) throw error;

      console.log('Agentic nudges sent:', data);
      return data;
    } catch (error) {
      console.error('Error creating agentic nudges:', error);
      throw error;
    }
  }

  static async getAgentById(agentId: string): Promise<SpecializedAgent | null> {
    const agents = await this.getActiveAgents();
    return agents.find(agent => agent.id === agentId) || null;
  }
}
