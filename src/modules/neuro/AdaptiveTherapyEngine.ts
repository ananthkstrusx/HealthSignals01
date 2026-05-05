
/**
 * AdaptiveTherapyEngine: Personalizes interventions and adjusts them dynamically (RL-like) for neuropsychiatric care.
 * - Accepts full patient clinical/mental health history and current diagnostics.
 * - Delivers dynamic recommendations for CBT, mood stabilization, and medication guidance.
 * - Logs all adjustments for compliance/audit.
 * - Modular for future RL or generative model backend integration.
 */

export type TherapyType = "CBT" | "MoodStabilization" | "MedicationGuidance";

export interface TherapyRecommendation {
  type: TherapyType;
  content: string;
  rationale: string;
  evidenceLevel: "clinical" | "empirical" | "expert-opinion";
  interventionId: string;
  createdAt: string;
}

export interface PatientTherapyHistoryEntry {
  sessionDate: string;
  interventions: {
    interventionId: string;
    type: TherapyType;
    outcome: "improved" | "no_change" | "worsened";
    notes?: string;
  }[];
}

export interface AdaptiveTherapyContext {
  patientId: string;
  history: PatientTherapyHistoryEntry[];
  lastDiagnostics: any; // Attach outputs from NeuroDiagnosisEngine
  preferences?: {
    prefersCBT?: boolean;
    prefersMedication?: boolean;
    [key: string]: any;
  }
}

export interface TherapyAdjustmentLog {
  timestamp: string;
  reason: string;
  previous: TherapyRecommendation[];
  new: TherapyRecommendation[];
  performedBy: "engine" | "clinician";
  complianceCheck: "PASS" | "WARN" | "FAIL";
  notes?: string;
}

export class AdaptiveTherapyEngine {
  /**
   * Generate an initial personalized therapy plan.
   */
  static recommendInitialTherapy(context: AdaptiveTherapyContext): TherapyRecommendation[] {
    const now = new Date().toISOString();
    const { lastDiagnostics, preferences } = context;

    // Mock: personalize by diagnostics (actual logic should use clinical rules/XAI)
    const recs: TherapyRecommendation[] = [];

    // Depression
    if (lastDiagnostics?.diagnostics?.some(d => d.disorder === "Depression" && d.detected)) {
      recs.push({
        type: "CBT",
        content: "Recommend weekly Cognitive Behavioral Therapy, targeting negative thought patterns.",
        rationale: "Detected depressive markers; CBT is first-line intervention.",
        evidenceLevel: "clinical",
        interventionId: "CBT-DEP-" + now,
        createdAt: now,
      });
      recs.push({
        type: "MedicationGuidance",
        content: "Consider SSRIs (e.g., sertraline) if patient has moderate/severe symptoms.",
        rationale: "Medication guidance per psychiatric risk profile.",
        evidenceLevel: "clinical",
        interventionId: "MED-DEP-" + now,
        createdAt: now,
      });
    }

    // Anxiety
    if (lastDiagnostics?.diagnostics?.some(d => d.disorder === "Anxiety" && d.detected)) {
      recs.push({
        type: "MoodStabilization",
        content: "Recommend mindfulness meditation and breathing techniques.",
        rationale: "Detected anxiety markers; non-pharma first-line.",
        evidenceLevel: "clinical",
        interventionId: "MOOD-ANX-" + now,
        createdAt: now,
      });
      recs.push({
        type: "MedicationGuidance",
        content: "Consider short-term anxiolytics if severe, with clinical oversight.",
        rationale: "Medication for acute anxiety based on risk stratification.",
        evidenceLevel: "clinical",
        interventionId: "MED-ANX-" + now,
        createdAt: now,
      });
    }

    // Schizophrenia (mock)
    if (lastDiagnostics?.diagnostics?.some(d => d.disorder === "Schizophrenia" && d.detected)) {
      recs.push({
        type: "MedicationGuidance",
        content: "Recommend antipsychotic medication review and regular monitoring.",
        rationale: "Detected schizophrenia risk markers.",
        evidenceLevel: "clinical",
        interventionId: "MED-SCZ-" + now,
        createdAt: now,
      });
      recs.push({
        type: "CBT",
        content: "CBT for psychosis to support reality testing.",
        rationale: "Adjunctive support in schizophrenia spectrum conditions.",
        evidenceLevel: "clinical",
        interventionId: "CBT-SCZ-" + now,
        createdAt: now,
      });
    }

    // Respect patient preferences
    if (preferences?.prefersCBT && !recs.find(r => r.type === "CBT")) {
      recs.push({
        type: "CBT",
        content: "Patient prefers CBT. Ensure referral to psychotherapist.",
        rationale: "Honoring stated patient preference.",
        evidenceLevel: "expert-opinion",
        interventionId: "CBT-PREF-" + now,
        createdAt: now,
      });
    }

    // Default recommendation if no clear disorder detected
    if (recs.length === 0) {
      recs.push({
        type: "CBT",
        content: "Recommend a baseline psychosocial support session.",
        rationale: "No acute findings; prevention and engagement value.",
        evidenceLevel: "empirical",
        interventionId: "CBT-GENERIC-" + now,
        createdAt: now,
      });
    }

    return recs;
  }

