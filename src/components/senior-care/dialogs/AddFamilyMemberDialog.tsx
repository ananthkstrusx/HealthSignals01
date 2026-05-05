import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { UserPlus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useRegisteredUsers } from '@/hooks/useRegisteredUsers';

interface AddFamilyMemberDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  seniorId: string;
}

export const AddFamilyMemberDialog: React.FC<AddFamilyMemberDialogProps> = ({
  open,
  onOpenChange,
  seniorId,
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { users, isLoading: loadingUsers } = useRegisteredUsers('family_member');
  const [loading, setLoading] = React.useState(false);
  const [selectedUserId, setSelectedUserId] = React.useState('');
  const [formData, setFormData] = React.useState({
    relationship: '',
    can_view_medical_records: false,
    can_book_appointments: false,
    can_receive_updates: true,
    emergency_contact: false,
  });

  const selectedUser = React.useMemo(() => {
    return users.find(u => u.id === selectedUserId);
  }, [users, selectedUserId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedUser) {
      toast({
        title: 'Error',
        description: 'Please select a registered user',
        variant: 'destructive',
      });
      return;
    }

    setLoading(true);
    try {
      // Create a family member approval request
      const { error } = await supabase
        .from('senior_family_approvals')
        .insert({
          senior_id: seniorId,
          family_member_id: selectedUserId,
          requested_by: user.id,
          approval_status: 'pending',
          requested_permissions: {
            name: selectedUser.full_name,
            email: selectedUser.contact_email,
            phone: selectedUser.contact_phone,
            relationship: formData.relationship,
            can_view_medical_records: formData.can_view_medical_records,
            can_book_appointments: formData.can_book_appointments,
            can_receive_updates: formData.can_receive_updates,
            emergency_contact: formData.emergency_contact,
          },
        });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Family member approval request sent to senior',
      });

      onOpenChange(false);
      setSelectedUserId('');
      setFormData({
        relationship: '',
        can_view_medical_records: false,
        can_book_appointments: false,
        can_receive_updates: true,
        emergency_contact: false,
      });
    } catch (error: any) {
      console.error('Error requesting family member approval:', error);
      toast({
        title: 'Error',
        description: `Failed to send approval request: ${error.message}`,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Request Family Member Approval
          </DialogTitle>
          <DialogDescription>
            Send a request to the senior to add this family member
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="user">Select Registered User *</Label>
            <Select
              value={selectedUserId}
              onValueChange={setSelectedUserId}
              required
            >
              <SelectTrigger id="user" className="touch-manipulation">
                <SelectValue placeholder={loadingUsers ? "Loading users..." : "Select a registered user"} />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                {users.map((registeredUser) => (
                  <SelectItem key={registeredUser.id} value={registeredUser.id}>
                    {registeredUser.full_name} ({registeredUser.contact_email})
                  </SelectItem>
                ))}
                {users.length === 0 && !loadingUsers && (
                  <div className="p-2 text-sm text-muted-foreground text-center">
                    No registered users found
                  </div>
                )}
              </SelectContent>
            </Select>
          </div>

          {selectedUser && (
            <div className="p-3 bg-muted rounded-md space-y-1">
              <p className="text-sm">
                <span className="font-medium">Email:</span> {selectedUser.contact_email}
              </p>
              {selectedUser.contact_phone && (
                <p className="text-sm">
                  <span className="font-medium">Phone:</span> {selectedUser.contact_phone}
                </p>
              )}
              <p className="text-sm">
                <span className="font-medium">Role:</span> {selectedUser.role}
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="relationship">Relationship *</Label>
            <Select
              value={formData.relationship}
              onValueChange={(value) => setFormData({ ...formData, relationship: value })}
              required
            >
              <SelectTrigger id="relationship" className="touch-manipulation">
                <SelectValue placeholder="Select relationship" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="spouse">Spouse</SelectItem>
                <SelectItem value="child">Child</SelectItem>
                <SelectItem value="sibling">Sibling</SelectItem>
                <SelectItem value="parent">Parent</SelectItem>
                <SelectItem value="grandchild">Grandchild</SelectItem>
                <SelectItem value="friend">Friend</SelectItem>
                <SelectItem value="caregiver">Caregiver</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>


          <div className="space-y-3 border-t pt-4">
            <Label className="text-sm font-medium">Requested Permissions</Label>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="can_view_medical_records"
                  checked={formData.can_view_medical_records}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, can_view_medical_records: checked as boolean })
                  }
                  className="touch-manipulation"
                />
                <Label htmlFor="can_view_medical_records" className="text-sm cursor-pointer">
                  Can View Medical Records
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="can_book_appointments"
                  checked={formData.can_book_appointments}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, can_book_appointments: checked as boolean })
                  }
                  className="touch-manipulation"
                />
                <Label htmlFor="can_book_appointments" className="text-sm cursor-pointer">
                  Can Book Appointments
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="can_receive_updates"
                  checked={formData.can_receive_updates}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, can_receive_updates: checked as boolean })
                  }
                  className="touch-manipulation"
                />
                <Label htmlFor="can_receive_updates" className="text-sm cursor-pointer">
                  Can Receive Updates
                </Label>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="emergency_contact"
                  checked={formData.emergency_contact}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, emergency_contact: checked as boolean })
                  }
                  className="touch-manipulation"
                />
                <Label htmlFor="emergency_contact" className="text-sm cursor-pointer">
                  Emergency Contact
                </Label>
              </div>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Senior will review and approve these permissions
            </p>
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="w-full sm:w-auto touch-manipulation"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              className="w-full sm:w-auto touch-manipulation"
              disabled={loading || !selectedUserId || loadingUsers}
            >
              {loading ? 'Sending...' : 'Send Request'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
