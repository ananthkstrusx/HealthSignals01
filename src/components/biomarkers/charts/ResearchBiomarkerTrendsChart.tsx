
import React from "react";
import { LineChart, Line, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { RESEARCH_BIOMARKER_REFERENCES } from '@/types/researchBiomarkers';

interface Props {
  data: any[];
  biomarkerKey: string;
}

export const ResearchBiomarkerTrendsChart: React.FC<Props> = ({
  data,
  biomarkerKey,
}) => {
  const fieldMeta = RESEARCH_BIOMARKER_REFERENCES[biomarkerKey];

  if (!fieldMeta) {
    return null;
  }

  // Prepare the data for chart
  const chartData = data
    .map((scan) => {
      const researchBiomarkers = scan.research_biomarkers || {};
      const value = researchBiomarkers[biomarkerKey];
      // Only include valid numeric values, exclude null, undefined, and non-numeric
      const numericValue = (typeof value === "number" && isFinite(value) && value !== null) ? value : null;
      
      const dt = scan.scan_date
        ? new Date(scan.scan_date).toLocaleDateString()
        : "";
      return { date: dt, value: numericValue };
    })
    .filter(item => item.value !== null && item.date)
    .reverse(); // Display oldest -> newest

  if (chartData.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <p>No data available for {fieldMeta.name}</p>
      </div>
    );
  }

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
            name={fieldMeta?.name}
            stroke="#8b5cf6"
            strokeWidth={2}
            dot={{ r: 3 }}
            connectNulls={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ResearchBiomarkerTrendsChart;
