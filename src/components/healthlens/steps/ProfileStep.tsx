import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UserCircle, CheckCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/contexts/ProfileContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface ProfileStepProps {
  onComplete: () => void;
}

export function ProfileStep({ onComplete }: ProfileStepProps) {
  const { user } = useAuth();
  const { profileData } = useProfile();
  const { toast } = useToast();
  const [firstName, setFirstName] = useState(profileData?.first_name || '');
  const [lastName, setLastName] = useState(profileData?.last_name || '');
  const [dob, setDob] = useState(profileData?.date_of_birth || '');
  const [gender, setGender] = useState(profileData?.gender || '');
  const [saving, setSaving] = useState(false);

  const isComplete = !!(firstName && lastName && dob);

  // If already complete, show confirmation
  if (profileData?.first_name && profileData?.last_name && profileData?.date_of_birth) {
    return (
      <Card className="border-border shadow-lg">
        <CardHeader className="bg-primary text-primary-foreground rounded-t-lg">
          <div className="flex items-center gap-3">
            <UserCircle className="h-6 w-6 text-accent" />
            <div>
              <CardTitle className="text-lg">Profile Check</CardTitle>
              <CardDescription className="text-primary-foreground/70">Your profile is complete</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <span>{profileData.first_name} {profileData.last_name}</span>
          </div>
          <Button onClick={onComplete} className="w-full min-h-[44px]">
            Continue
          </Button>
        </CardContent>
      </Card>
    );
  }

  const handleSave = async () => {
    if (!user?.id || !isComplete) return;
    setSaving(true);
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ first_name: firstName, last_name: lastName, date_of_birth: dob, gender: gender || null })
        .eq('id', user.id);

      if (error) throw error;
      toast({ title: 'Profile updated' });
      onComplete();
    } catch {
      toast({ title: 'Error saving profile', variant: 'destructive' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="border-border shadow-lg">
      <CardHeader className="bg-primary text-primary-foreground rounded-t-lg">
        <div className="flex items-center gap-3">
          <UserCircle className="h-6 w-6 text-accent" />
          <div>
            <CardTitle className="text-lg">Complete Your Profile</CardTitle>
            <CardDescription className="text-primary-foreground/70">Required for personalized health insights</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="hl-fname">First Name *</Label>
            <Input id="hl-fname" value={firstName} onChange={(e) => setFirstName(e.target.value)} className="min-h-[44px]" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hl-lname">Last Name *</Label>
            <Input id="hl-lname" value={lastName} onChange={(e) => setLastName(e.target.value)} className="min-h-[44px]" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hl-dob">Date of Birth *</Label>
            <Input id="hl-dob" type="date" value={dob} onChange={(e) => setDob(e.target.value)} className="min-h-[44px]" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="hl-gender">Gender</Label>
            <select
              id="hl-gender"
              value={gender}
              onChange={(e) => setGender(e.target.value)}
              className="w-full min-h-[44px] rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Select...</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
        <Button onClick={handleSave} disabled={!isComplete || saving} className="w-full min-h-[44px]">
          {saving ? 'Saving...' : 'Save & Continue'}
        </Button>
      </CardContent>
    </Card>
  );
}
