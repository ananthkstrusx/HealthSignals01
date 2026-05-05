
export type SpecializedAgentCategory = 
  | 'safety_monitor'
  | 'behavioral_activator' 
  | 'mental_wellness_companion'
  | 'cultural_nudge_engine'
  | 'ux_personalizer'
  | 'engagement_relay';

export interface SpecializedAgent {
  id: string;
  name: string;
  category: SpecializedAgentCategory;
  prompt: string;
  description: string;
  isActive: boolean;
  targetDemographic?: string[];
  culturalContext?: string;
  languages?: string[];
  familyEngagement?: boolean;
  safetyLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface ElderlyAgent extends SpecializedAgent {
  fallRiskThreshold?: number;
  medicationSchedule?: boolean;
  cognitiveLevel?: 'mild' | 'moderate' | 'advanced';
}

export interface FaithBasedAgent extends SpecializedAgent {
  religiousContext: 'islamic' | 'christian' | 'hindu' | 'buddhist' | 'jewish' | 'other';
  prayerReminders?: boolean;
  scripturalContent?: boolean;
  culturalSensitivity: 'high' | 'strict';
}

export interface FamilyAgent extends SpecializedAgent {
  privacyLevel: 'basic' | 'moderate' | 'strict';
  consentRequired: boolean;
  updateFrequency: 'realtime' | 'daily' | 'weekly';
  familyMembers?: string[];
}
