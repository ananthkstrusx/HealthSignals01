
import React, { ReactNode } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';

export interface DetailItem {
  label: string;
  value: string | number | null;
  isAbnormal?: boolean;
}

interface DiagnosticDataCardProps {
  title: string;
  details: DetailItem[];
  date?: string;
  actions?: ReactNode;
  status?: string;
}

const DiagnosticDataCard: React.FC<DiagnosticDataCardProps> = ({ 
  title, 
  details, 
  date,
  actions,
  status
}) => {
  const formattedDate = date ? format(new Date(date), 'MMM d, yyyy') : null;

  const getBadgeVariant = (status?: string) => {
    if (!status) return "secondary";
    
    const statusLower = status.toLowerCase();
    if (statusLower === "normal") return "success";
    if (statusLower === "abnormal") return "destructive";
    if (statusLower === "active") return "default";
    if (statusLower === "inactive") return "secondary";
    if (statusLower === "pending") return "warning";
    return "secondary";
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex justify-between items-start">
          <CardTitle className="text-lg">{title}</CardTitle>
          {actions && (
            <div className="flex space-x-1">
              {actions}
            </div>
          )}
        </div>
        {status && (
          <Badge variant={getBadgeVariant(status) as any} className="mt-1">
            {status}
          </Badge>
        )}
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {details.map((detail, index) => (
            <div key={index} className="flex justify-between text-sm">
              <span className="font-medium">{detail.label}:</span>
              <span className={`text-muted-foreground ${detail.isAbnormal ? 'text-red-500 font-bold' : ''}`}>
                {detail.value}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
      {formattedDate && (
        <CardFooter className="pt-1 text-xs text-muted-foreground">
          Date: {formattedDate}
        </CardFooter>
      )}
    </Card>
  );
};

export default DiagnosticDataCard;
