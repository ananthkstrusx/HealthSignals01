import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { 
  Search, Stethoscope, UserCheck, Heart, Users, 
  Shield, Calendar, CheckCircle 
} from 'lucide-react';
import { useUniversalConsent, EligibleUser, GrantConsentParams } from '@/hooks/useUniversalConsent';

interface ConsentGrantDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  aiServiceKey?: string;
  aiServiceName?: string;
  eligibleUsers: EligibleUser[];
  loadingUsers: boolean;
}

const DATA_CATEGORIES = [
  { key: 'health_data', label: 'Health Data', description: 'Vital signs, biomarkers, health scores' },
  { key: 'ai_analysis', label: 'AI Analysis', description: 'AI-generated insights and predictions' },
  { key: 'vitals', label: 'Vitals', description: 'Heart rate, blood pressure, SpO2, etc.' },
  { key: 'biomarkers', label: 'Biomarkers', description: 'Blood glucose, hemoglobin, cholesterol, etc.' },
  { key: 'medical_history', label: 'Medical History', description: 'Past conditions and treatments' },
  { key: 'appointments', label: 'Appointments', description: 'Scheduled and past appointments' },
  { key: 'prescriptions', label: 'Prescriptions', description: 'Current and past medications' },
  { key: 'test_results', label: 'Test Results', description: 'Lab results and diagnostic tests' },
];

