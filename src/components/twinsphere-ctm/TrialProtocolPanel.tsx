/**
 * TrialProtocolPanel Component
 * Displays protocol details: ID, phase, dates, locked windows
 * With configuration controls for authorized users
 */

import { useState } from 'react';
import { FileText, Calendar, Lock, Unlock, FlaskConical, Plus, Pencil, Trash2, Settings } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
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
import { TrialProtocol } from '@/hooks/useCTMData';
import { TrialProtocolConfigDialog } from './TrialProtocolConfigDialog';
import { ProtocolLockConfirmDialog } from './ProtocolLockConfirmDialog';
import { useCreateProtocol, useUpdateProtocol, useLockProtocol, useDeleteProtocol } from '@/hooks/useProtocolMutations';

interface TrialProtocolPanelProps {
  protocols: TrialProtocol[];
  selectedProtocolId?: string;
  onSelectProtocol?: (id: string) => void;
  isAuthorizedController?: boolean;
  canEdit?: boolean;
  className?: string;
}

const getPhaseColor = (phase: string) => {
  switch (phase) {
    case 'Phase I': return 'bg-blue-500/10 text-blue-600 border-blue-500/30';
    case 'Phase II': return 'bg-purple-500/10 text-purple-600 border-purple-500/30';
    case 'Phase III': return 'bg-amber-500/10 text-amber-600 border-amber-500/30';
    case 'Phase IV': return 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30';
    default: return 'bg-muted text-muted-foreground border-muted';
  }
};

