
import React from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import NeuroPsychFormulaTabContent from "./NeuroPsychFormulaTabContent";

const proprietaryFormulaeTabs = [
  {
    value: "formulae",
    label: "Formulae for Excellence and Persist",
    content: (
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Formulae for Excellence and Persist</CardTitle>
            <CardDescription>
              Our platform leverages a multi-index framework for advanced neuropsychiatric analytics integrating real-time digital biomarkers. The following indices are calculated for deep phenotyping and intervention personalization.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="list-chevron ml-6 text-base space-y-2">
              <li>
                <span className="font-bold text-blue-800">Cognitive Load Index (CLI):</span> Quantifies mental workload and cognitive stress from EEG spectral features.
              </li>
              <li>
                <span className="font-bold text-blue-800">Emotional State Index (ESI):</span> Assesses stress and mood via ECG-derived HRV features.
              </li>
              <li>
                <span className="font-bold text-blue-800">Speech Sentiment Index (SSI):</span> Detects depressive linguistic markers and slowed speech.
              </li>
              <li>
                <span className="font-bold text-blue-800">Facial Micro-Expression Index (FMI):</span> Captures micro-expressions indicating masked emotions.
              </li>
              <li>
                <span className="font-bold text-blue-800">Neuropsychiatric Risk Score (NPRS):</span> Composite risk index blending all the above, tailored to patient profile.
              </li>
            </ul>
            <div className="mt-4 text-sm text-muted-foreground">
              These indices aim to support early detection, differential diagnosis and therapy personalization for mental health and neurocognitive disorders.
            </div>
          </CardContent>
        </Card>
      </div>
    ),
  },
  {
    value: "cli",
    label: "Cognitive Load Index",
    content: (
      <NeuroPsychFormulaTabContent
        title="Cognitive Load Index (CLI)"
        latex={`CLI = Σ₍ᵢ₌₁₎ⁿ [ P_θ,i / (P_α,i + P_β,i) ]`}
        description={"Used to assess mental workload and cognitive stress from EEG spectral features."}
        definitions={[
          "P_θ,i: Power in theta band (4–7 Hz) for electrode i",
          "P_α,i: Power in alpha band (8–12 Hz)",
          "P_β,i: Power in beta band (13–30 Hz)",
          "Higher CLI → Cognitive overload (linked to anxiety, ADHD)"
        ]}
      />
    ),
  },
  {
    value: "esi",
    label: "Emotional State Index",
    content: (
      <NeuroPsychFormulaTabContent
        title="Emotional State Index (ESI)"
        latex={`ESI = (LF / HF) × SDNN`}
        description={"Derived from ECG-based heart rate variability (HRV) to assess stress and mood fluctuations."}
        definitions={[
          "LF/HF ratio: Balance between sympathetic and parasympathetic nervous system",
          "SDNN: Standard deviation of NN intervals (heartbeat variability)",
          "Higher ESI → Elevated stress or anxiety"
        ]}
      />
    ),
  },
  {
    value: "ssi",
    label: "Speech Sentiment Index",
    content: (
      <NeuroPsychFormulaTabContent
        title="Speech Sentiment Index (SSI)"
        latex={`SSI = (Negative Words / Total Words) × Speech Rate`}
        description={"Analyzes linguistic features for depression and mood disorders."}
        definitions={[
          "Negative Words: Count of depressive or anxious words (NLP lexicon)",
          "Speech Rate: Words per minute (slower speech → depressive tendencies)",
          "Higher SSI → Negative mood or depressive symptoms"
        ]}
      />
    ),
  },
  {
    value: "fmi",
    label: "Facial Micro-Expression Index",
    content: (
      <NeuroPsychFormulaTabContent
        title="Facial Micro-Expression Index (FMI)"
        latex={`FMI = Σ₍ⱼ₌₁₎ᴹ [ ΔFAU_j / Baseline FAU_j ]`}
        description={"Detects emotional suppression using facial action units (FAUs)."}
        definitions={[
          "ΔFAU_j: Change in facial action unit intensity for emotion j",
          "Baseline FAU_j: Baseline intensity for FAU j",
          "Higher FMI → Emotional suppression or distress"
        ]}
      />
    ),
  },
  {
    value: "nprs",
    label: "Neuropsychiatric Risk Score",
    content: (
      <NeuroPsychFormulaTabContent
        title="Neuropsychiatric Risk Score (NPRS)"
        latex={`NPRS = w₁·CLI + w₂·ESI + w₃·SSI + w₄·FMI`}
        description={"Composite risk index integrating EEG, ECG, speech, and facial data."}
        definitions={[
          "w₁, w₂, w₃, w₄: Tunable weights based on patient profile",
          "Higher NPRS → Higher likelihood of psychiatric distress"
        ]}
      />
    ),
  }
];

const NeuroPsychProprietaryFormulaTabs = () => (
  <Tabs defaultValue="formulae" className="w-full">
    <TabsList className="grid grid-cols-2 gap-2 mb-6 bg-purple-100">
      {proprietaryFormulaeTabs.map((tab) => (
        <TabsTrigger
          key={tab.value}
          value={tab.value}
          className="font-semibold"
        >
          {tab.label}
        </TabsTrigger>
      ))}
    </TabsList>
    {proprietaryFormulaeTabs.map((tab) => (
      <TabsContent key={tab.value} value={tab.value}>
        {tab.content}
      </TabsContent>
    ))}
  </Tabs>
);

export default NeuroPsychProprietaryFormulaTabs;
