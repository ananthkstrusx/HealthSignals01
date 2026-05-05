import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, CheckCircle, XCircle } from 'lucide-react';
import { ECGDataHierarchyService } from '@/services/ecgDataHierarchyService';
import { useToast } from '@/hooks/use-toast';

export const DataProvenanceTracker: React.FC = () => {
  const [provenance, setProvenance] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    loadProvenance();
  }, []);

  const loadProvenance = async () => {
    try {
      const data = await ECGDataHierarchyService.getDataProvenance();
      setProvenance(data || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load data provenance",
        variant: "destructive"
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Data Provenance & Regulatory Documentation
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg mb-4">
          <h4 className="font-medium mb-2">Synthetic Validation Exclusion Statement</h4>
          <p className="text-sm text-muted-foreground">
            "All claimed clinical performance metrics are derived solely from validation datasets 
            containing 100% real clinical ECGs. Synthetic data were used exclusively for model 
            training and fine-tuning."
          </p>
        </div>

        <div className="space-y-3">
          {provenance.map((record) => (
            <div key={record.id} className="p-4 border rounded-lg space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">{record.dataset_name}</h4>
                <div className="flex gap-2">
                  <Badge variant={record.provenance === 'real' ? 'default' : 'secondary'}>
                    {record.provenance}
                  </Badge>
                  {record.validation_used ? (
                    <Badge className="bg-green-500">
                      <CheckCircle className="h-3 w-3 mr-1" />
                      Validation
                    </Badge>
                  ) : (
                    <Badge variant="outline">
                      <XCircle className="h-3 w-3 mr-1" />
                      Training Only
                    </Badge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-sm text-muted-foreground">
                <div>Usage: {record.percentage_of_total}%</div>
                <div>Purpose: {record.intended_use}</div>
                <div>Source: {record.source_id || 'N/A'}</div>
              </div>

              {record.regulatory_notes && (
                <div className="text-xs text-muted-foreground bg-gray-50 p-2 rounded">
                  {record.regulatory_notes}
                </div>
              )}
            </div>
          ))}
        </div>

        {provenance.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No provenance records found</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
