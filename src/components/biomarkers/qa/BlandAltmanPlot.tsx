
import React from "react";
import { ResponsiveContainer, ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";

type Props = {
  predictions: number[];
  references: number[];
};

function getBlandAltmanData(pred: number[], ref: number[]) {
  // Bland–Altman: mean = (pred + ref) / 2, diff = pred - ref
  return pred.map((p, i) => ({
    mean: (p + ref[i]) / 2,
    diff: p - ref[i],
  }));
}

export const BlandAltmanPlot: React.FC<Props> = ({ predictions, references }) => {
  if (predictions.length !== references.length || predictions.length === 0) {
    return <div className="text-sm text-red-500">Predictions and reference lengths must match and not be empty.</div>;
  }
  const data = getBlandAltmanData(predictions, references);
  return (
    <div className="w-full h-72">
      <ResponsiveContainer>
        <ScatterChart>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="mean" type="number" name="Mean" />
          <YAxis dataKey="diff" type="number" name="Difference" />
          <Scatter data={data} fill="#008cff" />
          <Tooltip />
        </ScatterChart>
      </ResponsiveContainer>
      <div className="text-xs text-gray-500 mt-2">
        Bland–Altman plot: X = (Prediction + Reference) / 2, Y = Prediction − Reference
      </div>
    </div>
  );
};
export default BlandAltmanPlot;
