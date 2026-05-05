-- Update VitalFusion AI Dev manifest with new version and artifacts for Confidence Intelligence Layer & Accuracy Boosters
UPDATE gidc_module_manifests 
SET 
  version = '3.2.0',
  artifacts = jsonb_build_array(
    jsonb_build_object('artifactId', 'unified-biomarker-engine', 'type', 'pipeline', 'version', '3.1.0', 'riskLevel', 'medium'),
    jsonb_build_object('artifactId', 'confidence-intelligence-layer', 'type', 'pipeline', 'version', '1.0.0', 'riskLevel', 'medium'),
    jsonb_build_object('artifactId', 'accuracy-boosters-orchestrator', 'type', 'pipeline', 'version', '1.0.0', 'riskLevel', 'medium'),
    jsonb_build_object('artifactId', 'signal-quality-confidence', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'temporal-stability-index', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'physiological-coherence-engine', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'circadian-alignment-scoring', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'population-fit-confidence', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'biomarker-stability-governance', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'bayesian-confidence-calibration', 'type', 'model', 'version', '1.0.0', 'riskLevel', 'medium'),
    jsonb_build_object('artifactId', 'confidence-gating-guidance', 'type', 'rules', 'version', '1.0.0', 'riskLevel', 'low'),
    jsonb_build_object('artifactId', 'hr-correction-calibration', 'type', 'config', 'version', '1.1.0', 'riskLevel', 'medium'),
    jsonb_build_object('artifactId', 'vitalfusion-ui', 'type', 'ui', 'version', '3.2.0', 'riskLevel', 'low')
  ),
  last_updated = NOW()
WHERE module_id = 'vitalfusion-ai' AND environment = 'dev';