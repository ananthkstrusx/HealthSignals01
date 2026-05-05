
import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Loader2, Save, Link, RefreshCw, Check, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { toast } from '@/components/ui/use-toast';

interface ProfileIntegrationsProps {
  profileData: any;
  updateProfile: (data: any) => Promise<void>;
  isLoading: boolean;
}

const ProfileIntegrations: React.FC<ProfileIntegrationsProps> = ({
  profileData,
  updateProfile,
  isLoading
}) => {
  const [formData, setFormData] = useState({
    fhir_patient_resource: profileData?.integrations?.fhir_patient_resource || '',
    external_emr_id: profileData?.integrations?.external_emr_id || '',
    linked_devices: profileData?.integrations?.linked_devices || [],
    last_sync_date: profileData?.integrations?.last_sync_date || null,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const simulateSync = async () => {
    toast({
      title: "Sync initiated",
      description: "Synchronizing with external systems..."
    });
    
    // Simulate sync delay
    setTimeout(() => {
      const now = new Date().toISOString();
      setFormData(prev => ({ ...prev, last_sync_date: now }));
      
      toast({
        title: "Sync complete",
        description: "Successfully synchronized with external systems",
      });
    }, 2000);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await updateProfile({
      integrations: {
        ...formData
      }
    });
    setSubmitting(false);
  };

  // Format date for display
  const formatDate = (dateString?: string | null) => {
    if (!dateString) return 'Never';
    try {
      const date = new Date(dateString);
      return date.toLocaleString();
    } catch (error) {
      return dateString;
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <h3 className="text-lg font-medium">External System Integration</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="external_emr_id">External EMR ID</Label>
              <Input
                id="external_emr_id"
                name="external_emr_id"
                value={formData.external_emr_id}
                onChange={handleChange}
                placeholder="ID from hospital/clinic system"
                disabled={isLoading || submitting}
              />
            </div>
            
            <div>
              <Label htmlFor="fhir_patient_resource" className="flex items-center">
                <Link className="h-4 w-4 mr-1" />
                FHIR Patient Resource
              </Label>
              <Input
                id="fhir_patient_resource"
                name="fhir_patient_resource"
                value={formData.fhir_patient_resource}
                onChange={handleChange}
                placeholder="FHIR resource URL"
                disabled={isLoading || submitting}
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium">Last Synchronized</h4>
              <p className="text-sm text-muted-foreground">
                {formatDate(formData.last_sync_date)}
              </p>
            </div>
            
            <Button
              type="button"
              variant="outline"
              onClick={simulateSync}
              disabled={isLoading || submitting}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Sync Now
            </Button>
          </div>

          <h3 className="text-lg font-medium mt-6">Connected Devices</h3>
          
          <div className="space-y-4">
            <div className="border rounded-md p-4 bg-background">
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center">
                  <Check className="h-5 w-5 text-green-500 mr-2" />
                  <div>
                    <h4 className="font-medium">Apple Health</h4>
                    <p className="text-sm text-muted-foreground">Connected on Apr 12, 2023</p>
                  </div>
                </div>
                <Badge className="bg-green-500">Connected</Badge>
              </div>
              <div className="flex justify-end">
                <Button type="button" variant="ghost" size="sm">
                  Disconnect
                </Button>
                <Button type="button" variant="ghost" size="sm">
                  <ExternalLink className="h-3 w-3 mr-1" />
                  Settings
                </Button>
              </div>
            </div>

            <div className="border rounded-md p-4 bg-background">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-medium">Fitbit</h4>
                  <p className="text-sm text-muted-foreground">Not connected</p>
                </div>
                <Button type="button" size="sm">Connect</Button>
              </div>
            </div>

            <div className="border rounded-md p-4 bg-background">
              <div className="flex justify-between items-center">
                <div>
                  <h4 className="font-medium">Google Fit</h4>
                  <p className="text-sm text-muted-foreground">Not connected</p>
                </div>
                <Button type="button" size="sm">Connect</Button>
              </div>
            </div>
            
            <div className="mt-2 text-sm text-muted-foreground">
              <p>Connected devices can automatically sync health and activity data with your profile.</p>
            </div>
          </div>

          <div className="flex justify-end">
            <Button 
              type="submit" 
              disabled={isLoading || submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  Save Changes
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default ProfileIntegrations;
