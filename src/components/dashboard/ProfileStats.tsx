
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';

interface ProfileStatsProps {
  vitals: any;
  biomarkers: any;
  isLoading: boolean;
}

const ProfileStats: React.FC<ProfileStatsProps> = ({ vitals, biomarkers, isLoading }) => {
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-4 w-32 mb-2" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-4 w-32 mb-2" />
        <Skeleton className="h-16 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-medium mb-2">Vital Signs</h3>
        <div className="space-y-2">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Heart Rate</span>
              <span>{vitals?.heartRate || 'N/A'} bpm</span>
            </div>
            <Progress value={vitals?.heartRate ? Math.min((vitals.heartRate / 120) * 100, 100) : 0} className="h-2" />
          </div>
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span>Blood Pressure</span>
              <span>{vitals?.systolicBP || 'N/A'}/{vitals?.diastolicBP || 'N/A'} mmHg</span>
            </div>
            <Progress value={vitals?.systolicBP ? Math.min((vitals.systolicBP / 180) * 100, 100) : 0} className="h-2" />
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium mb-2">Biomarkers</h3>
        <div className="space-y-2">
          {biomarkers?.hba1c && (
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>HbA1c</span>
                <span>{biomarkers.hba1c}%</span>
              </div>
              <Progress value={Math.min((biomarkers.hba1c / 10) * 100, 100)} className="h-2" />
            </div>
          )}
          {biomarkers?.cholesterol && (
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Total Cholesterol</span>
                <span>{biomarkers.cholesterol} mg/dL</span>
              </div>
              <Progress value={Math.min((biomarkers.cholesterol / 300) * 100, 100)} className="h-2" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfileStats;
