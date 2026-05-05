import React from "react";
import { getNeuroPsychIndexStatus, useNeuroPsychReferenceRanges } from "@/hooks/ai-neuropsych/useNeuroPsychReferenceRanges";

interface Props {
  cli: number | null | undefined;
  esi: number | null | undefined;
  ssi: number | null | undefined;
  fmi: number | null | undefined;
  nprs: number | null | undefined;
  loading: boolean;
  error: any;
}

const NeuroPsychSummaryResultsTable: React.FC<Props> = ({ cli, esi, ssi, fmi, nprs, loading, error }) => {
  const { data: refRanges = [], isLoading: refRangesLoading, error: refError } = useNeuroPsychReferenceRanges();
  const refMap = Object.fromEntries(
    (refRanges || []).map(r => [r.index_key, r])
  );

  if (loading || refRangesLoading) {
    return <div className="text-center text-blue-600 font-semibold py-6">Loading data...</div>
  }
  if (error) {
    return <div className="text-center text-red-500 font-semibold py-4">Error: {error}</div>
  }
  if (refError) {
    return <div className="text-center text-red-500 font-semibold py-4">Error: {refError.message}</div>
  }
  if (cli===undefined && esi===undefined && ssi===undefined && fmi===undefined && nprs===undefined) {
    return <div className="text-center text-muted-foreground py-6">No data available.</div>
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full border rounded text-sm text-left">
        <thead>
          <tr>
            <th className="px-3 py-2 font-semibold">Index</th>
            <th className="px-3 py-2">Value</th>
            <th className="px-3 py-2">Normal Range</th>
            <th className="px-3 py-2">Evaluation</th>
            <th className="px-3 py-2">Reference Model</th>
            <th className="px-3 py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {/* CLI */}
          {(() => {
            const cliVal = typeof cli === "number" ? cli : null;
            let status;
            if (cliVal === null) {
              status = { status: "unknown", explanation: "No value or reference" };
            } else if (cliVal >= 0.8 && cliVal <= 1.5) {
              status = { status: "normal", explanation: "Within normal range (0.8 – 1.5)" };
            } else if (cliVal > 1.5) {
              status = { status: "abnormal", explanation: "Cognitive Overload (>1.5)" };
            } else {
              status = { status: "abnormal", explanation: "Below lower bound (0.8)" };
            }
            return (
              <tr key="CLI">
                <td className="px-3 py-2 font-medium">Cognitive Load Index (CLI)</td>
                <td className="px-3 py-2 font-mono text-blue-700">{cliVal !== null ? cliVal.toFixed(2) : "—"}</td>
                <td className="px-3 py-2">0.8 – 1.5</td>
                <td className="px-3 py-2">&gt;1.5 (Cognitive Overload)</td>
                <td className="px-3 py-2">NASA-TLX, Cognitive Load Theory</td>
                <td className="px-3 py-2">
                  {status.status === "normal" ? (
                    <span className="px-2 py-1 bg-green-200 text-green-900 rounded">Normal</span>
                  ) : status.status === "abnormal" ? (
                    <span className="px-2 py-1 bg-red-200 text-red-900 rounded">Abnormal</span>
                  ) : (
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded">Unknown</span>
                  )}
                  <div className="text-xs text-muted-foreground">{status.explanation}</div>
                </td>
              </tr>
            );
          })()}
          {/* ESI */}
          {(() => {
            const esiVal = typeof esi === "number" ? esi : null;
            let status;
            if (esiVal === null) {
              status = { status: "unknown", explanation: "No value or reference" };
            } else if (esiVal >= 50 && esiVal <= 150) {
              status = { status: "normal", explanation: "Within normal range (50 – 150)" };
            } else if (esiVal > 150) {
              status = { status: "abnormal", explanation: "Heightened Emotional Arousal (>150)" };
            } else {
              status = { status: "abnormal", explanation: "Below lower bound (50)" };
            }
            return (
              <tr key="ESI">
                <td className="px-3 py-2 font-medium">Emotional State Index (ESI)</td>
                <td className="px-3 py-2 font-mono text-blue-700">{esiVal !== null ? esiVal.toFixed(2) : "—"}</td>
                <td className="px-3 py-2">50 – 150</td>
                <td className="px-3 py-2">&gt;150 (Heightened Emotional Arousal)</td>
                <td className="px-3 py-2">Russell’s Circumplex Model, PANAS</td>
                <td className="px-3 py-2">
                  {status.status === "normal" ? (
                    <span className="px-2 py-1 bg-green-200 text-green-900 rounded">Normal</span>
                  ) : status.status === "abnormal" ? (
                    <span className="px-2 py-1 bg-red-200 text-red-900 rounded">Abnormal</span>
                  ) : (
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded">Unknown</span>
                  )}
                  <div className="text-xs text-muted-foreground">{status.explanation}</div>
                </td>
              </tr>
            );
          })()}
          {/* SSI */}
          {(() => {
            const ssiVal = typeof ssi === "number" ? ssi : null;
            let status;
            if (ssiVal === null) {
              status = { status: "unknown", explanation: "No value or reference" };
            } else if (ssiVal >= 4.0 && ssiVal <= 6.5) {
              status = { status: "normal", explanation: "Within normal range (4.0 – 6.5)" };
            } else if (ssiVal > 6.5) {
              status = { status: "abnormal", explanation: "Excessively Positive (>6.5)" };
            } else {
              status = { status: "abnormal", explanation: "Below lower bound (4.0)" };
            }
            return (
              <tr key="SSI">
                <td className="px-3 py-2 font-medium">Speech Sentiment Index (SSI)</td>
                <td className="px-3 py-2 font-mono text-blue-700">{ssiVal !== null ? ssiVal.toFixed(2) : "—"}</td>
                <td className="px-3 py-2">4.0 – 6.5</td>
                <td className="px-3 py-2">6.5 (Excessively Positive)</td>
                <td className="px-3 py-2">LIWC, VADER</td>
                <td className="px-3 py-2">
                  {status.status === "normal" ? (
                    <span className="px-2 py-1 bg-green-200 text-green-900 rounded">Normal</span>
                  ) : status.status === "abnormal" ? (
                    <span className="px-2 py-1 bg-red-200 text-red-900 rounded">Abnormal</span>
                  ) : (
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded">Unknown</span>
                  )}
                  <div className="text-xs text-muted-foreground">{status.explanation}</div>
                </td>
              </tr>
            );
          })()}
          {/* FMI */}
          {(() => {
            const fmiVal = typeof fmi === "number" ? fmi : null;
            let status;
            if (fmiVal === null) {
              status = { status: "unknown", explanation: "No value or reference" };
            } else if (fmiVal >= 0.5 && fmiVal <= 1.2) {
              status = { status: "normal", explanation: "Within normal range (0.5 – 1.2)" };
            } else if (fmiVal > 1.2) {
              status = { status: "abnormal", explanation: "Exaggerated Expression (>1.2)" };
            } else {
              status = { status: "abnormal", explanation: "Below lower bound (0.5)" };
            }
            return (
              <tr key="FMI">
                <td className="px-3 py-2 font-medium">Facial Micro-Expression Index (FMI)</td>
                <td className="px-3 py-2 font-mono text-blue-700">{fmiVal !== null ? fmiVal.toFixed(2) : "—"}</td>
                <td className="px-3 py-2">0.5 – 1.2</td>
                <td className="px-3 py-2">1.2 (Exaggerated Expression)</td>
                <td className="px-3 py-2">Facial Action Coding System (FACS)</td>
                <td className="px-3 py-2">
                  {status.status === "normal" ? (
                    <span className="px-2 py-1 bg-green-200 text-green-900 rounded">Normal</span>
                  ) : status.status === "abnormal" ? (
                    <span className="px-2 py-1 bg-red-200 text-red-900 rounded">Abnormal</span>
                  ) : (
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded">Unknown</span>
                  )}
                  <div className="text-xs text-muted-foreground">{status.explanation}</div>
                </td>
              </tr>
            );
          })()}
          {/* NPRS */}
          {[{
            key: "NPRS",
            label: "Neuropsychiatric Risk Score (NPRS)",
            value: nprs,
          }].map((idx) => {
            const ref = refMap[idx.key];
            const val = idx.value;
            const normalMin = (ref && ref.normal_min !== null) ? ref.normal_min : 50;
            const normalMax = (ref && ref.normal_max !== null) ? ref.normal_max : 150;
            const fallbackRange = `${normalMin} – ${normalMax}`;
            const fallbackEval = `>${normalMax} (Elevated Risk)`;
            const fallbackModel = "DSM-5, Structured Clinical Assessments";
            const normalRange = (ref && ref.normal_min !== null && ref.normal_max !== null)
              ? `${ref.normal_min} – ${ref.normal_max}${ref.unit ? " " + ref.unit : ""}`
              : fallbackRange;
            const evaluation =
              ref && ref.abnormal_threshold !== null
                ? `${ref.evaluation_direction} ${ref.abnormal_threshold}${ref.unit ? " " + ref.unit : ""} (Elevated Risk)`
                : fallbackEval;
            const model =
              ref && ref.reference_model
                ? ref.reference_model
                : fallbackModel;

            let statusInfo: { status: "normal" | "abnormal" | "unknown", explanation: string };
            if (typeof val !== "number") {
              statusInfo = { status: "unknown", explanation: "No value or reference" };
            } else if (val >= normalMin && val <= normalMax) {
              statusInfo = { status: "normal", explanation: `Within normal range (${normalMin} – ${normalMax})` };
            } else {
              statusInfo = { status: "abnormal", explanation: `Outside normal range (${normalMin} – ${normalMax})` };
            }

            return (
              <tr key={idx.key}>
                <td className="px-3 py-2 font-medium">{idx.label}</td>
                <td className="px-3 py-2 font-mono text-blue-700">{val !== undefined && val !== null ? val.toFixed(2) : "—"}</td>
                <td className="px-3 py-2">{normalRange}</td>
                <td className="px-3 py-2">{evaluation}</td>
                <td className="px-3 py-2">{model}</td>
                <td className="px-3 py-2">
                  {statusInfo.status === "normal" ? (
                    <span className="px-2 py-1 bg-green-200 text-green-900 rounded">Normal</span>
                  ) : statusInfo.status === "abnormal" ? (
                    <span className="px-2 py-1 bg-red-200 text-red-900 rounded">Abnormal</span>
                  ) : (
                    <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded">Unknown</span>
                  )}
                  <div className="text-xs text-muted-foreground">{statusInfo.explanation}</div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default NeuroPsychSummaryResultsTable;
