/**
 * AcuVital One - Synthetic Data Generation & Confidence Enhancement Engine
 * Main export file
 */

// Types
export * from './types';

// Module 1: Synthetic rPPG Signal Generator
export { SyntheticRPPGGenerator, syntheticRPPGGenerator } from './rppgSignalGenerator';

// Module 2: Video Domain Synthesis Layer
export { VideoDomainSynthesizer, videoDomainSynthesizer } from './videoDomainSynthesis';

// Module 3: Skin Reflectance Augmentation
export { SkinReflectanceAugmenter, skinReflectanceAugmenter } from './skinReflectanceAugmentation';

// Module 4: Motion-Conditioned Augmentation
export { MotionAugmenter, motionAugmenter } from './motionAugmentation';

// Module 5: Biomarker Feature-Space Synthesis
export { BiomarkerFeatureSynthesizer, biomarkerFeatureSynthesizer } from './biomarkerFeatureSynthesis';

// Module 6: Digital Twin Trajectory Synthesis
export { TwinTrajectorySynthesizer, twinTrajectorySynthesizer } from './twinTrajectorySynthesis';

// Module 7: Confidence Engineering
export { ConfidenceEngineer, confidenceEngineer } from './confidenceEngineering';

// Module 8: Consensus Modeling
export { ConsensusModeler, consensusModeler } from './consensusModeling';

// Module 9: Governance & Auditability
export { GovernanceManager, governanceManager } from './governanceAuditability';

// Local imports for orchestrator (avoiding require())
import { syntheticRPPGGenerator } from './rppgSignalGenerator';
import { videoDomainSynthesizer } from './videoDomainSynthesis';
import { skinReflectanceAugmenter } from './skinReflectanceAugmentation';
import { motionAugmenter } from './motionAugmentation';
import { biomarkerFeatureSynthesizer } from './biomarkerFeatureSynthesis';
import { confidenceEngineer } from './confidenceEngineering';
import { governanceManager } from './governanceAuditability';

/**
 * Orchestrator for complete synthetic pipeline
 */
export class SyntheticPipelineOrchestrator {
  generateCompleteSample() {
    // Generate rPPG signal
    const rppgOutput = syntheticRPPGGenerator.generate();
    
    // Generate video frames
    const videoFrames = videoDomainSynthesizer.synthesizeFrames(rppgOutput);
    
    // Apply skin reflectance augmentation
    const skinAugmentation = skinReflectanceAugmenter.augmentChannels(
      rppgOutput.timeSeries,
      rppgOutput.timeSeries.map(v => v * 0.9),
      rppgOutput.timeSeries.map(v => v * 0.8)
    );
    
    // Apply motion augmentation
    const motionAugmentation = motionAugmenter.augmentFrames(rppgOutput.timeSeries.length);
    
    // Generate biomarker features (categorical only)
    const biomarkerFeatures = biomarkerFeatureSynthesizer.generate();
    
    // Compute confidence
    const confidence = confidenceEngineer.compute({
      signalQuality: {
        snr: rppgOutput.qualityScore * 25,
        motionArtifact: motionAugmentation.overallMotionScore,
        illuminationStability: 0.85,
      },
      stability: {
        temporalConsistency: 0.9,
        baselineDeviation: 0.1,
      },
      modelOutputs: [0.82, 0.85, 0.81, 0.84, 0.83],
      demographicFit: {
        fitzpatrickType: 3,
        ageGroup: '31-45',
        representationScore: 0.88,
      },
    });
    
    // Log to governance
    governanceManager.logAudit({
      action: 'generate',
      entityType: 'dataset',
      entityId: rppgOutput.id,
      metadata: {
        type: 'complete_sample',
        confidence: confidence.finalConfidence,
        riskBand: biomarkerFeatures.riskBand,
      },
      complianceTags: ['fda'],
    });
    
    return {
      rppg: rppgOutput,
      video: { frameCount: videoFrames.length, stats: videoDomainSynthesizer.getStatistics(videoFrames) },
      skinAugmentation,
      motionAugmentation,
      biomarkerFeatures,
      confidence,
    };
  }
}

export const syntheticPipelineOrchestrator = new SyntheticPipelineOrchestrator();
