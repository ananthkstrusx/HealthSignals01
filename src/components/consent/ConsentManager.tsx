
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Shield, Clock, User, Calendar, AlertCircle } from 'lucide-react';

interface ConsentProvider {
  id: string;
  name: string;
  type: string;
  dateGranted: string;
  expiresAt: string;
  status: 'active' | 'expired' | 'revoked';
  access: {
    demographics: boolean;
    medicalHistory: boolean;
    medications: boolean;
    labResults: boolean;
    vitals: boolean;
    documents: boolean;
  };
}

const ConsentManager: React.FC = () => {
  const { toast } = useToast();
  const [providers, setProviders] = useState<ConsentProvider[]>([
    {
      id: '1',
      name: 'Dr. Sarah Johnson',
      type: 'Primary Care Physician',
      dateGranted: '2023-04-15',
      expiresAt: '2024-04-15',
      status: 'active',
      access: {
        demographics: true,
        medicalHistory: true,
        medications: true,
        labResults: true,
        vitals: true,
        documents: true,
      },
    },
    {
      id: '2',
      name: 'City Hospital',
      type: 'Healthcare Organization',
      dateGranted: '2023-03-20',
      expiresAt: '2024-03-20',
      status: 'active',
      access: {
        demographics: true,
        medicalHistory: true,
        medications: true,
        labResults: true,
        vitals: false,
        documents: false,
      },
    },
    {
      id: '3',
      name: 'Dr. Michael Roberts',
      type: 'Specialist',
      dateGranted: '2022-10-05',
      expiresAt: '2023-04-05',
      status: 'expired',
      access: {
        demographics: true,
        medicalHistory: true,
        medications: false,
        labResults: true,
        vitals: true,
        documents: false,
      },
    },
  ]);

  const [editingProvider, setEditingProvider] = useState<ConsentProvider | null>(null);
  const [accessLevels, setAccessLevels] = useState({
    demographics: false,
    medicalHistory: false,
    medications: false,
    labResults: false,
    vitals: false,
    documents: false,
  });

  const handleRevokeConsent = (id: string) => {
    const updatedProviders = providers.map(provider => 
      provider.id === id ? { ...provider, status: 'revoked' as const } : provider
    );
    
    setProviders(updatedProviders);
    
    toast({
      title: "Consent revoked",
      description: "Your data access has been revoked for this provider.",
    });
  };

  const handleEditConsent = (provider: ConsentProvider) => {
    setEditingProvider(provider);
    setAccessLevels(provider.access);
  };

  const handleUpdateConsent = () => {
    if (!editingProvider) return;
    
    const updatedProviders = providers.map(provider => 
      provider.id === editingProvider.id 
        ? { ...provider, access: accessLevels } 
        : provider
    );
    
    setProviders(updatedProviders);
    setEditingProvider(null);
    
    toast({
      title: "Consent updated",
      description: "Your data sharing preferences have been updated.",
    });
  };

  const handleAccessChange = (field: keyof typeof accessLevels) => {
    setAccessLevels(prev => ({
      ...prev,
      [field]: !prev[field],
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Consent Management</h1>
        <p className="text-muted-foreground">Control who has access to your health data</p>
      </div>

      <Card className="forecura-card">
        <CardHeader>
          <CardTitle>What is consent management?</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div className="mt-1">
                <Shield className="h-5 w-5 text-united-navy dark:text-united-gold-light" />
              </div>
              <div>
                <h3 className="font-medium">You control your data</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Forecura gives you full control over who can access your health information. You can grant or revoke access at any time.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="mt-1">
                <User className="h-5 w-5 text-forecura-blue-400" />
              </div>
              <div>
                <h3 className="font-medium">Granular permissions</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  You can choose which specific data types each healthcare provider can access, from basic information to detailed medical records.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="mt-1">
                <Calendar className="h-5 w-5 text-united-navy dark:text-united-gold-light" />
              </div>
              <div>
                <h3 className="font-medium">Time-limited access</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  All consent grants expire automatically after 12 months, but you can revoke access earlier if needed.
                </p>
              </div>
            </div>
            
            <div className="flex items-start gap-3">
              <div className="mt-1">
                <Clock className="h-5 w-5 text-forecura-blue-400" />
              </div>
              <div>
                <h3 className="font-medium">Access audit trail</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Every time your data is accessed, we create a secure record that you can review at any time.
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="forecura-card">
        <CardHeader className="space-y-1">
          <div className="flex items-center justify-between">
            <CardTitle>Active Consent Grants</CardTitle>
            <Button variant="outline">Grant New Access</Button>
          </div>
          <CardDescription>Manage who has access to your health information</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {providers.map((provider) => (
              <div 
                key={provider.id} 
                className={`border rounded-lg p-4 ${
                  provider.status === 'expired' || provider.status === 'revoked' 
                    ? 'bg-gray-50 border-gray-200' 
                    : 'bg-white border-gray-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-medium text-lg">{provider.name}</h3>
                      <Badge variant={
                        provider.status === 'active' ? 'default' : 
                        provider.status === 'expired' ? 'outline' : 'destructive'
                      }>
                        {provider.status === 'active' ? 'Active' : 
                         provider.status === 'expired' ? 'Expired' : 'Revoked'}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground">{provider.type}</p>
                  </div>

                  <div className="flex gap-2 sm:justify-end">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleEditConsent(provider)}
                      disabled={provider.status !== 'active'}
                    >
                      Edit Access
                    </Button>
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => handleRevokeConsent(provider.id)}
                      disabled={provider.status !== 'active'}
                    >
                      Revoke
                    </Button>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-4">
                  <div className="text-sm">
                    <span className="text-muted-foreground">Granted:</span> {provider.dateGranted}
                  </div>
                  <div className="text-sm">
                    <span className="text-muted-foreground">Expires:</span> {provider.expiresAt}
                  </div>
                </div>

                <div className="mt-3 border-t pt-3">
                  <div className="text-sm font-medium mb-2">Data Access:</div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-2">
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${
                        provider.access.demographics ? 'bg-green-500' : 'bg-gray-300'
                      }`} />
                      <span className="text-sm">Demographics</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${
                        provider.access.medicalHistory ? 'bg-green-500' : 'bg-gray-300'
                      }`} />
                      <span className="text-sm">Medical History</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${
                        provider.access.medications ? 'bg-green-500' : 'bg-gray-300'
                      }`} />
                      <span className="text-sm">Medications</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${
                        provider.access.labResults ? 'bg-green-500' : 'bg-gray-300'
                      }`} />
                      <span className="text-sm">Lab Results</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${
                        provider.access.vitals ? 'bg-green-500' : 'bg-gray-300'
                      }`} />
                      <span className="text-sm">Vitals</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${
                        provider.access.documents ? 'bg-green-500' : 'bg-gray-300'
                      }`} />
                      <span className="text-sm">Documents</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={!!editingProvider} onOpenChange={(open) => !open && setEditingProvider(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Access Permissions</DialogTitle>
            <DialogDescription>
              Update which data {editingProvider?.name} can access
            </DialogDescription>
          </DialogHeader>
          
          <div className="grid gap-4 py-4">
            <div className="flex items-start gap-3 border-b pb-3">
              <AlertCircle className="h-5 w-5 text-amber-500" />
              <div className="text-sm">
                Only share the minimum necessary information with each provider based on their role in your care.
              </div>
            </div>
            
            <div className="grid gap-2">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="demographics" 
                  checked={accessLevels.demographics} 
                  onCheckedChange={() => handleAccessChange('demographics')} 
                />
                <Label htmlFor="demographics">Demographics</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="medicalHistory" 
                  checked={accessLevels.medicalHistory} 
                  onCheckedChange={() => handleAccessChange('medicalHistory')} 
                />
                <Label htmlFor="medicalHistory">Medical History</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="medications" 
                  checked={accessLevels.medications} 
                  onCheckedChange={() => handleAccessChange('medications')} 
                />
                <Label htmlFor="medications">Medications</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="labResults" 
                  checked={accessLevels.labResults} 
                  onCheckedChange={() => handleAccessChange('labResults')} 
                />
                <Label htmlFor="labResults">Lab Results</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="vitals" 
                  checked={accessLevels.vitals} 
                  onCheckedChange={() => handleAccessChange('vitals')} 
                />
                <Label htmlFor="vitals">Vitals</Label>
              </div>
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="documents" 
                  checked={accessLevels.documents} 
                  onCheckedChange={() => handleAccessChange('documents')} 
                />
                <Label htmlFor="documents">Documents</Label>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingProvider(null)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateConsent}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ConsentManager;
