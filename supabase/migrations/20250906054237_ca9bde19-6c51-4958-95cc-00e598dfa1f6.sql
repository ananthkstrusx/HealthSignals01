-- CONTINUE FIXING REMAINING SECURITY DEFINER FUNCTIONS
-- Fix remaining functions with missing search_path

-- Fix trigger functions
ALTER FUNCTION public.update_asd_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_wellbeing_scores_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_wellbeing_weight_configs_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_synthetic_speech_training_data_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_speech_analysis_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_biomarker_risk_assessments_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_neuropsych_behavioral_analysis_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_neuropsychiatric_assessments_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_preprocessing_configs_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_representation_models_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_classification_configs_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_postprocessing_configs_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_enhanced_ecg_analyses_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_image_analyses_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_live_feed_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_ml_training_configs_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_ml_training_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_model_evaluations_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_body_area_mappings_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_eye_analyses_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_multimodal_eye_recordings_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_consolidated_ai_eye_results_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_synthetic_biomarker_training_data_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_organization_management_settings_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_organization_access_permissions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_real_world_validation_data_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_synergetics_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_biomarker_ml_training_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_enhanced_vitals_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_advanced_biomarkers_updated_at() SET search_path = public, auth;

-- Fix consent and history functions
ALTER FUNCTION public.check_and_expire_consents() SET search_path = public, auth;
ALTER FUNCTION public.log_encounter_changes() SET search_path = public, auth;

-- Fix more analysis functions
ALTER FUNCTION public.update_comprehensive_risk_analysis_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_biomarker_visualization_preferences_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_hybrid_diabetes_screening_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_pytorch_tables_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_agentic_workflow_results_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_agentic_cognitive_workflows_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_agentic_cognitive_workflow_steps_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_agentic_cognitive_results_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_pulmonary_reference_ranges_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_neuropsych_speech_analysis_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_synthetic_neuropsych_training_data_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_patient_cognitive_profiles_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_patient_summaries_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ml_finetuning_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_user_activities_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_biomarker_sdk_settings_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_biomarker_sdk_executions_updated_at() SET search_path = public, auth;

-- Fix nudging and behavioral functions
ALTER FUNCTION public.log_nudge_status_change() SET search_path = public, auth;
ALTER FUNCTION public.log_reward_status_change() SET search_path = public, auth;
ALTER FUNCTION public.calculate_nudge_effectiveness(uuid) SET search_path = public, auth;
ALTER FUNCTION public.update_nudge_effectiveness() SET search_path = public, auth;