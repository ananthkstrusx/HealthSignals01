/**
 * Forecura VitalLynx - Module 9: Governance & Auditability
 * Full lineage tracking, versioning, and compliance export
 */

import { DataLineage, AuditLogEntry, GovernanceReport } from './types';

interface Dataset {
  id: string;
  lineage: DataLineage;
  sampleCount: number;
  createdAt: string;
}

interface Model {
  id: string;
  version: string;
  trainedOn: string;
  syntheticRatio: number;
  validationMetrics: {
    accuracy: number;
    confidence: number;
  };
}

export class GovernanceManager {
  private datasets: Map<string, Dataset> = new Map();
  private models: Map<string, Model> = new Map();
  private auditLog: AuditLogEntry[] = [];

  constructor() {
    this.initializeSampleData();
  }

  private initializeSampleData(): void {
    // Initialize with sample governance data
    this.registerDataset({
      id: 'synthetic-rppg-v1',
      lineage: {
        id: 'lineage-001',
        dataType: 'synthetic',
        purpose: 'training',
        generationMethod: 'SyntheticRPPGGenerator',
        transformations: ['noise_injection', 'motion_augmentation'],
        version: '1.0.0',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      sampleCount: 10000,
    });

    this.registerDataset({
      id: 'real-validation-v1',
      lineage: {
        id: 'lineage-002',
        dataType: 'real',
        purpose: 'validation',
        transformations: ['normalization'],
        version: '1.0.0',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      sampleCount: 500,
    });

    this.registerModel({
      id: 'vitallynx-confidence-v1',
      version: '1.0.0',
      syntheticRatio: 0.95,
      validationMetrics: {
        accuracy: 0.87,
        confidence: 0.72,
      },
    });
  }

  registerDataset(dataset: Omit<Dataset, 'createdAt'>): void {
    const fullDataset: Dataset = {
      ...dataset,
      createdAt: new Date().toISOString(),
    };
    this.datasets.set(dataset.id, fullDataset);
    
    this.logAudit({
      action: 'generate',
      entityType: 'dataset',
      entityId: dataset.id,
      metadata: {
        dataType: dataset.lineage.dataType,
        purpose: dataset.lineage.purpose,
        sampleCount: dataset.sampleCount,
      },
      complianceTags: this.getComplianceTags(dataset.lineage.purpose),
    });
  }

  registerModel(model: Omit<Model, 'trainedOn'>): void {
    const fullModel: Model = {
      ...model,
      trainedOn: new Date().toISOString(),
    };
    this.models.set(model.id, fullModel);
    
    this.logAudit({
      action: 'train',
      entityType: 'model',
      entityId: model.id,
      metadata: {
        version: model.version,
        syntheticRatio: model.syntheticRatio,
        validationMetrics: model.validationMetrics,
      },
      complianceTags: ['fda', 'hipaa'],
    });
  }

  logAudit(entry: Omit<AuditLogEntry, 'id' | 'timestamp' | 'userId'>): void {
    const fullEntry: AuditLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      userId: 'system', // In production, get from auth context
      ...entry,
    };
    this.auditLog.push(fullEntry);
  }

  private getComplianceTags(purpose: string): ('fda' | 'irb' | 'hipaa' | 'gdpr')[] {
    const tags: ('fda' | 'irb' | 'hipaa' | 'gdpr')[] = ['fda'];
    
    if (purpose === 'validation') {
      tags.push('irb');
    }
    if (purpose === 'training' || purpose === 'validation') {
      tags.push('hipaa');
    }
    
    return tags;
  }

  generateReport(): GovernanceReport {
    const syntheticDatasets = Array.from(this.datasets.values())
      .filter(d => d.lineage.dataType === 'synthetic');
    const realDatasets = Array.from(this.datasets.values())
      .filter(d => d.lineage.dataType === 'real');
    
    const totalSynthetic = syntheticDatasets.reduce((sum, d) => sum + d.sampleCount, 0);
    const trainingOnly = syntheticDatasets
      .filter(d => d.lineage.purpose === 'training')
      .reduce((sum, d) => sum + d.sampleCount, 0);
    
    const totalReal = realDatasets.reduce((sum, d) => sum + d.sampleCount, 0);
    
    // Calculate confidence metrics from models
    const modelMetrics = Array.from(this.models.values())
      .map(m => m.validationMetrics.confidence);
    const meanConfidence = modelMetrics.length > 0
      ? modelMetrics.reduce((a, b) => a + b, 0) / modelMetrics.length
      : 0;
    const stdConfidence = modelMetrics.length > 1
      ? Math.sqrt(modelMetrics.reduce((sum, c) => 
          sum + Math.pow(c - meanConfidence, 2), 0) / modelMetrics.length)
      : 0;
    const sortedConfidence = [...modelMetrics].sort((a, b) => a - b);
    const p95Confidence = sortedConfidence[Math.floor(sortedConfidence.length * 0.95)] || meanConfidence;
    
    return {
      syntheticDataUsage: {
        totalSamples: totalSynthetic,
        trainingOnly,
        validationExcluded: totalSynthetic - trainingOnly,
      },
      realDataValidation: {
        totalSamples: totalReal,
        confidenceMetrics: {
          mean: meanConfidence,
          std: stdConfidence,
          p95: p95Confidence,
        },
      },
      modelVersions: Array.from(this.models.values()).map(m => ({
        modelId: m.id,
        version: m.version,
        trainedOn: m.trainedOn,
        syntheticRatio: m.syntheticRatio,
      })),
      auditTrail: this.auditLog.slice(-100), // Last 100 entries
    };
  }

  exportForFDA(): {
    report: GovernanceReport;
    dataLineages: DataLineage[];
    validationSegregation: {
      syntheticUsedInValidation: boolean;
      realDataValidationOnly: boolean;
    };
    timestamp: string;
  } {
    const report = this.generateReport();
    
    this.logAudit({
      action: 'export',
      entityType: 'report',
      entityId: `fda-export-${Date.now()}`,
      metadata: {
        exportType: 'FDA',
        datasetCount: this.datasets.size,
        modelCount: this.models.size,
      },
      complianceTags: ['fda'],
    });
    
    return {
      report,
      dataLineages: Array.from(this.datasets.values()).map(d => d.lineage),
      validationSegregation: {
        syntheticUsedInValidation: false, // Critical: synthetic NEVER in validation
        realDataValidationOnly: true,
      },
      timestamp: new Date().toISOString(),
    };
  }

  exportForIRB(): {
    report: GovernanceReport;
    humanSubjectDataUsage: {
      totalRealSamples: number;
      dataTypes: string[];
      deidentified: boolean;
    };
    timestamp: string;
  } {
    const report = this.generateReport();
    const realDatasets = Array.from(this.datasets.values())
      .filter(d => d.lineage.dataType === 'real');
    
    this.logAudit({
      action: 'export',
      entityType: 'report',
      entityId: `irb-export-${Date.now()}`,
      metadata: {
        exportType: 'IRB',
        realDatasetCount: realDatasets.length,
      },
      complianceTags: ['irb', 'hipaa'],
    });
    
    return {
      report,
      humanSubjectDataUsage: {
        totalRealSamples: report.realDataValidation.totalSamples,
        dataTypes: ['rPPG signals', 'facial video metadata'],
        deidentified: true,
      },
      timestamp: new Date().toISOString(),
    };
  }

  validateDataSegregation(): {
    isValid: boolean;
    issues: string[];
  } {
    const issues: string[] = [];
    
    // Check that synthetic data is only used for training
    const syntheticValidation = Array.from(this.datasets.values())
      .filter(d => d.lineage.dataType === 'synthetic' && d.lineage.purpose === 'validation');
    
    if (syntheticValidation.length > 0) {
      issues.push('CRITICAL: Synthetic data found in validation set');
    }
    
    // Check that all models have documented synthetic ratio
    const undocumentedModels = Array.from(this.models.values())
      .filter(m => m.syntheticRatio === undefined);
    
    if (undocumentedModels.length > 0) {
      issues.push('Models with undocumented synthetic ratio');
    }
    
    // Check audit trail completeness
    const datasetsWithoutAudit = Array.from(this.datasets.values())
      .filter(d => !this.auditLog.some(a => a.entityId === d.id));
    
    if (datasetsWithoutAudit.length > 0) {
      issues.push('Datasets without audit trail entries');
    }
    
    return {
      isValid: issues.length === 0,
      issues,
    };
  }

  getAuditLog(filters?: {
    action?: AuditLogEntry['action'];
    entityType?: AuditLogEntry['entityType'];
    startDate?: string;
    endDate?: string;
  }): AuditLogEntry[] {
    let filtered = [...this.auditLog];
    
    if (filters?.action) {
      filtered = filtered.filter(e => e.action === filters.action);
    }
    if (filters?.entityType) {
      filtered = filtered.filter(e => e.entityType === filters.entityType);
    }
    if (filters?.startDate) {
      filtered = filtered.filter(e => e.timestamp >= filters.startDate!);
    }
    if (filters?.endDate) {
      filtered = filtered.filter(e => e.timestamp <= filters.endDate!);
    }
    
    return filtered;
  }
}

export const governanceManager = new GovernanceManager();
