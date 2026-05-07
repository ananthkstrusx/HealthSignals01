
import React, { memo } from 'react';
import { MedicalServiceMobileLayout, MobileInfoCard } from '@/components/medical-services/MedicalServiceMobileLayout';
import { MedicalTeamTabs } from '@/components/medical-team/MedicalTeamTabs';
import { EditMemberDialog } from '@/components/medical-team/EditMemberDialog';
import { ConvertToUsersDialog } from '@/components/medical-team/ConvertToUsersDialog';
import { LoadingState } from '@/components/medical-team/LoadingState';
import { useMedicalTeamLogic } from '@/components/medical-team/useMedicalTeamLogic';
import { PatientConsentManager } from '@/components/medical-team/PatientConsentManager';
import { AddMemberInfoCard } from '@/components/medical-team/AddMemberInfoCard';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, UserPlus, Stethoscope, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const MedicalTeam = () => {
  const { user } = useAuth();
  const {
    teams,
    filteredTeams,
    uniqueSpecialties,
    uniqueRegions,
    loading,
    searchTerm,
    setSearchTerm,
    specialtyFilter,
    setSpecialtyFilter,
    regionFilter,
    setRegionFilter,
    editingMember,
    handleEditMember,
    handleUpdateMember,
    handleDeleteMember} = useMedicalTeamLogic();

  const [showConvertDialog, setShowConvertDialog] = React.useState(false);
  const isPatient = user?.role === 'patient';

  const handleConversionSuccess = () => {
    // Refresh the team data if needed
    console.log('Users converted successfully');
  };

  if (loading) {
    return <LoadingState />;
  }

  return (
    <MedicalServiceMobileLayout
      title="Medical Team"
      description={isPatient 
        ? "View your healthcare team and manage data sharing consent with each member."
        : "View and manage your medical team members. To add new team members, please use the Organization Members page to create user accounts first."
      }
      icon={Stethoscope}
      badges={[
        { label: `${teams.length} Team Members`, variant: 'secondary' as const, icon: Users },
        ...(isPatient ? [{ label: "Patient Consent", variant: 'outline' as const, icon: Shield }] : [])
      ]}
    >
      {isPatient ? (
        // Patient View - Focus on consent management
        <Tabs defaultValue="consent" className="space-y-4 sm:space-y-6">
          <div className="relative w-full overflow-hidden">
            <div className="overflow-x-auto scrollbar-hide">
              <TabsList className="inline-flex md:grid md:grid-cols-2 gap-1 h-auto p-1 w-full md:w-auto min-w-full">
                <TabsTrigger value="consent" className="flex items-center gap-2 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                  <Shield className="h-4 w-4 flex-shrink-0" />
                  <span className="hidden sm:inline">My Consent Settings</span>
                  <span className="sm:hidden">Consent</span>
                </TabsTrigger>
                <TabsTrigger value="team" className="flex items-center gap-2 px-3 py-2.5 text-xs sm:text-sm whitespace-nowrap flex-shrink-0">
                  <Users className="h-4 w-4 flex-shrink-0" />
                  <span className="hidden sm:inline">View Team ({teams.length})</span>
                  <span className="sm:hidden">Team ({teams.length})</span>
                </TabsTrigger>
              </TabsList>
            </div>
          </div>

          <TabsContent value="consent">
            <PatientConsentManager teamMembers={teams} />
          </TabsContent>

          <TabsContent value="team">
          <MedicalTeamTabs
            teams={teams}
            filteredTeams={filteredTeams}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            specialtyFilter={specialtyFilter}
            setSpecialtyFilter={setSpecialtyFilter}
            regionFilter={regionFilter}
            setRegionFilter={setRegionFilter}
            uniqueSpecialties={uniqueSpecialties}
            uniqueRegions={uniqueRegions}
            onEditMember={handleEditMember}
            onDeleteMember={handleDeleteMember}
          />
          </TabsContent>
        </Tabs>
      ) : (
        // Admin/Staff View - Focus on team management
        <>
          {/* Info Card about adding members */}
          <AddMemberInfoCard />

          {/* RBAC Integration Card */}
          {teams.length > 0 && (
            <MobileInfoCard
              title="Convert Team to User Accounts"
              description="Create user accounts for your medical team members so they can access the system and appear in RBAC management."
              icon={UserPlus}
              variant="info"
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Ready to convert {teams.length} team members</p>
                  <p className="text-xs text-muted-foreground">
                    This will create user accounts and assign them to Trinity Health Inc organization
                  </p>
                </div>
                <Button onClick={() => setShowConvertDialog(true)} className="flex items-center gap-2 w-full sm:w-auto">
                  <Users className="h-4 w-4" />
                  Convert to Users
                </Button>
              </div>
            </MobileInfoCard>
          )}

          <MedicalTeamTabs
            teams={teams}
            filteredTeams={filteredTeams}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            specialtyFilter={specialtyFilter}
            setSpecialtyFilter={setSpecialtyFilter}
            regionFilter={regionFilter}
            setRegionFilter={setRegionFilter}
            uniqueSpecialties={uniqueSpecialties}
            uniqueRegions={uniqueRegions}
            onEditMember={handleEditMember}
            onDeleteMember={handleDeleteMember}
          />
        </>
      )}

      <EditMemberDialog
        editingMember={editingMember}
        onClose={() => handleEditMember(null!)}
        onUpdate={handleUpdateMember}
        loading={loading}
      />

      <ConvertToUsersDialog
        open={showConvertDialog}
        onOpenChange={setShowConvertDialog}
        teamMembers={teams}
        onSuccess={handleConversionSuccess}
      />
    </MedicalServiceMobileLayout>
  );
};

export default MedicalTeam;
