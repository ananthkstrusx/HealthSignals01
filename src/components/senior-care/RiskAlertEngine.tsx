import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Bell, CheckCircle, XCircle, Activity, User, FileText, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import type { SeniorHealthUpdate } from '@/hooks/useSeniorHealthUpdates';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

interface AlertTemplate {
  id: string;
  title: string;
  description: string;
  severity: 'info' | 'warning' | 'critical';
}

const alertTemplates: AlertTemplate[] = [
  {
    id: 'critical_bp',
    title: 'Critical Blood Pressure Alert',
    description: 'Blood pressure is in a critical range. Immediate medical review is recommended.',
    severity: 'critical',
  },
  {
    id: 'fall_risk',
    title: 'High Fall Risk Alert',
    description: 'Recent readings and activity patterns suggest an increased risk of falls.',
    severity: 'warning',
  },
  {
    id: 'medication_followup',
    title: 'Medication Follow-up Alert',
    description: 'Please review your medication schedule and confirm that all doses have been taken.',
    severity: 'info',
  },
];

interface SeniorProfile {
  id: string;
  first_name: string | null;
  last_name: string | null;
}

export function RiskAlertEngine() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // Custom templates state
  const [customTemplates, setCustomTemplates] = useState<AlertTemplate[]>([]);

  // Fetch all senior alerts for care-management view
  const { data: alerts = [], isLoading } = useQuery<SeniorHealthUpdate[]>({
    queryKey: ['risk-alerts'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('senior_health_updates')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (error) throw error;
      return data as SeniorHealthUpdate[];
    },
  });

  // Fetch senior profiles for name resolution
  const { data: seniors = [] } = useQuery<SeniorProfile[]>({
    queryKey: ['risk-alert-seniors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .order('first_name', { ascending: true });

      if (error) throw error;
      return data as SeniorProfile[];
    },
  });

  const seniorNameMap = useMemo(() => {
    const map: Record<string, string> = {};
    seniors.forEach((p) => {
      const name = [p.first_name, p.last_name].filter(Boolean).join(' ') || 'Unknown Senior';
      map[p.id] = name;
    });
    return map;
  }, [seniors]);

  const [activeFilter, setActiveFilter] = useState<'all' | 'critical' | 'high' | 'active' | 'resolved'>('all');
  const [selectedSeniorFilter, setSelectedSeniorFilter] = useState<string | null>(null);
  
  // Senior list dialog state
  const [seniorListDialogOpen, setSeniorListDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<'critical' | 'high' | 'active' | 'resolved' | null>(null);

  const resolveAlert = useMutation({
    mutationFn: async (alert: SeniorHealthUpdate) => {
      if (!user) throw new Error('Not authenticated');

      const acknowledgedBy = alert.acknowledged_by || [];
      if (!acknowledgedBy.includes(user.id)) {
        acknowledgedBy.push(user.id);
      }

      const { error } = await supabase
        .from('senior_health_updates')
        .update({
          acknowledged_by: acknowledgedBy,
          resolved_at: new Date().toISOString(),
          resolved_by: user.id,
        })
        .eq('id', alert.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risk-alerts'] });
      toast.success('Alert resolved and saved');
    },
    onError: (error: Error) => {
      toast.error(`Failed to resolve alert: ${error.message}`);
    },
  });

  const startOfToday = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }, []);

  const criticalCount = alerts.filter((a) => a.severity === 'critical' && !a.resolved_at).length;
  const highCount = alerts.filter((a) => a.severity === 'warning' && !a.resolved_at).length;
  const activeCount = alerts.filter((a) => !a.resolved_at).length;
  const resolvedTodayCount = alerts.filter(
    (a) => a.resolved_at && new Date(a.resolved_at) >= startOfToday,
  ).length;

  const filteredAlerts = alerts.filter((alert) => {
    const isResolved = !!alert.resolved_at;
    const resolvedToday = isResolved && new Date(alert.resolved_at!) >= startOfToday;

    // Filter by senior if selected
    if (selectedSeniorFilter && alert.senior_id !== selectedSeniorFilter) {
      return false;
    }

    switch (activeFilter) {
      case 'critical':
        return alert.severity === 'critical' && !isResolved;
      case 'high':
        return alert.severity === 'warning' && !isResolved;
      case 'active':
        return !isResolved;
      case 'resolved':
        return resolvedToday;
      default:
        return true;
    }
  });

  // Template dialog state
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [selectedSeniorId, setSelectedSeniorId] = useState<string>('');
  const [notifyFamily, setNotifyFamily] = useState(true);
  const [notifyCaregivers, setNotifyCaregivers] = useState(true);

  // Create template dialog state
  const [createTemplateDialogOpen, setCreateTemplateDialogOpen] = useState(false);
  const [newTemplateTitle, setNewTemplateTitle] = useState('');
  const [newTemplateDescription, setNewTemplateDescription] = useState('');
  const [newTemplateSeverity, setNewTemplateSeverity] = useState<'info' | 'warning' | 'critical'>('info');

  const allTemplates = useMemo(() => [...alertTemplates, ...customTemplates], [customTemplates]);
  const selectedTemplate = allTemplates.find((t) => t.id === selectedTemplateId) || null;

  const handleCreateTemplate = () => {
    if (!newTemplateTitle.trim() || !newTemplateDescription.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    const newTemplate: AlertTemplate = {
      id: `custom_${Date.now()}`,
      title: newTemplateTitle.trim(),
      description: newTemplateDescription.trim(),
      severity: newTemplateSeverity,
    };

    setCustomTemplates((prev) => [...prev, newTemplate]);
    toast.success('Template created successfully');
    setCreateTemplateDialogOpen(false);
    setNewTemplateTitle('');
    setNewTemplateDescription('');
    setNewTemplateSeverity('info');
  };

  const sendTemplateAlert = useMutation({
    mutationFn: async () => {
      if (!selectedTemplate || !selectedSeniorId) {
        throw new Error('Please select a senior and template.');
      }

      const { error } = await supabase.from('senior_health_updates').insert({
        senior_id: selectedSeniorId,
        title: selectedTemplate.title,
        description: selectedTemplate.description,
        update_type: 'alert',
        severity: selectedTemplate.severity,
        vitals_data: null,
        biomarkers_data: null,
        related_to_ids: null,
        notify_family: notifyFamily,
        notify_caregivers: notifyCaregivers,
        auto_generated: true,
        acknowledged_by: [],
        resolved_at: null,
        resolved_by: null,
        metadata: { template_id: selectedTemplate.id },
      });

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['risk-alerts'] });
      toast.success('Alert template sent to senior');
      setTemplateDialogOpen(false);
      setSelectedSeniorId('');
      setSelectedTemplateId(null);
    },
    onError: (error: Error) => {
      toast.error(`Failed to send alert: ${error.message}`);
    },
  });

  // Compute seniors in the selected category
  const seniorsInCategory = useMemo(() => {
    if (!selectedCategory) return [];
    
    let categoryAlerts: SeniorHealthUpdate[] = [];
    
    switch (selectedCategory) {
      case 'critical':
        categoryAlerts = alerts.filter((a) => a.severity === 'critical' && !a.resolved_at);
        break;
      case 'high':
        categoryAlerts = alerts.filter((a) => a.severity === 'warning' && !a.resolved_at);
        break;
      case 'active':
        categoryAlerts = alerts.filter((a) => !a.resolved_at);
        break;
      case 'resolved':
        categoryAlerts = alerts.filter((a) => a.resolved_at && new Date(a.resolved_at) >= startOfToday);
        break;
    }
    
    // Group by senior_id
    const seniorMap = new Map<string, { id: string; name: string; alertCount: number; latestAlert: SeniorHealthUpdate }>();
    
    categoryAlerts.forEach((alert) => {
      if (!seniorMap.has(alert.senior_id)) {
        seniorMap.set(alert.senior_id, {
          id: alert.senior_id,
          name: seniorNameMap[alert.senior_id] || 'Unknown Senior',
          alertCount: 0,
          latestAlert: alert,
        });
      }
      const senior = seniorMap.get(alert.senior_id)!;
      senior.alertCount++;
      // Keep the most recent alert
      if (new Date(alert.created_at) > new Date(senior.latestAlert.created_at)) {
        senior.latestAlert = alert;
      }
    });
    
    return Array.from(seniorMap.values()).sort((a, b) => b.alertCount - a.alertCount);
  }, [selectedCategory, alerts, seniorNameMap, startOfToday]);

  const handleTileClick = (filter: 'critical' | 'high' | 'active' | 'resolved') => {
    setSelectedCategory(filter);
    setSeniorListDialogOpen(true);
  };
  
  const handleSeniorClick = (seniorId: string) => {
    // Close the senior list dialog and filter by this senior
    setSeniorListDialogOpen(false);
    setSelectedSeniorFilter(seniorId);
    setActiveFilter(selectedCategory || 'all');
    
    // Scroll to alerts feed
    setTimeout(() => {
      const alertsFeed = document.querySelector('[data-alerts-feed]');
      if (alertsFeed) {
        alertsFeed.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };
  
  const clearSeniorFilter = () => {
    setSelectedSeniorFilter(null);
    setActiveFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Alert Summary Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => handleTileClick('critical')}
        >
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <XCircle className="h-4 w-4 text-destructive" />
              Critical
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-destructive">{criticalCount}</div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => handleTileClick('high')}
        >
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
              High Priority
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-yellow-500">{highCount}</div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => handleTileClick('active')}
        >
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary" />
              Active Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-primary">{activeCount}</div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow"
          onClick={() => handleTileClick('resolved')}
        >
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-500" />
              Resolved Today
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-emerald-500">{resolvedTodayCount}</div>
          </CardContent>
        </Card>
      </div>

      {/* Alert Templates Manager */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Alert Templates
              </CardTitle>
              <CardDescription>
                Configure and send standardized alerts to seniors and their families.
              </CardDescription>
            </div>
            <Button
              size="sm"
              onClick={() => setCreateTemplateDialogOpen(true)}
              className="flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Create Template
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {allTemplates.map((template) => (
            <div
              key={template.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border rounded-md p-3"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{template.severity.toUpperCase()}</Badge>
                  <span className="font-semibold">{template.title}</span>
                  {template.id.startsWith('custom_') && (
                    <Badge variant="secondary" className="text-xs">Custom</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{template.description}</p>
              </div>
              <Button
                size="sm"
                className="self-start sm:self-auto"
                onClick={() => {
                  setSelectedTemplateId(template.id);
                  setTemplateDialogOpen(true);
                }}
              >
                Use Template
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Alerts Feed */}
      <Card data-alerts-feed>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Bell className="h-5 w-5" />
                Alert Feed
              </CardTitle>
              <CardDescription>
                {selectedSeniorFilter ? (
                  <>
                    Showing alerts for {seniorNameMap[selectedSeniorFilter] || 'Unknown Senior'}
                    <Button
                      variant="link"
                      size="sm"
                      onClick={clearSeniorFilter}
                      className="ml-2 h-auto p-0 text-xs"
                    >
                      Clear filter
                    </Button>
                  </>
                ) : (
                  'Real-time health and safety notifications across all enrolled seniors.'
                )}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="py-8 text-center text-muted-foreground">Loading alerts...</div>
          ) : filteredAlerts.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">No alerts found.</div>
          ) : (
            <div className="space-y-3">
              {filteredAlerts.map((alert) => {
                const isResolved = !!alert.resolved_at;
                const seniorName = seniorNameMap[alert.senior_id] || 'Unknown Senior';

                return (
                  <div
                    key={alert.id}
                    className={`relative overflow-hidden border rounded-lg p-4 ${
                      isResolved ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="pl-1 space-y-2">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              alert.severity === 'critical' || alert.severity === 'warning'
                                ? 'destructive'
                                : 'secondary'
                            }
                          >
                            {alert.severity.toUpperCase()}
                          </Badge>
                          {isResolved && <CheckCircle className="h-4 w-4 text-emerald-500" />}
                        </div>
                        <span className="text-xs text-muted-foreground">
                          {new Date(alert.created_at).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <User className="h-3 w-3" />
                        <span>{seniorName}</span>
                      </div>

                      <div>
                        <p className="font-semibold">{alert.title}</p>
                        <p className="text-sm text-muted-foreground">{alert.description}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <span className="text-xs text-muted-foreground">
                          Type: {alert.update_type || 'alert'}
                        </span>
                        {!isResolved && user && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => resolveAlert.mutate(alert)}
                          >
                            Resolve
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Template Dialog */}
      <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Send Alert Template</DialogTitle>
            <DialogDescription>
              Choose a senior and who should receive the alert.
            </DialogDescription>
          </DialogHeader>
          {selectedTemplate && (
            <div className="space-y-4 mt-2">
              <div>
                <p className="text-sm font-semibold">{selectedTemplate.title}</p>
                <p className="text-sm text-muted-foreground">{selectedTemplate.description}</p>
              </div>

              <div className="space-y-2">
                <Label>Senior</Label>
                <Select value={selectedSeniorId} onValueChange={setSelectedSeniorId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a senior" />
                  </SelectTrigger>
                  <SelectContent>
                    {seniors.map((senior) => {
                      const name =
                        [senior.first_name, senior.last_name].filter(Boolean).join(' ') || 'Unknown Senior';
                      return (
                        <SelectItem key={senior.id} value={senior.id}>
                          {name}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <Switch
                    id="notify-family"
                    checked={notifyFamily}
                    onCheckedChange={setNotifyFamily}
                  />
                  <Label htmlFor="notify-family">Notify family members</Label>
                </div>
                <div className="flex items-center gap-2">
                  <Switch
                    id="notify-caregivers"
                    checked={notifyCaregivers}
                    onCheckedChange={setNotifyCaregivers}
                  />
                  <Label htmlFor="notify-caregivers">Notify care team</Label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setTemplateDialogOpen(false);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => sendTemplateAlert.mutate()}
                  disabled={sendTemplateAlert.isPending || !selectedSeniorId}
                >
                  {sendTemplateAlert.isPending ? 'Sending...' : 'Send Alert'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Template Dialog */}
      <Dialog open={createTemplateDialogOpen} onOpenChange={setCreateTemplateDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Alert Template</DialogTitle>
            <DialogDescription>
              Create a new reusable alert template for quick sending.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div className="space-y-2">
              <Label htmlFor="template-title">Template Title</Label>
              <Input
                id="template-title"
                placeholder="e.g., Blood Sugar Check Reminder"
                value={newTemplateTitle}
                onChange={(e) => setNewTemplateTitle(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="template-description">Description</Label>
              <Textarea
                id="template-description"
                placeholder="e.g., Please check your blood sugar levels and record the result."
                value={newTemplateDescription}
                onChange={(e) => setNewTemplateDescription(e.target.value)}
                rows={3}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="template-severity">Severity Level</Label>
              <Select
                value={newTemplateSeverity}
                onValueChange={(value) => setNewTemplateSeverity(value as 'info' | 'warning' | 'critical')}
              >
                <SelectTrigger id="template-severity">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setCreateTemplateDialogOpen(false);
                  setNewTemplateTitle('');
                  setNewTemplateDescription('');
                  setNewTemplateSeverity('info');
                }}
              >
                Cancel
              </Button>
              <Button onClick={handleCreateTemplate}>
                Create Template
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Senior List Dialog */}
      <Dialog open={seniorListDialogOpen} onOpenChange={setSeniorListDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedCategory === 'critical' && <XCircle className="h-5 w-5 text-destructive" />}
              {selectedCategory === 'high' && <AlertTriangle className="h-5 w-5 text-yellow-500" />}
              {selectedCategory === 'active' && <Activity className="h-5 w-5 text-primary" />}
              {selectedCategory === 'resolved' && <CheckCircle className="h-5 w-5 text-emerald-500" />}
              {selectedCategory === 'critical' && 'Critical Alerts'}
              {selectedCategory === 'high' && 'High Priority Alerts'}
              {selectedCategory === 'active' && 'Active Alerts'}
              {selectedCategory === 'resolved' && 'Resolved Today'}
            </DialogTitle>
            <DialogDescription>
              {seniorsInCategory.length} {seniorsInCategory.length === 1 ? 'senior' : 'seniors'} with alerts in this category
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-3 mt-4">
            {seniorsInCategory.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                No seniors found in this category
              </div>
            ) : (
              seniorsInCategory.map((senior) => (
                <div
                  key={senior.id}
                  className="border rounded-lg p-4 hover:bg-accent/50 transition-colors cursor-pointer"
                  onClick={() => handleSeniorClick(senior.id)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold">{senior.name}</span>
                        <Badge variant="secondary">
                          {senior.alertCount} {senior.alertCount === 1 ? 'alert' : 'alerts'}
                        </Badge>
                      </div>
                      
                      <div className="pl-6 space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge
                            variant={
                              senior.latestAlert.severity === 'critical' || senior.latestAlert.severity === 'warning'
                                ? 'destructive'
                                : 'secondary'
                            }
                            className="text-xs"
                          >
                            {senior.latestAlert.severity.toUpperCase()}
                          </Badge>
                          <span className="text-sm font-medium">{senior.latestAlert.title}</span>
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {senior.latestAlert.description}
                        </p>
                        <span className="text-xs text-muted-foreground">
                          Latest: {new Date(senior.latestAlert.created_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    
                    <Button size="sm" variant="outline">
                      View Details
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
