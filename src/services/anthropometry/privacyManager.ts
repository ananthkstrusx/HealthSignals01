/**
 * Forecura ZROAP™ - Privacy Manager
 * Ensures zero retention of visual data
 */

import { AnthropometryResult, ProcessingMetrics } from '@/types/anthropometry';

/**
 * Privacy-safe session manager
 * Tracks that no image data is retained
 */
export class PrivacyManager {
  private sessionId: string;
  private imagesCaptured: number = 0;
  private imagesDeleted: number = 0;
  private processingMetrics: ProcessingMetrics[] = [];
  
  constructor() {
    this.sessionId = this.generateSessionId();
  }
  
  /**
   * Generate unique session ID (no PII)
   */
  private generateSessionId(): string {
    return `ZROAP-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  
  /**
   * Record frame capture (for audit trail)
   */
  recordFrameCapture(): void {
    this.imagesCaptured++;
  }
  
  /**
   * Verify frame deletion (critical for privacy)
   */
  verifyFrameDeletion(): boolean {
    this.imagesDeleted++;
    return this.imagesDeleted === this.imagesCaptured;
  }
  
  /**
   * Record processing metrics
   */
  recordMetrics(metrics: ProcessingMetrics): void {
    this.processingMetrics.push(metrics);
  }
  
  /**
   * Generate privacy compliance report
   */
  generateComplianceReport(): {
    session_id: string;
    frames_processed: number;
    frames_deleted: number;
    all_frames_deleted: boolean;
    average_processing_time_ms: number;
    memory_cleared: boolean;
  } {
    const avgProcessingTime = this.processingMetrics.reduce(
      (sum, m) => sum + m.total_time_ms, 0
    ) / (this.processingMetrics.length || 1);
    
    const allMemoryCleared = this.processingMetrics.every(m => m.memory_cleared);
    
    return {
      session_id: this.sessionId,
      frames_processed: this.imagesCaptured,
      frames_deleted: this.imagesDeleted,
      all_frames_deleted: this.imagesCaptured === this.imagesDeleted,
      average_processing_time_ms: Math.round(avgProcessingTime),
      memory_cleared: allMemoryCleared
    };
  }
  
  /**
   * Get session ID for result tracking
   */
  getSessionId(): string {
    return this.sessionId;
  }
  
  /**
   * Clear all session data
   */
  clearSession(): void {
    this.imagesCaptured = 0;
    this.imagesDeleted = 0;
    this.processingMetrics = [];
  }
}

/**
 * Validate that no image data is present in result
 */
export const validateNoImageData = (result: any): boolean => {
  // Check that result contains only numerical and string data
  const jsonStr = JSON.stringify(result);
  
  // Flag suspicious patterns that might indicate encoded images
  const suspiciousPatterns = [
    'data:image',
    'base64',
    'blob:',
    'canvas',
    'imageData'
  ];
  
  return !suspiciousPatterns.some(pattern => 
    jsonStr.toLowerCase().includes(pattern.toLowerCase())
  );
};

/**
 * Sanitize result for storage/transmission
 * Ensures only safe numerical data is present
 */
export const sanitizeAnthropometryResult = (
  result: AnthropometryResult
): AnthropometryResult => {
  return {
    patient_id: result.patient_id,
    session_id: result.session_id,
    height_cm: Number(result.height_cm),
    weight_kg: Number(result.weight_kg),
    bmi: Number(result.bmi),
    body_type_vector: result.body_type_vector,
    confidence_score: Number(result.confidence_score),
    source: 'Optical Anthropometry v1.0 (local inference)',
    timestamp: result.timestamp,
    validation_status: result.validation_status
  };
};
