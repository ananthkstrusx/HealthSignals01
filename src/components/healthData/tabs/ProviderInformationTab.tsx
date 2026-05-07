
import React, { memo,  useState  } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useProviderInformation } from '@/hooks/useProviderInformation';
import { Trash2, Edit } from 'lucide-react';

const ProviderInformationTab = () => {
  const { providers, loading, saveProviderInfo, updateProviderInfo, deleteProviderInfo } = useProviderInformation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    provider_name: '',
    physician_name: '',
    contact_details: ''
  });

  const handleInputChange = (name: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.provider_name.trim()) {
      return;
    }

    setIsSubmitting(true);

    try {
      const providerData = {
        provider_name: formData.provider_name,
        physician_name: formData.physician_name || null,
        contact_details: formData.contact_details ? JSON.parse(formData.contact_details) : null
      };

      if (editingId) {
        await updateProviderInfo(editingId, providerData);
        setEditingId(null);
      } else {
        await saveProviderInfo(providerData);
      }

      // Reset form
      setFormData({
        provider_name: '',
        physician_name: '',
        contact_details: ''
      });

    } catch (error: any) {
      console.error('Error submitting provider information:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = (provider: any) => {
    setFormData({
      provider_name: provider.provider_name || '',
      physician_name: provider.physician_name || '',
      contact_details: provider.contact_details ? JSON.stringify(provider.contact_details) : ''
    });
    setEditingId(provider.id);
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setFormData({
      provider_name: '',
      physician_name: '',
      contact_details: ''
    });
  };

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this provider information?')) {
      await deleteProviderInfo(id);
    }
  };

  if (loading) {
    return <div>Loading provider information...</div>;
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{editingId ? 'Edit Provider Information' : 'Add Provider Information'}</CardTitle>
          <CardDescription>
            {editingId ? 'Update provider details' : 'Record information about your healthcare providers'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="provider_name">Provider Name *</Label>
              <Input
                id="provider_name"
                placeholder="e.g., City General Hospital"
                value={formData.provider_name}
                onChange={(e) => handleInputChange('provider_name', e.target.value)}
                required
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="physician_name">Physician Name</Label>
              <Input
                id="physician_name"
                placeholder="e.g., Dr. Smith"
                value={formData.physician_name}
                onChange={(e) => handleInputChange('physician_name', e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="contact_details">Contact Details (JSON)</Label>
              <Textarea
                id="contact_details"
                placeholder='e.g., {"phone": "555-0123", "email": "contact@hospital.com"}'
                value={formData.contact_details}
                onChange={(e) => handleInputChange('contact_details', e.target.value)}
                disabled={isSubmitting}
              />
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={isSubmitting} className="bg-united-navy hover:bg-united-navy-dark text-white">
                {isSubmitting ? 'Saving...' : editingId ? 'Update Provider' : 'Save Provider'}
              </Button>
              {editingId && (
                <Button type="button" variant="outline" onClick={handleCancelEdit} className="border-united-navy text-united-navy hover:bg-united-navy/10">
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      {providers.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Your Healthcare Providers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {providers.map((provider) => (
                <div key={provider.id} className="border rounded-lg p-4">
                  <div className="flex justify-between items-start">
                    <div className="space-y-2">
                      <h3 className="font-semibold">{provider.provider_name}</h3>
                      {provider.physician_name && (
                        <p className="text-sm text-muted-foreground">
                          Physician: {provider.physician_name}
                        </p>
                      )}
                      {provider.contact_details && (
                        <p className="text-sm text-muted-foreground">
                          Contact: {JSON.stringify(provider.contact_details)}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Added: {new Date(provider.created_at!).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEdit(provider)}
                        className="border-united-navy/30 text-united-navy hover:bg-united-navy/10"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDelete(provider.id!)}
                        className="border-united-navy/30 text-united-navy hover:bg-united-navy/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ProviderInformationTab;
