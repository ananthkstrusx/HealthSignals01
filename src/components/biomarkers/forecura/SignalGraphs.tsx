
import React from "react";

const COLORS: Record<string, string> = {
  R: "#ef4444",
  G: "#22c55e",
  B: "#3b82f6",
  Y: "#eab308",
};

function renderGraph(label: string, data: number[], color: string) {
  if (!data.length) return null;
  // Map values to SVG points (vertical scaled for -2~+3 OD units)
  const points = data.map(
    (v, i, arr) =>
      `${2 + (i * 196) / (arr.length - 1)},${40 - 35*((v-1)/2.5)}`
  ).join(" ");
  return (
    <div className="flex flex-col items-start w-full sm:w-auto">
      <svg width={200} height={42} className="block bg-slate-100 rounded shadow border border-slate-200">
        <polyline fill="none" stroke={color} strokeWidth="2" points={points} />
      </svg>
      <div className="text-xs mt-1 px-1 font-medium" style={{ color }}>{label} OD</div>
    </div>
  );
}

const SignalGraphs: React.FC<{ channels: Record<string, number[]> }> = ({ channels }) => (
  <div className="bg-white rounded-lg shadow p-4 flex flex-wrap sm:flex-row gap-4 w-full justify-around items-end">
    {["R", "G", "B", "Y"].map((ch) =>
      renderGraph(ch, channels[ch] ?? [], COLORS[ch])
    )}
  </div>
);

export default SignalGraphs;
