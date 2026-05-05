import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import SaveButton from './components/SaveButton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ProfileHealthPreferencesProps {
  profileData: any;
  updateProfile: (data: any) => Promise<void>;
  isLoading: boolean;
}

const ProfileHealthPreferences: React.FC<ProfileHealthPreferencesProps> = ({
  profileData,
  updateProfile,
  isLoading
}) => {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    // Directives
    has_living_will: false,
    has_power_of_attorney: false,
    has_dnr: false,
    directives_notes: '',
    directives_documents: [],
    
    // Communication preferences
    preferred_contact_method: 'email',
    allow_emails: true,
    allow_sms: true,
    allow_push: true,
    receive_newsletter: false,
    receive_appointment_reminders: true,
    
    // Other preferences
    language_preference: 'english',
    care_team_notes: '',
    appointment_preference: 'morning',
    special_needs: ''
  });

  // Update form when profileData changes
  useEffect(() => {
    if (profileData) {
      const directives = profileData.preferences?.directives || {};
      const communication = profileData.preferences?.communication || {};
      
      setFormData({
        // Directives
        has_living_will: directives.hasLivingWill || false,
        has_power_of_attorney: directives.hasPowerOfAttorney || false,
        has_dnr: directives.hasDNR || false,
        directives_notes: directives.notes || '',
        directives_documents: directives.documents || [],
        
        // Communication preferences
        preferred_contact_method: communication.preferredMethod || 'email',
        allow_emails: communication.allowEmails !== undefined ? communication.allowEmails : true,
        allow_sms: communication.allowSMS !== undefined ? communication.allowSMS : true,
        allow_push: communication.allowPush !== undefined ? communication.allowPush : true,
        receive_newsletter: communication.receiveNewsletter || false,
        receive_appointment_reminders: communication.receiveAppointmentReminders !== undefined ? 
          communication.receiveAppointmentReminders : true,
        
        // Other preferences
        language_preference: profileData.preferences?.language || 'english',
        care_team_notes: profileData.preferences?.careTeamNotes || '',
        appointment_preference: profileData.preferences?.appointmentPreference || 'morning',
        special_needs: profileData.preferences?.specialNeeds || ''
      });
    }
  }, [profileData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSwitchChange = (name: string, checked: boolean) => {
    setFormData(prev => ({ ...prev, [name]: checked }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    
    try {
      await updateProfile(formData);
      
      toast({
        title: "Success",
        description: "Health preferences updated successfully",
      });
    } catch (error) {
      console.error("Error updating health preferences:", error);
      toast({
        title: "Error",
        description: "Failed to update health preferences",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-8">
          {/* Advance Directives */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Advance Directives</h3>
            <p className="text-sm text-muted-foreground">
              Documents that outline your wishes for healthcare decisions if you're unable to make them.
            </p>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Living Will</Label>
                  <p className="text-sm text-muted-foreground">
                    Specifies treatments you would or wouldn't want
                  </p>
                </div>
                <Switch 
                  checked={formData.has_living_will}
                  onCheckedChange={(checked) => handleSwitchChange('has_living_will', checked)}
                  disabled={isLoading || submitting}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Healthcare Power of Attorney</Label>
                  <p className="text-sm text-muted-foreground">
                    Person authorized to make decisions for you
                  </p>
                </div>
                <Switch 
                  checked={formData.has_power_of_attorney}
                  onCheckedChange={(checked) => handleSwitchChange('has_power_of_attorney', checked)}
                  disabled={isLoading || submitting}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label>Do Not Resuscitate (DNR) Order</Label>
                  <p className="text-sm text-muted-foreground">
                    Instructions not to perform CPR
                  </p>
                </div>
                <Switch 
                  checked={formData.has_dnr}
                  onCheckedChange={(checked) => handleSwitchChange('has_dnr', checked)}
                  disabled={isLoading || submitting}
                />
              </div>
            </div>
            
            <div>
              <Label htmlFor="directives_notes">Additional Notes</Label>
              <Textarea
                id="directives_notes"
                name="directives_notes"
                value={formData.directives_notes}
                onChange={handleChange}
                disabled={isLoading || submitting}
                className="mt-1"
                placeholder="Any additional information about your advance directives"
              />
            </div>
          </div>
          
          {/* Communication Preferences */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Communication Preferences</h3>
            <p className="text-sm text-muted-foreground">
              How you prefer to receive information and updates.
            </p>
            
            <div>
              <Label htmlFor="preferred_contact_method">Preferred Contact Method</Label>
              <Select 
                value={formData.preferred_contact_method} 
                onValueChange={(value) => handleSelectChange('preferred_contact_method', value)}
                disabled={isLoading || submitting}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select contact method" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="sms">SMS/Text Message</SelectItem>
                  <SelectItem value="phone">Phone Call</SelectItem>
                  <SelectItem value="mail">Postal Mail</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Allow Email Communications</Label>
                <Switch 
                  checked={formData.allow_emails}
                  onCheckedChange={(checked) => handleSwitchChange('allow_emails', checked)}
                  disabled={isLoading || submitting}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label>Allow SMS/Text Messages</Label>
                <Switch 
                  checked={formData.allow_sms}
                  onCheckedChange={(checked) => handleSwitchChange('allow_sms', checked)}
                  disabled={isLoading || submitting}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label>Allow Push Notifications</Label>
                <Switch 
                  checked={formData.allow_push}
                  onCheckedChange={(checked) => handleSwitchChange('allow_push', checked)}
                  disabled={isLoading || submitting}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label>Receive Newsletter</Label>
                <Switch 
                  checked={formData.receive_newsletter}
                  onCheckedChange={(checked) => handleSwitchChange('receive_newsletter', checked)}
                  disabled={isLoading || submitting}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <Label>Receive Appointment Reminders</Label>
                <Switch 
                  checked={formData.receive_appointment_reminders}
                  onCheckedChange={(checked) => handleSwitchChange('receive_appointment_reminders', checked)}
                  disabled={isLoading || submitting}
                />
              </div>
            </div>
          </div>
          
          {/* Other Preferences */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium">Other Preferences</h3>
            
            <div>
              <Label htmlFor="language_preference">Preferred Language</Label>
              <Select 
                value={formData.language_preference} 
                onValueChange={(value) => handleSelectChange('language_preference', value)}
                disabled={isLoading || submitting}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select language" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="english">English</SelectItem>
                  <SelectItem value="spanish">Spanish</SelectItem>
                  <SelectItem value="french">French</SelectItem>
                  <SelectItem value="mandarin">Mandarin</SelectItem>
                  <SelectItem value="arabic">Arabic</SelectItem>
                  <SelectItem value="hindi">Hindi</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="appointment_preference">Appointment Time Preference</Label>
              <Select 
                value={formData.appointment_preference} 
                onValueChange={(value) => handleSelectChange('appointment_preference', value)}
                disabled={isLoading || submitting}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select preferred time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="morning">Morning</SelectItem>
                  <SelectItem value="afternoon">Afternoon</SelectItem>
                  <SelectItem value="evening">Evening</SelectItem>
                  <SelectItem value="any">Any Time</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="special_needs">Special Needs or Accommodations</Label>
              <Textarea
                id="special_needs"
                name="special_needs"
                value={formData.special_needs}
                onChange={handleChange}
                disabled={isLoading || submitting}
                className="mt-1"
                placeholder="Any special needs or accommodations we should be aware of"
              />
            </div>
            
            <div>
              <Label htmlFor="care_team_notes">Notes for Care Team</Label>
              <Textarea
                id="care_team_notes"
                name="care_team_notes"
                value={formData.care_team_notes}
                onChange={handleChange}
                disabled={isLoading || submitting}
                className="mt-1"
                placeholder="Any notes you'd like to share with your care team"
              />
            </div>
          </div>
          
          <SaveButton 
            isSubmitting={submitting}
            isUploading={false}
            disabled={isLoading}
          />
        </form>
      </CardContent>
    </Card>
  );
};

export default ProfileHealthPreferences;
