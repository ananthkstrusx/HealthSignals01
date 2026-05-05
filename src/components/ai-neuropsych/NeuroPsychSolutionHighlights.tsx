
import React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

const NeuroPsychSolutionHighlights: React.FC = () => (
  <Card className="border-2 border-purple-200 shadow-lg">
    <CardHeader>
      <CardTitle className="flex items-center gap-2">
        Solution Highlights
      </CardTitle>
      <CardDescription className="text-purple-800 font-semibold">
        The Forecura AI Neuro Psychiatry Platform features next-generation, evidence-based capabilities that set new standards for neurological and psychiatric care:
      </CardDescription>
    </CardHeader>
    <CardContent>
      <ul className="list-disc ml-6 text-base space-y-2 text-muted-foreground">
        <li>
          <span className="text-blue-800 font-bold">Unified multimodal assessment:</span> Integrates EEG, ECG, speech, facial expressions, and biomarkers into a comprehensive AI model.
        </li>
        <li>
          <span className="text-blue-800 font-bold">Explainable diagnostics:</span> Combines deep learning and structured knowledge graphs for transparent reporting.
        </li>
        <li>
          <span className="text-blue-800 font-bold">Personalized care:</span> Builds a dynamic cognitive profile and delivers tailored therapy recommendations in real time.
        </li>
        <li>
          <span className="text-blue-800 font-bold">Ethical, bias-aware AI:</span> Employs demographic-aware calibration and bias mitigation to ensure fairness.
        </li>
        <li>
          <span className="text-blue-800 font-bold">Modular orchestration:</span> Enables developer customization and integration of psychiatric logic through Lovable.
        </li>
      </ul>
    </CardContent>
  </Card>
);

export default NeuroPsychSolutionHighlights;
