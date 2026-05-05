import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { UserPlus, Mail, MessageSquare, Shield, Phone, Calendar } from 'lucide-react';
import { seniorEnrollmentSchema } from '@/schemas/seniorCareValidation';
import { z } from 'zod';

interface SeniorEnrollmentData {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender?: string;
  contact_email: string;
  contact_phone?: string;
  address?: string;
  care_plan_type?: 'preventive' | 'chronic' | 'transitional';
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  medical_conditions?: string;
  medications?: string;
  faith?: string;
}

export const EnhancedSeniorEnrollment: React.FC = () => {
  const { toast } = useToast();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [enrollmentData, setEnrollmentData] = useState<SeniorEnrollmentData>({
    first_name: '',
    last_name: '',
    date_of_birth: '',
    gender: '',
    contact_email: '',
    contact_phone: '',
    address: '',
    care_plan_type: 'preventive',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    medical_conditions: '',
    medications: '',
  });

  const handleInputChange = (field: keyof SeniorEnrollmentData, value: string) => {
    setEnrollmentData(prev => ({ ...prev, [field]: value }));
  };

  const handleEnrollSenior = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    // Validate input using zod schema
    try {
      seniorEnrollmentSchema.parse(enrollmentData);
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: 'Validation Error',
          description: error.errors[0]?.message || 'Invalid input',
          variant: 'destructive',
        });
        return;
      }
    }

    try {
      setLoading(true);

      // Create enrollment record only (consent will be sent from Consent Center)
      const { error } = await supabase
        .from('senior_consent_management')
        .insert([
          ({
            caregiver_id: user.id,
            consent_status: 'draft',
            senior_name: `${enrollmentData.first_name} ${enrollmentData.last_name}`,
            senior_contact_email: enrollmentData.contact_email,
            senior_contact_phone: enrollmentData.contact_phone || null,
            date_of_birth: enrollmentData.date_of_birth,
            gender: enrollmentData.gender || null,
            address: enrollmentData.address || null,
            care_plan_type: enrollmentData.care_plan_type || 'preventive',
            assigned_doctor_id: user.id,
            emergency_contact_name: enrollmentData.emergency_contact_name || null,
            emergency_contact_phone: enrollmentData.emergency_contact_phone || null,
            medical_conditions: enrollmentData.medical_conditions || null,
            medications: enrollmentData.medications || null,
            senior_id: null,
          } as any),
        ]);

      if (error) throw error;

      toast({
        title: '✅ Senior Enrolled',
        description: `${enrollmentData.first_name} ${enrollmentData.last_name} has been successfully added to the facility.`,
      });

      setOpen(false);
      resetForm();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEnrollmentData({
      first_name: '',
      last_name: '',
      date_of_birth: '',
      gender: '',
      contact_email: '',
      contact_phone: '',
      address: '',
      care_plan_type: 'preventive',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      medical_conditions: '',
      medications: '',
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600">
          <UserPlus className="h-4 w-4" />
          Enroll New Senior
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            <Shield className="h-6 w-6 text-violet-500" />
            Enroll New Senior
          </DialogTitle>
          <DialogDescription className="text-base">
            Add a new senior member to the facility. Enter their information to create their enrollment record.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleEnrollSenior} className="space-y-6">
          {/* Basic Information */}
          <Card className="border-violet-200 dark:border-violet-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Basic Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name *</Label>
                  <Input
                    id="first_name"
                    placeholder="John"
                    value={enrollmentData.first_name}
                    onChange={(e) => handleInputChange('first_name', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name *</Label>
                  <Input
                    id="last_name"
                    placeholder="Doe"
                    value={enrollmentData.last_name}
                    onChange={(e) => handleInputChange('last_name', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="date_of_birth">Date of Birth *</Label>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={enrollmentData.date_of_birth}
                    onChange={(e) => handleInputChange('date_of_birth', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender</Label>
                  <Select value={enrollmentData.gender} onValueChange={(value) => handleInputChange('gender', value)}>
                    <SelectTrigger id="gender">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                      <SelectItem value="Prefer not to say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="faith">Faith / Religion (Optional)</Label>
                <Select value={enrollmentData.faith} onValueChange={(value) => handleInputChange('faith', value)}>
                  <SelectTrigger id="faith">
                    <SelectValue placeholder="Select faith (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="islam">☪️ Islam</SelectItem>
                    <SelectItem value="christianity">✝️ Christianity</SelectItem>
                    <SelectItem value="hinduism">🕉️ Hinduism</SelectItem>
                    <SelectItem value="buddhism">☸️ Buddhism</SelectItem>
                    <SelectItem value="judaism">✡️ Judaism</SelectItem>
                    <SelectItem value="sikhism">☬ Sikhism</SelectItem>
                    <SelectItem value="other">🙏 Other</SelectItem>
                    <SelectItem value="prefer_not_to_say">Prefer not to say</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Used only for culturally appropriate health nudges
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contact_email" className="flex items-center gap-2">
                    <Mail className="h-4 w-4" /> Email *
                  </Label>
                  <Input
                    id="contact_email"
                    type="email"
                    placeholder="senior@example.com"
                    value={enrollmentData.contact_email}
                    onChange={(e) => handleInputChange('contact_email', e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact_phone" className="flex items-center gap-2">
                    <Phone className="h-4 w-4" /> Phone
                  </Label>
                  <Input
                    id="contact_phone"
                    type="tel"
                    placeholder="(555) 123-4567"
                    value={enrollmentData.contact_phone}
                    onChange={(e) => handleInputChange('contact_phone', e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  placeholder="123 Main St, City, State 12345"
                  value={enrollmentData.address}
                  onChange={(e) => handleInputChange('address', e.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Emergency Contact */}
          <Card className="border-orange-200 dark:border-orange-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Emergency Contact</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="emergency_contact_name">Contact Name</Label>
                  <Input
                    id="emergency_contact_name"
                    placeholder="Jane Doe"
                    value={enrollmentData.emergency_contact_name}
                    onChange={(e) => handleInputChange('emergency_contact_name', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency_contact_phone">Contact Phone</Label>
                  <Input
                    id="emergency_contact_phone"
                    type="tel"
                    placeholder="(555) 987-6543"
                    value={enrollmentData.emergency_contact_phone}
                    onChange={(e) => handleInputChange('emergency_contact_phone', e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Care Plan */}
          <Card className="border-green-200 dark:border-green-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Care Plan Type *</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Label htmlFor="care_plan_type">Select Care Plan</Label>
                <Select 
                  value={enrollmentData.care_plan_type} 
                  onValueChange={(value: 'preventive' | 'chronic' | 'transitional') => handleInputChange('care_plan_type', value)}
                >
                  <SelectTrigger id="care_plan_type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="preventive">
                      <div>
                        <div className="font-medium">Preventive Care</div>
                        <div className="text-xs text-muted-foreground">Regular wellness and prevention</div>
                      </div>
                    </SelectItem>
                    <SelectItem value="chronic">
                      <div>
                        <div className="font-medium">Chronic Disease Management</div>
                        <div className="text-xs text-muted-foreground">Ongoing condition monitoring</div>
                      </div>
                    </SelectItem>
                    <SelectItem value="transitional">
                      <div>
                        <div className="font-medium">Transitional Care</div>
                        <div className="text-xs text-muted-foreground">Post-hospital support</div>
                      </div>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Medical Information */}
          <Card className="border-blue-200 dark:border-blue-800">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Medical Information (Optional)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="medical_conditions">Known Medical Conditions</Label>
                <Textarea
                  id="medical_conditions"
                  placeholder="e.g., Diabetes, Hypertension..."
                  value={enrollmentData.medical_conditions}
                  onChange={(e) => handleInputChange('medical_conditions', e.target.value)}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="medications">Current Medications</Label>
                <Textarea
                  id="medications"
                  placeholder="e.g., Metformin 500mg daily..."
                  value={enrollmentData.medications}
                  onChange={(e) => handleInputChange('medications', e.target.value)}
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={loading}
              className="bg-gradient-to-r from-violet-500 to-purple-500 hover:from-violet-600 hover:to-purple-600"
            >
              {loading ? 'Enrolling...' : 'Enroll Senior'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