export const TrialProtocolPanel = ({
  protocols,
  selectedProtocolId,
  onSelectProtocol,
  isAuthorizedController = false,
  canEdit = false,
  className,
}: TrialProtocolPanelProps) => {
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [lockDialogOpen, setLockDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editingProtocol, setEditingProtocol] = useState<TrialProtocol | null>(null);
  const [protocolToLock, setProtocolToLock] = useState<TrialProtocol | null>(null);
  const [protocolToDelete, setProtocolToDelete] = useState<TrialProtocol | null>(null);

  const createProtocol = useCreateProtocol();
  const updateProtocol = useUpdateProtocol();
  const lockProtocol = useLockProtocol();
  const deleteProtocol = useDeleteProtocol();

  const activeProtocol = protocols.find(p => p.id === selectedProtocolId) || protocols[0];
  const showControls = isAuthorizedController || canEdit;

  const handleOpenCreate = () => {
    setEditingProtocol(null);
    setConfigDialogOpen(true);
  };

  const handleOpenEdit = (protocol: TrialProtocol) => {
    if (protocol.is_locked) return;
    setEditingProtocol(protocol);
    setConfigDialogOpen(true);
  };

  const handleOpenLock = (protocol: TrialProtocol) => {
    if (protocol.is_locked) return;
    setProtocolToLock(protocol);
    setLockDialogOpen(true);
  };

  const handleOpenDelete = (protocol: TrialProtocol) => {
    if (protocol.is_locked) return;
    setProtocolToDelete(protocol);
    setDeleteDialogOpen(true);
  };

  const handleSaveProtocol = async (data: any, isEdit: boolean) => {
    if (isEdit && editingProtocol) {
      await updateProtocol.mutateAsync({ id: editingProtocol.id, ...data });
    } else {
      await createProtocol.mutateAsync(data);
    }
    setConfigDialogOpen(false);
    setEditingProtocol(null);
  };

  const handleConfirmLock = async (protocolId: string, reason: string) => {
    await lockProtocol.mutateAsync({ protocolId, reason });
    setLockDialogOpen(false);
    setProtocolToLock(null);
  };

  const handleConfirmDelete = async () => {
    if (!protocolToDelete) return;
    await deleteProtocol.mutateAsync(protocolToDelete.id);
    setDeleteDialogOpen(false);
    setProtocolToDelete(null);
  };

  if (protocols.length === 0) {
    return (
      <>
        <Card className={cn("border-border/50", className)}>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                Trial Protocol
              </CardTitle>
              {showControls && (
                <Button size="sm" variant="outline" onClick={handleOpenCreate}>
                  <Plus className="h-4 w-4 mr-1" />
                  New
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-center py-6 text-muted-foreground">
              <FlaskConical className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No protocols configured</p>
              <p className="text-xs">
                {showControls ? 'Click "New" to create a protocol' : 'Protocols will appear here when created'}
              </p>
            </div>
          </CardContent>
        </Card>

        <TrialProtocolConfigDialog
          open={configDialogOpen}
          onOpenChange={setConfigDialogOpen}
          protocol={editingProtocol}
          onSave={handleSaveProtocol}
          isSaving={createProtocol.isPending || updateProtocol.isPending}
        />
      </>
    );
  }

  return (
    <>
      <Card className={cn("border-border/50", className)}>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Trial Protocol
            </CardTitle>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {protocols.length} protocol{protocols.length !== 1 ? 's' : ''}
              </Badge>
              {showControls && (
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button size="sm" variant="ghost" onClick={handleOpenCreate}>
                        <Plus className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Add new protocol</TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Protocol Selection (if multiple) */}
          {protocols.length > 1 && (
            <div className="flex gap-2 flex-wrap">
              {protocols.map((protocol) => (
                <Badge
                  key={protocol.id}
                  variant={protocol.id === activeProtocol?.id ? "default" : "outline"}
                  className="cursor-pointer text-xs"
                  onClick={() => onSelectProtocol?.(protocol.id)}
                >
                  {protocol.protocol_id}
                </Badge>
              ))}
            </div>
          )}

          {activeProtocol && (
            <>
              {/* Protocol ID & Phase */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Protocol ID</span>
                  <span className="text-sm font-mono font-medium">{activeProtocol.protocol_id}</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Study Phase</span>
                  <Badge variant="outline" className={cn("text-xs", getPhaseColor(activeProtocol.study_phase))}>
                    {activeProtocol.study_phase}
                  </Badge>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-muted-foreground">Status</span>
                  <div className="flex items-center gap-2">
                    {activeProtocol.is_locked ? (
                      <Badge variant="outline" className="text-xs text-amber-600">
                        <Lock className="h-3 w-3 mr-1" />
                        Locked
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-emerald-600">
                        <Unlock className="h-3 w-3 mr-1" />
                        Open
                      </Badge>
                    )}
                    {activeProtocol.is_active && (
                      <Badge variant="default" className="text-xs">Active</Badge>
                    )}
                  </div>
                </div>
              </div>

              <Separator />

              {/* Dates */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  Trial Period
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground">Start Date</p>
                    <p className="text-sm font-medium">
                      {new Date(activeProtocol.trial_start_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="p-2 bg-muted/30 rounded-lg">
                    <p className="text-xs text-muted-foreground">End Date</p>
                    <p className="text-sm font-medium">
                      {activeProtocol.trial_end_date 
                        ? new Date(activeProtocol.trial_end_date).toLocaleDateString()
                        : 'Ongoing'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Additional Info */}
              {(activeProtocol.sponsor_name || activeProtocol.principal_investigator) && (
                <>
                  <Separator />
                  <div className="space-y-2 text-xs">
                    {activeProtocol.sponsor_name && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Sponsor</span>
                        <span>{activeProtocol.sponsor_name}</span>
                      </div>
                    )}
                    {activeProtocol.principal_investigator && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">PI</span>
                        <span>{activeProtocol.principal_investigator}</span>
                      </div>
                    )}
                    {activeProtocol.irb_approval_number && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">IRB #</span>
                        <span className="font-mono">{activeProtocol.irb_approval_number}</span>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Action Buttons for Authorized Users */}
              {showControls && !activeProtocol.is_locked && (
                <>
                  <Separator />
                  <div className="flex gap-2">
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenEdit(activeProtocol)}
                            className="flex-1"
                          >
                            <Pencil className="h-3 w-3 mr-1" />
                            Edit
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Edit protocol details</TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    {isAuthorizedController && (
                      <>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenLock(activeProtocol)}
                                className="text-amber-600 border-amber-600/30 hover:bg-amber-600/10"
                              >
                                <Lock className="h-3 w-3" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Lock protocol (irreversible)</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>

                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleOpenDelete(activeProtocol)}
                                className="text-destructive border-destructive/30 hover:bg-destructive/10"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Delete protocol</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          <p className="text-xs text-muted-foreground pt-2 italic border-t border-border/30">
            {activeProtocol?.is_locked 
              ? 'Protocol locked • All data is read-only'
              : 'Read-only protocol view • No modifications during observation'}
          </p>
        </CardContent>
      </Card>

      {/* Dialogs */}
      <TrialProtocolConfigDialog
        open={configDialogOpen}
        onOpenChange={setConfigDialogOpen}
        protocol={editingProtocol}
        onSave={handleSaveProtocol}
        isSaving={createProtocol.isPending || updateProtocol.isPending}
      />

      <ProtocolLockConfirmDialog
        open={lockDialogOpen}
        onOpenChange={setLockDialogOpen}
        protocol={protocolToLock}
        onConfirmLock={handleConfirmLock}
        isLocking={lockProtocol.isPending}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Protocol</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete protocol{' '}
              <span className="font-mono font-semibold">{protocolToDelete?.protocol_id}</span>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteProtocol.isPending ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default TrialProtocolPanel;
