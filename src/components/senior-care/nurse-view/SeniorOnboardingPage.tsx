import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { UserPlus, Upload, Pill } from 'lucide-react';
import { useSeniorOnboarding } from '@/hooks/useSeniorOnboarding';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export const SeniorOnboardingPage: React.FC = () => {
  const { loading, createSeniorProfile, addMedication, uploadHealthDocument } = useSeniorOnboarding();
  const [activeTab, setActiveTab] = useState('profile');

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    senior_id: '',
    admission_date: '',
    room_number: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relationship: '',
    primary_physician: '',
    primary_physician_phone: '',
    insurance_provider: '',
    insurance_policy_number: '',
    allergies: '',
    chronic_conditions: '',
    mobility_status: '',
    diet_restrictions: '',
    special_care_needs: '',
  });

  // Medication form state
  const [medicationForm, setMedicationForm] = useState({
    medication_name: '',
    dosage: '',
    frequency: '',
    route: '',
    prescribed_by: '',
    start_date: '',
    end_date: '',
    instructions: '',
    side_effects: '',
  });

  // Document upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState('');
  const [documentNotes, setDocumentNotes] = useState('');

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createSeniorProfile({
      senior_id: profileForm.senior_id,
      admission_date: profileForm.admission_date || undefined,
      room_number: profileForm.room_number || undefined,
      emergency_contact_name: profileForm.emergency_contact_name || undefined,
      emergency_contact_phone: profileForm.emergency_contact_phone || undefined,
      emergency_contact_relationship: profileForm.emergency_contact_relationship || undefined,
      primary_physician: profileForm.primary_physician || undefined,
      primary_physician_phone: profileForm.primary_physician_phone || undefined,
      insurance_provider: profileForm.insurance_provider || undefined,
      insurance_policy_number: profileForm.insurance_policy_number || undefined,
      allergies: profileForm.allergies ? profileForm.allergies.split(',').map(a => a.trim()) : [],
      chronic_conditions: profileForm.chronic_conditions ? profileForm.chronic_conditions.split(',').map(c => c.trim()) : [],
      mobility_status: profileForm.mobility_status || undefined,
      diet_restrictions: profileForm.diet_restrictions ? profileForm.diet_restrictions.split(',').map(d => d.trim()) : [],
      special_care_needs: profileForm.special_care_needs || undefined,
      onboarding_completed: true,
    });
  };

  const handleMedicationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.senior_id) {
      alert('Please create senior profile first');
      return;
    }
    await addMedication({
      senior_id: profileForm.senior_id,
      medication_name: medicationForm.medication_name,
      dosage: medicationForm.dosage,
      frequency: medicationForm.frequency,
      route: medicationForm.route,
      prescribed_by: medicationForm.prescribed_by || undefined,
      start_date: medicationForm.start_date,
      end_date: medicationForm.end_date || undefined,
      instructions: medicationForm.instructions || undefined,
      side_effects: medicationForm.side_effects || undefined,
      is_active: true,
    });
  };

  const handleDocumentUpload = async () => {
    if (!selectedFile || !profileForm.senior_id || !documentType) {
      alert('Please fill all required fields');
      return;
    }
    await uploadHealthDocument(profileForm.senior_id, selectedFile, documentType, documentNotes);
    setSelectedFile(null);
    setDocumentType('');
    setDocumentNotes('');
  };

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6 p-6">
      <div className="bg-gradient-to-r from-united-navy/10 to-united-blue/10 dark:from-united-navy/30 dark:to-united-blue/30 rounded-xl p-6 border border-united-navy/30 dark:border-united-navy-lighter">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-full bg-united-navy/10 dark:bg-united-navy/50 flex items-center justify-center">
            <UserPlus className="h-6 w-6 text-united-navy dark:text-united-gold-light" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">
              Senior Patient Onboarding
            </h1>
            <p className="text-slate-600 dark:text-slate-400">
              Complete profile, medications, and health documents
            </p>
          </div>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="profile">Senior Profile</TabsTrigger>
          <TabsTrigger value="medications">Medications</TabsTrigger>
          <TabsTrigger value="documents">Health Documents</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Senior Profile Information</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="senior_id">Senior ID (UUID) *</Label>
                    <Input
                      id="senior_id"
                      value={profileForm.senior_id}
                      onChange={(e) => setProfileForm({ ...profileForm, senior_id: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="admission_date">Admission Date</Label>
                    <Input
                      id="admission_date"
                      type="date"
                      value={profileForm.admission_date}
                      onChange={(e) => setProfileForm({ ...profileForm, admission_date: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="room_number">Room Number</Label>
                    <Input
                      id="room_number"
                      value={profileForm.room_number}
                      onChange={(e) => setProfileForm({ ...profileForm, room_number: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="mobility_status">Mobility Status</Label>
                    <Input
                      id="mobility_status"
                      value={profileForm.mobility_status}
                      onChange={(e) => setProfileForm({ ...profileForm, mobility_status: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-4 border-t pt-4">
                  <h3 className="font-semibold">Emergency Contact</h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="emergency_contact_name">Name</Label>
                      <Input
                        id="emergency_contact_name"
                        value={profileForm.emergency_contact_name}
                        onChange={(e) => setProfileForm({ ...profileForm, emergency_contact_name: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emergency_contact_phone">Phone</Label>
                      <Input
                        id="emergency_contact_phone"
                        value={profileForm.emergency_contact_phone}
                        onChange={(e) => setProfileForm({ ...profileForm, emergency_contact_phone: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="emergency_contact_relationship">Relationship</Label>
                      <Input
                        id="emergency_contact_relationship"
                        value={profileForm.emergency_contact_relationship}
                        onChange={(e) => setProfileForm({ ...profileForm, emergency_contact_relationship: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 border-t pt-4">
                  <h3 className="font-semibold">Medical Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="primary_physician">Primary Physician</Label>
                      <Input
                        id="primary_physician"
                        value={profileForm.primary_physician}
                        onChange={(e) => setProfileForm({ ...profileForm, primary_physician: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="primary_physician_phone">Physician Phone</Label>
                      <Input
                        id="primary_physician_phone"
                        value={profileForm.primary_physician_phone}
                        onChange={(e) => setProfileForm({ ...profileForm, primary_physician_phone: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="allergies">Allergies (comma-separated)</Label>
                      <Input
                        id="allergies"
                        value={profileForm.allergies}
                        onChange={(e) => setProfileForm({ ...profileForm, allergies: e.target.value })}
                        placeholder="e.g., Penicillin, Peanuts"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="chronic_conditions">Chronic Conditions (comma-separated)</Label>
                      <Input
                        id="chronic_conditions"
                        value={profileForm.chronic_conditions}
                        onChange={(e) => setProfileForm({ ...profileForm, chronic_conditions: e.target.value })}
                        placeholder="e.g., Diabetes, Hypertension"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="diet_restrictions">Diet Restrictions (comma-separated)</Label>
                      <Input
                        id="diet_restrictions"
                        value={profileForm.diet_restrictions}
                        onChange={(e) => setProfileForm({ ...profileForm, diet_restrictions: e.target.value })}
                        placeholder="e.g., Low sodium, Gluten-free"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="special_care_needs">Special Care Needs</Label>
                    <Textarea
                      id="special_care_needs"
                      value={profileForm.special_care_needs}
                      onChange={(e) => setProfileForm({ ...profileForm, special_care_needs: e.target.value })}
                    />
                  </div>
                </div>

                <div className="space-y-4 border-t pt-4">
                  <h3 className="font-semibold">Insurance</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="insurance_provider">Provider</Label>
                      <Input
                        id="insurance_provider"
                        value={profileForm.insurance_provider}
                        onChange={(e) => setProfileForm({ ...profileForm, insurance_provider: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="insurance_policy_number">Policy Number</Label>
                      <Input
                        id="insurance_policy_number"
                        value={profileForm.insurance_policy_number}
                        onChange={(e) => setProfileForm({ ...profileForm, insurance_policy_number: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  Create Senior Profile
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="medications">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Pill className="h-5 w-5" />
                Add Medication to Master List
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleMedicationSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="medication_name">Medication Name *</Label>
                    <Input
                      id="medication_name"
                      value={medicationForm.medication_name}
                      onChange={(e) => setMedicationForm({ ...medicationForm, medication_name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="dosage">Dosage *</Label>
                    <Input
                      id="dosage"
                      value={medicationForm.dosage}
                      onChange={(e) => setMedicationForm({ ...medicationForm, dosage: e.target.value })}
                      required
                      placeholder="e.g., 500mg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="frequency">Frequency *</Label>
                    <Input
                      id="frequency"
                      value={medicationForm.frequency}
                      onChange={(e) => setMedicationForm({ ...medicationForm, frequency: e.target.value })}
                      required
                      placeholder="e.g., Twice daily"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="route">Route *</Label>
                    <Input
                      id="route"
                      value={medicationForm.route}
                      onChange={(e) => setMedicationForm({ ...medicationForm, route: e.target.value })}
                      required
                      placeholder="e.g., Oral, IV"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="prescribed_by">Prescribed By</Label>
                    <Input
                      id="prescribed_by"
                      value={medicationForm.prescribed_by}
                      onChange={(e) => setMedicationForm({ ...medicationForm, prescribed_by: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="start_date">Start Date *</Label>
                    <Input
                      id="start_date"
                      type="date"
                      value={medicationForm.start_date}
                      onChange={(e) => setMedicationForm({ ...medicationForm, start_date: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end_date">End Date</Label>
                    <Input
                      id="end_date"
                      type="date"
                      value={medicationForm.end_date}
                      onChange={(e) => setMedicationForm({ ...medicationForm, end_date: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="instructions">Instructions</Label>
                  <Textarea
                    id="instructions"
                    value={medicationForm.instructions}
                    onChange={(e) => setMedicationForm({ ...medicationForm, instructions: e.target.value })}
                    placeholder="e.g., Take with food"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="side_effects">Known Side Effects</Label>
                  <Textarea
                    id="side_effects"
                    value={medicationForm.side_effects}
                    onChange={(e) => setMedicationForm({ ...medicationForm, side_effects: e.target.value })}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={loading}>
                  Add Medication
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="documents">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Upload Health Documents
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="document_type">Document Type *</Label>
                <Input
                  id="document_type"
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  placeholder="e.g., Lab Report, X-Ray, Medical History"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="file">Select File *</Label>
                <Input
                  id="file"
                  type="file"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="document_notes">Notes</Label>
                <Textarea
                  id="document_notes"
                  value={documentNotes}
                  onChange={(e) => setDocumentNotes(e.target.value)}
                  placeholder="Additional information about this document"
                />
              </div>
              <Button onClick={handleDocumentUpload} className="w-full" disabled={loading}>
                Upload Document
              </Button>
              <p className="text-xs text-muted-foreground">
                Documents uploaded will be accessible to the senior, nurses, and caregivers based on consent settings.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};
