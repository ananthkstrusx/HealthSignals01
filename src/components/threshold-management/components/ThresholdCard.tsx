
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Stethoscope, AlertTriangle, TrendingUp, Clock, CheckCircle } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { useAuth } from '@/contexts/AuthContext';

interface Threshold {
  id: string;
  user_id: string | null;
  parameter_name: string;
  parameter_type: string;
  min_value: number | null;
  max_value: number | null;
  unit: string | null;
  age_range_min: number | null;
  age_range_max: number | null;
  gender: string;
  diagnosis_codes: string[] | null;
  approval_status: string;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  created_by: string;
  approved_by: string | null;
  approved_at: string | null;
  patient_name?: string;
}

interface ThresholdCardProps {
  threshold: Threshold;
  onDelete: (thresholdId: string) => Promise<void>;
}

const ThresholdCard: React.FC<ThresholdCardProps> = ({ threshold, onDelete }) => {
  const { user } = useAuth();
  const isHealthProvider = ['physician', 'nurse', 'pa_admin', 'super_user', 'org_admin'].includes(user?.role || '');

  const formatParameterName = (name: string) => {
    return name.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatRange = (min: number | null, max: number | null, unit: string | null) => {
    const unitStr = unit ? ` ${unit}` : '';
    if (min !== null && max !== null) {
      return `${min} - ${max}${unitStr}`;
    } else if (min !== null) {
      return `≥ ${min}${unitStr}`;
    } else if (max !== null) {
      return `≤ ${max}${unitStr}`;
    }
    return 'No range set';
  };

  const getParameterTypeLabel = (type: string) => {
    const typeLabels: Record<string, string> = {
      'blood_work': 'Blood Work',
      'vital_signs': 'Vital Signs',
      'measurements': 'Body Measurements',
      'cardiac': 'Heart Health',
      'metabolic': 'Metabolic Health',
      'neurological': 'Neurological'
    };
    return typeLabels[type] || type.replace('_', ' ');
  };

  const getStatusBadge = () => {
    if (threshold.approval_status === 'pending') {
      return (
        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
          <Clock className="h-3 w-3 mr-1" />
          Pending Approval
        </Badge>
      );
    } else if (threshold.approval_status === 'approved' && threshold.is_active) {
      return (
        <Badge variant="default" className="bg-green-500">
          <CheckCircle className="h-3 w-3 mr-1" />
          Active
        </Badge>
      );
    } else {
      return (
        <Badge variant="secondary">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Inactive
        </Badge>
      );
    }
  };

  const handleDelete = async () => {
    await onDelete(threshold.id);
  };

  return (
    <Card className="border-l-4 border-l-blue-500">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-blue-600" />
              {formatParameterName(threshold.parameter_name)}
              {isHealthProvider && threshold.patient_name && (
                <span className="text-sm font-normal text-muted-foreground">
                  for {threshold.patient_name}
                </span>
              )}
            </CardTitle>
            <p className="text-sm text-muted-foreground">
              {getParameterTypeLabel(threshold.parameter_type)}
            </p>
          </div>
          {getStatusBadge()}
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1">
            <TrendingUp className="h-4 w-4 text-blue-600" />
            <span className="font-medium">Threshold Range:</span>
            <span className="text-blue-700 font-medium">
              {formatRange(threshold.min_value, threshold.max_value, threshold.unit)}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="font-medium">Status:</span>
            <div className={threshold.is_active ? 'text-green-600' : 'text-gray-500'}>
              {threshold.approval_status === 'pending' ? 'Awaiting Approval' : 
               threshold.is_active ? 'Active Monitoring' : 'Inactive'}
            </div>
          </div>
          <div>
            <span className="font-medium">Created:</span>
            <div>{new Date(threshold.created_at).toLocaleDateString()}</div>
          </div>
          <div>
            <span className="font-medium">Patient Age:</span>
            <div className="text-blue-600">
              {threshold.age_range_min ? `${threshold.age_range_min} years` : 'Not specified'}
            </div>
          </div>
        </div>

        {threshold.diagnosis_codes && threshold.diagnosis_codes.length > 0 && (
          <div className="mt-3">
            <span className="font-medium text-sm">Associated Conditions:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {threshold.diagnosis_codes.slice(0, 3).map((code) => (
                <Badge key={code} variant="secondary" className="text-xs">
                  {code}
                </Badge>
              ))}
              {threshold.diagnosis_codes.length > 3 && (
                <Badge variant="secondary" className="text-xs">
                  +{threshold.diagnosis_codes.length - 3} more
                </Badge>
              )}
            </div>
          </div>
        )}

        {threshold.notes && (
          <div className="mt-3">
            <span className="font-medium text-sm">Clinical Rationale:</span>
            <p className="text-sm text-muted-foreground mt-1">{threshold.notes}</p>
          </div>
        )}

        {isHealthProvider && (
          <div className="flex gap-2 mt-4">
            <Button variant="outline" size="sm" className="flex items-center gap-1">
              <Edit className="h-3 w-3" />
              Edit Threshold
            </Button>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="flex items-center gap-1 text-red-600 hover:text-red-700">
                  <Trash2 className="h-3 w-3" />
                  Delete
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete Medical Threshold</AlertDialogTitle>
                  <AlertDialogDescription>
                    Are you sure you want to delete this medical threshold for {threshold.patient_name}? 
                    This will stop monitoring alerts for this parameter.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction 
                    onClick={handleDelete}
                    className="bg-red-600 hover:bg-red-700"
                  >
                    Delete Threshold
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ThresholdCard;
