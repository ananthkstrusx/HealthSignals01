/**
 * AcuVital Physician View
 * 
 * Consent-gated clinical access for physicians.
 * - Patient selector (only consented patients)
 * - Consent-gated vitals display
 * - Clinical annotation capabilities
 * - Consent request workflow
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Users, 
  Activity, 
  FileEdit, 
  Lock,
  UserPlus,
  TrendingUp,
  Stethoscope,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useConsentedPatients, usePatientConsent } from '@/hooks/acuvital/useConsentGatedData';
import { AcuVitalHistoricalTrends } from '../AcuVitalHistoricalTrends';
import { AcuVitalConsentRequestDialog } from '../consent/AcuVitalConsentRequestDialog';
import { formatDistanceToNow } from 'date-fns';

export function AcuVitalPhysicianView() {
  const { user } = useAuth();
  const { patients, loading: patientsLoading } = useConsentedPatients();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const { hasConsent, consent, loading: consentLoading } = usePatientConsent(selectedPatientId || undefined);

  if (!user?.id) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Please log in to access physician features.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-united-navy to-united-blue-dark text-white border-0">
        <CardContent className="py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Stethoscope className="h-8 w-8" />
              <div>
                <h2 className="text-xl font-semibold">Physician Dashboard</h2>
                <p className="text-white/80 mt-1">
                  Consent-gated patient data access
                </p>
              </div>
            </div>
            <Badge className="bg-white/20 text-white hover:bg-white/30">
              Physician View
            </Badge>
          </div>
        </CardContent>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Patient Selector */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-united-gold" />
                <CardTitle className="text-lg">My Patients</CardTitle>
              </div>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => setRequestDialogOpen(true)}
              >
                <UserPlus className="h-4 w-4 mr-1" />
                Request
              </Button>
            </div>
            <CardDescription>
              Patients who have granted you access
            </CardDescription>
          </CardHeader>
          <CardContent>
            {patientsLoading ? (
              <p className="text-center text-muted-foreground py-4">Loading...</p>
            ) : patients.length === 0 ? (
              <div className="text-center py-8">
                <Lock className="h-12 w-12 mx-auto text-muted-foreground/50 mb-3" />
                <p className="text-muted-foreground">No patients yet</p>
                <p className="text-sm text-muted-foreground mt-1">
                  Request consent from patients to view their data
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {patients.map((patient) => (
                  <div
                    key={patient.patientId}
                    onClick={() => setSelectedPatientId(patient.patientId)}
                    className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                      selectedPatientId === patient.patientId
                        ? 'border-united-gold bg-united-gold/5'
                        : 'hover:border-muted-foreground/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm">Patient</p>
                        <p className="text-xs text-muted-foreground font-mono">
                          {patient.patientId.slice(0, 8)}...
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline" className="text-xs">
                          {patient.consentType === 'full_access' ? 'Full' :
                           patient.consentType === 'read_annotate' ? 'R+A' : 'Read'}
                        </Badge>
                        {patient.expiresAt && (
                          <p className="text-[10px] text-muted-foreground mt-1">
                            Expires {formatDistanceToNow(new Date(patient.expiresAt), { addSuffix: true })}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Patient Data View */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-united-gold" />
              Patient Data
            </CardTitle>
            <CardDescription>
              {selectedPatientId 
                ? 'Viewing consent-gated patient data'
                : 'Select a patient to view their data'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedPatientId ? (
              <div className="text-center py-12">
                <Users className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground">
                  Select a patient from the list to view their health data
                </p>
              </div>
            ) : consentLoading ? (
              <div className="text-center py-12 text-muted-foreground">
                Checking consent...
              </div>
            ) : !hasConsent ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Access Denied</AlertTitle>
                <AlertDescription>
                  You do not have valid consent to view this patient's data.
                  <Button 
                    variant="link" 
                    className="px-1"
                    onClick={() => setRequestDialogOpen(true)}
                  >
                    Request consent
                  </Button>
                </AlertDescription>
              </Alert>
            ) : (
              <Tabs defaultValue="vitals">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="vitals">
                    <Activity className="h-4 w-4 mr-1" />
                    Vitals
                  </TabsTrigger>
                  <TabsTrigger value="trends">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    Trends
                  </TabsTrigger>
                  <TabsTrigger value="notes">
                    <FileEdit className="h-4 w-4 mr-1" />
                    Notes
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="vitals" className="mt-4">
                  <div className="space-y-4">
                    {/* Consent scope indicator */}
                    <div className="flex flex-wrap gap-1">
                      <span className="text-xs text-muted-foreground">Access scope:</span>
                      {consent?.allowedCategories.map((cat) => (
                        <Badge key={cat} variant="outline" className="text-xs">
                          {cat}
                        </Badge>
                      ))}
                    </div>
                    
                    <p className="text-center text-muted-foreground py-8">
                      Patient vitals will be displayed here based on consent scope
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="trends" className="mt-4">
                  <AcuVitalHistoricalTrends userId={selectedPatientId} />
                </TabsContent>

                <TabsContent value="notes" className="mt-4">
                  {consent?.accessType === 'partial' || consent?.consent?.consent_type === 'read_only' ? (
                    <Alert>
                      <Lock className="h-4 w-4" />
                      <AlertDescription>
                        Your consent level does not permit annotations.
                      </AlertDescription>
                    </Alert>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-muted-foreground text-center py-8">
                        Clinical annotation interface will be displayed here
                      </p>
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>
      </div>

      <AcuVitalConsentRequestDialog
        open={requestDialogOpen}
        onOpenChange={setRequestDialogOpen}
        requestorId={user.id}
        requestorRole="physician"
      />
    </div>
  );
}

export default AcuVitalPhysicianView;
