
import React from 'react';
import { AlertCircle, Users, CheckCircle, Clock } from 'lucide-react';

interface ThresholdInfoCardsProps {
  isHealthProvider: boolean;
  isPatient: boolean;
}

const ThresholdInfoCards: React.FC<ThresholdInfoCardsProps> = ({
  isHealthProvider,
  isPatient
}) => {
  if (isHealthProvider) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-blue-600" />
            <h3 className="font-medium text-blue-900">Patient-Centered Care</h3>
          </div>
          <p className="text-sm text-blue-700 mt-1">
            Set personalized thresholds considering patient age, gender, ethnicity, and medical history.
          </p>
        </div>
        
        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <h3 className="font-medium text-green-900">Evidence-Based</h3>
          </div>
          <p className="text-sm text-green-700 mt-1">
            Thresholds based on clinical guidelines and patient-specific factors for optimal care.
          </p>
        </div>
        
        <div className="bg-amber-50 p-4 rounded-lg border border-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <h3 className="font-medium text-amber-900">Real-time Monitoring</h3>
          </div>
          <p className="text-sm text-amber-700 mt-1">
            Automatic alerts when patient values exceed personalized thresholds.
          </p>
        </div>
      </div>
    );
  }

  if (isPatient) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-blue-600" />
            <h3 className="font-medium text-blue-900">Personalized for You</h3>
          </div>
          <p className="text-sm text-blue-700 mt-1">
            These thresholds are customized based on your age, gender, and medical conditions.
          </p>
        </div>
        
        <div className="bg-green-50 p-4 rounded-lg border border-green-200">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-green-600" />
            <h3 className="font-medium text-green-900">Proactive Care</h3>
          </div>
          <p className="text-sm text-green-700 mt-1">
            Your healthcare team monitors these values to provide timely interventions.
          </p>
        </div>
      </div>
    );
  }

  return null;
};

export default ThresholdInfoCards;
