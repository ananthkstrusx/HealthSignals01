
import React from 'react';

interface DetailedScanResultsProps {
  reading: {
    id: string;
    scan_date: string;
    confidence_score: number;
    scan_duration: number;
    vitals: {
      systolic_bp?: number;
      diastolic_bp?: number;
      heart_rate?: number;
      pulse?: number;
      hrv?: number;
      spO2?: number;
      temperature?: number;
    };
    biomarkers: {
      hemoglobin?: number;
      hbA1c?: number;
      total_cholesterol?: number;
      glucose?: number;
      bilirubin?: number;
      hydration?: number;
    };
    risk_scores: {
      cardiac?: number;
      cardiovascular?: number;
      diabetes?: number;
      metabolic?: number;
      overall?: number;
    };
  };
  compact?: boolean;
}

export const DetailedScanResults: React.FC<DetailedScanResultsProps> = ({
  reading,
  compact = false
}) => {
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const getRiskColor = (score: number) => {
    if (score <= 20) return 'text-green-600 bg-green-100';
    if (score <= 40) return 'text-yellow-600 bg-yellow-100';
    if (score <= 60) return 'text-orange-600 bg-orange-100';
    return 'text-red-600 bg-red-100';
  };

  // Compact version for accordion view
  if (compact) {
    return (
      <div className="border border-gray-300 rounded-lg overflow-hidden">
        {/* Compact Header Row */}
        <div className="grid grid-cols-4 border-b border-gray-300 bg-blue-50">
          <div className="border-r border-gray-300 p-2 font-semibold text-xs">Duration: {reading.scan_duration || 60}s</div>
          <div className="border-r border-gray-300 p-2 font-semibold text-xs">Confidence: {reading.confidence_score?.toFixed(0) || 0}%</div>
          <div className="border-r border-gray-300 p-2 font-semibold text-xs">BP: {Math.round(reading.vitals.systolic_bp || 0)}/{Math.round(reading.vitals.diastolic_bp || 0)}</div>
          <div className="p-2 font-semibold text-xs">HR: {Math.round(reading.vitals.heart_rate || 0)} bpm</div>
        </div>

        {/* Key Biomarkers Row */}
        <div className="grid grid-cols-4 border-b border-gray-300">
          <div className="border-r border-gray-300 p-2 text-xs">
            <span className="text-gray-600">Hb:</span> <span className="font-bold">{reading.biomarkers.hemoglobin?.toFixed(1) || 0}</span>
          </div>
          <div className="border-r border-gray-300 p-2 text-xs">
            <span className="text-gray-600">HbA1C:</span> <span className="font-bold">{reading.biomarkers.hbA1c?.toFixed(1) || 0}%</span>
          </div>
          <div className="border-r border-gray-300 p-2 text-xs">
            <span className="text-gray-600">Chol:</span> <span className="font-bold">{Math.round(reading.biomarkers.total_cholesterol || 0)}</span>
          </div>
          <div className="p-2 text-xs">
            <span className="text-gray-600">Gluc:</span> <span className="font-bold">{Math.round(reading.biomarkers.glucose || 0)}</span>
          </div>
        </div>

        {/* Risk Scores Row */}
        <div className="grid grid-cols-5">
          <div className={`border-r border-gray-300 p-2 text-center text-xs font-bold ${getRiskColor(reading.risk_scores.cardiac || 0)}`}>
            <div className="text-gray-600 font-normal">Cardiac</div>
            {reading.risk_scores.cardiac?.toFixed(0) || 0}%
          </div>
          <div className={`border-r border-gray-300 p-2 text-center text-xs font-bold ${getRiskColor(reading.risk_scores.cardiovascular || 0)}`}>
            <div className="text-gray-600 font-normal">Cardio</div>
            {reading.risk_scores.cardiovascular?.toFixed(0) || 0}%
          </div>
          <div className={`border-r border-gray-300 p-2 text-center text-xs font-bold ${getRiskColor(reading.risk_scores.diabetes || 0)}`}>
            <div className="text-gray-600 font-normal">Diabetes</div>
            {reading.risk_scores.diabetes?.toFixed(0) || 0}%
          </div>
          <div className={`border-r border-gray-300 p-2 text-center text-xs font-bold ${getRiskColor(reading.risk_scores.metabolic || 0)}`}>
            <div className="text-gray-600 font-normal">Metabolic</div>
            {reading.risk_scores.metabolic?.toFixed(0) || 0}%
          </div>
          <div className={`p-2 text-center text-xs font-bold ${getRiskColor(reading.risk_scores.overall || 0)}`}>
            <div className="text-gray-600 font-normal">Overall</div>
            {reading.risk_scores.overall?.toFixed(0) || 0}%
          </div>
        </div>
      </div>
    );
  }

  // Full detailed version (existing code)
  return (
    <div className="border border-gray-300 rounded-lg overflow-hidden">
      {/* Header Row */}
      <div className="grid grid-cols-6 border-b border-gray-300">
        <div className="border-r border-gray-300 p-3 bg-blue-50 font-semibold text-sm">
          Scan Completed Successfully
        </div>
        <div className="border-r border-gray-300 p-3 bg-blue-50 font-semibold text-sm">Duration</div>
        <div className="border-r border-gray-300 p-3 bg-blue-50 font-bold text-center">{reading.scan_duration || 60}</div>
        <div className="border-r border-gray-300 p-3 bg-blue-50 font-semibold text-sm">Seconds</div>
        <div className="border-r border-gray-300 p-3 bg-blue-50 font-semibold text-sm">Confidence</div>
        <div className="p-3 bg-blue-50 font-bold text-center">{reading.confidence_score?.toFixed(0) || 0}%</div>
      </div>

      {/* Vitals Row Header */}
      <div className="grid grid-cols-6 border-b border-gray-300">
        <div className="border-r border-gray-300 p-3 bg-blue-100 font-bold text-sm" style={{ gridColumn: 'span 6' }}>
          Vitals
        </div>
      </div>

      {/* Vitals Headers */}
      <div className="grid grid-cols-6 border-b border-gray-300">
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Blood Pressure (Sys/Dia)</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Heart Rate (bpm)</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Pulse (Breaths per min)</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">HRV (MS)</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">SPO2 %</div>
        <div className="p-2 bg-gray-50 text-xs font-medium">Temperature °F</div>
      </div>

      {/* Vitals Data */}
      <div className="grid grid-cols-6 border-b border-gray-300">
        <div className="border-r border-gray-300 p-2 text-center font-bold text-sm">
          {Math.round(reading.vitals.systolic_bp || 0)}/{Math.round(reading.vitals.diastolic_bp || 0)}
        </div>
        <div className="border-r border-gray-300 p-2 text-center font-bold text-sm">{Math.round(reading.vitals.heart_rate || 0)}</div>
        <div className="border-r border-gray-300 p-2 text-center font-bold text-sm">{Math.round(reading.vitals.pulse || 0)}</div>
        <div className="border-r border-gray-300 p-2 text-center font-bold text-sm">{Math.round(reading.vitals.hrv || 0)}</div>
        <div className="border-r border-gray-300 p-2 text-center font-bold text-sm">{reading.vitals.spO2?.toFixed(0) || 0}%</div>
        <div className="p-2 text-center font-bold text-sm">{reading.vitals.temperature?.toFixed(0) || 0}</div>
      </div>

      {/* Biomarkers Row Header */}
      <div className="grid grid-cols-6 border-b border-gray-300">
        <div className="border-r border-gray-300 p-3 bg-blue-100 font-bold text-sm" style={{ gridColumn: 'span 6' }}>
          Biomarkers
        </div>
      </div>

      {/* Biomarkers Headers */}
      <div className="grid grid-cols-6 border-b border-gray-300">
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Hemoglobin (g/DL)</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">HbA1C %</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Total Cholesterol (mg/DL)</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Glucose (mg/DL)</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Bilirubin (mg/DL)</div>
        <div className="p-2 bg-gray-50 text-xs font-medium">Hydration%</div>
      </div>

      {/* Biomarkers Data */}
      <div className="grid grid-cols-6 border-b border-gray-300">
        <div className="border-r border-gray-300 p-2 text-center font-bold text-sm">{reading.biomarkers.hemoglobin?.toFixed(0) || 0}</div>
        <div className="border-r border-gray-300 p-2 text-center font-bold text-sm">{reading.biomarkers.hbA1c?.toFixed(0) || 0}%</div>
        <div className="border-r border-gray-300 p-2 text-center font-bold text-sm">{Math.round(reading.biomarkers.total_cholesterol || 0)}</div>
        <div className="border-r border-gray-300 p-2 text-center font-bold text-sm">{Math.round(reading.biomarkers.glucose || 0)}</div>
        <div className="border-r border-gray-300 p-2 text-center font-bold text-sm">{reading.biomarkers.bilirubin?.toFixed(0) || 0}</div>
        <div className="p-2 text-center font-bold text-sm">{reading.biomarkers.hydration?.toFixed(0) || 0}%</div>
      </div>

      {/* Risk Scores Row Header */}
      <div className="grid grid-cols-6 border-b border-gray-300">
        <div className="border-r border-gray-300 p-3 bg-blue-100 font-bold text-sm">Risk Scores</div>
        <div className="p-3 bg-blue-100 text-xs font-medium" style={{ gridColumn: 'span 5' }}>
          Classify Low to High with color code on visual
        </div>
      </div>

      {/* Risk Scores Headers */}
      <div className="grid grid-cols-5 border-b border-gray-300">
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Cardiac</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Cardiovascular</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Diabetes</div>
        <div className="border-r border-gray-300 p-2 bg-gray-50 text-xs font-medium">Metabolic</div>
        <div className="p-2 bg-gray-50 text-xs font-medium">Overall</div>
      </div>

      {/* Risk Scores Data */}
      <div className="grid grid-cols-5">
        <div className={`border-r border-gray-300 p-2 text-center font-bold text-sm ${getRiskColor(reading.risk_scores.cardiac || 0)}`}>
          {reading.risk_scores.cardiac?.toFixed(0) || 0}%
        </div>
        <div className={`border-r border-gray-300 p-2 text-center font-bold text-sm ${getRiskColor(reading.risk_scores.cardiovascular || 0)}`}>
          {reading.risk_scores.cardiovascular?.toFixed(0) || 0}%
        </div>
        <div className={`border-r border-gray-300 p-2 text-center font-bold text-sm ${getRiskColor(reading.risk_scores.diabetes || 0)}`}>
          {reading.risk_scores.diabetes?.toFixed(0) || 0}%
        </div>
        <div className={`border-r border-gray-300 p-2 text-center font-bold text-sm ${getRiskColor(reading.risk_scores.metabolic || 0)}`}>
          {reading.risk_scores.metabolic?.toFixed(0) || 0}%
        </div>
        <div className={`p-2 text-center font-bold text-sm ${getRiskColor(reading.risk_scores.overall || 0)}`}>
          {reading.risk_scores.overall?.toFixed(0) || 0}%
        </div>
      </div>
    </div>
  );
};
