
import React from "react";

export const MAEMetricsDisplay: React.FC<{ preds: number[]; refs: number[] }> = ({ preds, refs }) => {
  if (!preds.length || preds.length !== refs.length) return <div>--</div>;
  const mae =
    preds.length > 0
      ? (preds.reduce((sum, p, i) => sum + Math.abs(p - refs[i]), 0) / preds.length)
      : NaN;
  return (
    <div>
      <span className="font-medium">Mean Absolute Error (MAE): </span>
      <span>{mae.toFixed(3)}</span>
    </div>
  );
};
export default MAEMetricsDisplay;
