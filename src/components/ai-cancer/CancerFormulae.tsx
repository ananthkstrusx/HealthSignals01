import React from "react";
import NeuroPsychFormulaTabContent from "@/components/ai-neuropsych/NeuroPsychFormulaTabContent";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const CancerFormulae: React.FC = () => {
  return (
    <div>
      <Tabs defaultValue="hssi">
        <TabsList className="mb-4">
          <TabsTrigger value="hssi">HSSI</TabsTrigger>
          <TabsTrigger value="slcq">SLCQ</TabsTrigger>
          <TabsTrigger value="dacp">DACP</TabsTrigger>
        </TabsList>

        <TabsContent value="hssi">
          <NeuroPsychFormulaTabContent
            title="Hybrid Signal Stratification Index (HSSI)"
            latex={"HSSI = \\alpha_1 \\cdot SpectraSense_{drift} + \\alpha_2 \\cdot \\Delta Circadian_{phase} + \\alpha_3 \\cdot Fatigue_{score} + \\beta \\cdot Resonance_{mod}"}
            description="Fusion of SpectraSense vascular drift, circadian shifts, fatigue, and cultural resonance to infer early oncologic drift."
            definitions={[
              "SpectraSense_drift: Normalized 7-day deviation in vascular signal flow.",
              "Δ Circadian_phase: Shift from baseline sleep-wake timing.",
              "Fatigue_score: Self-reported + biometric exhaustion composite.",
              "Resonance_mod: Cultural calibration for physiological interpretation.",
            ]}
          />
        </TabsContent>

        <TabsContent value="slcq">
          <NeuroPsychFormulaTabContent
            title="Social-Lifestyle Cancer Quotient (SLCQ)"
            latex={"SLCQ = \\sum_{i=1}^{n} w_i \\cdot f_i(Lifestyle, Social, Faith, Region) \\cdot \\\u03b3_i"}
            description="Vector-based stratification using lifestyle, social determinants, faith, and region with equity-aligned bias mitigation."
            definitions={[
              "f_i: Feature extractors for tobacco, alcohol, circadian fragmentation, caregiver proximity, stressor density.",
              "w_i: Weights tuned by demographic, faith, and regional cohorts.",
              "γ_i: Bias mitigation vector for equity alignment.",
            ]}
          />
        </TabsContent>

        <TabsContent value="dacp">
          <NeuroPsychFormulaTabContent
            title="Dignity-Adaptive Care Prioritizer (DACP)"
            latex={"DACP = \\theta_1 \\cdot Severity_{score} + \\theta_2 \\cdot KinSupport_{index} + \\theta_3 \\cdot Resilience_{mod} + \\theta_4 \\cdot Faith_{tags} + \\epsilon"}
            description="Care prioritization integrating severity, kin support, resilience, and faith-sensitive delivery to preserve dignity."
            definitions={[
              "Severity_score: Staging index from diagnostic NLP.",
              "KinSupport_index: Graph score from caregiver availability & proximity.",
              "Resilience_mod: Derived from journaling sentiment & stress response.",
              "Faith_tags: Tone & urgency buffer tuned to belief metadata.",
              "ε: Empathy calibration for delivery latency & structure.",
            ]}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default CancerFormulae;
