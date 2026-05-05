-- Seed GIDC module manifests with actual Forecura AI modules

-- VitalFusion AI (Dev) - Has enhancements
INSERT INTO public.gidc_module_manifests (module_id, module_name, environment, version, artifacts, feature_flags, validation_suites, last_updated)
VALUES (
  'vitalfusion-ai',
  'VitalFusion AI',
  'dev',
  '2.1.0',
  '[
    {"artifactId": "unified-biomarker-engine", "type": "pipeline", "version": "2.1.0", "riskLevel": "medium"},
    {"artifactId": "circadian-rhythm-module", "type": "pipeline", "version": "1.2.0", "riskLevel": "low"},
    {"artifactId": "hr-correction-engine", "type": "model", "version": "3.0.1", "riskLevel": "high"},
    {"artifactId": "spectral-analysis-panel", "type": "ui", "version": "1.5.0", "riskLevel": "low"},
    {"artifactId": "rai-calculation-module", "type": "pipeline", "version": "1.0.0", "riskLevel": "medium"}
  ]'::jsonb,
  ARRAY['circadian_rai_enabled', 'enhanced_hr_correction', 'spectral_analysis_v2'],
  ARRAY['vitals_accuracy_suite', 'biomarker_validation_suite', 'circadian_validation_suite'],
  NOW()
);

-- VitalFusion AI (Prod) - Older version
INSERT INTO public.gidc_module_manifests (module_id, module_name, environment, version, artifacts, feature_flags, validation_suites, last_updated)
VALUES (
  'vitalfusion-ai',
  'VitalFusion AI',
  'prod',
  '2.0.0',
  '[
    {"artifactId": "unified-biomarker-engine", "type": "pipeline", "version": "2.0.0", "riskLevel": "medium"},
    {"artifactId": "hr-correction-engine", "type": "model", "version": "2.5.0", "riskLevel": "high"},
    {"artifactId": "spectral-analysis-panel", "type": "ui", "version": "1.3.0", "riskLevel": "low"}
  ]'::jsonb,
  ARRAY['enhanced_hr_correction'],
  ARRAY['vitals_accuracy_suite', 'biomarker_validation_suite'],
  NOW() - INTERVAL '7 days'
);

-- TwinSphere (Dev)
INSERT INTO public.gidc_module_manifests (module_id, module_name, environment, version, artifacts, feature_flags, validation_suites, last_updated)
VALUES (
  'twinsphere',
  'TwinSphere',
  'dev',
  '1.3.0',
  '[
    {"artifactId": "digital-twin-engine", "type": "pipeline", "version": "1.3.0", "riskLevel": "high"},
    {"artifactId": "causal-graph-module", "type": "model", "version": "1.1.0", "riskLevel": "medium"},
    {"artifactId": "simulation-runner", "type": "pipeline", "version": "1.2.0", "riskLevel": "medium"},
    {"artifactId": "llm-report-generator", "type": "model", "version": "1.0.5", "riskLevel": "low"}
  ]'::jsonb,
  ARRAY['simulation_enabled', 'llm_reports_enabled'],
  ARRAY['twin_accuracy_suite', 'simulation_validation_suite'],
  NOW()
);

-- TwinSphere (Prod) - Same version (no delta)
INSERT INTO public.gidc_module_manifests (module_id, module_name, environment, version, artifacts, feature_flags, validation_suites, last_updated)
VALUES (
  'twinsphere',
  'TwinSphere',
  'prod',
  '1.3.0',
  '[
    {"artifactId": "digital-twin-engine", "type": "pipeline", "version": "1.3.0", "riskLevel": "high"},
    {"artifactId": "causal-graph-module", "type": "model", "version": "1.1.0", "riskLevel": "medium"},
    {"artifactId": "simulation-runner", "type": "pipeline", "version": "1.2.0", "riskLevel": "medium"},
    {"artifactId": "llm-report-generator", "type": "model", "version": "1.0.5", "riskLevel": "low"}
  ]'::jsonb,
  ARRAY['simulation_enabled', 'llm_reports_enabled'],
  ARRAY['twin_accuracy_suite', 'simulation_validation_suite'],
  NOW()
);