  /**
   * Dynamically adjust therapy plan using stubbed RL (future RL model hook).
   * Adjustment based on outcome feedback – reward for improvement, penalty for worsening.
   */
  static adjustTherapyPlan(
    context: AdaptiveTherapyContext,
    previousPlan: TherapyRecommendation[],
    latestSessionResults: PatientTherapyHistoryEntry
  ): { updatedPlan: TherapyRecommendation[], log: TherapyAdjustmentLog } {
    const now = new Date().toISOString();
    let rewardScore = 0;
    const improvedIds = (latestSessionResults.interventions || []).filter(i => i.outcome === "improved").map(i => i.interventionId);
    const worsenedIds = (latestSessionResults.interventions || []).filter(i => i.outcome === "worsened").map(i => i.interventionId);

    // RL-like adjustment: if most interventions improved, persist; if some worsened, swap/augment
    let newPlan: TherapyRecommendation[] = [...previousPlan];

    // Reward logic
    if (improvedIds.length > worsenedIds.length) {
      rewardScore += 1;
      // optionally add more of the same type
    }

    // Penalty logic – remove/replace interventions with "worsened" outcomes
    worsenedIds.forEach(id => {
      newPlan = newPlan.filter(rec => rec.interventionId !== id);
      // Add alternative if exists (stub - in practice, use XAI or RL model)
      if (id.startsWith("CBT")) {
        newPlan.push({
          type: "MoodStabilization",
          content: "Switch to relaxation training replacing CBT for non-response.",
          rationale: "No improvement w/ CBT, trial of mood interventions recommended.",
          evidenceLevel: "empirical",
          interventionId: "MOOD-SUBST-" + now,
          createdAt: now,
        });
      } else if (id.startsWith("MED")) {
        newPlan.push({
          type: "MedicationGuidance",
          content: "Review medication class or dose; consider consult with psychiatrist.",
          rationale: "No improvement w/ medication; review and escalate.",
          evidenceLevel: "clinical",
          interventionId: "MED-REVIEW-" + now,
          createdAt: now,
        });
      }
    });

    // Compose log – ensure full traceability
    const log: TherapyAdjustmentLog = {
      timestamp: now,
      reason: "Session feedback received; RL-based adjustment performed.",
      previous: previousPlan,
      new: newPlan,
      performedBy: "engine",
      complianceCheck: "PASS", // for real-world, audit all steps and ensure explainability/consent
      notes: `Adjusted based on outcomes: improved: ${improvedIds.length}, worsened: ${worsenedIds.length}. Estimate reward: ${rewardScore}`,
    };

    return { updatedPlan: newPlan, log };
  }

  /**
   * Log therapy adjustments for auditability.
   * Here, meant for clinical traceability—plug into backend DB or audit trail as needed.
   */
  static logTherapyAdjustment(log: TherapyAdjustmentLog) {
    // Here you might send this to an audit DB, file, or append to session notes
    console.info("[Therapy Adjustment Log]", log);
    // Placeholder returns true but should report status (success/fail)
    return true;
  }
}
