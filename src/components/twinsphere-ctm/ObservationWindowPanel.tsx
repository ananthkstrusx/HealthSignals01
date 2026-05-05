/**
 * ObservationWindowPanel Component
 * Fixed, protocol-defined observation windows
 * No rolling windows, no editing once locked
 */

import { useState } from 'react';
import { Clock, Lock, Eye, Settings, Plus, Edit2, Trash2, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import { ObservationWindow, TrialProtocol } from '@/hooks/useCTMData';
import { ObservationWindowConfigDialog } from './ObservationWindowConfigDialog';
import { WindowLockConfirmDialog } from './WindowLockConfirmDialog';
import {
  useCreateObservationWindow,
  useUpdateObservationWindow,
  useLockObservationWindow,
  useDeleteObservationWindow,
} from '@/hooks/useObservationWindowMutations';

interface ObservationWindowPanelProps {
  windows: ObservationWindow[];
  protocols?: TrialProtocol[];
  isAuthorizedController?: boolean;
  canEdit?: boolean;
  className?: string;
}

const getWindowStatus = (window: ObservationWindow) => {
  const now = new Date();
  const start = new Date(window.window_start_date);
  const end = new Date(window.window_end_date);
  
  if (window.is_locked) return 'locked';
  if (now < start) return 'upcoming';
  if (now > end) return 'completed';
  return 'active';
};

const getStatusConfig = (status: string) => {
  switch (status) {
    case 'locked': return { color: 'text-amber-600', bg: 'bg-amber-500/10', label: 'Locked' };
    case 'active': return { color: 'text-emerald-600', bg: 'bg-emerald-500/10', label: 'Active' };
    case 'completed': return { color: 'text-blue-600', bg: 'bg-blue-500/10', label: 'Completed' };
    case 'upcoming': return { color: 'text-muted-foreground', bg: 'bg-muted', label: 'Upcoming' };
    default: return { color: 'text-muted-foreground', bg: 'bg-muted', label: 'Unknown' };
  }
};

export const ObservationWindowPanel = ({
  windows,
  protocols = [],
  isAuthorizedController = false,
  canEdit = false,
  className,
}: ObservationWindowPanelProps) => {
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [lockDialogOpen, setLockDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedWindow, setSelectedWindow] = useState<ObservationWindow | null>(null);

  const createMutation = useCreateObservationWindow();
  const updateMutation = useUpdateObservationWindow();
  const lockMutation = useLockObservationWindow();
  const deleteMutation = useDeleteObservationWindow();

  const handleAddNew = () => {
    setSelectedWindow(null);
    setConfigDialogOpen(true);
  };

  const handleEdit = (window: ObservationWindow) => {
    setSelectedWindow(window);
    setConfigDialogOpen(true);
  };

  const handleLock = (window: ObservationWindow) => {
    setSelectedWindow(window);
    setLockDialogOpen(true);
  };

  const handleDelete = (window: ObservationWindow) => {
    setSelectedWindow(window);
    setDeleteDialogOpen(true);
  };

  const handleSave = async (
    data: { window_name: string; protocol_id: string; window_start_date: string; window_end_date: string },
    isEdit: boolean,
    windowId?: string
  ) => {
    if (isEdit && windowId) {
      await updateMutation.mutateAsync({
        id: windowId,
        ...data,
      });
    } else {
      await createMutation.mutateAsync(data);
    }
    setConfigDialogOpen(false);
    setSelectedWindow(null);
  };

  const handleConfirmLock = async (windowId: string, reason: string) => {
    await lockMutation.mutateAsync({ windowId, reason });
    setLockDialogOpen(false);
    setSelectedWindow(null);
  };

  const handleConfirmDelete = async () => {
    if (!selectedWindow) return;
    await deleteMutation.mutateAsync(selectedWindow.id);
    setDeleteDialogOpen(false);
    setSelectedWindow(null);
  };

  const canModify = canEdit || isAuthorizedController;

  if (windows.length === 0 && !canModify) {
    return (
      <Card className={cn("border-border/50", className)}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" />
            Trial Observation Windows
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6 text-muted-foreground">
            <Eye className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No observation windows defined</p>
            <p className="text-xs">Protocol-defined windows will appear here</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const lockedCount = windows.filter(w => w.is_locked).length;

  return (
    <>
      <Card className={cn("border-border/50", className)}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" />
              Trial Observation Windows
            </CardTitle>
            <div className="flex items-center gap-2">
              {windows.length > 0 && (
                <Badge variant="outline" className="text-xs">
                  {lockedCount}/{windows.length} locked
                </Badge>
              )}
              {canModify && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        onClick={handleAddNew}
                        disabled={protocols.length === 0}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Add new observation window</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Fixed, protocol-defined windows only
          </p>
        </CardHeader>
        <CardContent className="space-y-3">
          {windows.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <Eye className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No observation windows defined</p>
              {canModify && protocols.length > 0 && (
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-3"
                  onClick={handleAddNew}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add First Window
                </Button>
              )}
              {protocols.length === 0 && (
                <p className="text-xs mt-2">Create a protocol first to add windows</p>
              )}
            </div>
          ) : (
            windows.map((window) => {
              const status = getWindowStatus(window);
              const config = getStatusConfig(status);
              const startDate = new Date(window.window_start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              const endDate = new Date(window.window_end_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });
              const canEditWindow = canModify && !window.is_locked;
              const canLockWindow = isAuthorizedController && !window.is_locked;
              const canDeleteWindow = isAuthorizedController && !window.is_locked && window.data_points_count === 0;

              return (
                <div 
                  key={window.id}
                  className={cn(
                    "p-3 rounded-lg border transition-colors",
                    config.bg,
                    "border-border/30"
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {window.is_locked ? (
                        <Lock className="h-4 w-4 text-amber-500" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span className="text-sm font-medium">{window.window_name}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Badge variant="outline" className={cn("text-xs", config.color)}>
                        {config.label}
                      </Badge>
                      
                      {canModify && (
                        <div className="flex items-center ml-2">
                          {canEditWindow && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6"
                                    onClick={() => handleEdit(window)}
                                  >
                                    <Edit2 className="h-3 w-3" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Edit window</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                          
                          {canLockWindow && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 text-amber-500 hover:text-amber-600"
                                    onClick={() => handleLock(window)}
                                  >
                                    <Lock className="h-3 w-3" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Lock window</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                          
                          {canDeleteWindow && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 text-destructive hover:text-destructive"
                                    onClick={() => handleDelete(window)}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Delete window</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-muted-foreground">Period</p>
                      <p className="font-medium">{startDate} – {endDate}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Duration</p>
                      <p className="font-medium">{window.window_duration_days} days</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Data Points</p>
                      <p className="font-medium">{window.data_points_count}</p>
                    </div>
                  </div>

                  {window.is_locked && window.lock_reason && (
                    <div className="mt-2 flex items-start gap-2 text-xs text-muted-foreground">
                      <AlertTriangle className="h-3 w-3 mt-0.5 flex-shrink-0" />
                      <span>{window.lock_reason}</span>
                    </div>
                  )}
                </div>
              );
            })
          )}

          <div className="flex items-start gap-2 p-2 bg-muted/30 rounded-lg mt-4">
            <Lock className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">
                <strong className="text-foreground">No rolling windows.</strong> All observation periods are protocol-defined and fixed.
              </p>
              <p className="text-xs text-muted-foreground">
                Once locked, windows cannot be edited or extended.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Config Dialog */}
      <ObservationWindowConfigDialog
        open={configDialogOpen}
        onOpenChange={setConfigDialogOpen}
        window={selectedWindow}
        protocols={protocols}
        existingWindows={windows}
        onSave={handleSave}
        isSaving={createMutation.isPending || updateMutation.isPending}
      />

      {/* Lock Confirmation Dialog */}
      <WindowLockConfirmDialog
        open={lockDialogOpen}
        onOpenChange={setLockDialogOpen}
        window={selectedWindow}
        onConfirmLock={handleConfirmLock}
        isLocking={lockMutation.isPending}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Observation Window</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the observation window "{selectedWindow?.window_name}"?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default ObservationWindowPanel;
