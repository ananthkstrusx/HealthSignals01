import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Share2, 
  Users, 
  Shield, 
  Clock, 
  CheckCircle,
  Mail,
  UserPlus,
  Eye,
  Link2
} from 'lucide-react';
import { useRespiratoryPanels } from '../context/useRespiratoryPanels';
import { toast } from 'sonner';

interface SharedAccess {
  id: string;
  name: string;
  email: string;
  role: 'caregiver' | 'physician' | 'family';
  accessLevel: 'view' | 'full';
  sharedAt: string;
  lastAccess: string | null;
  active: boolean;
}

export const SharingPanel: React.FC = () => {
  const { selectedPatient } = useRespiratoryPanels();
  const [shareEmail, setShareEmail] = useState('');
  const [shareRole, setShareRole] = useState<'caregiver' | 'physician' | 'family'>('caregiver');
  
  // Mock shared access data - would come from database
  const [sharedAccess, setSharedAccess] = useState<SharedAccess[]>([
    {
      id: '1',
      name: 'Dr. Sarah Johnson',
      email: 'sarah.johnson@hospital.com',
      role: 'physician',
      accessLevel: 'full',
      sharedAt: '2024-01-15',
      lastAccess: '2024-01-20',
      active: true
    },
    {
      id: '2',
      name: 'Mary Smith',
      email: 'mary.smith@email.com',
      role: 'family',
      accessLevel: 'view',
      sharedAt: '2024-01-10',
      lastAccess: null,
      active: true
    }
  ]);

  const handleShareAccess = () => {
    if (!shareEmail) {
      toast.error('Please enter an email address');
      return;
    }
    
    toast.success(`Sharing invitation sent to ${shareEmail}`);
    setShareEmail('');
  };

  const handleRevokeAccess = (id: string) => {
    setSharedAccess(prev => prev.filter(a => a.id !== id));
    toast.success('Access revoked successfully');
  };

  const getRoleBadge = (role: string) => {
    const colors: Record<string, string> = {
      physician: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
      caregiver: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
      family: 'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300'
    };
    return (
      <Badge variant="outline" className={`capitalize ${colors[role] || ''}`}>
        {role}
      </Badge>
    );
  };

  if (!selectedPatient) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Share2 className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">Select a Patient</h3>
          <p className="text-sm text-muted-foreground text-center">
            Please select a patient to manage data sharing with caregivers.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="bg-gradient-to-r from-green-500/5 to-green-500/10 border-green-500/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5 text-green-600" />
            Caregiver Data Sharing
          </CardTitle>
          <CardDescription>
            Share respiratory data with caregivers, physicians, and family members for {selectedPatient.patient_name}
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Share New Access */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <UserPlus className="h-4 w-4" />
            Share Access
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email Address</Label>
              <div className="flex gap-2">
                <Mail className="h-4 w-4 mt-3 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter email to share with..."
                  value={shareEmail}
                  onChange={(e) => setShareEmail(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Role</Label>
              <div className="flex gap-2">
                {(['caregiver', 'physician', 'family'] as const).map((role) => (
                  <Button
                    key={role}
                    variant={shareRole === role ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setShareRole(role)}
                    className="capitalize"
                  >
                    {role}
                  </Button>
                ))}
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <span className="text-sm">Include AI insights and interpretations</span>
            </div>
            <Switch defaultChecked />
          </div>

          <Button onClick={handleShareAccess} className="w-full sm:w-auto gap-2">
            <Link2 className="h-4 w-4" />
            Send Sharing Invitation
          </Button>
        </CardContent>
      </Card>

      {/* Current Shared Access */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" />
            Current Shared Access
          </CardTitle>
          <CardDescription>
            People who can view this patient's respiratory data
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sharedAccess.length > 0 ? (
            <div className="space-y-3">
              {sharedAccess.map((access) => (
                <div
                  key={access.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{access.name}</p>
                      <p className="text-xs text-muted-foreground">{access.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {getRoleBadge(access.role)}
                    <Badge variant="outline" className="gap-1">
                      <Eye className="h-3 w-3" />
                      {access.accessLevel}
                    </Badge>
                    {access.lastAccess && (
                      <span className="text-xs text-muted-foreground hidden sm:block">
                        <Clock className="h-3 w-3 inline mr-1" />
                        Last: {access.lastAccess}
                      </span>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleRevokeAccess(access.id)}
                    >
                      Revoke
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No shared access configured</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* HIPAA Compliance Note */}
      <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
        <CardContent className="py-4">
          <div className="flex items-start gap-3">
            <Shield className="h-5 w-5 text-amber-600 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-amber-700 dark:text-amber-300">HIPAA & PDPA Compliance</p>
              <p className="text-muted-foreground mt-1">
                All data sharing is logged and audited. Recipients must agree to data protection terms before accessing patient data.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
