import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, Clock, User, CheckCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ModelAuditProps {
  patientId: string;
}

interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  model: string;
  user: string;
  status: 'approved' | 'rejected' | 'pending';
}

const auditEntries: AuditEntry[] = [
  { id: '1', timestamp: '2025-12-11 14:30', action: 'Version Release (Offline)', model: 'VitalFusion v2.4', user: 'Dr. Chen', status: 'approved' },
  { id: '2', timestamp: '2025-12-11 12:15', action: 'Threshold Change', model: 'BP Classifier', user: 'Admin', status: 'approved' },
  { id: '3', timestamp: '2025-12-10 18:45', action: 'Offline Validation Queued', model: 'Glucose Predictor', user: 'ML Team', status: 'pending' },
  { id: '4', timestamp: '2025-12-10 09:20', action: 'Config Update', model: 'ECG Analyzer', user: 'Dr. Smith', status: 'rejected' },
];

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'approved':
      return <CheckCircle className="h-4 w-4 text-green-600" />;
    case 'rejected':
      return <XCircle className="h-4 w-4 text-red-600" />;
    default:
      return <Clock className="h-4 w-4 text-yellow-600" />;
  }
};

export function ModelAudit({ patientId }: ModelAuditProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-slate-500/10">
            <FileText className="h-4 w-4 text-slate-500" />
          </div>
          Model Governance Audit Trail
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {auditEntries.map((entry) => (
            <div key={entry.id} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
              {getStatusIcon(entry.status)}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium truncate">{entry.action}</span>
                  <Badge 
                    variant="outline" 
                    className={
                      entry.status === 'approved' ? 'bg-green-500/10 text-green-600' :
                      entry.status === 'rejected' ? 'bg-red-500/10 text-red-600' :
                      'bg-yellow-500/10 text-yellow-600'
                    }
                  >
                    {entry.status}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {entry.model} • {entry.user}
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                  <Clock className="h-3 w-3" />
                  {entry.timestamp}
                </div>
              </div>
            </div>
          ))}
        </div>
        
        <div className="mt-4 text-center">
          <Badge variant="outline" className="text-xs">
            Showing last 4 entries • View full audit log
          </Badge>
        </div>
        
        <p className="text-[10px] text-muted-foreground text-center mt-3 italic">
          All model changes occur offline through controlled validation processes
        </p>
      </CardContent>
    </Card>
  );
}
