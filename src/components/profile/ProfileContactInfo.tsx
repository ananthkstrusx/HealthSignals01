
import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save } from 'lucide-react';

interface ProfileContactInfoProps {
  profileData: any;
  updateProfile: (data: any) => Promise<void>;
  isLoading: boolean;
}

const ProfileContactInfo: React.FC<ProfileContactInfoProps> = ({ 
  profileData, 
  updateProfile, 
  isLoading 
}) => {
  const [formData, setFormData] = useState({
    contact_phone: profileData?.contact_phone || '',
    contact_email: profileData?.contact_email || '',
    address: profileData?.address || '',
    permanent_address: profileData?.permanent_address || '',
    city: profileData?.city || '',
    state: profileData?.state || '',
    country: profileData?.country || '',
    timezone: profileData?.timezone || '',
    emergency_contact_name: profileData?.emergency_contact_name || '',
    emergency_contact_relationship: profileData?.emergency_contact_relationship || '',
    emergency_contact_phone: profileData?.emergency_contact_phone || ''
  });
  const [submitting, setSubmitting] = useState(false);

  // Update form data when profile data changes
  React.useEffect(() => {
    if (profileData) {
      setFormData({
        contact_phone: profileData.contact_phone || '',
        contact_email: profileData.contact_email || '',
        address: profileData.address || '',
        permanent_address: profileData.permanent_address || '',
        city: profileData.city || '',
        state: profileData.state || '',
        country: profileData.country || '',
        timezone: profileData.timezone || '',
        emergency_contact_name: profileData.emergency_contact_name || '',
        emergency_contact_relationship: profileData.emergency_contact_relationship || '',
        emergency_contact_phone: profileData.emergency_contact_phone || ''
      });
    }
  }, [profileData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await updateProfile(formData);
    setSubmitting(false);
  };

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <h3 className="text-lg font-medium">Contact Details</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="contact_phone">Phone Number</Label>
              <Input
                id="contact_phone"
                name="contact_phone"
                value={formData.contact_phone}
                onChange={handleChange}
                placeholder="e.g., +1 555-123-4567"
                disabled={isLoading || submitting}
              />
            </div>
            <div>
              <Label htmlFor="contact_email">Email Address</Label>
              <Input
                id="contact_email"
                name="contact_email"
                type="email"
                value={formData.contact_email}
                onChange={handleChange}
                disabled={isLoading || submitting}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="city">City <span className="text-destructive">*</span></Label>
              <Input
                id="city"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="Enter city"
                disabled={isLoading || submitting}
                required
              />
            </div>
            <div>
              <Label htmlFor="state">State/Province <span className="text-destructive">*</span></Label>
              <Input
                id="state"
                name="state"
                value={formData.state}
                onChange={handleChange}
                placeholder="Enter state or province"
                disabled={isLoading || submitting}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="country">Country <span className="text-destructive">*</span></Label>
              <Input
                id="country"
                name="country"
                value={formData.country}
                onChange={handleChange}
                placeholder="Enter country"
                disabled={isLoading || submitting}
                required
              />
            </div>
            <div>
              <Label htmlFor="timezone">Timezone <span className="text-destructive">*</span></Label>
              <Input
                id="timezone"
                name="timezone"
                value={formData.timezone}
                onChange={handleChange}
                placeholder="e.g., America/New_York"
                disabled={isLoading || submitting}
                required
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="address">Current Address</Label>
              <Textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Street address"
                disabled={isLoading || submitting}
                className="min-h-[80px]"
              />
            </div>

            <div>
              <Label htmlFor="permanent_address">Permanent Address (if different)</Label>
              <Textarea
                id="permanent_address"
                name="permanent_address"
                value={formData.permanent_address}
                onChange={handleChange}
                placeholder="Street address"
                disabled={isLoading || submitting}
                className="min-h-[80px]"
              />
            </div>
          </div>

          <h3 className="text-lg font-medium mt-6">Emergency Contact</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="emergency_contact_name">Name</Label>
              <Input
                id="emergency_contact_name"
                name="emergency_contact_name"
                value={formData.emergency_contact_name}
                onChange={handleChange}
                disabled={isLoading || submitting}
              />
            </div>
            <div>
              <Label htmlFor="emergency_contact_relationship">Relationship</Label>
              <Input
                id="emergency_contact_relationship"
                name="emergency_contact_relationship"
                value={formData.emergency_contact_relationship}
                onChange={handleChange}
                placeholder="e.g., Spouse, Parent, Sibling"
                disabled={isLoading || submitting}
              />
            </div>
            <div>
              <Label htmlFor="emergency_contact_phone">Phone Number</Label>
              <Input
                id="emergency_contact_phone"
                name="emergency_contact_phone"
                value={formData.emergency_contact_phone}
                onChange={handleChange}
                placeholder="e.g., +1 555-123-4567"
                disabled={isLoading || submitting}
              />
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

export default ProfileContactInfo;
