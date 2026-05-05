
import { useState, useMemo } from 'react';
import { MedicalTeamMember, useMedicalTeams, CreateMedicalTeamMember } from '@/hooks/useMedicalTeams';

export const useMedicalTeamLogic = () => {
  const { teams, loading, updateTeamMember, deleteTeamMember } = useMedicalTeams();
  const [searchTerm, setSearchTerm] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [regionFilter, setRegionFilter] = useState('all');
  const [editingMember, setEditingMember] = useState<MedicalTeamMember | null>(null);

  // Get unique specialties and regions for filters
  const uniqueSpecialties = useMemo(() => 
    [...new Set(teams.map(team => team.specialty))].filter(Boolean), 
    [teams]
  );
  
  const uniqueRegions = useMemo(() => 
    [...new Set(teams.map(team => team.region))].filter(Boolean), 
    [teams]
  );

  // Filter teams based on search and filters
  const filteredTeams = useMemo(() => {
    return teams.filter(team => {
      const matchesSearch = team.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           team.specialty.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           team.role.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesSpecialty = specialtyFilter === 'all' || team.specialty === specialtyFilter;
      const matchesRegion = regionFilter === 'all' || team.region === regionFilter;
      
      return matchesSearch && matchesSpecialty && matchesRegion;
    });
  }, [teams, searchTerm, specialtyFilter, regionFilter]);

  const handleEditMember = (member: MedicalTeamMember) => {
    setEditingMember(member);
  };

  const handleUpdateMember = async (data: CreateMedicalTeamMember): Promise<void> => {
    if (!editingMember) return;
    
    await updateTeamMember(editingMember.id, data);
    setEditingMember(null);
  };

  const handleDeleteMember = async (memberId: string) => {
    if (window.confirm('Are you sure you want to remove this team member?')) {
      try {
        await deleteTeamMember(memberId);
      } catch (error) {
        console.error('Failed to delete team member:', error);
      }
    }
  };

  return {
    // Data
    teams,
    filteredTeams,
    uniqueSpecialties,
    uniqueRegions,
    loading,
    
    // State
    searchTerm,
    setSearchTerm,
    specialtyFilter,
    setSpecialtyFilter,
    regionFilter,
    setRegionFilter,
    editingMember,
    
    // Handlers
    handleEditMember,
    handleUpdateMember,
    handleDeleteMember,
  };
};