-- AI ECG (Dev) - New module not in prod
INSERT INTO public.gidc_module_manifests (module_id, module_name, environment, version, artifacts, feature_flags, validation_suites, last_updated)
VALUES (
  'ai-ecg',
  'AI ECG',
  'dev',
  '1.0.0',
  '[
    {"artifactId": "ecg-signal-processor", "type": "pipeline", "version": "1.0.0", "riskLevel": "high"},
    {"artifactId": "rhythm-classifier", "type": "model", "version": "1.0.0", "riskLevel": "high"},
    {"artifactId": "ecg-dashboard", "type": "ui", "version": "1.0.0", "riskLevel": "low"}
  ]'::jsonb,
  ARRAY['ecg_analysis_enabled'],
  ARRAY['ecg_accuracy_suite', 'rhythm_validation_suite'],
  NOW()
);

-- AI Respiratory (Research) - In research, not yet in dev or prod
INSERT INTO public.gidc_module_manifests (module_id, module_name, environment, version, artifacts, feature_flags, validation_suites, last_updated)
VALUES (
  'ai-respiratory',
  'AI Respiratory Dynamics',
  'research',
  '0.9.0',
  '[
    {"artifactId": "frde-engine", "type": "pipeline", "version": "0.9.0", "riskLevel": "high"},
    {"artifactId": "breath-pattern-analyzer", "type": "model", "version": "0.8.0", "riskLevel": "medium"},
    {"artifactId": "respiratory-dashboard", "type": "ui", "version": "0.9.0", "riskLevel": "low"}
  ]'::jsonb,
  ARRAY['frde_enabled'],
  ARRAY['respiratory_validation_suite'],
  NOW()
);

-- Seed delta cache with detected deltas
INSERT INTO public.gidc_delta_cache (source_module_id, source_environment, target_module_id, target_environment, has_delta, delta_artifacts, risk_level, last_checked_at)
VALUES (
  'vitalfusion-ai',
  'dev',
  'vitalfusion-ai',
  'prod',
  true,
  '[
    {"artifactId": "unified-biomarker-engine", "sourceVersion": "2.1.0", "targetVersion": "2.0.0", "changeType": "updated"},
    {"artifactId": "circadian-rhythm-module", "sourceVersion": "1.2.0", "targetVersion": null, "changeType": "new"},
    {"artifactId": "hr-correction-engine", "sourceVersion": "3.0.1", "targetVersion": "2.5.0", "changeType": "updated"},
    {"artifactId": "spectral-analysis-panel", "sourceVersion": "1.5.0", "targetVersion": "1.3.0", "changeType": "updated"},
    {"artifactId": "rai-calculation-module", "sourceVersion": "1.0.0", "targetVersion": null, "changeType": "new"}
  ]'::jsonb,
  'high',
  NOW()
);

-- AI ECG has no prod target (new module)
INSERT INTO public.gidc_delta_cache (source_module_id, source_environment, target_module_id, target_environment, has_delta, delta_artifacts, risk_level, last_checked_at)
VALUES (
  'ai-ecg',
  'dev',
  'ai-ecg',
  'prod',
  true,
  '[
    {"artifactId": "ecg-signal-processor", "sourceVersion": "1.0.0", "targetVersion": null, "changeType": "new"},
    {"artifactId": "rhythm-classifier", "sourceVersion": "1.0.0", "targetVersion": null, "changeType": "new"},
    {"artifactId": "ecg-dashboard", "sourceVersion": "1.0.0", "targetVersion": null, "changeType": "new"}
  ]'::jsonb,
  'high',
  NOW()
);

-- TwinSphere has no delta (in sync)
INSERT INTO public.gidc_delta_cache (source_module_id, source_environment, target_module_id, target_environment, has_delta, delta_artifacts, risk_level, last_checked_at)
VALUES (
  'twinsphere',
  'dev',
  'twinsphere',
  'prod',
  false,
  '[]'::jsonb,
  'low',
  NOW()
);