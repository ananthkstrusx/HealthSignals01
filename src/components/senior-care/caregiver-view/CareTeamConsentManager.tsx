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
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Shield, Users } from 'lucide-react';
import { useSeniorManagement } from '@/hooks/useSeniorManagement';
import { useMedicalTeams } from '@/hooks/useMedicalTeams';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export const CareTeamConsentManager: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [selectedSenior, setSelectedSenior] = useState('');
  const [selectedTeamMember, setSelectedTeamMember] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const { seniors, requestCareTeamConsent, consentRequests } = useSeniorManagement();
  const { teams } = useMedicalTeams();

  const [consentScope, setConsentScope] = useState({
    health_monitoring: true,
    medication_management: false,
    appointment_scheduling: false,
    emergency_access: false,
    family_communication: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSenior || !selectedTeamMember) return;

    setLoading(true);
    await requestCareTeamConsent(selectedSenior, selectedTeamMember, consentScope, message);
    setLoading(false);
    setOpen(false);
    
    // Reset form
    setSelectedSenior('');
    setSelectedTeamMember('');
    setMessage('');
    setConsentScope({
      health_monitoring: true,
      medication_management: false,
      appointment_scheduling: false,
      emergency_access: false,
      family_communication: false,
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
                <Shield className="h-5 w-5" />
                Care Team Consent Management
              </CardTitle>
              <CardDescription>
                Request explicit consent from seniors for care team member access
              </CardDescription>
            </div>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Users className="h-4 w-4" />
                  Request Consent
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>Request Care Team Consent</DialogTitle>
                  <DialogDescription>
                    Request permission for a care team member to access senior's health information
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label>Select Senior *</Label>
                    <Select value={selectedSenior} onValueChange={setSelectedSenior} required>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a senior" />
                      </SelectTrigger>
                      <SelectContent>
                        {seniors
                          .filter((s) => s.consent_status === 'approved')
                          .map((senior) => (
                            <SelectItem key={senior.id} value={senior.id}>
                              {senior.first_name} {senior.last_name} ({senior.email})
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Select Care Team Member *</Label>
                    <Select
                      value={selectedTeamMember}
                      onValueChange={setSelectedTeamMember}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose a team member" />
                      </SelectTrigger>
                      <SelectContent>
                        {teams.map((member) => (
                          <SelectItem key={member.id} value={member.id}>
                            {member.name} - {member.specialty} ({member.role})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-3">
                    <Label>Access Permissions *</Label>
                    <div className="space-y-2 border rounded-lg p-4">
                      {Object.entries(consentScope).map(([key, value]) => (
                        <div key={key} className="flex items-center space-x-2">
                          <Checkbox
                            id={key}
                            checked={value}
                            onCheckedChange={(checked) =>
                              setConsentScope((prev) => ({ ...prev, [key]: checked as boolean }))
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
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">Message to Senior (Optional)</Label>
                    <Textarea
                      id="message"
                      placeholder="Explain why this care team member needs access..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      rows={3}
                    />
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
            {consentRequests.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No consent requests yet. Click "Request Consent" to get started.
              </p>
            ) : (
              consentRequests.map((request) => (
                <div
                  key={request.id}
                  className="flex items-center justify-between p-4 border rounded-lg"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">Care Team Member Request</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {new Date(request.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge className={getStatusColor(request.consent_status)}>
                    {request.consent_status}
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
