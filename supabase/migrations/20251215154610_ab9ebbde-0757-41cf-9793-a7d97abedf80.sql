-- Update VitalFusion AI Dev manifest with Respiratory Dynamics module
UPDATE gidc_module_manifests 
SET 
  version = '3.3.0',
  artifacts = jsonb_build_array(
    jsonb_build_object('artifactId', 'unified-biomarker-engine', 'type', 'pipeline', 'version', '3.1.0', 'riskLevel', 'medium'),
    jsonb_build_object('artifactId', 'confidence-intelligence-layer', 'type', 'pipeline', 'version', '1.0.0', 'riskLevel', 'medium'),
    jsonb_build_object('artifactId', 'accuracy-boosters-orchestrator', 'type', 'pipeline', 'version', '1.0.0', 'riskLevel', 'medium'),
    jsonb_build_object('artifactId', 'respiratory-dynamics-module', 'type', 'pipeline', 'version', '1.0.0', 'riskLevel', 'medium'),
    jsonb_build_object('artifactId', 'respiratory-signal-extraction', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'respiratory-rate-estimation', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'respiratory-effort-index', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'breath-variability-analyzer', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'cardiopulmonary-coherence', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'temporal-respiratory-governance', 'type', 'rules', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'respiratory-confidence-integration', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'signal-quality-confidence', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'temporal-stability-index', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'physiological-coherence-engine', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'hr-correction-calibration', 'type', 'config', 'version', '1.1.0', 'riskLevel', 'medium'),
    jsonb_build_object('artifactId', 'vitalfusion-ui', 'type', 'ui', 'version', '3.3.0', 'riskLevel', 'low')
  ),
  last_updated = NOW()
WHERE module_id = 'vitalfusion-ai' AND environment = 'dev';