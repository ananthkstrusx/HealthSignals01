
import React from "react";
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

interface Props {
  data: any[];
  biomarkerKey: string;
  biomarkerFields: { key: string, label: string, unit: string }[];
}

export const HistoricalBiomarkerTrendsChart: React.FC<Props> = ({
  data,
  biomarkerKey,
  biomarkerFields,
}) => {
  const fieldMeta = biomarkerFields.find(f => f.key === biomarkerKey);

  // Prepare the data for chart
  const chartData = data
    .map((scan) => {
      const v = scan.biomarkers?.[biomarkerKey];
      let value = (typeof v === "number" && isFinite(v)) ? v : null;
      // Clamp HbA1c and Hemoglobin for chart as well
      if (biomarkerKey === "hbA1c" && value !== null) value = Math.max(3, Math.min(15, value));
      if (biomarkerKey === "hemoglobin" && value !== null) value = Math.max(5, Math.min(20, value));
      if (biomarkerKey === "hrv" && value !== null) value = Math.max(0, value); // HRV never below 0
      const dt = scan.scan_date
        ? new Date(scan.scan_date).toLocaleDateString()
        : "";
      return { date: dt, value };
    })
    .reverse(); // Display oldest -> newest

  return (
    <div style={{ width: "100%", height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <CartesianGrid stroke="#ccc" strokeDasharray="3 3" />
          <XAxis dataKey="date" tick={{ fontSize: 11 }} />
          <YAxis
            domain={["auto", "auto"]}
            tick={{ fontSize: 11 }}
            label={{
              value: fieldMeta?.unit ?? "",
              angle: -90,
              position: "insideLeft",
              style: { textAnchor: "middle" },
            }}
            width={38}
          />
          <Tooltip
            formatter={(v: any) => v === null ? "--" : v}
            labelClassName="text-xs"
          />
          <Legend />
          <Line
            type="monotone"
            dataKey="value"
            name={fieldMeta?.label}
            stroke="#3b82f6"
            strokeWidth={2}
            dot={{ r: 3 }}
            connectNulls
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
export default HistoricalBiomarkerTrendsChart;
