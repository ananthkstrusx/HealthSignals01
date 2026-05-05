/**
 * AcuVital Org Admin View
 * 
 * Administrative view with ZERO PHI access:
 * - User provisioning
 * - Role assignment
 * - Integration management
 * - Audit metadata (no PHI)
 * - Emergency access review
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Users, 
  Settings,
  Shield,
  AlertTriangle,
  BarChart3,
  UserPlus,
  Lock,
  Building,
  Activity
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { AcuVitalAuditLogger } from '@/services/acuvital/auditLogger';
import { formatDistanceToNow } from 'date-fns';

export function AcuVitalOrgAdminView() {
  const { user } = useAuth();
  const [auditStats, setAuditStats] = useState<any>(null);
  const [pendingReviews, setPendingReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    
    // Fetch audit metadata (no PHI)
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const stats = await AcuVitalAuditLogger.getOrgAuditMetadata(
      'org-id', // Would come from user's org
      thirtyDaysAgo,
      now
    );
    setAuditStats(stats);

    // Fetch pending emergency reviews
    const reviews = await AcuVitalAuditLogger.getPendingEmergencyReviews();
    setPendingReviews(reviews);

    setLoading(false);
  };

  if (!user?.id) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          Please log in to access admin features.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-slate-700 to-slate-900 text-white border-0">
        <CardContent className="py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Building className="h-8 w-8" />
              <div>
                <h2 className="text-xl font-semibold">Organization Admin</h2>
                <p className="text-white/80 mt-1">
                  User management & compliance oversight
                </p>
              </div>
            </div>
            <Badge className="bg-white/20 text-white hover:bg-white/30">
              Org Admin View
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* PHI Access Warning */}
      <Alert className="border-amber-500 bg-amber-50">
        <Lock className="h-4 w-4 text-amber-600" />
        <AlertTitle className="text-amber-800">Zero PHI Access</AlertTitle>
        <AlertDescription className="text-amber-700">
          As an Organization Admin, you have no access to patient health data.
          You can manage users, integrations, and view anonymized audit metadata.
        </AlertDescription>
      </Alert>

      {/* Pending Emergency Reviews Alert */}
      {pendingReviews.length > 0 && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>{pendingReviews.length} Emergency Access Review{pendingReviews.length > 1 ? 's' : ''} Pending</AlertTitle>
          <AlertDescription>
            Emergency access events require review within 72 hours.
          </AlertDescription>
        </Alert>
      )}

      {/* Main Tabs */}
      <Tabs defaultValue="users">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="users">
            <Users className="h-4 w-4 mr-1" />
            Users
          </TabsTrigger>
          <TabsTrigger value="audit">
            <BarChart3 className="h-4 w-4 mr-1" />
            Audit
          </TabsTrigger>
          <TabsTrigger value="emergency">
            <AlertTriangle className="h-4 w-4 mr-1" />
            Emergency
            {pendingReviews.length > 0 && (
              <Badge variant="destructive" className="ml-1 h-5 w-5 p-0 text-xs">
                {pendingReviews.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="h-4 w-4 mr-1" />
            Settings
          </TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="mt-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="h-5 w-5" />
                  Add User
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input placeholder="user@example.com" />
                </div>
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="physician">Physician</SelectItem>
                      <SelectItem value="nurse">Nurse</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button className="w-full">
                  <UserPlus className="h-4 w-4 mr-2" />
                  Add User
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Organization Users
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-center text-muted-foreground py-8">
                  User list will be displayed here
                </p>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Audit Tab - Metadata Only, No PHI */}
        <TabsContent value="audit" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Audit Metrics (Last 30 Days)
              </CardTitle>
              <CardDescription>
                Anonymized access statistics — no patient data shown
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-center text-muted-foreground py-8">Loading...</p>
              ) : auditStats ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-4 rounded-lg bg-muted/50 text-center">
                    <p className="text-2xl font-bold">{auditStats.totalAccesses}</p>
                    <p className="text-sm text-muted-foreground">Total Accesses</p>
                  </div>
                  <div className="p-4 rounded-lg bg-muted/50 text-center">
                    <p className="text-2xl font-bold">{auditStats.uniqueAccessors}</p>
                    <p className="text-sm text-muted-foreground">Unique Users</p>
                  </div>
                  <div className="p-4 rounded-lg bg-red-50 text-center">
                    <p className="text-2xl font-bold text-red-600">{auditStats.deniedAccesses}</p>
                    <p className="text-sm text-muted-foreground">Denied</p>
                  </div>
                  <div className="p-4 rounded-lg bg-amber-50 text-center">
                    <p className="text-2xl font-bold text-amber-600">{auditStats.emergencyAccesses}</p>
                    <p className="text-sm text-muted-foreground">Emergency</p>
                  </div>
                </div>
              ) : (
                <p className="text-center text-muted-foreground py-8">No data available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Emergency Access Review Tab */}
        <TabsContent value="emergency" className="mt-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-600" />
                Emergency Access Reviews
              </CardTitle>
              <CardDescription>
                Review and document emergency (break-glass) access events
              </CardDescription>
            </CardHeader>
            <CardContent>
              {pendingReviews.length === 0 ? (
                <div className="text-center py-8">
                  <Shield className="h-12 w-12 mx-auto text-green-500/50 mb-3" />
                  <p className="text-muted-foreground">No pending reviews</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingReviews.map((review) => (
                    <div
                      key={review.id}
                      className="p-4 rounded-lg border border-amber-200 bg-amber-50/50"
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="border-amber-500">
                              {review.requestor_role}
                            </Badge>
                            <span className="text-sm text-muted-foreground">
                              accessed patient data
                            </span>
                          </div>
                          <p className="text-sm">
                            <strong>Justification:</strong> {review.justification}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(review.granted_at), { addSuffix: true })}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline">
                            Mark Reviewed
                          </Button>
                          <Button size="sm" variant="destructive">
                            Flag
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Settings Tab */}
        <TabsContent value="settings" className="mt-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Emergency Access Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Enable Emergency Access</p>
                    <p className="text-sm text-muted-foreground">
                      Allow break-glass access for emergencies
                    </p>
                  </div>
                  <Badge>Enabled</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Default Duration</p>
                    <p className="text-sm text-muted-foreground">
                      How long emergency access lasts
                    </p>
                  </div>
                  <span>60 minutes</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Nurse Configuration</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Allow Annotations</p>
                    <p className="text-sm text-muted-foreground">
                      Nurses can add clinical notes
                    </p>
                  </div>
                  <Badge>Enabled</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export default AcuVitalOrgAdminView;
