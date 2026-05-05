import { Shield, CheckCircle2, AlertTriangle, XCircle, Clock, FileText, Lock, Users, Loader2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";
import { useSafetyComplianceData, AuditLogEntry } from "../hooks/useSafetyComplianceData";

interface SafetyCompliancePanelProps {
  patientId: string;
}

interface SafetyRule {
  id: string;
  name: string;
  status: 'active' | 'inactive';
  lastTriggered: string | null;
  vetoCount: number;
}

interface EscalationItem {
  id: string;
  intervention: string;
  reason: string;
  confidence: number;
  timestamp: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewer?: string;
}

export function SafetyCompliancePanel({ patientId }: SafetyCompliancePanelProps) {
  // Fetch real data from Supabase
  const { consentStatus, auditLog, loading, error } = useSafetyComplianceData(patientId);

  const safetyRules: SafetyRule[] = [
    { id: '1', name: 'Medication Interaction Check', status: 'active', lastTriggered: '2024-12-09', vetoCount: 3 },
    { id: '2', name: 'Contraindication Detection', status: 'active', lastTriggered: '2024-12-08', vetoCount: 1 },
    { id: '3', name: 'Age-Appropriate Dosing', status: 'active', lastTriggered: null, vetoCount: 0 },
    { id: '4', name: 'Allergy Cross-Reference', status: 'active', lastTriggered: '2024-12-10', vetoCount: 2 },
    { id: '5', name: 'Vital Range Boundary', status: 'active', lastTriggered: '2024-12-10', vetoCount: 5 },
    { id: '6', name: 'Confidence Threshold Gate', status: 'active', lastTriggered: '2024-12-10', vetoCount: 12 }
  ];

  const escalationQueue: EscalationItem[] = [
    {
      id: '1',
      intervention: 'Adjust blood pressure medication timing',
      reason: 'Moderate confidence (72%) - requires clinical judgment',
      confidence: 0.72,
      timestamp: '2024-12-10 10:15',
      status: 'pending'
    },
    {
      id: '2',
      intervention: 'Recommend cardiac stress test',
      reason: 'Low confidence (45%) - insufficient historical data',
      confidence: 0.45,
      timestamp: '2024-12-10 09:30',
      status: 'pending'
    },
    {
      id: '3',
      intervention: 'Increase walking duration',
      reason: 'Recent activity data shows capacity',
      confidence: 0.88,
      timestamp: '2024-12-09 14:20',
      status: 'approved',
      reviewer: 'Dr. Smith'
    }
  ];

  const getStatusBadge = (status: EscalationItem['status']) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">Pending</Badge>;
      case 'approved':
        return <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">Approved</Badge>;
      default:
        return <Badge className="bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">Rejected</Badge>;
    }
  };

  const getCategoryIcon = (category: AuditLogEntry['category']) => {
    switch (category) {
      case 'access':
        return <Users className="h-3.5 w-3.5 text-blue-500" />;
      case 'modification':
        return <FileText className="h-3.5 w-3.5 text-amber-500" />;
      case 'inference':
        return <Shield className="h-3.5 w-3.5 text-purple-500" />;
      case 'consent':
        return <Lock className="h-3.5 w-3.5 text-emerald-500" />;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <TwinSphereSectionPreamble
        title="Safety & Compliance — Rules, Escalations & Audit"
        description="Safety & Compliance ensures all recommendations pass safety rules before being shown. View vetoed recommendations, escalation history, and audit logs for HIPAA/PDPA compliance."
        details="Safety Rules Engine automatically blocks contraindicated or unsafe recommendations. Escalation Queue shows medium/low confidence recommendations awaiting clinician review. Consent Store links all data processing to patient consent artifacts. Audit Log provides immutable record of all twin operations for regulatory compliance."
        icon={<Shield className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {/* Safety Rules Status */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Safety Rules Engine
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {safetyRules.map((rule) => (
              <div
                key={rule.id}
                className="p-3 rounded-lg bg-muted/50 border flex items-start gap-3"
              >
                {rule.status === 'active' ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{rule.name}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {rule.vetoCount > 0 ? (
                      <span className="text-amber-600 dark:text-amber-400">{rule.vetoCount} vetoes</span>
                    ) : (
                      'No vetoes'
                    )}
                    {rule.lastTriggered && ` • Last: ${rule.lastTriggered}`}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Escalation Queue */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Escalation Queue
            {escalationQueue.filter(e => e.status === 'pending').length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {escalationQueue.filter(e => e.status === 'pending').length} pending
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {escalationQueue.map((item) => (
              <div
                key={item.id}
                className={`p-3 rounded-lg border ${
                  item.status === 'pending'
                    ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800'
                    : 'bg-muted/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="font-medium text-sm">{item.intervention}</div>
                  {getStatusBadge(item.status)}
                </div>
                <p className="text-xs text-muted-foreground mb-2">{item.reason}</p>
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>Confidence: {Math.round(item.confidence * 100)}%</span>
                  <span>•</span>
                  <span>{item.timestamp}</span>
                  {item.reviewer && (
                    <>
                      <span>•</span>
                      <span>Reviewed by: {item.reviewer}</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Consent Status */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <Lock className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Consent Store
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-muted/50 border text-center">
              <div className="mb-1">
                {consentStatus.dataProcessing ? (
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                ) : (
                  <XCircle className="h-5 w-5 mx-auto text-red-500" />
                )}
              </div>
              <div className="text-xs font-medium">Data Processing</div>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border text-center">
              <div className="mb-1">
                {consentStatus.aiPredictions ? (
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                ) : (
                  <XCircle className="h-5 w-5 mx-auto text-red-500" />
                )}
              </div>
              <div className="text-xs font-medium">AI Predictions</div>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border text-center">
              <div className="mb-1">
                {consentStatus.clinicianSharing ? (
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                ) : (
                  <XCircle className="h-5 w-5 mx-auto text-red-500" />
                )}
              </div>
              <div className="text-xs font-medium">Clinician Sharing</div>
            </div>
            <div className="p-3 rounded-lg bg-muted/50 border text-center">
              <div className="mb-1">
                {consentStatus.researchUse ? (
                  <CheckCircle2 className="h-5 w-5 mx-auto text-emerald-500" />
                ) : (
                  <XCircle className="h-5 w-5 mx-auto text-muted-foreground" />
                )}
              </div>
              <div className="text-xs font-medium">Research Use</div>
            </div>
          </div>
          {loading ? (
            <div className="mt-3 text-xs text-muted-foreground flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              Loading consent data...
            </div>
          ) : (
            <div className="mt-3 text-xs text-muted-foreground">
              Last updated: {consentStatus.lastUpdated || 'No consent records found'}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Audit Log */}
      <Card>
        <CardHeader className="pb-2 sm:pb-4">
          <CardTitle className="text-base sm:text-lg flex items-center gap-2">
            <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            Recent Audit Log
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              <span className="ml-2 text-sm text-muted-foreground">Loading audit logs...</span>
            </div>
          ) : auditLog.length === 0 ? (
            <div className="text-center py-8 text-sm text-muted-foreground">
              No audit log entries found
            </div>
          ) : (
            <div className="space-y-2">
              {auditLog.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="mt-0.5">{getCategoryIcon(entry.category)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm">{entry.action}</span>
                      <span className="text-xs text-muted-foreground whitespace-nowrap">{entry.timestamp}</span>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {entry.actor} • {entry.details}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
