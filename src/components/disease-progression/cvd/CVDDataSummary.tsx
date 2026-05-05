
import React from 'react';

interface CVDDataSummaryProps {
  cvdDataCount: number;
}

const CVDDataSummary: React.FC<CVDDataSummaryProps> = ({ cvdDataCount }) => {
  return (
    <div>
      <h3 className="text-lg font-medium">Existing Reports</h3>
      <p className="text-sm text-muted-foreground">
        {cvdDataCount} CVD risk reports available
      </p>
    </div>
  );
};

export default CVDDataSummary;
