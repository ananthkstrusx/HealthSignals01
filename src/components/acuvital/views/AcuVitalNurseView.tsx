/**
 * AcuVital Nurse View
 * 
 * Similar to Physician View but with configurable restrictions:
 * - Optional read-only mode (no annotations)
 * - Optional metric restrictions (exclude sensitive data)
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
  Lock,
  UserPlus,
  TrendingUp,
  Heart,
  AlertCircle,
  Eye
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useConsentedPatients, usePatientConsent } from '@/hooks/acuvital/useConsentGatedData';
import { AcuVitalHistoricalTrends } from '../AcuVitalHistoricalTrends';
import { AcuVitalConsentRequestDialog } from '../consent/AcuVitalConsentRequestDialog';
import { formatDistanceToNow } from 'date-fns';

export function AcuVitalNurseView() {
  const { user } = useAuth();
  const { patients, loading: patientsLoading } = useConsentedPatients();
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const { hasConsent, consent, loading: consentLoading } = usePatientConsent(selectedPatientId || undefined);

  // Nurse-specific: Check if annotations are allowed (configurable by org)
  const canAnnotate = consent?.consent?.consent_type !== 'read_only';

  if (!user?.id) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Please log in to access nurse features.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-teal-700 to-teal-900 text-white border-0">
        <CardContent className="py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Heart className="h-8 w-8" />
              <div>
                <h2 className="text-xl font-semibold">Nurse Dashboard</h2>
                <p className="text-white/80 mt-1">
                  Patient care with consent-gated access
                </p>
              </div>
            </div>
            <Badge className="bg-white/20 text-white hover:bg-white/30">
              Nurse View
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Read-only mode indicator if applicable */}
      {!canAnnotate && selectedPatientId && hasConsent && (
        <Alert>
          <Eye className="h-4 w-4" />
          <AlertTitle>Read-Only Mode</AlertTitle>
          <AlertDescription>
            Your access is limited to viewing patient data. Annotations are not permitted.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Patient Selector */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-teal-600" />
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
              Patients with active consent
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
                  Request consent to view patient data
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
                        ? 'border-teal-500 bg-teal-50'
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
                          {patient.consentType === 'read_only' ? 'Read Only' : 'Full'}
                        </Badge>
                        {patient.expiresAt && (
                          <p className="text-[10px] text-muted-foreground mt-1">
                            {formatDistanceToNow(new Date(patient.expiresAt), { addSuffix: true })}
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
              <Activity className="h-5 w-5 text-teal-600" />
              Patient Vitals
            </CardTitle>
            <CardDescription>
              {selectedPatientId 
                ? 'Viewing patient health data'
                : 'Select a patient to view'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!selectedPatientId ? (
              <div className="text-center py-12">
                <Users className="h-16 w-16 mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground">
                  Select a patient from the list
                </p>
              </div>
            ) : consentLoading ? (
              <div className="text-center py-12 text-muted-foreground">
                Verifying access...
              </div>
            ) : !hasConsent ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>Access Denied</AlertTitle>
                <AlertDescription>
                  No valid consent for this patient.
                </AlertDescription>
              </Alert>
            ) : (
              <Tabs defaultValue="vitals">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="vitals">
                    <Activity className="h-4 w-4 mr-1" />
                    Current Vitals
                  </TabsTrigger>
                  <TabsTrigger value="trends">
                    <TrendingUp className="h-4 w-4 mr-1" />
                    Trends
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="vitals" className="mt-4">
                  <div className="space-y-4">
                    <div className="flex flex-wrap gap-1">
                      <span className="text-xs text-muted-foreground">Categories:</span>
                      {consent?.allowedCategories.map((cat) => (
                        <Badge key={cat} variant="outline" className="text-xs">
                          {cat}
                        </Badge>
                      ))}
                    </div>
                    
                    <p className="text-center text-muted-foreground py-8">
                      Patient vitals displayed here
                    </p>
                  </div>
                </TabsContent>

                <TabsContent value="trends" className="mt-4">
                  <AcuVitalHistoricalTrends userId={selectedPatientId} />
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
        requestorRole="nurse"
      />
    </div>
  );
}

export default AcuVitalNurseView;
