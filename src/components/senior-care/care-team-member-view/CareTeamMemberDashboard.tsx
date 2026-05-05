import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, Send } from 'lucide-react';
import { ConsentRequestDialog } from '@/components/consent/ConsentRequestDialog';
import { useSeniorCareTeam } from '@/hooks/useSeniorCareTeam';
import { useAuth } from '@/hooks/useAuth';

const CareTeamMemberDashboard: React.FC = () => {
  const [showConsentDialog, setShowConsentDialog] = useState(false);
  const [selectedSenior, setSelectedSenior] = useState<{ id: string; name: string } | null>(null);
  const { user } = useAuth();

  // Get list of seniors this care team member is assigned to
  const { careTeam: mySeniors } = useSeniorCareTeam(user?.id);

  const handleRequestAccess = (senior: any) => {
    setSelectedSenior({
      id: senior.senior_id || senior.id,
      name: senior.name || 'Senior'
    });
    setShowConsentDialog(true);
  };

  return (
    <div className="space-y-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5" />
            Care Team Member Dashboard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">
            Welcome to your care team member dashboard. Request data access from your assigned seniors.
          </p>

          <div className="space-y-3">
            <h3 className="font-medium">My Assigned Seniors</h3>
            {mySeniors.length === 0 ? (
              <p className="text-sm text-muted-foreground">No seniors assigned yet.</p>
            ) : (
              mySeniors.map((senior: any) => (
                <div key={senior.id} className="flex items-center justify-between p-3 border rounded-lg">
                  <span>{senior.name}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleRequestAccess(senior)}
                    className="flex items-center gap-1"
                  >
                    <Send className="w-4 h-4" />
                    Request Access
                  </Button>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {selectedSenior && (
        <ConsentRequestDialog
          open={showConsentDialog}
          onOpenChange={setShowConsentDialog}
          seniorId={selectedSenior.id}
          seniorName={selectedSenior.name}
        />
      )}
    </div>
  );
};

export default CareTeamMemberDashboard;
