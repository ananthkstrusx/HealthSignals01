
import React, { memo } from 'react';
import { Badge } from "@/components/ui/badge";
import { UserCircle, Users, Database } from "lucide-react";
import { DataSource } from '@/components/clinical-data/data-models';

// Re-export the DataSource type for backward compatibility
export type { DataSource };

interface DataSourceBadgeProps {
  source: DataSource;
}

const DataSourceBadge = ({ source }: DataSourceBadgeProps) => {
  // Make sure we have a valid source value by using a default if it's invalid
  const safeSource: DataSource = ['patient', 'provider', 'insurance', 'ehr', 'wearable', 'fhir'].includes(source as DataSource) 
    ? source 
    : 'patient'; // Default to patient if an invalid source is provided
  
  const config = {
    'patient': { icon: <UserCircle className="h-3 w-3 mr-1" />, label: 'Patient', color: 'bg-blue-100 text-blue-800 hover:bg-blue-100' },
    'provider': { icon: <Users className="h-3 w-3 mr-1" />, label: 'Provider', color: 'bg-green-100 text-green-800 hover:bg-green-100' },
    'insurance': { icon: <Database className="h-3 w-3 mr-1" />, label: 'Insurance', color: 'bg-amber-100 text-amber-800 hover:bg-amber-100' },
    'ehr': { icon: <Database className="h-3 w-3 mr-1" />, label: 'EHR', color: 'bg-united-navy/10 text-united-navy hover:bg-united-navy/10' },
    'wearable': { icon: <Database className="h-3 w-3 mr-1" />, label: 'Wearable', color: 'bg-indigo-100 text-indigo-800 hover:bg-indigo-100' },
    'fhir': { icon: <Database className="h-3 w-3 mr-1" />, label: 'FHIR', color: 'bg-red-100 text-red-800 hover:bg-red-100' }
  };
  
  return (
    <Badge variant="outline" className={`flex items-center ${config[safeSource].color}`}>
      {config[safeSource].icon}
      {config[safeSource].label}
    </Badge>
  );
};

export default DataSourceBadge;
