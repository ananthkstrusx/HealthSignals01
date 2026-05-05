
import React from "react";
import ValidationTestCasePanel from "./ValidationTestCasePanel";

export const ValidationsQAModule: React.FC = () => {
  return (
    <div>
      <div className="font-semibold text-lg mb-2">Validation & QA Dashboard</div>
      <div className="text-sm text-gray-600 mb-4">
        Compare model outputs to ground-truth data. Run synthetic tests across skin types, see Bland–Altman plots, and check MAE.
      </div>
      <ValidationTestCasePanel />
    </div>
  );
};

export default ValidationsQAModule;