export const ConsentGrantDialog: React.FC<ConsentGrantDialogProps> = ({
  open,
  onOpenChange,
  aiServiceKey,
  aiServiceName,
  eligibleUsers,
  loadingUsers,
}) => {
  const { grantConsent, aiServices } = useUniversalConsent();
  
  const [selectedUser, setSelectedUser] = useState<EligibleUser | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [consentType, setConsentType] = useState<'full_access' | 'limited_access' | 'emergency_only'>('full_access');
  const [selectedServiceKey, setSelectedServiceKey] = useState<string | undefined>(aiServiceKey);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(['health_data', 'ai_analysis', 'vitals', 'biomarkers']);
  const [expiresAt, setExpiresAt] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<'select' | 'configure'>('select');

  const filteredUsers = eligibleUsers.filter(user => {
    const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
    const email = user.email?.toLowerCase() || '';
    const query = searchQuery.toLowerCase();
    return fullName.includes(query) || email.includes(query);
  });

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'physician': return <Stethoscope className="h-4 w-4" />;
      case 'nurse': return <UserCheck className="h-4 w-4" />;
      case 'family_member': return <Heart className="h-4 w-4" />;
      default: return <Users className="h-4 w-4" />;
    }
  };

  const handleUserSelect = (user: EligibleUser) => {
    setSelectedUser(user);
    setStep('configure');
  };

  const handleCategoryToggle = (category: string) => {
    setSelectedCategories(prev => 
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const handleSubmit = async () => {
    if (!selectedUser) return;

    try {
      setSubmitting(true);
      
      const params: GrantConsentParams = {
        grantee_id: selectedUser.id,
        grantee_role: selectedUser.role,
        consent_type: consentType,
        ai_service_key: selectedServiceKey || undefined,
        data_categories: selectedCategories,
        notes: notes || undefined,
        expires_at: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      };

      await grantConsent(params);
      
      // Reset and close
      resetForm();
      onOpenChange(false);
    } catch (error) {
      console.error('Error granting consent:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setSelectedUser(null);
    setSearchQuery('');
    setConsentType('full_access');
    setSelectedServiceKey(aiServiceKey);
    setSelectedCategories(['health_data', 'ai_analysis', 'vitals', 'biomarkers']);
    setExpiresAt('');
    setNotes('');
    setStep('select');
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      resetForm();
    }
    onOpenChange(open);
  };

  const groupedUsers = {
    physicians: filteredUsers.filter(u => u.role === 'physician'),
    nurses: filteredUsers.filter(u => u.role === 'nurse'),
    family: filteredUsers.filter(u => u.role === 'family_member'),
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Grant Data Access Consent
          </DialogTitle>
          <DialogDescription>
            {step === 'select' 
              ? 'Select a person to grant access to your health data'
              : `Configure access permissions for ${selectedUser?.first_name} ${selectedUser?.last_name}`
            }
          </DialogDescription>
        </DialogHeader>

        {step === 'select' ? (
          <div className="flex-1 overflow-hidden flex flex-col space-y-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            {/* User List */}
            <ScrollArea className="flex-1 pr-4" style={{ maxHeight: '400px' }}>
              {loadingUsers ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>No eligible users found</p>
                  <p className="text-sm">Add physicians, nurses, or family members to grant consent</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Physicians */}
                  {groupedUsers.physicians.length > 0 && (
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground mb-2 flex items-center gap-2">
                        <Stethoscope className="h-4 w-4" />
                        Physicians ({groupedUsers.physicians.length})
                      </h4>
                      <div className="space-y-2">
                        {groupedUsers.physicians.map(user => (
                          <UserCard key={user.id} user={user} onSelect={handleUserSelect} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Nurses */}
                  {groupedUsers.nurses.length > 0 && (
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground mb-2 flex items-center gap-2">
                        <UserCheck className="h-4 w-4" />
                        Nurses ({groupedUsers.nurses.length})
                      </h4>
                      <div className="space-y-2">
                        {groupedUsers.nurses.map(user => (
                          <UserCard key={user.id} user={user} onSelect={handleUserSelect} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Family Members */}
                  {groupedUsers.family.length > 0 && (
                    <div>
                      <h4 className="font-semibold text-sm text-muted-foreground mb-2 flex items-center gap-2">
                        <Heart className="h-4 w-4" />
                        Family Members ({groupedUsers.family.length})
                      </h4>
                      <div className="space-y-2">
                        {groupedUsers.family.map(user => (
                          <UserCard key={user.id} user={user} onSelect={handleUserSelect} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </ScrollArea>
          </div>
        ) : (
          <ScrollArea className="flex-1 pr-4" style={{ maxHeight: '500px' }}>
            <div className="space-y-6">
              {/* Selected User Summary */}
              {selectedUser && (
                <div className="p-4 border rounded-lg bg-muted/50">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                      {getRoleIcon(selectedUser.role)}
                    </div>
                    <div>
                      <p className="font-semibold">{selectedUser.first_name} {selectedUser.last_name}</p>
                      <p className="text-sm text-muted-foreground">{selectedUser.email}</p>
                    </div>
                    <Badge variant="outline" className="ml-auto">
                      {selectedUser.role.replace('_', ' ')}
                    </Badge>
                  </div>
                </div>
              )}

              {/* AI Service Selection */}
              <div className="space-y-2">
                <Label>AI Service Scope</Label>
                <Select 
                  value={selectedServiceKey || 'all'} 
                  onValueChange={(v) => setSelectedServiceKey(v === 'all' ? undefined : v)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select AI service" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All AI Services</SelectItem>
                    {aiServices.map(service => (
                      <SelectItem key={service.page_key} value={service.page_key}>
                        {service.page_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Choose which AI service this consent applies to
                </p>
              </div>

              {/* Consent Type */}
              <div className="space-y-2">
                <Label>Access Level</Label>
                <Select value={consentType} onValueChange={(v: any) => setConsentType(v)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full_access">Full Access</SelectItem>
                    <SelectItem value="limited_access">Limited Access</SelectItem>
                    <SelectItem value="emergency_only">Emergency Only</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Data Categories */}
              <div className="space-y-2">
                <Label>Data Categories</Label>
                <div className="grid gap-2">
                  {DATA_CATEGORIES.map(category => (
                    <div 
                      key={category.key}
                      className="flex items-start space-x-3 p-2 border rounded-lg hover:bg-muted/50 cursor-pointer"
                      onClick={() => handleCategoryToggle(category.key)}
                    >
                      <Checkbox
                        checked={selectedCategories.includes(category.key)}
                        onCheckedChange={() => handleCategoryToggle(category.key)}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium">{category.label}</p>
                        <p className="text-xs text-muted-foreground">{category.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Expiration Date */}
              <div className="space-y-2">
                <Label className="flex items-center gap-2">
                  <Calendar className="h-4 w-4" />
                  Expiration Date (Optional)
                </Label>
                <Input
                  type="date"
                  value={expiresAt}
                  onChange={(e) => setExpiresAt(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                />
                <p className="text-xs text-muted-foreground">
                  Leave empty for indefinite access (can be revoked anytime)
                </p>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Textarea
                  placeholder="Add any notes about this consent..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                />
              </div>
            </div>
          </ScrollArea>
        )}

        <DialogFooter className="mt-4">
          {step === 'configure' && (
            <Button variant="outline" onClick={() => setStep('select')}>
              Back
            </Button>
          )}
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          {step === 'configure' && (
            <Button 
              onClick={handleSubmit} 
              disabled={submitting || !selectedUser || selectedCategories.length === 0}
              className="gap-2"
            >
              {submitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  Granting...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4" />
                  Grant Consent
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// User Card Component
const UserCard: React.FC<{ user: EligibleUser; onSelect: (user: EligibleUser) => void }> = ({ user, onSelect }) => {
  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'physician': return <Stethoscope className="h-4 w-4" />;
      case 'nurse': return <UserCheck className="h-4 w-4" />;
      case 'family_member': return <Heart className="h-4 w-4" />;
      default: return <Users className="h-4 w-4" />;
    }
  };

  return (
    <div 
      className="flex items-center gap-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer transition-colors"
      onClick={() => onSelect(user)}
    >
      <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
        {getRoleIcon(user.role)}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium truncate">{user.first_name} {user.last_name}</p>
        <p className="text-sm text-muted-foreground truncate">{user.email}</p>
        {user.relationship_type && (
          <p className="text-xs text-muted-foreground">{user.relationship_type}</p>
        )}
      </div>
      <Button variant="ghost" size="sm">
        Select
      </Button>
    </div>
  );
};
