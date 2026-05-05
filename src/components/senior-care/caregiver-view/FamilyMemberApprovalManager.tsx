import React, { useState, useEffect } from 'react';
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
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { UserPlus, Users } from 'lucide-react';
import { useSeniorManagement } from '@/hooks/useSeniorManagement';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

export const FamilyMemberApprovalManager: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [selectedSenior, setSelectedSenior] = useState('');
  const [familyMemberEmail, setFamilyMemberEmail] = useState('');
  const [familyMemberName, setFamilyMemberName] = useState('');
  const [relationship, setRelationship] = useState('');
  const [loading, setLoading] = useState(false);
  const { requestFamilyMemberApproval, familyApprovals } = useSeniorManagement();
  const { user } = useAuth();
  const { toast } = useToast();
  const [enrolledSeniors, setEnrolledSeniors] = useState<
    { senior_id: string; senior_name: string; senior_contact_email?: string | null }[]
  >([]);

  useEffect(() => {
    const fetchApprovedEnrolledSeniors = async () => {
      if (!user) return;
      try {
        const { data, error } = await supabase
          .from('senior_consent_management')
          .select('senior_id, senior_name, senior_contact_email, consent_status')
          .eq('caregiver_id', user.id)
          .eq('consent_status', 'approved')
          .order('senior_name', { ascending: true });

        if (error) throw error;

        setEnrolledSeniors(
          (data || []).map((item: any) => ({
            senior_id: item.senior_id,
            senior_name: item.senior_name,
            senior_contact_email: item.senior_contact_email,
          }))
        );
      } catch (error) {
        console.error('Error loading enrolled seniors for family approval:', error);
        toast({
          title: 'Error loading seniors',
          description: 'Unable to load enrolled seniors for selection.',
          variant: 'destructive',
        });
      }
    };

    fetchApprovedEnrolledSeniors();
  }, [user, toast]);

  const [permissions, setPermissions] = useState({
    can_view_medical_records: false,
    can_book_appointments: false,
    can_receive_updates: true,
    emergency_contact: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSenior || !familyMemberEmail) return;

    setLoading(true);
    
    // Create a unique family member ID (in real app, this would be fetched from auth)
    const familyMemberId = `family_${Date.now()}`;
    
    await requestFamilyMemberApproval(selectedSenior, familyMemberId, {
      ...permissions,
      email: familyMemberEmail,
      name: familyMemberName,
      relationship,
    });
    
    setLoading(false);
    setOpen(false);
    
    // Reset form
    setSelectedSenior('');
    setFamilyMemberEmail('');
    setFamilyMemberName('');
    setRelationship('');
    setPermissions({
      can_view_medical_records: false,
      can_book_appointments: false,
      can_receive_updates: true,
      emergency_contact: false,
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300';
      case 'pending':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300';
      case 'rejected':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Family Member Management
              </CardTitle>
              <CardDescription>
                Request senior approval to add family members to their care circle
              </CardDescription>
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Add Family Member
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>Request Family Member Approval</DialogTitle>
                  <DialogDescription>
                    Add a family member with senior's explicit consent
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Select Senior *</Label>
                    <Select value={selectedSenior} onValueChange={setSelectedSenior} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a senior" />
                      </SelectTrigger>
                      <SelectContent className="z-[100] bg-background">
                        {enrolledSeniors.length === 0 ? (
                          <SelectItem value="no-seniors" disabled>
                            No enrolled seniors with approved consent
                          </SelectItem>
                        ) : (
                          enrolledSeniors.map((senior) => (
                            <SelectItem key={senior.senior_id} value={senior.senior_id}>
                              {senior.senior_name}
                              {senior.senior_contact_email && ` (${senior.senior_contact_email})`}
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="familyName">Family Member Name *</Label>
                      <Input
                        id="familyName"
                        placeholder="John Doe"
                        value={familyMemberName}
                        onChange={(e) => setFamilyMemberName(e.target.value)}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="familyEmail">Email *</Label>
                      <Input
                        id="familyEmail"
                        type="email"
                        placeholder="family@example.com"
                        value={familyMemberEmail}
                        onChange={(e) => setFamilyMemberEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Relationship to Senior *</Label>
                    <Select value={relationship} onValueChange={setRelationship} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select relationship" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="spouse">Spouse</SelectItem>
                        <SelectItem value="child">Child</SelectItem>
                        <SelectItem value="sibling">Sibling</SelectItem>
                        <SelectItem value="parent">Parent</SelectItem>
                        <SelectItem value="grandchild">Grandchild</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label>Requested Permissions</Label>
                    <div className="space-y-2 border rounded-lg p-4">
                      {Object.entries(permissions).map(([key, value]) => (
                        <div key={key} className="flex items-center space-x-2">
                          <Checkbox
                            id={key}
                            checked={value}
                            onCheckedChange={(checked) =>
                              setPermissions((prev) => ({ ...prev, [key]: checked as boolean }))
                            }
                          />
                          <label
                            htmlFor={key}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {key
                              .split('_')
                              .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                              .join(' ')}
                          </label>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Senior will review and approve these permissions
                    </p>
                  </div>

                  <div className="flex justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setOpen(false)}
                      disabled={loading}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={loading}>
                      {loading ? 'Sending...' : 'Send Request'}
                    </Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {familyApprovals.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No family member requests yet. Click "Add Family Member" to get started.
              </p>
            ) : (
              familyApprovals.map((approval) => (
                <div
                  key={approval.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">Family Member Approval Request</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(approval.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge className={getStatusColor(approval.approval_status)}>
                    {approval.approval_status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
