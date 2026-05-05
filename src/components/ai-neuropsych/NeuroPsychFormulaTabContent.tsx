
import React from "react";

interface Props {
  title: string;
  latex: string;
  description: string;
  definitions: string[];
  details?: React.ReactNode;
}

const NeuroPsychFormulaTabContent: React.FC<Props> = ({
  title,
  latex,
  description,
  definitions,
  details,
}) => (
  <div className="space-y-4">
    <h2 className="text-lg font-semibold">{title}</h2>
    <div className="my-2 px-2 py-2 bg-gray-50 rounded border">
      <span className="font-mono text-base break-words text-blue-900 block overflow-x-auto">{latex}</span>
    </div>
    <div className="text-muted-foreground">{description}</div>
    <ul className="list-disc ml-6 space-y-1 text-sm">
      {definitions.map((def, idx) => (
        <li key={idx}>{def}</li>
      ))}
    </ul>
    {details}
  </div>
);

export default NeuroPsychFormulaTabContent;
