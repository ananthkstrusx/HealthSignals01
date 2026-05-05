import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, XCircle, TrendingUp } from 'lucide-react';
import { ECGDataHierarchyService } from '@/services/ecgDataHierarchyService';
import { useToast } from '@/hooks/use-toast';

export const DomainGapAuditPanel: React.FC = () => {
  const [audits, setAudits] = useState<any[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    loadAudits();
  }, []);

  const loadAudits = async () => {
    try {
      const data = await ECGDataHierarchyService.getDomainGapAudits();
      setAudits(data || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load domain gap audits",
        variant: "destructive"
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Domain Gap Audits
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {audits.map((audit) => (
            <div key={audit.id} className="p-4 border rounded-lg space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">
                  {new Date(audit.audit_date).toLocaleDateString()}
                </span>
                {audit.audit_passed ? (
                  <Badge className="bg-green-500">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Passed
                  </Badge>
                ) : (
                  <Badge variant="destructive">
                    <XCircle className="h-3 w-3 mr-1" />
                    Failed
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground">FID Score</div>
                  <div className="text-sm font-medium">{audit.fid_score?.toFixed(4) || 'N/A'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground">MMD Score</div>
                  <div className="text-sm font-medium">{audit.mmd_score?.toFixed(4) || 'N/A'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground">KL Divergence</div>
                  <div className="text-sm font-medium">{audit.kl_divergence?.toFixed(4) || 'N/A'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground">QRS Duration KL</div>
                  <div className="text-sm font-medium">{audit.qrs_duration_kl?.toFixed(4) || 'N/A'}</div>
                </div>
              </div>

              <div className="text-xs text-muted-foreground">
                Thresholds: FID &lt; {audit.fid_threshold}, MMD &lt; {audit.mmd_threshold}
              </div>
            </div>
          ))}
        </div>

        {audits.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <TrendingUp className="h-12 w-12 mx-auto mb-2 opacity-50" />
            <p>No domain gap audits recorded</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
