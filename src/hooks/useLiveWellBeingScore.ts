import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useAIWellBeingWeightConfigs } from "@/hooks/useAIWellBeingWeightConfigs";

export interface ServiceData {
  id: string;
  name: string;
  weight: number;
  score: number;
  available: boolean;
}

export function useLiveWellBeingScore() {
  const { user } = useAuth();
  const { weights, isLoading: isLoadingWeights } = useAIWellBeingWeightConfigs();
  const [overallScore, setOverallScore] = useState<number>(0);
  const [scoreCategory, setScoreCategory] = useState<string>("No Data");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);

  async function fetchAndCalculateScore() {
    if (!user?.id || isLoadingWeights) return;

    try {
      // Fetch latest data for all the relevant services (mirroring calculator logic)
      // We'll just fetch a sample: AI Biomarkers, Disease Progression, Diagnostic, Clinical, Imaging, ECG, Cognitive, Dermatology, Symptoms
      // Only the latest of each type
      const { data: biomarkersData } = await supabase
        .from("ai_biomarker_readings")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      const { data: diseaseProgressionData } = await supabase
        .from("ai_disease_risk_assessments")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      const { data: labResults } = await supabase
        .from("laboratory_results")
        .select("*")
        .eq("user_id", user.id)
        .order("test_date", { ascending: false })
        .limit(10);
      const { data: radiologyData } = await supabase
        .from("radiology_tests")
        .select("*")
        .eq("user_id", user.id)
        .order("test_date", { ascending: false })
        .limit(5);
      const { data: cancerMarkers } = await supabase
        .from("cancer_markers")
        .select("*")
        .eq("user_id", user.id)
        .order("detection_date", { ascending: false })
        .limit(5);
      const { data: encounters } = await supabase
        .from("encounters")
        .select("*")
        .eq("user_id", user.id)
        .order("encounter_date", { ascending: false })
        .limit(10);
      const { data: clinicalNotes } = await supabase
        .from("clinical_notes")
        .select("*")
        .eq("user_id", user.id)
        .order("note_date", { ascending: false })
        .limit(10);
      const { data: imagingData } = await supabase
        .from("ai_imaging_analyses")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      const { data: ecgData } = await supabase
        .from("ai_ecg_analyses")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      const { data: cognitiveData } = await supabase
        .from("ai_cognitive_assessments")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      const { data: dermatologyData } = await supabase
        .from("ai_dermatology_analyses")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1);
      const { data: symptomsData } = await supabase
        .from("symptom_assessments")
        .select("*")
        .eq("user_id", user.id)
        .order("assessment_date", { ascending: false })
        .limit(1);

      // Calculation methods -- match those used in the calculator
      // Heart rate biomarker logic
      function calculateHeartRateScore(heartRate: number): number {
        if (heartRate >= 60 && heartRate <= 80) return 100;
        if (heartRate >= 50 && heartRate < 60) return 85;
        if (heartRate > 80 && heartRate <= 100) return 85;
        if (heartRate >= 40 && heartRate < 50) return 70;
        if (heartRate > 100 && heartRate <= 120) return 70;
        return 50;
      }
      function calculateGlucoseScore(glucose: number): number {
        if (glucose >= 80 && glucose <= 100) return 100;
        if (glucose >= 70 && glucose < 80) return 90;
        if (glucose > 100 && glucose <= 125) return 80;
        if (glucose > 125 && glucose <= 140) return 60;
        return 40;
      }
      function calculateCholesterolScore(cholesterol: number): number {
        if (cholesterol < 200) return 100;
        if (cholesterol >= 200 && cholesterol < 240) return 80;
        if (cholesterol >= 240 && cholesterol < 280) return 60;
        return 40;
      }
      function calculateDiagnosticScore(labResults: any[], radiologyData: any[], cancerMarkers: any[]) {
        const totalData = (labResults?.length || 0) + (radiologyData?.length || 0) + (cancerMarkers?.length || 0);
        if (totalData === 0) {
          return { score: 0, available: false };
        }
        let totalScore = 0, scoredItems = 0;
        (labResults || []).forEach(result => {
          if (result.is_abnormal === false) totalScore += 100;
          else if (result.is_abnormal === true) totalScore += 60;
          else totalScore += 80;
          scoredItems++;
        });
        (radiologyData || []).forEach(study => {
          if (study.fatty_liver_present === false) totalScore += 100;
          else if (study.fatty_liver_present === true) totalScore += 70;
          else totalScore += 85;
          scoredItems++;
        });
        (cancerMarkers || []).forEach(_marker => {
          totalScore += 50;
          scoredItems++;
        });
        const avgScore = scoredItems > 0 ? totalScore / scoredItems : 0;
        return { score: Math.round(avgScore), available: true };
      }
      function calculateClinicalScore(encounters: any[], clinicalNotes: any[]) {
        const totalData = (encounters?.length || 0) + (clinicalNotes?.length || 0);
        if (totalData === 0) {
          return { score: 0, available: false };
        }
        const recentEncounters = (encounters || []).filter(enc => {
          const encounterDate = new Date(enc.encounter_date);
          const sixMonthsAgo = new Date();
          sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
          return encounterDate >= sixMonthsAgo;
        });
        const recentNotes = (clinicalNotes || []).filter(note => {
          const noteDate = new Date(note.note_date);
          const sixMonthsAgo = new Date();
          sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
          return noteDate >= sixMonthsAgo;
        });
        const recentEngagement = recentEncounters.length + recentNotes.length;
        const engagementScore = Math.min(100, 60 + (recentEngagement * 10));
        return { score: Math.round(engagementScore), available: true };
      }

      // Service score array
      const scores: ServiceData[] = [];

      // AI Biomarkers (fix strict typing issue on biomarkers object)
      if (biomarkersData && biomarkersData[0]) {
        // Use type guard: check for object before using fields
        let biomarkers = biomarkersData[0].biomarkers;
        let biomarkerScore = 0;
        let validMarkers = 0;

        if (
          biomarkers &&
          typeof biomarkers === "object" &&
          !Array.isArray(biomarkers) &&
          biomarkers !== null
        ) {
          // We now know biomarkers is an object. Use optional chaining and typeof to be safe.
          const hr = (biomarkers as any).heart_rate;
          const bg = (biomarkers as any).blood_glucose;
          const tc = (biomarkers as any).total_cholesterol;

          if (typeof hr === "number") {
            biomarkerScore += calculateHeartRateScore(hr);
            validMarkers++;
          }
          if (typeof bg === "number") {
            biomarkerScore += calculateGlucoseScore(bg);
            validMarkers++;
          }
          if (typeof tc === "number") {
            biomarkerScore += calculateCholesterolScore(tc);
            validMarkers++;
          }
        }
        const avgBiomarkerScore = validMarkers > 0 ? biomarkerScore / validMarkers : 0;
        scores.push({
          id: 'biomarkers',
          name: 'AI Biomarkers',
          weight: weights.find(w => w.id === 'biomarkers')?.currentWeight || 20,
          score: Math.round(avgBiomarkerScore),
          available: true
        });
        if (!lastUpdated) setLastUpdated(biomarkersData[0].created_at);
      } else {
        scores.push({
          id: 'biomarkers',
          name: 'AI Biomarkers',
          weight: weights.find(w => w.id === 'biomarkers')?.currentWeight || 20,
          score: 0,
          available: false
        });
      }

      // AI Disease Progression
      if (diseaseProgressionData && diseaseProgressionData[0]) {
        const riskScore = diseaseProgressionData[0]?.risk_score || 0;
        const inverseScore = Math.max(0, 100 - (riskScore * 10));
        scores.push({
          id: 'disease-progression',
          name: 'AI Disease Progression',
          weight: weights.find(w => w.id === 'disease-progression')?.currentWeight || 15,
          score: Math.round(inverseScore),
          available: true
        });
        if (!lastUpdated) setLastUpdated(diseaseProgressionData[0].created_at);
      } else {
        scores.push({
          id: 'disease-progression',
          name: 'AI Disease Progression',
          weight: weights.find(w => w.id === 'disease-progression')?.currentWeight || 15,
          score: 0,
          available: false
        });
      }

      // Diagnostic Data
      const diagScoreObj = calculateDiagnosticScore(labResults, radiologyData, cancerMarkers);
      scores.push({
        id: 'diagnostic-data',
        name: 'Diagnostic Data',
        weight: weights.find(w => w.id === 'diagnostic-data')?.currentWeight || 20,
        score: diagScoreObj.score,
        available: diagScoreObj.available
      });

      // Clinical Data
      const clinScoreObj = calculateClinicalScore(encounters, clinicalNotes);
      scores.push({
        id: 'clinical-data',
        name: 'Clinical Data',
        weight: weights.find(w => w.id === 'clinical-data')?.currentWeight || 15,
        score: clinScoreObj.score,
        available: clinScoreObj.available
      });

      // AI Imaging
      if (imagingData && imagingData[0]) {
        const confScore = imagingData[0].confidence_score || 0;
        scores.push({
          id: 'imaging',
          name: 'AI Imaging',
          weight: weights.find(w => w.id === 'imaging')?.currentWeight || 10,
          score: Math.round(confScore),
          available: true
        });
        if (!lastUpdated) setLastUpdated(imagingData[0].created_at);
      } else {
        scores.push({
          id: 'imaging',
          name: 'AI Imaging',
          weight: weights.find(w => w.id === 'imaging')?.currentWeight || 10,
          score: 0,
          available: false
        });
      }
      // AI ECG
      if (ecgData && ecgData[0]) {
        const confScore = ecgData[0].confidence_score || 0;
        scores.push({
          id: 'ecg',
          name: 'AI ECG',
          weight: weights.find(w => w.id === 'ecg')?.currentWeight || 8,
          score: Math.round(confScore),
          available: true
        });
        if (!lastUpdated) setLastUpdated(ecgData[0].created_at);
      } else {
        scores.push({
          id: 'ecg',
          name: 'AI ECG',
          weight: weights.find(w => w.id === 'ecg')?.currentWeight || 8,
          score: 0,
          available: false
        });
      }
      // AI Cognitive
      if (cognitiveData && cognitiveData[0]) {
        const overallScore = cognitiveData[0].cas_plus_plus || 0;
        scores.push({
          id: 'cognitive',
          name: 'AI Cognitive',
          weight: weights.find(w => w.id === 'cognitive')?.currentWeight || 7,
          score: overallScore,
          available: true
        });
        if (!lastUpdated) setLastUpdated(cognitiveData[0].created_at);
      } else {
        scores.push({
          id: 'cognitive',
          name: 'AI Cognitive',
          weight: weights.find(w => w.id === 'cognitive')?.currentWeight || 7,
          score: 0,
          available: false
        });
      }
      // AI Dermatology
      if (dermatologyData && dermatologyData[0]) {
        const confScore = dermatologyData[0].confidence_score || 0;
        scores.push({
          id: 'dermatology',
          name: 'AI Dermatology',
          weight: weights.find(w => w.id === 'dermatology')?.currentWeight || 3,
          score: Math.round(confScore),
          available: true
        });
        if (!lastUpdated) setLastUpdated(dermatologyData[0].created_at);
      } else {
        scores.push({
          id: 'dermatology',
          name: 'AI Dermatology',
          weight: weights.find(w => w.id === 'dermatology')?.currentWeight || 3,
          score: 0,
          available: false
        });
      }
      // AI Symptoms
      if (symptomsData && symptomsData[0]) {
        let confScore = symptomsData[0].confidence_score || 0;
        const urgencyLevel = symptomsData[0].urgency_level;
        if (urgencyLevel === "emergency") confScore = Math.max(0, confScore - 30);
        else if (urgencyLevel === "high") confScore = Math.max(0, confScore - 15);
        else if (urgencyLevel === "medium") confScore = Math.max(0, confScore - 5);
        scores.push({
          id: 'symptoms',
          name: 'AI Symptoms',
          weight: weights.find(w => w.id === 'symptoms')?.currentWeight || 2,
          score: Math.round(confScore),
          available: true
        });
        if (!lastUpdated) setLastUpdated(symptomsData[0].assessment_date);
      } else {
        scores.push({
          id: 'symptoms',
          name: 'AI Symptoms',
          weight: weights.find(w => w.id === 'symptoms')?.currentWeight || 2,
          score: 0,
          available: false
        });
      }

      // only use available sources with weight > 0
      const availableServices = scores.filter(s => s.available);
      const totalWeight = availableServices.reduce((sum, s) => sum + s.weight, 0);

      let computedScore = 0;
      if (totalWeight > 0) {
        const weightedScore = availableServices.reduce((sum, s) => sum + (s.score * s.weight / 100), 0);
        computedScore = Math.round((weightedScore / totalWeight) * 100);
      }
      setOverallScore(computedScore);

      function getScoreCategory(score: number) {
        if (score >= 90) return "Excellent";
        if (score >= 80) return "Good";
        if (score >= 70) return "Fair";
        if (score >= 60) return "Poor";
        return "Critical";
      }
      setScoreCategory(getScoreCategory(computedScore));
      // Find the latest update date
      const latestDate = [
        biomarkersData?.[0]?.created_at,
        diseaseProgressionData?.[0]?.created_at,
        imagingData?.[0]?.created_at,
        ecgData?.[0]?.created_at,
        cognitiveData?.[0]?.created_at,
        dermatologyData?.[0]?.created_at,
        symptomsData?.[0]?.assessment_date
      ]
        .filter(Boolean)
        .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())
        [0];
      setLastUpdated(latestDate || null);

    } catch (e) {
      setOverallScore(0);
      setScoreCategory("No Data");
    }
  }

  useEffect(() => {
    // Initial fetch
    fetchAndCalculateScore();
    // Re-fetch every 30 seconds for "real-time" feel
    const interval = setInterval(fetchAndCalculateScore, 30000);
    return () => clearInterval(interval);
    // eslint-disable-next-line
  }, [user?.id, isLoadingWeights, weights]);

  return { overallScore, scoreCategory, lastUpdated };
}
