
import React from 'react';

const odColorKeys = [
  { label: "OD-Red", key: "odRed", color: "text-red-700" },
  { label: "OD-Green", key: "odGreen", color: "text-green-700" },
  { label: "OD-Blue", key: "odBlue", color: "text-blue-700" },
  { label: "OD-Yellow", key: "odYellow", color: "text-yellow-700" }
];

export const ODSpectrumTable: React.FC<{ latestOD: Record<string, number> }> = ({ latestOD }) => (
  <div className="flex-1">
    <div className="text-blue-900 font-bold mb-2 text-center">
      Latest OD Signals
    </div>
    <table className="min-w-[220px] text-xs border rounded shadow bg-slate-50 mx-auto">
      <thead>
        <tr>
          {odColorKeys.map(col => (
            <th key={col.key} className={"px-2 py-1 border-b " + col.color}>{col.label}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          {odColorKeys.map(col => (
            <td key={col.key} className="px-2 py-1 text-center">{latestOD[col.key]?.toFixed(4)}</td>
          ))}
        </tr>
      </tbody>
    </table>
  </div>
);
