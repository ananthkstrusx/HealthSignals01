/**
 * AcuVital Training Data Provenance Tracker
 * 
 * Audit trail for all training data sources
 * Ensures strict separation from legacy AI data
 */

import { 
  ACUVITAL_ALLOWED_TRAINING_SOURCES,
  ACUVITAL_FORBIDDEN_DATA_SOURCES,
  BORROWED_BEHAVIORAL_PATTERNS,
  isDataSourceAllowed,
  type TrainingDataSource,
  type TrainingDataProvenanceRecord,
} from '@/config/acuvitalTrainingData.config';

// In-memory provenance log (in production, this would be a database table)
const provenanceLog: TrainingDataProvenanceRecord[] = [];

export class TrainingDataProvenance {
  /**
   * Validate and log a data source usage
   */
  static validateAndLogSource(
    sourceName: string,
    sourceType: TrainingDataSource['type'],
    modelName: string,
    recordsSampled: number,
    consentVerified: boolean,
    approvedBy?: string
  ): { allowed: boolean; record?: TrainingDataProvenanceRecord; violation?: string } {
    // Check if source is allowed
    if (!isDataSourceAllowed(sourceName)) {
      return {
        allowed: false,
        violation: `Data source "${sourceName}" is forbidden. It matches a legacy or restricted data pattern.`,
      };
    }

    // Create provenance record
    const record: TrainingDataProvenanceRecord = {
      sourceId: crypto.randomUUID(),
      sourceName,
      sourceType,
      usedForModel: modelName,
      usedAt: new Date(),
      recordsSampled,
      consentVerified,
      approvedBy,
    };

    // Log the usage
    provenanceLog.push(record);

    console.log('📋 Training data provenance recorded:', {
      source: sourceName,
      type: sourceType,
      model: modelName,
      records: recordsSampled,
    });

    return { allowed: true, record };
  }

  /**
   * Get full provenance log
   */
  static getProvenanceLog(): TrainingDataProvenanceRecord[] {
    return [...provenanceLog];
  }

  /**
   * Get provenance summary for compliance reporting
   */
  static getComplianceSummary(): TrainingDataComplianceSummary {
    const summary: TrainingDataComplianceSummary = {
      totalSources: provenanceLog.length,
      byType: {
        public_dataset: 0,
        synthetic: 0,
        deidentified: 0,
        opt_in_pilot: 0,
      },
      totalRecordsSampled: 0,
      consentVerifiedCount: 0,
      forbiddenSourcesBlocked: ACUVITAL_FORBIDDEN_DATA_SOURCES.length,
      borrowedBehaviors: BORROWED_BEHAVIORAL_PATTERNS.length,
      lastUpdated: new Date(),
    };

    for (const record of provenanceLog) {
      summary.byType[record.sourceType]++;
      summary.totalRecordsSampled += record.recordsSampled;
      if (record.consentVerified) {
        summary.consentVerifiedCount++;
      }
    }

    return summary;
  }

  /**
   * Get list of approved training sources
   */
  static getApprovedSources(): typeof ACUVITAL_ALLOWED_TRAINING_SOURCES {
    return ACUVITAL_ALLOWED_TRAINING_SOURCES;
  }

  /**
   * Get list of forbidden sources
   */
  static getForbiddenSources(): readonly string[] {
    return ACUVITAL_FORBIDDEN_DATA_SOURCES;
  }

  /**
   * Get list of borrowed behavioral patterns (logic only, not data)
   */
  static getBorrowedBehaviors(): readonly string[] {
    return BORROWED_BEHAVIORAL_PATTERNS;
  }

  /**
   * Validate that a model hasn't been trained on forbidden data
   */
  static validateModelProvenance(modelName: string): { valid: boolean; issues: string[] } {
    const issues: string[] = [];
    
    // Check all records for this model
    const modelRecords = provenanceLog.filter(r => r.usedForModel === modelName);
    
    for (const record of modelRecords) {
      if (!isDataSourceAllowed(record.sourceName)) {
        issues.push(`Model trained on forbidden source: ${record.sourceName}`);
      }
      if (!record.consentVerified && record.sourceType === 'opt_in_pilot') {
        issues.push(`Opt-in pilot data used without consent verification: ${record.sourceName}`);
      }
    }

    return {
      valid: issues.length === 0,
      issues,
    };
  }

  /**
   * Clear provenance log (for testing only)
   */
  static clearLog(): void {
    if (process.env.NODE_ENV === 'development') {
      provenanceLog.length = 0;
    }
  }
}

export interface TrainingDataComplianceSummary {
  totalSources: number;
  byType: Record<TrainingDataSource['type'], number>;
  totalRecordsSampled: number;
  consentVerifiedCount: number;
  forbiddenSourcesBlocked: number;
  borrowedBehaviors: number;
  lastUpdated: Date;
}

export default TrainingDataProvenance;
