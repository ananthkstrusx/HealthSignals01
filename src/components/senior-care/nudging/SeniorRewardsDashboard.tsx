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
import CreateRewardDialog from '@/components/ai-nudging/CreateRewardDialog';

type Reward = {
  id: string;
  organization_id: string;
  title: string;
  description: string;
  reward_type: 'badge' | 'credit' | 'financial' | 'educational' | 'recognition';
  value: number;
  status: string;
  created_at: string;
  organizations?: {
    name?: string;
  };
};

const SeniorRewardsDashboard: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  
  // Fetch rewards for the organization
  const { data: rewards = [], isLoading, refetch } = useQuery({
    queryKey: ['senior-care-rewards', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get user's organization
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('id', user.id)
        .single();

      if (!profile?.organization_id) {
        return [];
      }

      // Fetch rewards for this organization
      const { data, error } = await supabase
        .from('team_rewards')
        .select(`
          *,
          organizations(name)
        `)
        .eq('organization_id', profile.organization_id)
        .order('created_at', { ascending: false });
        
      if (error) {
        console.error('Error fetching rewards:', error);
        toast({
          variant: "destructive",
          title: "Error fetching rewards",
          description: error.message,
        });
        return [];
      }
      
      return data as Reward[];
    }
  });
  
  const filteredRewards = rewards.filter(reward => {
    const searchLower = searchTerm.toLowerCase();
    return reward.title.toLowerCase().includes(searchLower) ||
           reward.description?.toLowerCase().includes(searchLower) ||
           reward.organizations?.name?.toLowerCase().includes(searchLower);
  });
  
  const getBadgeVariant = (status: string): "default" | "destructive" | "outline" | "secondary" => {
    switch (status) {
      case 'issued': return 'default';
      case 'pending': return 'outline';
      case 'processing': return 'secondary';
      case 'cancelled': return 'destructive';
      default: return 'default';
    }
  };
  
  const getRewardTypeLabel = (type: string) => {
    switch (type) {
      case 'badge': return 'Badge';
      case 'credit': return 'Credit';
      case 'financial': return 'Financial';
      case 'educational': return 'Educational';
      case 'recognition': return 'Recognition';
      default: return type;
    }
  };
  
  return (
    <div>
      <Card className="mb-6">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-2xl">Care Team Rewards</CardTitle>
          <Button onClick={() => setCreateDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Create Reward
          </Button>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex items-center justify-between">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search rewards..."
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
                  <TableHead>Organization</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-4">Loading...</TableCell>
                  </TableRow>
                ) : filteredRewards.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-4">No rewards found</TableCell>
                  </TableRow>
                ) : (
                  filteredRewards.map(reward => (
                    <TableRow key={reward.id}>
                      <TableCell>{reward.organizations?.name || 'Unknown'}</TableCell>
                      <TableCell>{getRewardTypeLabel(reward.reward_type)}</TableCell>
                      <TableCell>{reward.title}</TableCell>
                      <TableCell className="max-w-xs truncate">{reward.description}</TableCell>
                      <TableCell>{reward.value ? `${reward.value}` : '-'}</TableCell>
                      <TableCell>
                        <Badge variant={getBadgeVariant(reward.status)} className="capitalize">
                          {reward.status}
                        </Badge>
                      </TableCell>
                      <TableCell>{new Date(reward.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
      
      <CreateRewardDialog 
        open={createDialogOpen} 
        onOpenChange={setCreateDialogOpen} 
        onRewardCreated={() => refetch()}
      />
    </div>
  );
};

export default SeniorRewardsDashboard;
