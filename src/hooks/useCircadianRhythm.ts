
import { useState, useEffect, useCallback } from 'react';
import { CircadianService, CSVEngine, RAICalculator } from '@/services/circadianRhythmService';
import { CircadianSignatureVector, RhythmAlignmentScore, CircadianRhythmSession, UserChronotype, CircadianNudgingRecommendation } from '@/types/circadian';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

export const useCircadianRhythm = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [csvData, setCsvData] = useState<CircadianSignatureVector | null>(null);
  const [raiScore, setRaiScore] = useState<RhythmAlignmentScore | null>(null);
  const [chronotype, setChronotype] = useState<UserChronotype | null>(null);
  const [sessions, setSessions] = useState<CircadianRhythmSession[]>([]);
  const [nudges, setNudges] = useState<CircadianNudgingRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const loadCircadianData = useCallback(async () => {
    if (!user?.id) return;
    
    console.log('🔄 Loading circadian data for user:', user.id);
    setIsLoading(true);
    try {
      const metrics = await CircadianService.getUserCircadianMetrics(user.id);
      console.log('📊 Loaded circadian metrics:', metrics);
      
      setCsvData(metrics.csv);
      setRaiScore(metrics.rai);
      setChronotype(metrics.chronotype);
      setSessions(metrics.sessions);
      setNudges(metrics.nudges);
    } catch (error) {
      console.error('❌ Error loading circadian data:', error);
      toast({
        title: "Error",
        description: "Failed to load circadian rhythm data",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, toast]);
  
  const processRppgData = useCallback(async (rppgData: Record<string, any>) => {
    if (!user?.id) {
      console.error('❌ Cannot process rPPG data: No user ID');
      return;
    }
    
    console.log('🔄 Processing rPPG data for circadian analysis...', rppgData);
    
    try {
      setIsLoading(true);
      
      // Determine session type based on time of day
      const now = new Date();
      const hour = now.getHours();
      const sessionType = hour <= 12 ? 'morning' : hour >= 18 ? 'evening' : 'midday';
      
      console.log(`⏰ Session type determined as: ${sessionType} (hour: ${hour})`);
      
      // Prepare session data with proper structure - use 'pending' instead of 'processing'
      const sessionData = {
        user_id: user.id,
        session_type: sessionType,
        session_timestamp: rppgData.scan_timestamp || new Date().toISOString(),
        rppg_data: {
          heart_rate: rppgData.heart_rate || 0,
          hrv: rppgData.hrv || 0,
          respiration_rate: rppgData.respiration_rate || 0,
          systolic_bp: rppgData.systolic_bp || 0,
          diastolic_bp: rppgData.diastolic_bp || 0,
          oxygen_saturation: rppgData.oxygen_saturation || 0,
          temperature: rppgData.temperature || 0
        },
        face_tracking_confidence: rppgData.face_tracking_confidence || 0.8,
        motion_artifacts_score: rppgData.motion_artifacts_score || 0.2,
        light_exposure_level: rppgData.light_exposure_level || 50,
        activity_level: rppgData.activity_level || 'moderate',
        mood_score: rppgData.mood_score || 5,
        processing_status: 'pending'  // Changed from 'processing' to 'pending'
      };
      
      console.log('💾 Saving circadian session...', sessionData);
      const savedSession = await CircadianService.saveCircadianSession(sessionData);
      
      if (savedSession) {
        console.log('✅ Session saved successfully:', savedSession);
        
        // Extract CSV with proper error handling
        console.log('🧮 Extracting circadian signature vector...');
        const csvResult = await CSVEngine.extractCircadianSignature(user.id, rppgData, sessionType);
        
        if (csvResult) {
          console.log('💾 Saving CSV data...');
          const savedCSV = await CircadianService.saveCSV(csvResult);
          
          if (savedCSV) {
            console.log('✅ CSV saved successfully:', savedCSV);
            setCsvData(savedCSV);
            
            // Calculate RAI score
            console.log('📊 Calculating RAI score...');
            const raiResult = await RAICalculator.calculateRAI(user.id, savedCSV);
            
            if (raiResult) {
              console.log('💾 Saving RAI score...');
              const savedRAI = await CircadianService.saveRAIScore(raiResult);
              
              if (savedRAI) {
                console.log('✅ RAI score saved successfully:', savedRAI);
                setRaiScore(savedRAI);
                
                // Check for disruption alerts
                if (savedRAI.rai_drift > 0.4) {
                  console.log('🚨 Circadian disruption detected! RAI drift:', savedRAI.rai_drift);
                  toast({
                    title: "Circadian Disruption Detected",
                    description: "Your rhythm appears to be disrupted. Consider maintaining consistent sleep times.",
                    variant: "destructive"
                  });
                } else {
                  console.log('✅ Circadian rhythm processing completed successfully');
                  toast({
                    title: "Circadian Analysis Complete",
                    description: "Your circadian signature has been updated. Check the Circadian tab for details.",
                  });
                }
              }
            }
          }
        }
        
        // Update session status to processed (valid: 'pending', 'processed', 'failed')
        try {
          if (savedSession?.id) {
            await CircadianService.updateCircadianSessionStatus(savedSession.id, 'processed');
            console.log('✅ Session status updated to processed');
          }
        } catch (statusError) {
          console.error('⚠️ Could not update session status:', statusError);
        }
      }
      
      // Refresh all data
      console.log('🔄 Refreshing all circadian data...');
      await loadCircadianData();
      
    } catch (error) {
      console.error('❌ Error processing rPPG data for circadian analysis:', error);
      toast({
        title: "Processing Error",
        description: "Failed to process circadian data. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, toast, loadCircadianData]);
  
  const updateChronotype = useCallback(async (chronotypeClass: 'morning' | 'intermediate' | 'evening') => {
    if (!user?.id) return;
    
    console.log('🔄 Updating chronotype to:', chronotypeClass);
    setIsLoading(true);
    
    try {
      console.log('💾 Saving chronotype:', chronotypeClass);
      const result = await CircadianService.updateUserChronotype(user.id, chronotypeClass);
      
      if (result) {
        console.log('✅ Chronotype updated successfully:', result);
        setChronotype(result);
        
        // Refresh all data to ensure consistency
        await loadCircadianData();
        
        toast({
          title: "Chronotype Updated",
          description: `Your chronotype has been set to ${chronotypeClass}`,
        });
      } else {
        throw new Error('Failed to update chronotype - no result returned');
      }
    } catch (error) {
      console.error('❌ Error updating chronotype:', error);
      toast({
        title: "Error",
        description: "Failed to update chronotype. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, toast, loadCircadianData]);
  
  useEffect(() => {
    loadCircadianData();
  }, [loadCircadianData]);
  
  // Realtime updates for RAI and related circadian data
  useEffect(() => {
    if (!user?.id) return;
    console.log('📡 Subscribing to realtime circadian updates for user:', user.id);

    const channel = supabase
      .channel('circadian-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'rhythm_alignment_scores', filter: `user_id=eq.${user.id}` },
        (payload) => {
          console.log('🔔 New RAI score detected (INSERT):', payload);
          toast({ title: 'RAI updated', description: 'New rhythm alignment score available.' });
          loadCircadianData();
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'rhythm_alignment_scores', filter: `user_id=eq.${user.id}` },
        (payload) => {
          console.log('🔔 RAI score updated (UPDATE):', payload);
          toast({ title: 'RAI updated', description: 'Rhythm alignment score refreshed.' });
          loadCircadianData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'circadian_signature_vectors', filter: `user_id=eq.${user.id}` },
        (payload) => {
          console.log('🔔 CSV updated:', payload);
          loadCircadianData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'circadian_rhythm_sessions', filter: `user_id=eq.${user.id}` },
        (payload) => {
          console.log('🔔 Circadian session change:', payload);
          loadCircadianData();
        }
      )
      .subscribe();

    return () => {
      console.log('🧹 Unsubscribing from circadian realtime channel');
      supabase.removeChannel(channel);
    };
  }, [user?.id, loadCircadianData, toast]);
  
  return {
    csvData,
    raiScore,
    chronotype,
    sessions,
    nudges,
    isLoading,
    processRppgData,
    updateChronotype,
    refreshData: loadCircadianData
  };
};
