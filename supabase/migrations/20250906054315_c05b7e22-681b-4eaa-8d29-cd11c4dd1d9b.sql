-- FINAL BATCH: Fix remaining SECURITY DEFINER functions

-- Fix remaining AI/ML functions
ALTER FUNCTION public.get_ai_service_permissions() SET search_path = public, auth;
ALTER FUNCTION public.update_metabolic_drift_assessments_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_neurovascular_profiles_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_frailty_assessments_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_burnout_assessments_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_remote_health_scans_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_orchestration_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_service_tab_permissions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_biomarker_red_flags_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_proprietary_measurement_results_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_risk_score_history_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_service_permissions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_spectral_scan_data_updated_at() SET search_path = public, auth;

-- Fix assessment and cognitive functions
ALTER FUNCTION public.update_cognitive_assessment_questions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_user_assessment_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_elderly_agents_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_agent_executions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_multimodal_assessment_results_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_circadian_updated_at() SET search_path = public, auth;

-- Fix LLM and training functions
ALTER FUNCTION public.update_ecg_llm_finetuning_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_llm_training_data_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ecg_llm_evaluations_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_disease_progression_settings_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_symptom_assessments_prescreening_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_role_permissions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.set_risk_assessments_timestamp() SET search_path = public, auth;

-- Fix SkinGPT functions
ALTER FUNCTION public.update_skingpt_llm_finetuning_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_skingpt_llm_training_data_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_skingpt_inference_results_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_skingpt_clinician_feedback_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_provider_information_updated_at() SET search_path = public, auth;

-- Fix health data functions
ALTER FUNCTION public.update_family_history_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_apollo_cvd_data_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_prescreen_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_social_history_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_symptom_trends() SET search_path = public, auth;
ALTER FUNCTION public.get_symptom_insights(uuid) SET search_path = public, auth;

-- Fix GraceLink Phi4 functions
ALTER FUNCTION public.update_gracelink_phi4_finetuning_sessions_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_gracelink_phi4_training_data_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_gracelink_phi4_inference_results_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_gracelink_phi4_agent_configs_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_neuropsych_llm_tuning_sessions_updated_at() SET search_path = public, auth;

-- Fix health and lifestyle functions
ALTER FUNCTION public.update_health_prescreening_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_profiles_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.get_region_languages(app_region) SET search_path = public, auth;
ALTER FUNCTION public.update_copd_data_inputs_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_copd_risk_scores_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_aibvm_updated_at_column() SET search_path = public, auth;
ALTER FUNCTION public.update_symptom_assessments_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_lifestyle_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_occupation_environment_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_neuropsych_index_reference_ranges_updated_at() SET search_path = public, auth;
ALTER FUNCTION public.update_ai_document_intelligence_updated_at() SET search_path = public, auth;