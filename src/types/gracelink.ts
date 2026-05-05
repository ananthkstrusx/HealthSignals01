
export interface GraceLinkPhi4FineTuningSession {
  id: string;
  user_id: string;
  session_name: string;
  training_status: 'initializing' | 'training' | 'validating' | 'completed' | 'failed' | 'paused';
  model_config: Record<string, any>;
  training_config: Record<string, any>;
  dataset_config: Record<string, any>;
  nudging_specialization: 'anticipatory' | 'cultural' | 'faith_based' | 'kin_engagement' | 'multilingual';
  cultural_context: Record<string, any>;
  safety_alignment: Record<string, any>;
  current_epoch: number;
  total_epochs: number;
  training_progress: number;
  training_loss?: number;
  validation_loss?: number;
  reasoning_accuracy?: number;
  interpretability_score?: number;
  safety_score?: number;
  edge_deployment_ready: boolean;
  model_artifacts: Record<string, any>;
  started_at?: string;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface GraceLinkPhi4TrainingData {
  id: string;
  user_id: string;
  session_id?: string;
  data_type: 'biometric_signals' | 'behavioral_patterns' | 'cultural_context' | 'faith_based_content' | 'multilingual_content';
  signal_data: Record<string, any>;
  nudge_examples: Record<string, any>;
  reward_patterns: Record<string, any>;
  cultural_adaptations: Record<string, any>;
  faith_sensitivity: Record<string, any>;
  kin_engagement_rules: Record<string, any>;
  language_variants: Record<string, any>;
  chain_of_thought_examples: Record<string, any>;
  summary_blocks: Record<string, any>;
  compliance_metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface GraceLinkPhi4InferenceResult {
  id: string;
  user_id: string;
  session_id?: string;
  trigger_signals: Record<string, any>;
  generated_nudge: Record<string, any>;
  cultural_adaptation: Record<string, any>;
  faith_contextualization: Record<string, any>;
  kin_engagement_data: Record<string, any>;
  multilingual_variants: Record<string, any>;
  chain_of_thought_reasoning: Record<string, any>;
  summary_blocks: Record<string, any>;
  interpretability_data: Record<string, any>;
  safety_assessment: Record<string, any>;
  compliance_verification: Record<string, any>;
  edge_deployment_metadata: Record<string, any>;
  confidence_score?: number;
  reasoning_score?: number;
  cultural_sensitivity_score?: number;
  safety_alignment_score?: number;
  user_response?: 'accepted' | 'ignored' | 'deferred' | 'customized';
  feedback_data: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface GraceLinkPhi4AgentConfig {
  id: string;
  user_id: string;
  agent_name: string;
  agent_type: 'anticipatory_nudger' | 'cultural_adapter' | 'faith_counselor' | 'kin_coordinator' | 'multilingual_composer';
  phi4_model_config: Record<string, any>;
  reasoning_parameters: Record<string, any>;
  cultural_settings: Record<string, any>;
  faith_alignment: Record<string, any>;
  language_preferences: Record<string, any>;
  safety_constraints: Record<string, any>;
  edge_deployment_config: Record<string, any>;
  prompt_templates: Record<string, any>;
  response_patterns: Record<string, any>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Phi4ModelConfig {
  parameters: number;
  context_length: number;
  architecture: 'dense_transformer';
  reasoning_mode: 'chain_of_thought' | 'summary_blocks' | 'hybrid';
  safety_level: 'strict' | 'moderate' | 'permissive';
  edge_deployment: boolean;
  gguf_format: boolean;
  onnx_format: boolean;
}

export interface NudgingScenario {
  trigger_type: 'biometric' | 'behavioral' | 'environmental' | 'temporal';
  signal_data: Record<string, any>;
  user_context: Record<string, any>;
  cultural_preferences: Record<string, any>;
  faith_context?: Record<string, any>;
  kin_involvement: boolean;
  preferred_languages: string[];
}

export interface AnticipatedNudge {
  id: string;
  message: string;
  tone: 'gentle' | 'encouraging' | 'spiritual' | 'gamified';
  modality: 'text' | 'audio' | 'visual' | 'haptic';
  timing: string;
  cultural_adaptation: Record<string, any>;
  faith_contextualization?: Record<string, any>;
  kin_notification: boolean;
  expected_response: string;
  fallback_strategy: string;
}
