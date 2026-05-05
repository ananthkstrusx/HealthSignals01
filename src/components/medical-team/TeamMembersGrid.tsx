
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Users } from 'lucide-react';
import { MedicalTeamMember } from '@/hooks/useMedicalTeams';
import { TeamMemberCard } from './TeamMemberCard';

interface TeamMembersGridProps {
  filteredTeams: MedicalTeamMember[];
  totalTeams: number;
  onEdit: (member: MedicalTeamMember) => void;
  onDelete: (memberId: string) => void;
}

export const TeamMembersGrid: React.FC<TeamMembersGridProps> = ({
  filteredTeams,
  totalTeams,
  onEdit,
  onDelete,
}) => {
  if (filteredTeams.length === 0) {
    return (
      <Card className="border-united-blue-light bg-gradient-to-br from-background to-united-blue-muted/10">
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <Users className="h-12 w-12 text-united-navy mx-auto mb-4" />
            <h3 className="text-lg font-medium mb-2 text-united-navy">No team members found</h3>
            <p className="text-muted-foreground">
              {totalTeams === 0 
                ? "Medical team members must be added through Organization Members."
                : "Try adjusting your search or filter criteria."
              }
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {filteredTeams.map(member => (
        <TeamMemberCard
          key={member.id}
          member={member}
          onEdit={onEdit}
          onDelete={onDelete}
          showActions={true}
        />
      ))}
    </div>
  );
};
