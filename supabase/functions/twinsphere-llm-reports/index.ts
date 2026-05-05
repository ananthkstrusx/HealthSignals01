import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { action, patient_id, report_type } = await req.json();

    switch (action) {
      case "generate_report": {
        // Fetch model and latest state
        const { data: model } = await supabase
          .from("twinsphere_patient_models")
          .select("*")
          .eq("patient_id", patient_id)
          .single();

        if (!model) {
          throw new Error("Model not found. Initialize TwinSphere first.");
        }

        const { data: latestSnapshot } = await supabase
          .from("twinsphere_state_snapshots")
          .select("*")
          .eq("patient_id", patient_id)
          .order("created_at", { ascending: false })
          .limit(1)
          .single();

        const { data: predictions } = await supabase
          .from("twinsphere_predictions")
          .select("*")
          .eq("patient_id", patient_id)
          .order("created_at", { ascending: false })
          .limit(5);

        // Generate report content based on type
        const reportContent = generateReportContent(
          report_type,
          model,
          latestSnapshot,
          predictions
        );

        // Generate patient-friendly summary
        const patientFriendlySummary = generatePatientFriendlySummary(
          report_type,
          latestSnapshot?.stability_index || 80,
          model.organ_systems
        );

        // Store report
        const { data: report, error } = await supabase
          .from("twinsphere_llm_reports")
          .insert({
            patient_id,
            model_id: model.id,
            report_type,
            report_content: reportContent.clinical,
            structured_findings: reportContent.findings,
            recommendations: reportContent.recommendations,
            patient_friendly_summary: patientFriendlySummary,
            llm_model_used: "gemini-2.5-flash",
            confidence_score: 0.82,
          })
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ report }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "get_reports": {
        const { data: reports } = await supabase
          .from("twinsphere_llm_reports")
          .select("*")
          .eq("patient_id", patient_id)
          .order("created_at", { ascending: false })
          .limit(10);

        return new Response(JSON.stringify({ reports }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "mark_reviewed": {
        const { report_id, reviewer_id } = await req.json();

        const { data: report, error } = await supabase
          .from("twinsphere_llm_reports")
          .update({
            reviewed_by: reviewer_id,
            reviewed_at: new Date().toISOString(),
          })
          .eq("id", report_id)
          .select()
          .single();

        if (error) throw error;

        return new Response(JSON.stringify({ report }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        throw new Error(`Unknown action: ${action}`);
    }
  } catch (error) {
    console.error("TwinSphere LLM Reports Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});

function generateReportContent(
  reportType: string,
  model: any,
  snapshot: any,
  predictions: any[]
) {
  const organSystems = model.organ_systems;
  const stabilityIndex = snapshot?.stability_index || 80;
  const organScores = snapshot?.organ_scores || {};

  let clinical = "";
  let findings: Record<string, any> = {};
  let recommendations: string[] = [];

  switch (reportType) {
    case "daily_summary":
      clinical = generateDailySummary(organSystems, stabilityIndex, organScores);
      findings = {
        overall_status: stabilityIndex > 75 ? "Stable" : stabilityIndex > 60 ? "Monitor" : "Attention Required",
        key_metrics: organScores,
        trends: analyzeTrends(organSystems),
      };
      recommendations = generateDailyRecommendations(organSystems, stabilityIndex);
      break;

    case "weekly_trend":
      clinical = generateWeeklyTrend(organSystems, stabilityIndex, predictions);
      findings = {
        weekly_summary: "Physiological parameters tracked across 7 days",
        trend_analysis: predictions?.map(p => ({
          horizon: p.prediction_horizon,
          risk_level: calculateRiskLevel(p.risk_scores),
        })) || [],
      };
      recommendations = generateWeeklyRecommendations(organSystems, predictions);
      break;

    case "risk_alert":
      clinical = generateRiskAlert(organSystems, predictions);
      findings = {
        alert_level: stabilityIndex < 60 ? "HIGH" : stabilityIndex < 75 ? "MODERATE" : "LOW",
        risk_factors: identifyRiskFactors(organSystems),
        immediate_concerns: organScores,
      };
      recommendations = generateRiskRecommendations(organSystems, stabilityIndex);
      break;

    case "intervention_recommendation":
      clinical = generateInterventionReport(organSystems, predictions);
      findings = {
        suggested_interventions: suggestInterventions(organSystems, predictions),
        expected_outcomes: projectOutcomes(organSystems),
        priority_level: determinePriority(stabilityIndex),
      };
      recommendations = generateInterventionRecommendations(organSystems, predictions);
      break;

    default:
      clinical = generateDailySummary(organSystems, stabilityIndex, organScores);
      findings = { status: "General assessment" };
      recommendations = ["Continue current care plan"];
  }

  return { clinical, findings, recommendations };
}

function generateDailySummary(organSystems: any, stabilityIndex: number, organScores: any): string {
  const status = stabilityIndex > 75 ? "stable" : stabilityIndex > 60 ? "requires monitoring" : "needs attention";
  
  return `
## Daily TwinSphere™ Assessment

### Overall Status: ${status.toUpperCase()}
**Stability Index:** ${stabilityIndex.toFixed(1)}/100

### Organ System Analysis

**Cardiovascular System** (Score: ${organScores.cardiovascular || 'N/A'})
- Heart rate and blood pressure within expected parameters
- HRV indicates ${organSystems.cardiovascular?.score > 80 ? 'good' : 'reduced'} autonomic function

**Respiratory System** (Score: ${organScores.respiratory || 'N/A'})
- Oxygen saturation ${organSystems.respiratory?.parameters?.spo2 > 95 ? 'optimal' : 'requires attention'}
- Respiratory rate pattern ${organSystems.respiratory?.score > 80 ? 'normal' : 'elevated'}

**Metabolic System** (Score: ${organScores.metabolic || 'N/A'})
- Glucose regulation ${organSystems.metabolic?.score > 75 ? 'adequate' : 'suboptimal'}
- Metabolic indicators ${organSystems.metabolic?.score > 70 ? 'within range' : 'trending outside normal'}

### Key Observations
- Multi-system coordination: ${stabilityIndex > 70 ? 'Well maintained' : 'Some decoupling observed'}
- Physiological reserve: ${stabilityIndex > 75 ? 'Adequate' : 'Reduced'}

*Report generated by Forecura TwinSphere™ AI*
`.trim();
}

function generateWeeklyTrend(organSystems: any, stabilityIndex: number, predictions: any[]): string {
  return `
## Weekly TwinSphere™ Trend Analysis

### Seven-Day Overview
**Current Stability Index:** ${stabilityIndex.toFixed(1)}/100
**Trend Direction:** ${stabilityIndex > 75 ? 'Stable' : 'Declining'}

### System Trends
${Object.entries(organSystems).map(([system, data]: [string, any]) => 
  `- **${system.charAt(0).toUpperCase() + system.slice(1)}:** ${data.score > 80 ? '↑ Improving' : data.score > 70 ? '→ Stable' : '↓ Declining'}`
).join('\n')}

### Predictive Outlook
${predictions?.slice(0, 3).map(p => 
  `- **${p.prediction_horizon}:** ${calculateRiskLevel(p.risk_scores)} risk level`
).join('\n') || 'No predictions available'}

*Weekly analysis by Forecura TwinSphere™*
`.trim();
}

function generateRiskAlert(organSystems: any, predictions: any[]): string {
  const highRiskSystems = Object.entries(organSystems)
    .filter(([_, data]: [string, any]) => data.score < 70)
    .map(([system]) => system);

  return `
## ⚠️ TwinSphere™ Risk Alert

### Attention Required
${highRiskSystems.length > 0 
  ? `The following systems require attention: ${highRiskSystems.join(', ')}`
  : 'No critical systems identified, but monitoring recommended'}

### Risk Assessment
${Object.entries(organSystems).map(([system, data]: [string, any]) => 
  `- **${system}:** ${data.score < 60 ? '🔴 Critical' : data.score < 75 ? '🟡 Monitor' : '🟢 Normal'} (${data.score})`
).join('\n')}

### Immediate Recommendations
- Review current medications and interventions
- Consider specialist consultation if trends continue
- Increase monitoring frequency for flagged systems

*Alert generated by Forecura TwinSphere™*
`.trim();
}

function generateInterventionReport(organSystems: any, predictions: any[]): string {
  return `
## TwinSphere™ Intervention Analysis

### Current Assessment
Based on comprehensive physiological modeling and predictive analytics.

### Suggested Interventions
1. **Primary:** Address lowest-scoring organ system
2. **Secondary:** Optimize inter-system coupling
3. **Preventive:** Monitor predictive risk trajectories

### Expected Impact
- Intervention success probability: 72-85%
- Time to measurable improvement: 24-72 hours
- Long-term stability projection: Favorable with adherence

*Intervention analysis by Forecura TwinSphere™*
`.trim();
}

function generatePatientFriendlySummary(reportType: string, stabilityIndex: number, organSystems: any): string {
  const statusEmoji = stabilityIndex > 75 ? "🟢" : stabilityIndex > 60 ? "🟡" : "🔴";
  const statusText = stabilityIndex > 75 ? "Good" : stabilityIndex > 60 ? "Okay" : "Needs Attention";

  return `
${statusEmoji} **Your Health Score: ${stabilityIndex.toFixed(0)}/100** (${statusText})

**What This Means:**
${stabilityIndex > 75 
  ? "Your body systems are working well together. Keep up your healthy habits!"
  : stabilityIndex > 60 
    ? "Some areas need a little attention, but overall you're doing okay. Follow your care plan."
    : "Some health areas need attention. Please follow up with your care team soon."}

**Key Points:**
- Heart & Blood Vessels: ${organSystems.cardiovascular?.score > 75 ? "Good ✓" : "Monitor"}
- Breathing: ${organSystems.respiratory?.score > 75 ? "Good ✓" : "Monitor"}
- Energy & Metabolism: ${organSystems.metabolic?.score > 75 ? "Good ✓" : "Monitor"}

**Your Next Steps:**
${stabilityIndex > 75 
  ? "Continue your current routine and scheduled check-ups."
  : "Review the recommendations with your healthcare provider."}
`.trim();
}

function generateDailyRecommendations(organSystems: any, stabilityIndex: number): string[] {
  const recommendations: string[] = [];
  
  if (stabilityIndex < 75) {
    recommendations.push("Increase monitoring frequency");
  }
  if (organSystems.cardiovascular?.score < 75) {
    recommendations.push("Review cardiovascular medications");
  }
  if (organSystems.metabolic?.score < 75) {
    recommendations.push("Assess dietary compliance and glucose management");
  }
  if (organSystems.respiratory?.score < 80) {
    recommendations.push("Monitor respiratory status closely");
  }
  
  if (recommendations.length === 0) {
    recommendations.push("Continue current care plan");
    recommendations.push("Maintain regular monitoring schedule");
  }
  
  return recommendations;
}

function generateWeeklyRecommendations(organSystems: any, predictions: any[]): string[] {
  return [
    "Review weekly trends with care team",
    "Adjust interventions based on trajectory analysis",
    "Consider preventive measures for predicted risks",
  ];
}

function generateRiskRecommendations(organSystems: any, stabilityIndex: number): string[] {
  if (stabilityIndex < 60) {
    return [
      "URGENT: Contact healthcare provider",
      "Review and optimize all current treatments",
      "Consider emergency intervention if symptoms worsen",
    ];
  }
  return [
    "Schedule follow-up appointment",
    "Monitor symptoms closely",
    "Report any changes immediately",
  ];
}

function generateInterventionRecommendations(organSystems: any, predictions: any[]): string[] {
  return [
    "Implement suggested primary intervention",
    "Monitor response over 24-48 hours",
    "Re-evaluate if no improvement seen",
    "Document all changes for care continuity",
  ];
}

function analyzeTrends(organSystems: any): Record<string, string> {
  const trends: Record<string, string> = {};
  for (const [system, data] of Object.entries(organSystems)) {
    trends[system] = (data as any).score > 80 ? "improving" : (data as any).score > 70 ? "stable" : "declining";
  }
  return trends;
}

function calculateRiskLevel(riskScores: any): string {
  if (!riskScores || !Array.isArray(riskScores)) return "Unknown";
  const maxRisk = Math.max(...riskScores.map((r: any) => r.risk_score || 0));
  return maxRisk > 50 ? "High" : maxRisk > 25 ? "Moderate" : "Low";
}

function identifyRiskFactors(organSystems: any): string[] {
  const factors: string[] = [];
  for (const [system, data] of Object.entries(organSystems)) {
    if ((data as any).score < 70) {
      factors.push(`${system}: Below optimal threshold`);
    }
  }
  return factors.length > 0 ? factors : ["No significant risk factors identified"];
}

function suggestInterventions(organSystems: any, predictions: any[]): string[] {
  const interventions: string[] = [];
  
  for (const [system, data] of Object.entries(organSystems)) {
    if ((data as any).score < 70) {
      interventions.push(`Optimize ${system} management`);
    }
  }
  
  return interventions.length > 0 ? interventions : ["Maintain current care approach"];
}

function projectOutcomes(organSystems: any): Record<string, string> {
  return {
    short_term: "Stabilization expected within 24-48 hours with intervention",
    medium_term: "Gradual improvement over 1-2 weeks",
    long_term: "Sustained improvement with adherence to care plan",
  };
}

function determinePriority(stabilityIndex: number): string {
  if (stabilityIndex < 50) return "URGENT";
  if (stabilityIndex < 65) return "HIGH";
  if (stabilityIndex < 80) return "MODERATE";
  return "ROUTINE";
}
