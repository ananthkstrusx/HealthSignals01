import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { Plus, Search } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import CreateNudgeDialog from '@/components/ai-nudging/CreateNudgeDialog';

type Nudge = {
  id: string;
  user_id: string;
  title: string;
  message: string;
  nudge_type: 'reminder' | 'encouragement' | 'milestone' | 'education';
  status: 'pending' | 'delivered' | 'acknowledged' | 'completed' | 'ignored';
  created_at: string;
  senior_name?: string;
};

const SeniorNudgesDashboard: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Fetch nudges for seniors assigned to this care team member
  const { data: nudges = [], isLoading, refetch } = useQuery({
    queryKey: ['senior-care-nudges', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // First, get the seniors this care provider manages
      const { data: careTeam, error: teamError } = await supabase
        .from('senior_care_team')
        .select('senior_id')
        .eq('care_provider_id', user.id)
        .eq('can_view_health_data', true);
        
      if (teamError) {
        console.error('Error fetching care team:', teamError);
        toast({
          variant: "destructive",
          title: "Error fetching care team",
          description: teamError.message,
        });
        return [];
      }

      const seniorIds = careTeam?.map(ct => ct.senior_id) || [];
      
      if (seniorIds.length === 0) {
        return [];
      }

      // Fetch nudges for these seniors
      const { data: nudgesData, error: nudgesError } = await supabase
        .from('ai_nudges')
        .select('*')
        .in('user_id', seniorIds)
        .order('created_at', { ascending: false });
        
      if (nudgesError) {
        console.error('Error fetching nudges:', nudgesError);
        toast({
          variant: "destructive",
          title: "Error fetching nudges",
          description: nudgesError.message,
        });
        return [];
      }

      // Get senior names from consent management
      const nudgesWithNames = await Promise.all(
        (nudgesData || []).map(async (nudge) => {
          const { data: consentData } = await supabase
            .from('senior_consent_management')
            .select('senior_name')
            .eq('senior_id', nudge.user_id)
            .single();

          return {
            ...nudge,
            senior_name: consentData?.senior_name || 'Unknown Senior'
          };
        })
      );

      return nudgesWithNames as Nudge[];
    }
  });
  
  const filteredNudges = nudges.filter(nudge => {
    const searchLower = searchTerm.toLowerCase();
    return nudge.title.toLowerCase().includes(searchLower) ||
           nudge.message.toLowerCase().includes(searchLower) ||
           nudge.senior_name?.toLowerCase().includes(searchLower);
  });
  
  const getBadgeVariant = (status: string): "default" | "destructive" | "outline" | "secondary" => {
    switch (status) {
      case 'delivered': return 'secondary';
      case 'acknowledged': return 'default';
      case 'completed': return 'default';
      case 'ignored': return 'destructive';
      default: return 'outline';
    }
  };
  
  const getNudgeTypeLabel = (type: string) => {
    switch (type) {
      case 'reminder': return 'Reminder';
      case 'encouragement': return 'Encouragement';
      case 'milestone': return 'Milestone';
      case 'education': return 'Education';
      default: return type;
    }
  };
  
  return (
    <div>
      <Card className="mb-6">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-2xl">Senior Nudges</CardTitle>
          <Button onClick={() => setCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Create Nudge
          </Button>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex items-center justify-between">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search nudges..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
          
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Senior</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-4">Loading...</TableCell>
                  </TableRow>
                ) : filteredNudges.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-4">
                      No nudges found for your assigned seniors
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredNudges.map(nudge => (
                    <TableRow key={nudge.id}>
                      <TableCell>{nudge.senior_name}</TableCell>
                      <TableCell>{getNudgeTypeLabel(nudge.nudge_type)}</TableCell>
                      <TableCell>{nudge.title}</TableCell>
                      <TableCell className="max-w-xs truncate">{nudge.message}</TableCell>
                      <TableCell>
                        <Badge variant={getBadgeVariant(nudge.status)} className="capitalize">
                          {nudge.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(nudge.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      <CreateNudgeDialog 
        open={createDialogOpen} 
        onOpenChange={setCreateDialogOpen} 
        onNudgeCreated={() => refetch()}
      />
    </div>
  );
};

export default SeniorNudgesDashboard;
