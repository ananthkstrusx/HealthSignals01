
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { CheckCircle } from 'lucide-react';
import { ApplicationPage } from '@/hooks/useRoleBasedConsents';

interface PatientConsentViewProps {
  teams: any[];
  pagesByCategory: Record<string, ApplicationPage[]>;
  hasConsent: (teamMemberId: string, pageKey: string) => boolean;
  getConsentStatus: (teamMemberId: string, pageKey: string) => string;
  onConsentChange: (teamMemberId: string, pageKey: string, granted: boolean, notes?: string, expiresAt?: string) => void;
}

export const PatientConsentView: React.FC<PatientConsentViewProps> = ({
  teams,
  pagesByCategory,
  hasConsent,
  getConsentStatus,
  onConsentChange,
}) => {
  const [showConsentDialog, setShowConsentDialog] = useState(false);
  const [selectedTeamMember, setSelectedTeamMember] = useState<string>('');
  const [selectedPage, setSelectedPage] = useState<string>('');
  const [consentNotes, setConsentNotes] = useState('');
  const [expiryDate, setExpiryDate] = useState('');

  const handleConsentChange = async (
    teamMemberId: string,
    pageKey: string,
    granted: boolean
  ) => {
    if (granted) {
      setSelectedTeamMember(teamMemberId);
      setSelectedPage(pageKey);
      setShowConsentDialog(true);
    } else {
      await onConsentChange(teamMemberId, pageKey, false);
    }
  };

  const handleGrantConsent = async () => {
    if (!selectedTeamMember || !selectedPage) return;

    await onConsentChange(
      selectedTeamMember,
      selectedPage,
      true,
      consentNotes || undefined,
      expiryDate || undefined
    );

    setShowConsentDialog(false);
    setConsentNotes('');
    setExpiryDate('');
    setSelectedTeamMember('');
    setSelectedPage('');
  };

  if (teams.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-muted-foreground">
            <p>No medical team members found. Please add team members first.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {teams.map((teamMember) => (
          <Card key={teamMember.id}>
            <CardHeader>
              <div className="flex items-center gap-4">
                <Avatar>
                  <AvatarImage src={teamMember.image_url} />
                  <AvatarFallback>
                    {teamMember.name.split(' ').map((n: string) => n[0]).join('')}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="font-semibold">{teamMember.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {teamMember.specialty} • {teamMember.role}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(pagesByCategory).map(([category, pages]) => (
                  <div key={category}>
                    <h4 className="font-medium mb-2">{category}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {pages.map((page) => (
                        <div key={page.page_key} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium text-sm">{page.page_name}</p>
                            <p className="text-xs text-muted-foreground">{page.page_description}</p>
                            <Badge 
                              variant={hasConsent(teamMember.id, page.page_key) ? "default" : "secondary"}
                              className="mt-1 text-xs"
                            >
                              {getConsentStatus(teamMember.id, page.page_key)}
                            </Badge>
                          </div>
                          <Switch
                            checked={hasConsent(teamMember.id, page.page_key)}
                            onCheckedChange={(checked) => 
                              handleConsentChange(teamMember.id, page.page_key, checked)
                            }
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={showConsentDialog} onOpenChange={setShowConsentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Grant Page Access</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="consent-notes">Notes (Optional)</Label>
              <Textarea
                id="consent-notes"
                value={consentNotes}
                onChange={(e) => setConsentNotes(e.target.value)}
                placeholder="Add any notes about this consent..."
                rows={3}
              />
            </div>
            
            <div>
              <Label htmlFor="expiry-date">Expiry Date (Optional)</Label>
              <Input
                id="expiry-date"
                type="datetime-local"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
              />
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button onClick={handleGrantConsent} className="flex-1">
                <CheckCircle className="h-4 w-4 mr-2" />
                Grant Access
              </Button>
              <Button 
                variant="outline" 
                onClick={() => setShowConsentDialog(false)}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
