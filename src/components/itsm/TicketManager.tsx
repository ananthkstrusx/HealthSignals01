import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, MessageSquare, Filter } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import CreateTicketDialog from './CreateTicketDialog';
import TicketDetailsDialog from './TicketDetailsDialog';
import { useITSMData, SupportTicket } from '@/hooks/useITSMData';

const TicketManager: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);

  const { tickets, loading, createTicket, updateTicket } = useITSMData({
    status: statusFilter,
    priority: priorityFilter,
    category: categoryFilter,
    search: searchTerm,
  });

  const handleCreateTicket = async (ticketData: any) => {
    await createTicket(ticketData);
    setCreateDialogOpen(false);
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'Highest': case 'critical': return 'destructive';
      case 'High': return 'destructive';
      case 'Medium': return 'default';
      default: return 'secondary';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Open': return 'bg-yellow-100 text-yellow-800';
      case 'In Progress': return 'bg-united-navy text-white';
      case 'Escalated': return 'bg-red-100 text-red-800';
      case 'Resolved': return 'bg-green-100 text-green-800';
      case 'Closed': return 'bg-gray-100 text-gray-800';
      default: return '';
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center p-8 text-muted-foreground">Loading tickets...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">Support Tickets</h2>
          <p className="text-sm text-muted-foreground">Manage all support requests and incidents</p>
        </div>
        <Button onClick={() => setCreateDialogOpen(true)} className="bg-united-navy hover:bg-united-navy/90 text-white">
          <Plus className="h-4 w-4 mr-2" /> Create Ticket
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input value={searchTerm} onChange={e => setSearchTerm(e.target.value)} placeholder="Search tickets..." className="pl-10" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="Open">Open</SelectItem>
            <SelectItem value="Acknowledged">Acknowledged</SelectItem>
            <SelectItem value="In Progress">In Progress</SelectItem>
            <SelectItem value="Waiting for Customer">Waiting</SelectItem>
            <SelectItem value="Escalated">Escalated</SelectItem>
            <SelectItem value="Resolved">Resolved</SelectItem>
            <SelectItem value="Closed">Closed</SelectItem>
          </SelectContent>
        </Select>
        <Select value={priorityFilter} onValueChange={setPriorityFilter}>
          <SelectTrigger className="w-[140px]"><SelectValue placeholder="Priority" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Priority</SelectItem>
            <SelectItem value="critical">Critical</SelectItem>
            <SelectItem value="Highest">Highest</SelectItem>
            <SelectItem value="High">High</SelectItem>
            <SelectItem value="Medium">Medium</SelectItem>
            <SelectItem value="Low">Low</SelectItem>
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-[160px]"><SelectValue placeholder="Category" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            <SelectItem value="technical_issue">Technical Issue</SelectItem>
            <SelectItem value="application_bug">Application Bug</SelectItem>
            <SelectItem value="api_failure">API Failure</SelectItem>
            <SelectItem value="infrastructure_incident">Infrastructure</SelectItem>
            <SelectItem value="security_incident">Security</SelectItem>
            <SelectItem value="feature_request">Feature Request</SelectItem>
            <SelectItem value="operational_request">Operational</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Ticket List */}
      <div className="space-y-3">
        {tickets.map(ticket => (
          <Card key={ticket.id} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => setSelectedTicket(ticket)}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="font-semibold text-sm line-clamp-1">{ticket.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    <Badge className={getStatusColor(ticket.status)}>{ticket.status}</Badge>
                    <Badge variant={getPriorityColor(ticket.priority)}>{ticket.priority}</Badge>
                    {ticket.category && <Badge variant="outline" className="text-xs capitalize">{ticket.category.replace(/_/g, ' ')}</Badge>}
                    {ticket.escalation_level > 0 && <Badge variant="destructive" className="text-xs">L{ticket.escalation_level + 1}</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-1 mb-2">{ticket.description}</p>
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>Type: {ticket.issue_type}</span>
                    {ticket.assigned_team && <span className="capitalize">Team: {ticket.assigned_team.replace(/_/g, ' ')}</span>}
                    {ticket.lovable_module && <span>Module: {ticket.lovable_module}</span>}
                    <span>{new Date(ticket.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}

        {tickets.length === 0 && (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground">
              No tickets found. Create your first support ticket.
            </CardContent>
          </Card>
        )}
      </div>

      <CreateTicketDialog open={createDialogOpen} onOpenChange={setCreateDialogOpen} onSubmit={handleCreateTicket} />

      {selectedTicket && (
        <TicketDetailsDialog
          ticket={selectedTicket}
          open={!!selectedTicket}
          onOpenChange={() => setSelectedTicket(null)}
          onUpdate={updateTicket}
        />
      )}
    </div>
  );
};

export default TicketManager;
