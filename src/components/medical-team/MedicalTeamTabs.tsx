
import React from 'react';
import { MedicalTeamMember } from '@/hooks/useMedicalTeams';
import { SearchAndFilters } from './SearchAndFilters';
import { TeamMembersGrid } from './TeamMembersGrid';

interface MedicalTeamTabsProps {
  teams: MedicalTeamMember[];
  filteredTeams: MedicalTeamMember[];
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  specialtyFilter: string;
  setSpecialtyFilter: (specialty: string) => void;
  regionFilter: string;
  setRegionFilter: (region: string) => void;
  uniqueSpecialties: string[];
  uniqueRegions: string[];
  onEditMember: (member: MedicalTeamMember) => void;
  onDeleteMember: (memberId: string) => void;
}

export const MedicalTeamTabs: React.FC<MedicalTeamTabsProps> = ({
  teams,
  filteredTeams,
  searchTerm,
  setSearchTerm,
  specialtyFilter,
  setSpecialtyFilter,
  regionFilter,
  setRegionFilter,
  uniqueSpecialties,
  uniqueRegions,
  onEditMember,
  onDeleteMember,
}) => {
  return (
    <div className="space-y-6">
      <SearchAndFilters
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        specialtyFilter={specialtyFilter}
        setSpecialtyFilter={setSpecialtyFilter}
        regionFilter={regionFilter}
        setRegionFilter={setRegionFilter}
        uniqueSpecialties={uniqueSpecialties}
        uniqueRegions={uniqueRegions}
      />

      <TeamMembersGrid
        filteredTeams={filteredTeams}
        totalTeams={teams.length}
        onEdit={onEditMember}
        onDelete={onDeleteMember}
      />
    </div>
  );
};
