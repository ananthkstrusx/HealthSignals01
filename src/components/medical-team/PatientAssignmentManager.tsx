
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { UserCheck, Users, Plus, Search, Trash2, FileText } from 'lucide-react';
import { useMedicalTeams } from '@/hooks/useMedicalTeams';
import { useToast } from '@/components/ui/use-toast';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface PatientAssignmentManagerProps {
  teamMembers: any[];
}

export const PatientAssignmentManager: React.FC<PatientAssignmentManagerProps> = ({
  teamMembers
}) => {
  const { patientAssignments, assignPatientToTeamMember, removePatientAssignment } = useMedicalTeams();
  const { toast } = useToast();
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedTeamMember, setSelectedTeamMember] = useState('');
  const [patientEmail, setPatientEmail] = useState('');
  const [specialtyFocus, setSpecialtyFocus] = useState('');
  const [assignmentNotes, setAssignmentNotes] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const handleAssignPatient = async () => {
    if (!selectedTeamMember || !patientEmail) {
      toast({
        title: 'Error',
        description: 'Please select a team member and enter patient email',
        variant: 'destructive',
      });
      return;
    }

    try {
      // In a real implementation, you would look up the patient by email
      // For now, we'll use a placeholder patient ID
      const patientId = 'placeholder-patient-id';
      
      await assignPatientToTeamMember(
        selectedTeamMember,
        patientId,
        specialtyFocus || undefined,
        assignmentNotes || undefined
      );
      
      setShowAssignDialog(false);
      setSelectedTeamMember('');
      setPatientEmail('');
      setSpecialtyFocus('');
      setAssignmentNotes('');
    } catch (error) {
      console.error('Error assigning patient:', error);
    }
  };

  const handleRemoveAssignment = async (assignmentId: string) => {
    if (window.confirm('Are you sure you want to remove this patient assignment?')) {
      try {
        await removePatientAssignment(assignmentId);
      } catch (error) {
        console.error('Error removing assignment:', error);
      }
    }
  };

  const filteredAssignments = patientAssignments.filter(assignment => {
    const teamMember = teamMembers.find(tm => tm.id === assignment.medical_team_member_id);
    return teamMember?.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           assignment.specialty_focus?.toLowerCase().includes(searchTerm.toLowerCase()) ||
           assignment.notes?.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-blue-100 text-blue-800';
      case 'on_hold': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCheck className="h-5 w-5" />
            Patient Assignments
          </CardTitle>
          <CardDescription>
            Manage patient assignments to medical team members for coordinated care
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search assignments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  {filteredAssignments.length} assignments
                </p>
              </div>
            </div>
            
            <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
              <DialogTrigger asChild>
                <Button className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Assign Patient
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Assign Patient to Medical Team Member</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="team-member">Medical Team Member</Label>
                    <Select value={selectedTeamMember} onValueChange={setSelectedTeamMember}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select team member" />
                      </SelectTrigger>
                      <SelectContent>
                        {teamMembers.map((member) => (
                          <SelectItem key={member.id} value={member.id}>
                            {member.name} - {member.specialty}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div>
                    <Label htmlFor="patient-email">Patient Email</Label>
                    <Input
                      id="patient-email"
                      type="email"
                      value={patientEmail}
                      onChange={(e) => setPatientEmail(e.target.value)}
                      placeholder="Enter patient email address"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="specialty-focus">Specialty Focus (Optional)</Label>
                    <Input
                      id="specialty-focus"
                      value={specialtyFocus}
                      onChange={(e) => setSpecialtyFocus(e.target.value)}
                      placeholder="e.g., Cardiology consultation"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="assignment-notes">Notes (Optional)</Label>
                    <Textarea
                      id="assignment-notes"
                      value={assignmentNotes}
                      onChange={(e) => setAssignmentNotes(e.target.value)}
                      placeholder="Additional notes about this assignment..."
                      rows={3}
                    />
                  </div>
                  
                  <div className="flex gap-2 pt-4">
                    <Button onClick={handleAssignPatient} className="flex-1">
                      Assign Patient
                    </Button>
                    <Button 
                      variant="outline" 
                      onClick={() => setShowAssignDialog(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {filteredAssignments.length === 0 ? (
            <div className="text-center py-8">
              <UserCheck className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No patient assignments yet</h3>
              <p className="text-muted-foreground mb-4">
                Start by assigning patients to medical team members for coordinated care.
              </p>
              <Button onClick={() => setShowAssignDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Create First Assignment
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredAssignments.map((assignment) => {
                const teamMember = teamMembers.find(tm => tm.id === assignment.medical_team_member_id);
                return (
                  <div key={assignment.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-4">
                      <Avatar>
                        <AvatarImage src={teamMember?.image_url} />
                        <AvatarFallback>
                          {teamMember?.name?.split(' ').map((n: string) => n[0]).join('') || 'TM'}
                        </AvatarFallback>
                      </Avatar>
                      
                      <div>
                        <h4 className="font-medium">{teamMember?.name || 'Unknown Member'}</h4>
                        <p className="text-sm text-muted-foreground">
                          {teamMember?.specialty} • {teamMember?.role}
                        </p>
                        {assignment.specialty_focus && (
                          <p className="text-sm text-blue-600 font-medium">
                            Focus: {assignment.specialty_focus}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <Badge className={getStatusBadgeColor(assignment.status)}>
                            {assignment.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            Assigned {new Date(assignment.assigned_at).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      {assignment.notes && (
                        <Button size="sm" variant="outline" title={assignment.notes}>
                          <FileText className="h-4 w-4" />
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant="outline" 
                        onClick={() => handleRemoveAssignment(assignment.id)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
