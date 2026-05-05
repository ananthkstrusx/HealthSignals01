
import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/components/ui/use-toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import SaveButton from './components/SaveButton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface ProfileInsuranceProps {
  profileData: any;
  updateProfile: (data: any) => Promise<void>;
  isLoading: boolean;
}

const ProfileInsurance: React.FC<ProfileInsuranceProps> = ({
  profileData,
  updateProfile,
  isLoading
}) => {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    provider: '',
    policy_number: '',
    group_number: '',
    policy_holder: '',
    relationship_to_policyholder: 'self',
    effective_date: '',
    expiration_date: '',
    coverage_type: '',
    copay: '',
    deductible: '',
    notes: ''
  });

  // Update form when profileData changes
  useEffect(() => {
    if (profileData?.insurance) {
      setFormData({
        provider: profileData.insurance.provider || '',
        policy_number: profileData.insurance.policyNumber || '',
        group_number: profileData.insurance.groupNumber || '',
        policy_holder: profileData.insurance.policyHolder || '',
        relationship_to_policyholder: profileData.insurance.relationshipToPolicyholder || 'self',
        effective_date: profileData.insurance.effectiveDate || '',
        expiration_date: profileData.insurance.expirationDate || '',
        coverage_type: profileData.insurance.coverageType || '',
        copay: profileData.insurance.copay?.toString() || '',
        deductible: profileData.insurance.deductible?.toString() || '',
        notes: profileData.insurance.notes || ''
      });
    }
  }, [profileData]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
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
        description: "Insurance information updated successfully",
      });
    } catch (error) {
      console.error("Error updating insurance info:", error);
      toast({
        title: "Error",
        description: "Failed to update insurance information",
        variant: "destructive"
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="provider">Insurance Provider</Label>
              <Input
                id="provider"
                name="provider"
                value={formData.provider}
                onChange={handleChange}
                disabled={isLoading || submitting}
                placeholder="e.g., Blue Cross Blue Shield"
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="coverage_type">Coverage Type</Label>
              <Input
                id="coverage_type"
                name="coverage_type"
                value={formData.coverage_type}
                onChange={handleChange}
                disabled={isLoading || submitting}
                placeholder="e.g., PPO, HMO, etc."
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="policy_number">Policy Number</Label>
              <Input
                id="policy_number"
                name="policy_number"
                value={formData.policy_number}
                onChange={handleChange}
                disabled={isLoading || submitting}
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="group_number">Group Number</Label>
              <Input
                id="group_number"
                name="group_number"
                value={formData.group_number}
                onChange={handleChange}
                disabled={isLoading || submitting}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="policy_holder">Policyholder Name</Label>
              <Input
                id="policy_holder"
                name="policy_holder"
                value={formData.policy_holder}
                onChange={handleChange}
                disabled={isLoading || submitting}
                placeholder="Full name of policy holder"
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="relationship_to_policyholder">Relationship to Policyholder</Label>
              <Select 
                value={formData.relationship_to_policyholder} 
                onValueChange={(value) => handleSelectChange('relationship_to_policyholder', value)}
                disabled={isLoading || submitting}
              >
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Select relationship" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="self">Self</SelectItem>
                  <SelectItem value="spouse">Spouse</SelectItem>
                  <SelectItem value="child">Child</SelectItem>
                  <SelectItem value="parent">Parent</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="effective_date">Effective Date</Label>
              <Input
                id="effective_date"
                name="effective_date"
                type="date"
                value={formData.effective_date}
                onChange={handleChange}
                disabled={isLoading || submitting}
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="expiration_date">Expiration Date</Label>
              <Input
                id="expiration_date"
                name="expiration_date"
                type="date"
                value={formData.expiration_date}
                onChange={handleChange}
                disabled={isLoading || submitting}
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="copay">Copay</Label>
              <Input
                id="copay"
                name="copay"
                value={formData.copay}
                onChange={handleChange}
                disabled={isLoading || submitting}
                placeholder="e.g., $20"
                className="mt-1"
              />
            </div>
            
            <div>
              <Label htmlFor="deductible">Deductible</Label>
              <Input
                id="deductible"
                name="deductible"
                value={formData.deductible}
                onChange={handleChange}
                disabled={isLoading || submitting}
                placeholder="e.g., $1000"
                className="mt-1"
              />
            </div>
          </div>

          <div>
            <Label htmlFor="notes">Additional Notes</Label>
            <Textarea
              id="notes"
              name="notes"
              value={formData.notes}
              onChange={handleChange}
              disabled={isLoading || submitting}
              className="mt-1"
              placeholder="Any additional information about your insurance"
            />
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

export default ProfileInsurance;
