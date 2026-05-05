import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Plus, Clock, FileText, TrendingUp } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNurseIncidentReports } from '@/hooks/useNurseIncidentReports';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDistanceToNow } from 'date-fns';

interface IncidentReportingProps {
  seniorId?: string;
}

const getTypeColor = (type: string) => {
  switch (type) {
    case 'fall':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300';
    case 'fever':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300';
    case 'confusion':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300';
    case 'medication':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300';
    case 'behavioral':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

const getSeverityColor = (severity: string) => {
  switch (severity) {
    case 'critical':
    case 'high':
      return 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300 border-rose-300';
    case 'medium':
      return 'bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 border-amber-300';
    case 'low':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300 border-emerald-300';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

export const IncidentReporting: React.FC<IncidentReportingProps> = ({ seniorId }) => {
  const { incidents, loading, addIncident, updateIncident } = useNurseIncidentReports(seniorId);
  const [isOpen, setIsOpen] = useState(false);
  const [newIncident, setNewIncident] = useState({
    incident_type: 'fall' as const,
    severity: 'medium' as const,
    description: '',
    immediate_action_taken: '',
    incident_time: new Date().toISOString().slice(0, 16),
  });

  const handleSubmit = async () => {
    if (!seniorId || !newIncident.description) return;

    await addIncident({
      senior_id: seniorId,
      status: 'new',
      ...newIncident,
    });

    setIsOpen(false);
    setNewIncident({
      incident_type: 'fall',
      severity: 'medium',
      description: '',
      immediate_action_taken: '',
      incident_time: new Date().toISOString().slice(0, 16),
    });
  };

  if (!seniorId) {
    return (
      <Card className="border-rose-200 dark:border-rose-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" />
            Incident Reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Please select a patient to view incident reports</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-rose-200 dark:border-rose-800">
      <CardHeader className="pb-3 md:pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 md:h-5 md:w-5 text-rose-600 dark:text-rose-400 flex-shrink-0" />
            <CardTitle className="text-base md:text-lg truncate">Incident Reports</CardTitle>
          </div>
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-7 px-2 md:h-8 md:px-3 flex-shrink-0">
                <Plus className="h-3 w-3 md:h-4 md:w-4" />
                <span className="hidden sm:inline ml-1 text-xs md:text-sm">New</span>
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Report New Incident</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Incident Type</Label>
                  <Select
                    value={newIncident.incident_type}
                    onValueChange={(value: any) => setNewIncident({ ...newIncident, incident_type: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fall">Fall</SelectItem>
                      <SelectItem value="fever">Fever</SelectItem>
                      <SelectItem value="confusion">Confusion</SelectItem>
                      <SelectItem value="medication">Medication</SelectItem>
                      <SelectItem value="behavioral">Behavioral</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Severity</Label>
                  <Select
                    value={newIncident.severity}
                    onValueChange={(value: any) => setNewIncident({ ...newIncident, severity: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Low</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="critical">Critical</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Incident Time</Label>
                  <Input
                    type="datetime-local"
                    value={newIncident.incident_time}
                    onChange={(e) => setNewIncident({ ...newIncident, incident_time: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    placeholder="Describe what happened..."
                    value={newIncident.description}
                    onChange={(e) => setNewIncident({ ...newIncident, description: e.target.value })}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Immediate Action Taken</Label>
                  <Textarea
                    placeholder="What actions were taken immediately..."
                    value={newIncident.immediate_action_taken}
                    onChange={(e) => setNewIncident({ ...newIncident, immediate_action_taken: e.target.value })}
                    rows={2}
                  />
                </div>

                <Button onClick={handleSubmit} className="w-full">
                  Submit Report
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
        <p className="text-xs md:text-sm text-muted-foreground mt-1">
          Recent incidents requiring attention or documentation
        </p>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[250px] md:h-[300px] lg:h-[350px] pr-2 md:pr-4">
          {loading ? (
            <p className="text-sm text-muted-foreground text-center py-4">Loading incidents...</p>
          ) : incidents.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No incidents reported</p>
          ) : (
            <div className="space-y-2 md:space-y-3">
              {incidents.map((incident) => (
                <div
                  key={incident.id}
                  className="p-2 md:p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:shadow-sm transition-all space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 md:gap-2">
                        <Badge className={`${getTypeColor(incident.incident_type)} text-xs capitalize`}>
                          {incident.incident_type}
                        </Badge>
                        <Badge variant="outline" className={`${getSeverityColor(incident.severity)} text-xs capitalize`}>
                          {incident.severity}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-slate-500 flex-shrink-0">
                      <Clock className="h-3 w-3" />
                      <span className="hidden sm:inline">
                        {formatDistanceToNow(new Date(incident.incident_time), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 line-clamp-2">
                    {incident.description}
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <Button variant="outline" size="sm" className="flex-1 h-7 md:h-8 text-xs">
                      <FileText className="h-3 w-3 mr-1" />
                      View Details
                    </Button>
                    {incident.status === 'new' && (
                      <Button 
                        size="sm" 
                        className="flex-1 h-7 md:h-8 text-xs"
                        onClick={() => updateIncident(incident.id, { status: 'in_progress' })}
                      >
                        <TrendingUp className="h-3 w-3 mr-1" />
                        Escalate
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};
