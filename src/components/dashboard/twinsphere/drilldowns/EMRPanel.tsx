/**
 * EMR Drilldown Panel
 * 
 * Data Sources:
 * - emr.clinical_notes
 * - emr.diagnoses
 * - emr.lab_results
 * - emr.medications_prescribed
 * 
 * Purpose: Provides clinical context from Electronic Medical Records
 * to support prediction rationale in TwinSphere™
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  FileText, 
  Stethoscope, 
  TestTube, 
  Pill, 
  Link2, 
  Link2Off,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { EMRData } from '@/store/useDashboardStore';

interface EMRPanelProps {
  emr: EMRData | null;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function EMRPanel({ emr, onRefresh, refreshing }: EMRPanelProps) {
  if (!emr || !emr.is_connected) {
    return (
      <div className="space-y-4">
        {/* Preamble */}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-4">
            <h3 className="font-semibold text-sm mb-1">🏥 EMR Integration</h3>
            <p className="text-xs text-muted-foreground">
              Connect your Electronic Medical Records to provide clinical context for TwinSphere™ predictions.
              EMR data strengthens prediction rationale with historical clinical evidence.
            </p>
          </CardContent>
        </Card>

        {/* Not Connected State */}
        <Card>
          <CardContent className="p-8 text-center">
            <Link2Off className="w-12 h-12 mx-auto mb-3 text-muted-foreground/50" />
            <h3 className="font-medium mb-2">EMR Not Connected</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Connect to your healthcare provider's EMR system to import clinical notes, 
              diagnoses, lab results, and medications.
            </p>
            <Button variant="outline" onClick={() => window.location.href = '/settings/integrations'}>
              <Link2 className="w-4 h-4 mr-2" />
              Connect EMR
            </Button>
          </CardContent>
        </Card>

        {/* Why Connect EMR */}
        <Card className="border-purple-200 bg-purple-50/50 dark:bg-purple-950/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-purple-700 dark:text-purple-300">
              Why Connect Your EMR?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                <span>Enriches TwinSphere™ predictions with clinical history</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                <span>Provides context for AI-generated health insights</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                <span>Enables more accurate medication interaction analysis</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                <span>Supports better simulation outcomes with real clinical data</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Preamble */}
      <Card className="border-primary/20 bg-primary/5">
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-1">🏥 EMR Integration</h3>
          <p className="text-xs text-muted-foreground">
            Clinical data from {emr.provider} supports TwinSphere™ predictions.
            Last synced: {new Date(emr.last_sync).toLocaleString()}
          </p>
        </CardContent>
      </Card>

      {/* Connection Status */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30">
                <Link2 className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h4 className="font-medium text-sm">{emr.provider}</h4>
                <p className="text-xs text-muted-foreground">Connected & Syncing</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={onRefresh}
              disabled={refreshing}
            >
              <RefreshCw className={cn("w-4 h-4 mr-1.5", refreshing && "animate-spin")} />
              Sync
            </Button>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="notes" className="w-full">
        <TabsList className="grid w-full grid-cols-4 h-auto">
          <TabsTrigger value="notes" className="text-xs py-2">
            <FileText className="w-3 h-3 mr-1 hidden sm:inline" />
            Notes
          </TabsTrigger>
          <TabsTrigger value="diagnoses" className="text-xs py-2">
            <Stethoscope className="w-3 h-3 mr-1 hidden sm:inline" />
            Diagnoses
          </TabsTrigger>
          <TabsTrigger value="labs" className="text-xs py-2">
            <TestTube className="w-3 h-3 mr-1 hidden sm:inline" />
            Labs
          </TabsTrigger>
          <TabsTrigger value="meds" className="text-xs py-2">
            <Pill className="w-3 h-3 mr-1 hidden sm:inline" />
            Meds
          </TabsTrigger>
        </TabsList>

        <TabsContent value="notes" className="mt-4">
          {emr.clinical_notes.length > 0 ? (
            <div className="space-y-3">
              {emr.clinical_notes.map((note) => (
                <Card key={note.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <Badge variant="outline" className="text-[10px]">{note.type}</Badge>
                      <span className="text-xs text-muted-foreground">{note.date}</span>
                    </div>
                    <p className="text-sm">{note.summary}</p>
                    <p className="text-xs text-muted-foreground mt-2">
                      Provider: {note.provider_name}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState icon={FileText} message="No clinical notes available" />
          )}
        </TabsContent>

        <TabsContent value="diagnoses" className="mt-4">
          {emr.diagnoses.length > 0 ? (
            <div className="space-y-2">
              {emr.diagnoses.map((dx, idx) => (
                <Card key={idx} className={cn(
                  dx.status === 'active' 
                    ? 'border-orange-200 bg-orange-50/50 dark:bg-orange-950/20' 
                    : ''
                )}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge variant="outline" className="text-[10px] mb-1">{dx.code}</Badge>
                        <h4 className="font-medium text-sm">{dx.description}</h4>
                        <p className="text-xs text-muted-foreground">Diagnosed: {dx.date}</p>
                      </div>
                      <Badge 
                        variant={dx.status === 'active' ? 'default' : 'secondary'}
                        className="text-[10px]"
                      >
                        {dx.status}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState icon={Stethoscope} message="No diagnoses recorded" />
          )}
        </TabsContent>

        <TabsContent value="labs" className="mt-4">
          {emr.lab_results.length > 0 ? (
            <div className="space-y-2">
              {emr.lab_results.map((lab) => (
                <Card key={lab.id} className={cn(
                  lab.status === 'critical' 
                    ? 'border-red-200 bg-red-50/50 dark:bg-red-950/20' 
                    : lab.status === 'abnormal'
                    ? 'border-yellow-200 bg-yellow-50/50 dark:bg-yellow-950/20'
                    : ''
                )}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="font-medium text-sm">{lab.test_name}</h4>
                        <p className="text-xs text-muted-foreground">{lab.date}</p>
                      </div>
                      <div className="text-right">
                        <div className="font-medium text-sm">
                          {lab.value} {lab.unit}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Ref: {lab.reference_range}
                        </div>
                        <Badge 
                          variant="outline" 
                          className={cn(
                            "text-[10px] mt-1",
                            lab.status === 'normal' ? 'text-green-600' :
                            lab.status === 'abnormal' ? 'text-yellow-600' :
                            'text-red-600'
                          )}
                        >
                          {lab.status}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState icon={TestTube} message="No lab results available" />
          )}
        </TabsContent>

        <TabsContent value="meds" className="mt-4">
          {emr.medications_prescribed.length > 0 ? (
            <div className="space-y-2">
              {emr.medications_prescribed.map((med, idx) => (
                <Card key={idx}>
                  <CardContent className="p-4">
                    <h4 className="font-medium text-sm">{med.name}</h4>
                    <p className="text-xs text-muted-foreground mt-1">
                      {med.instructions}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span>Prescribed: {med.prescribed_date}</span>
                      <span>By: {med.prescriber}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <EmptyState icon={Pill} message="No medications from EMR" />
          )}
        </TabsContent>
      </Tabs>

      {/* Prediction Rationale Integration */}
      <Card className="border-purple-200 bg-purple-50/50 dark:bg-purple-950/20">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-purple-700 dark:text-purple-300">
            🔮 How EMR Data Supports Predictions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-1.5 text-xs text-muted-foreground">
            <li>• Clinical notes provide context for symptom analysis</li>
            <li>• Active diagnoses inform risk stratification models</li>
            <li>• Lab trends validate or calibrate biomarker predictions</li>
            <li>• Medication history enables drug interaction checks</li>
          </ul>
        </CardContent>
      </Card>

      {/* Data Source */}
      <div className="flex items-center justify-center">
        <Badge variant="outline" className="text-[10px]">Source: {emr.provider} EMR</Badge>
      </div>
    </div>
  );
}

function EmptyState({ icon: Icon, message }: { icon: any; message: string }) {
  return (
    <Card>
      <CardContent className="p-6 text-center">
        <Icon className="w-8 h-8 mx-auto mb-2 text-muted-foreground/50" />
        <p className="text-sm text-muted-foreground">{message}</p>
      </CardContent>
    </Card>
  );
}
