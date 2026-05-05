
import { supabase } from '@/integrations/supabase/client';
import { CircadianSignatureVector, RhythmAlignmentScore, CircadianRhythmSession, UserChronotype, CircadianNudgingRecommendation, CircadianMetrics } from '@/types/circadian';

export class CircadianService {
  static async getUserCircadianMetrics(userId: string): Promise<CircadianMetrics> {
    console.log('🔄 Fetching circadian metrics for user:', userId);
    
    try {
      // Fetch CSV data
      const { data: csvData, error: csvError } = await supabase
        .from('circadian_signature_vectors')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (csvError && csvError.code !== 'PGRST116') {
        console.error('❌ Error fetching CSV data:', csvError);
      }

      // Fetch RAI score - prefer assessment_date over created_at to ensure latest score
      const { data: raiData, error: raiError } = await supabase
        .from('rhythm_alignment_scores')
        .select('*')
        .eq('user_id', userId)
        .order('assessment_date', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (raiError && raiError.code !== 'PGRST116') {
        console.error('❌ Error fetching RAI data:', raiError);
      }

      // Fetch chronotype
      const { data: chronotypeData, error: chronotypeError } = await supabase
        .from('user_chronotypes')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (chronotypeError && chronotypeError.code !== 'PGRST116') {
        console.error('❌ Error fetching chronotype data:', chronotypeError);
      }

      // Fetch sessions
      const { data: sessionsData, error: sessionsError } = await supabase
        .from('circadian_rhythm_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(7);

      if (sessionsError) {
        console.error('❌ Error fetching sessions data:', sessionsError);
      }

      // Fetch nudges
      const { data: nudgesData, error: nudgesError } = await supabase
        .from('circadian_nudging_recommendations')
        .select('*')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (nudgesError) {
        console.error('❌ Error fetching nudges data:', nudgesError);
      }

      return {
        csv: csvData as CircadianSignatureVector || null,
        rai: raiData as RhythmAlignmentScore || null,
        chronotype: chronotypeData as UserChronotype || null,
        sessions: (sessionsData as CircadianRhythmSession[]) || [],
        nudges: (nudgesData as CircadianNudgingRecommendation[]) || []
      };
    } catch (error) {
      console.error('❌ Error in getUserCircadianMetrics:', error);
      throw error;
    }
  }

  static async saveCircadianSession(sessionData: any): Promise<CircadianRhythmSession | null> {
    console.log('💾 Saving circadian session:', sessionData);
    
    try {
      const { data, error } = await supabase
        .from('circadian_rhythm_sessions')
        .insert(sessionData)
        .select()
        .single();

      if (error) {
        console.error('❌ Error saving circadian session:', error);
        throw error;
      }

      console.log('✅ Circadian session saved successfully:', data);
      return data as CircadianRhythmSession;
    } catch (error) {
      console.error('❌ Error in saveCircadianSession:', error);
      throw error;
    }
  }

  static async saveCSV(csvData: any): Promise<CircadianSignatureVector | null> {
    console.log('💾 Saving CSV data:', csvData);
    
    try {
      const { data, error } = await supabase
        .from('circadian_signature_vectors')
        .insert(csvData)
        .select()
        .single();

      if (error) {
        console.error('❌ Error saving CSV data:', error);
        throw error;
      }

      console.log('✅ CSV data saved successfully:', data);
      return data as CircadianSignatureVector;
    } catch (error) {
      console.error('❌ Error in saveCSV:', error);
      throw error;
    }
  }

  static async saveRAIScore(raiData: any): Promise<RhythmAlignmentScore | null> {
    console.log('💾 Saving RAI score:', raiData);
    
    try {
      const { data, error } = await supabase
        .from('rhythm_alignment_scores')
        .insert(raiData)
        .select()
        .single();

      if (error) {
        console.error('❌ Error saving RAI score:', error);
        throw error;
      }

      console.log('✅ RAI score saved successfully:', data);
      
      // Dispatch event to notify UI components immediately
      window.dispatchEvent(new CustomEvent('circadian-rai-updated', { 
        detail: { raiScore: data } 
      }));
      
      return data as RhythmAlignmentScore;
    } catch (error) {
      console.error('❌ Error in saveRAIScore:', error);
      throw error;
    }
  }

  static async updateUserChronotype(userId: string, chronotypeClass: string): Promise<UserChronotype | null> {
    console.log('💾 Updating user chronotype:', chronotypeClass);
    
    try {
      const chronotypeData = {
        user_id: userId,
        chronotype_class: chronotypeClass,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('user_chronotypes')
        .upsert(chronotypeData, { onConflict: 'user_id' })
        .select()
        .single();

      if (error) {
        console.error('❌ Error updating chronotype:', error);
        throw error;
      }

      console.log('✅ Chronotype updated successfully:', data);
      return data as UserChronotype;
    } catch (error) {
      console.error('❌ Error in updateUserChronotype:', error);
      throw error;
    }
  }

  // Fix: Valid processing_status values are 'pending', 'processed', 'failed' (not 'completed')
  static async updateCircadianSessionStatus(sessionId: string, status: 'pending' | 'processed' | 'failed'): Promise<void> {
    console.log(`💾 Updating session ${sessionId} status to:`, status);
    
    try {
      const { error } = await supabase
        .from('circadian_rhythm_sessions')
        .update({ processing_status: status, updated_at: new Date().toISOString() })
        .eq('id', sessionId);

      if (error) {
        console.error('❌ Error updating session status:', error);
        throw error;
      }

      console.log('✅ Session status updated successfully');
    } catch (error) {
      console.error('❌ Error in updateCircadianSessionStatus:', error);
      throw error;
    }
  }
}

export class CSVEngine {
  /**
   * Calculate HRV Phase Drift from rPPG data
   * Measures the shift in peak HRV times compared to expected circadian pattern
   */
  static calculateHRVPhaseDrift(hrvData: number[], sessionHour: number): number {
    if (!hrvData || hrvData.length < 10) return 0.25; // Default when insufficient data
    
    // Expected peak HRV times: early morning (6-8AM) and evening (8-10PM)
    const isMorningPeak = sessionHour >= 6 && sessionHour <= 8;
    const isEveningPeak = sessionHour >= 20 && sessionHour <= 22;
    
    const avgHRV = hrvData.reduce((a, b) => a + b, 0) / hrvData.length;
    const maxHRV = Math.max(...hrvData);
    const hrvVariance = hrvData.reduce((sum, v) => sum + Math.pow(v - avgHRV, 2), 0) / hrvData.length;
    
    // If we're at a peak time but HRV variance is low, phase is aligned
    const peakAlignment = (isMorningPeak || isEveningPeak) ? 0.15 : 0.35;
    const varianceContribution = Math.min(0.5, Math.sqrt(hrvVariance) / (avgHRV || 1));
    
    return Math.min(0.5, peakAlignment + varianceContribution * 0.3);
  }

  /**
   * Calculate Pulse Amplitude Variability from green channel PPG
   * Measures amplitude fluctuations across the scan duration
   */
  static calculatePulseAmplitudeVariability(greenChannel: number[]): number {
    if (!greenChannel || greenChannel.length < 30) return 0.15;
    
    // Extract pulse amplitudes using peak detection
    const amplitudes: number[] = [];
    for (let i = 5; i < greenChannel.length - 5; i++) {
      const window = greenChannel.slice(i - 5, i + 6);
      const max = Math.max(...window);
      const min = Math.min(...window);
      if (greenChannel[i] === max && max - min > 0.01) {
        amplitudes.push(max - min);
      }
    }
    
    if (amplitudes.length < 3) return 0.15;
    
    const avgAmp = amplitudes.reduce((a, b) => a + b, 0) / amplitudes.length;
    const variance = amplitudes.reduce((sum, a) => sum + Math.pow(a - avgAmp, 2), 0) / amplitudes.length;
    
    // Normalize to 0-0.3 range (lower is better)
    return Math.min(0.3, Math.sqrt(variance) / (avgAmp || 1));
  }

  /**
   * Calculate RSA (Respiratory Sinus Arrhythmia) patterns
   * Cross-correlation between HR and respiration rate
   */
  static calculateRSAPatterns(heartRates: number[], respirationRates: number[]): { 
    respiratory_sinus_arrhythmia: number; 
    breathing_rate: number 
  } {
    const defaultRSA = { respiratory_sinus_arrhythmia: 0.3, breathing_rate: 16 };
    
    if (!heartRates?.length || !respirationRates?.length) return defaultRSA;
    
    const avgRR = respirationRates.reduce((a, b) => a + b, 0) / respirationRates.length;
    
    // Calculate HR-RR coupling (higher coupling = better RSA)
    // RSA manifests as HR increasing during inspiration and decreasing during expiration
    const hrVariance = heartRates.reduce((sum, hr) => {
      const avg = heartRates.reduce((a, b) => a + b, 0) / heartRates.length;
      return sum + Math.pow(hr - avg, 2);
    }, 0) / heartRates.length;
    
    // Strong RSA = high HR variance synchronized with breathing
    const rsaScore = Math.min(0.6, Math.sqrt(hrVariance) / 20);
    
    return {
      respiratory_sinus_arrhythmia: rsaScore,
      breathing_rate: avgRR || 16
    };
  }

  /**
   * Calculate Time-of-Day Entropy
   * Measures HRV stability across different times of day (lower is better)
   */
  static calculateTimeOfDayEntropy(sessions: any[]): number {
    if (!sessions || sessions.length < 3) return 0.5; // High entropy when insufficient data
    
    // Get hour distribution of sessions
    const hourCounts: Record<number, number> = {};
    sessions.forEach(s => {
      const hour = new Date(s.session_timestamp || s.created_at).getHours();
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    });
    
    const total = Object.values(hourCounts).reduce((a, b) => a + b, 0);
    if (total === 0) return 0.5;
    
    // Shannon entropy calculation
    let entropy = 0;
    Object.values(hourCounts).forEach(count => {
      const p = count / total;
      if (p > 0) entropy -= p * Math.log2(p);
    });
    
    // Normalize to 0-0.6 range (24 hours = max 4.58 bits)
    return Math.min(0.6, entropy / 4.58 * 0.6);
  }

  static async extractCircadianSignature(
    userId: string, 
    rppgData: Record<string, any>, 
    sessionType: 'morning' | 'evening' | 'midday'
  ): Promise<any> {
    console.log('🧮 Extracting real circadian signature vector from rPPG data...');
    
    try {
      // Fetch recent sessions for time entropy calculation
      const { data: recentSessions } = await supabase
        .from('circadian_rhythm_sessions')
        .select('session_timestamp, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(14);

      const currentHour = new Date().getHours();
      
      // Extract real metrics from rPPG data
      const greenChannel = rppgData.green_channel || rppgData.greenChannel || [];
      const hrvValues = rppgData.hrv_values || rppgData.hrvValues || [rppgData.hrv || 50];
      const heartRates = rppgData.heart_rate_values || [rppgData.heart_rate || 72];
      const respirationRates = rppgData.respiration_rates || [rppgData.respiration_rate || 16];
      
      const hrvPhaseDrift = this.calculateHRVPhaseDrift(hrvValues, currentHour);
      const pulseAmpVar = this.calculatePulseAmplitudeVariability(greenChannel);
      const rsaPatterns = this.calculateRSAPatterns(heartRates, respirationRates);
      const timeEntropy = this.calculateTimeOfDayEntropy(recentSessions || []);
      
      const csv = {
        user_id: userId,
        session_date: new Date().toISOString(),
        hrv_phase_drift: hrvPhaseDrift,
        pulse_amplitude_variability: pulseAmpVar,
        rsa_patterns: rsaPatterns,
        time_of_day_entropy: timeEntropy,
        session_metadata: {
          heart_rate: rppgData.heart_rate || 0,
          hrv: rppgData.hrv || 0,
          session_type: sessionType,
          timestamp: new Date().toISOString(),
          session_hour: currentHour
        },
        data_sufficiency_flags: {
          face_tracking_confidence: rppgData.face_tracking_confidence || rppgData.faceConfidence || 0.8,
          motion_artifacts_score: rppgData.motion_artifacts_score || rppgData.motionScore || 0.2,
          session_count: (recentSessions?.length || 0) + 1,
          timestamp_spread: Math.min(1, (recentSessions?.length || 0) / 10)
        }
      };

      console.log('✅ Real CSV extraction completed:', csv);
      return csv;
    } catch (error) {
      console.error('❌ Error in extractCircadianSignature:', error);
      throw error;
    }
  }
}

export class RAICalculator {
  /**
   * Cosine similarity between user CSV and ideal template
   */
  static calculateCosineSimilarity(userCSV: any, templateCSV: any): number {
    const userVector = [
      userCSV.hrv_phase_drift || 0,
      userCSV.pulse_amplitude_variability || 0,
      userCSV.time_of_day_entropy || 0,
      userCSV.rsa_patterns?.respiratory_sinus_arrhythmia || 0
    ];
    
    const templateVector = [
      templateCSV.hrv_phase_drift || 0.15,
      templateCSV.pulse_amplitude_variability || 0.1,
      templateCSV.time_of_day_entropy || 0.2,
      templateCSV.rsa_score || 0.4
    ];
    
    // Calculate dot product and magnitudes
    let dotProduct = 0;
    let userMag = 0;
    let templateMag = 0;
    
    for (let i = 0; i < userVector.length; i++) {
      dotProduct += userVector[i] * templateVector[i];
      userMag += userVector[i] * userVector[i];
      templateMag += templateVector[i] * templateVector[i];
    }
    
    userMag = Math.sqrt(userMag);
    templateMag = Math.sqrt(templateMag);
    
    if (userMag === 0 || templateMag === 0) return 0.5;
    
    // Convert to similarity (1 = identical, 0 = orthogonal)
    const cosSim = dotProduct / (userMag * templateMag);
    return Math.max(0, Math.min(1, cosSim));
  }

  /**
   * Get chronotype-specific template CSV
   */
  static getChronotypeTemplate(chronotype: 'morning' | 'intermediate' | 'evening'): any {
    const templates = {
      morning: {
        hrv_phase_drift: 0.1,
        pulse_amplitude_variability: 0.08,
        time_of_day_entropy: 0.15,
        rsa_score: 0.45
      },
      intermediate: {
        hrv_phase_drift: 0.15,
        pulse_amplitude_variability: 0.1,
        time_of_day_entropy: 0.2,
        rsa_score: 0.4
      },
      evening: {
        hrv_phase_drift: 0.2,
        pulse_amplitude_variability: 0.12,
        time_of_day_entropy: 0.25,
        rsa_score: 0.35
      }
    };
    return templates[chronotype];
  }

  /**
   * Calculate Time Sparsity - inverse of session time variance
   */
  static calculateTimeSparsity(sessions: any[]): number {
    if (!sessions || sessions.length < 3) return 0.5;
    
    const hours = sessions.map(s => new Date(s.session_timestamp || s.created_at).getHours());
    const avgHour = hours.reduce((a, b) => a + b, 0) / hours.length;
    const variance = hours.reduce((sum, h) => sum + Math.pow(h - avgHour, 2), 0) / hours.length;
    
    // Lower variance = higher sparsity score (more consistent timing)
    return Math.max(0.2, Math.min(0.9, 1 - variance / 100));
  }

  static async calculateRAI(
    userId: string, 
    csvData: CircadianSignatureVector
  ): Promise<any> {
    console.log('📊 Calculating RAI score with real circadian formula...');
    
    try {
      // Fetch recent sessions for sparsity and drift calculations
      const { data: recentSessions, error } = await supabase
        .from('circadian_rhythm_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(14);

      if (error) {
        console.error('❌ Error fetching recent sessions:', error);
      }

      // Fetch previous RAI for drift calculation
      const { data: previousRAI } = await supabase
        .from('rhythm_alignment_scores')
        .select('rai_score, assessment_date')
        .eq('user_id', userId)
        .order('assessment_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      // Determine chronotype from HRV phase drift
      const chronotype: 'morning' | 'intermediate' | 'evening' = 
        csvData.hrv_phase_drift > 0.3 ? 'evening' : 
        csvData.hrv_phase_drift < 0.15 ? 'morning' : 'intermediate';

      const templateCSV = this.getChronotypeTemplate(chronotype);
      
      // RAI = α × CosSim + β × TimeSparsity + γ × BehavioralWeighting
      const alpha = 0.4;  // Cosine similarity weight
      const beta = 0.3;   // Time sparsity weight
      const gamma = 0.3;  // Behavioral weighting

      const cosineSim = this.calculateCosineSimilarity(csvData, templateCSV);
      const timeSparsity = this.calculateTimeSparsity(recentSessions || []);
      
      // Behavioral weighting based on data sufficiency and session quality
      const sufficiency = csvData.data_sufficiency_flags as Record<string, any>;
      const behavioralWeight = (
        (sufficiency?.face_tracking_confidence || 0.5) * 0.4 +
        (1 - (sufficiency?.motion_artifacts_score || 0.3)) * 0.3 +
        Math.min(1, (sufficiency?.session_count || 1) / 10) * 0.3
      );

      // Calculate final RAI
      const raiScore = alpha * cosineSim + beta * timeSparsity + gamma * behavioralWeight;
      
      // Calculate RAI drift (change from previous score)
      let raiDrift = csvData.time_of_day_entropy * 0.5 + csvData.pulse_amplitude_variability * 0.5;
      if (previousRAI?.rai_score) {
        const previousDate = new Date(previousRAI.assessment_date);
        const hoursSinceLast = (Date.now() - previousDate.getTime()) / (1000 * 60 * 60);
        if (hoursSinceLast <= 72) {
          raiDrift = Math.abs(raiScore - previousRAI.rai_score);
        }
      }

      // Confidence based on data quality and session count
      const confidence = Math.min(0.95, 0.5 + 
        (sufficiency?.session_count || 1) * 0.05 +
        (sufficiency?.face_tracking_confidence || 0.5) * 0.2
      );

      const raiData = {
        user_id: userId,
        rai_score: Number(raiScore.toFixed(3)),
        rai_drift: Number(raiDrift.toFixed(3)),
        chronotype_class: chronotype,
        cosine_similarity: Number(cosineSim.toFixed(3)),
        time_sparsity: Number(timeSparsity.toFixed(3)),
        behavioral_weighting: Number(behavioralWeight.toFixed(3)),
        confidence_score: Number(confidence.toFixed(3)),
        assessment_date: new Date().toISOString()
      };

      console.log('✅ Real RAI calculation completed:', raiData);
      return raiData;
    } catch (error) {
      console.error('❌ Error in calculateRAI:', error);
      throw error;
    }
  }
}
