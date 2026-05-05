import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { gidcService, DeploymentDelta, DeploymentRecord, ValidationResult, CodeSyncStatus, BugFixRecord } from '@/services/gidcService';
import { Rocket, Flag, CheckCircle, XCircle, Clock, AlertTriangle, History, RotateCcw, Eye, Shield, Activity, Code, Copy, FileCode, Bug, ArrowRight, ArrowLeft, Filter } from 'lucide-react';

const AIDeploymentsPage: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [devToTestDeltas, setDevToTestDeltas] = useState<DeploymentDelta[]>([]);
  const [testToProdDeltas, setTestToProdDeltas] = useState<DeploymentDelta[]>([]);
  const [history, setHistory] = useState<DeploymentRecord[]>([]);
  const [bugFixes, setBugFixes] = useState<BugFixRecord[]>([]);
  const [codeSyncStatuses, setCodeSyncStatuses] = useState<CodeSyncStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([]);
  const [validating, setValidating] = useState(false);
  const [deploying, setDeploying] = useState(false);
  const [selectedCodeSync, setSelectedCodeSync] = useState<CodeSyncStatus | null>(null);
  const [codeSyncDialogOpen, setCodeSyncDialogOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [pipelineView, setPipelineView] = useState<'dev-to-test' | 'test-to-prod'>('dev-to-test');

  // Return to dev dialog
  const [returnDialogOpen, setReturnDialogOpen] = useState(false);
  const [returnModuleId, setReturnModuleId] = useState('');
  const [returnBugDescription, setReturnBugDescription] = useState('');

  // Bug fix dialogs
  const [fixDialogOpen, setFixDialogOpen] = useState(false);
  const [fixBugId, setFixBugId] = useState('');
  const [fixDescription, setFixDescription] = useState('');

  const categories = gidcService.getCategories();

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 300000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [devTest, testProd, historyData, bugData, codeSyncData] = await Promise.all([
        gidcService.detectDeltas('test'),
        gidcService.detectDeltas('prod'),
        gidcService.getDeploymentHistory(),
        gidcService.getBugFixes(),
        gidcService.getCodeSyncStatuses()
      ]);
      setDevToTestDeltas(devTest);
      setTestToProdDeltas(testProd);
      setHistory(historyData);
      setBugFixes(bugData);
      setCodeSyncStatuses(codeSyncData);
    } catch (error) {
      console.error('Failed to load GIDC data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleValidate = async (moduleId: string, targetEnv: 'test' | 'prod' = 'test') => {
    setValidating(true);
    try {
      const results = await gidcService.validateDeployment(moduleId, targetEnv);
      setValidationResults(results);
      const allPassed = results.every(r => r.status === 'passed');
      toast({
        title: allPassed ? 'Validation Passed' : 'Validation Issues Found',
        description: `${results.filter(r => r.status === 'passed').length}/${results.length} checks passed`,
        variant: allPassed ? 'default' : 'destructive'
      });
    } catch (error) {
      toast({ title: 'Validation Failed', variant: 'destructive' });
    } finally {
      setValidating(false);
    }
  };

  const handlePromoteToTest = async (delta: DeploymentDelta) => {
    if (!user) return;
    setDeploying(true);
    try {
      await gidcService.promoteToTest(delta, user.id, user.email || '');
      toast({ title: 'Promoted to Test', description: `${delta.sourceModuleId} → Test environment` });
      loadData();
    } catch (error: any) {
      toast({ title: 'Promotion Failed', description: error.message, variant: 'destructive' });
    } finally {
      setDeploying(false);
    }
  };

  const handlePromoteToProd = async (delta: DeploymentDelta) => {
    if (!user) return;
    setDeploying(true);
    try {
      await gidcService.promoteToProduction(delta, user.id, user.email || '');
      toast({ title: 'Promoted to Production', description: `${delta.sourceModuleId} → Production` });
      loadData();
    } catch (error: any) {
      toast({ title: 'Promotion Failed', description: error.message, variant: 'destructive' });
    } finally {
      setDeploying(false);
    }
  };

  const handleReturnToDev = async () => {
    if (!user || !returnBugDescription.trim()) return;
    try {
      await gidcService.returnToDev(returnModuleId, user.id, user.email || '', returnBugDescription);
      toast({ title: 'Returned to Dev', description: `Bug logged and module returned for fixing` });
      setReturnDialogOpen(false);
      setReturnBugDescription('');
      loadData();
    } catch (error: any) {
      toast({ title: 'Failed', description: error.message, variant: 'destructive' });
    }
  };

  const handleMarkBugFixed = async () => {
    if (!user || !fixDescription.trim()) return;
    try {
      await gidcService.markBugFixed(fixBugId, fixDescription, user.id, user.email || '');
      toast({ title: 'Bug Marked as Fixed' });
      setFixDialogOpen(false);
      setFixDescription('');
      loadData();
    } catch (error) {
      toast({ title: 'Failed', variant: 'destructive' });
    }
  };

  const handleVerifyBug = async (bugId: string) => {
    if (!user) return;
    try {
      await gidcService.markBugVerified(bugId, user.id, user.email || '');
      toast({ title: 'Bug Verified' });
      loadData();
    } catch (error) {
      toast({ title: 'Failed', variant: 'destructive' });
    }
  };

  const handleRollback = async (deploymentId: string) => {
    if (!user) return;
    try {
      await gidcService.rollback(deploymentId, user.id, user.email || '');
      toast({ title: 'Rollback Completed' });
      loadData();
    } catch (error) {
      toast({ title: 'Rollback Failed', variant: 'destructive' });
    }
  };

  const handleCopyPrompt = (prompt: string) => {
    navigator.clipboard.writeText(prompt);
    toast({ title: 'Copied to Clipboard', description: 'Paste the prompt in Lovable chat to sync the code' });
  };

  const handleMarkSynced = async (syncStatus: CodeSyncStatus) => {
    if (!user) return;
    try {
      const devManifest = await gidcService.getManifest(syncStatus.moduleId, 'dev');
      if (devManifest) {
        await gidcService.logCodeSync(syncStatus.moduleId, user.id, user.email || '', devManifest.version);
        toast({ title: 'Code Sync Recorded', description: `${syncStatus.moduleName} marked as synced` });
        setCodeSyncDialogOpen(false);
        loadData();
      }
    } catch (error) {
      toast({ title: 'Failed to Record Sync', variant: 'destructive' });
    }
  };

  const getStatusBadge = (status: string) => {
    const config: Record<string, { color: string; icon: React.ReactNode }> = {
      deployed: { color: 'bg-green-500', icon: <CheckCircle className="w-3 h-3" /> },
      failed: { color: 'bg-red-500', icon: <XCircle className="w-3 h-3" /> },
      deploying: { color: 'bg-blue-500', icon: <Activity className="w-3 h-3 animate-pulse" /> },
      in_review: { color: 'bg-yellow-500', icon: <Clock className="w-3 h-3" /> },
      delta_available: { color: 'bg-orange-500', icon: <Flag className="w-3 h-3" /> },
      no_delta: { color: 'bg-gray-500', icon: <CheckCircle className="w-3 h-3" /> },
      rolled_back: { color: 'bg-purple-500', icon: <RotateCcw className="w-3 h-3" /> }
    };
    const c = config[status] || config.in_review;
    return <Badge className={`${c.color} text-white flex items-center gap-1`}>{c.icon} {status}</Badge>;
  };

  const getRiskBadge = (risk: string) => {
    const colors = { low: 'bg-green-100 text-green-800', medium: 'bg-yellow-100 text-yellow-800', high: 'bg-red-100 text-red-800' };
    return <Badge className={colors[risk as keyof typeof colors] || colors.medium}>{risk}</Badge>;
  };

  const getBugStatusBadge = (status: string) => {
    const config: Record<string, string> = {
      open: 'bg-red-100 text-red-800',
      fixed: 'bg-yellow-100 text-yellow-800',
      verified: 'bg-green-100 text-green-800',
    };
    return <Badge className={config[status] || config.open}>{status}</Badge>;
  };

  const getEnvBadge = (env: string) => {
    const config: Record<string, string> = {
      dev: 'bg-blue-100 text-blue-800',
      test: 'bg-amber-100 text-amber-800',
      prod: 'bg-green-100 text-green-800',
      research: 'bg-purple-100 text-purple-800',
    };
    return <Badge className={config[env] || 'bg-gray-100 text-gray-800'}>{env}</Badge>;
  };

  const currentDeltas = pipelineView === 'dev-to-test' ? devToTestDeltas : testToProdDeltas;
  const filteredDeltas = categoryFilter === 'all'
    ? currentDeltas
    : currentDeltas.filter(d => {
        const mod = gidcService.getModules().find(m => m.id === d.sourceModuleId || m.id === d.sourceModuleId.replace('-test', ''));
        return mod?.category === categoryFilter;
      });

  const pendingCodeSyncs = codeSyncStatuses.filter(s => s.syncRequired);
  const openBugCount = bugFixes.filter(b => b.status === 'open').length;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Rocket className="w-6 h-6 text-primary" /> AI Deployments (GIDC)
          </h1>
          <p className="text-muted-foreground">Generic Incremental Deployment Control — Dev → Test → Prod</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 text-xs text-muted-foreground border rounded-lg px-3 py-2">
            <span className="font-semibold text-blue-600">DEV</span>
            <ArrowRight className="w-3 h-3" />
            <span className="font-semibold text-amber-600">TEST</span>
            <ArrowRight className="w-3 h-3" />
            <span className="font-semibold text-green-600">PROD</span>
          </div>
          <Button onClick={loadData} variant="outline" size="sm">Refresh</Button>
        </div>
      </div>

      <Tabs defaultValue="incremental" className="space-y-4">
        <TabsList>
          <TabsTrigger value="incremental" className="flex items-center gap-2">
            <Flag className="w-4 h-4" /> Pipeline {(devToTestDeltas.length + testToProdDeltas.length) > 0 && <Badge variant="destructive" className="ml-1">{devToTestDeltas.length + testToProdDeltas.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="bug-fixes" className="flex items-center gap-2">
            <Bug className="w-4 h-4" /> Bug Fix Audit {openBugCount > 0 && <Badge variant="destructive" className="ml-1">{openBugCount}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="code-sync" className="flex items-center gap-2">
            <Code className="w-4 h-4" /> Code Sync {pendingCodeSyncs.length > 0 && <Badge variant="destructive" className="ml-1">{pendingCodeSyncs.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-2">
            <History className="w-4 h-4" /> History
          </TabsTrigger>
          <TabsTrigger value="rollbacks" className="flex items-center gap-2">
            <RotateCcw className="w-4 h-4" /> Rollbacks
          </TabsTrigger>
        </TabsList>

        {/* ==================== PIPELINE TAB ==================== */}
        <TabsContent value="incremental">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-yellow-500" /> Deployment Pipeline
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                    <SelectTrigger className="w-[180px]">
                      <Filter className="w-4 h-4 mr-1" />
                      <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {categories.map(cat => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="flex border rounded-lg overflow-hidden">
                    <Button
                      size="sm"
                      variant={pipelineView === 'dev-to-test' ? 'default' : 'ghost'}
                      onClick={() => setPipelineView('dev-to-test')}
                      className="rounded-none"
                    >
                      Dev → Test ({devToTestDeltas.length})
                    </Button>
                    <Button
                      size="sm"
                      variant={pipelineView === 'test-to-prod' ? 'default' : 'ghost'}
                      onClick={() => setPipelineView('test-to-prod')}
                      className="rounded-none"
                    >
                      Test → Prod ({testToProdDeltas.length})
                    </Button>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">Loading...</div>
              ) : filteredDeltas.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                  <CheckCircle className="w-12 h-12 text-green-500" />
                  <p>No pending {pipelineView === 'dev-to-test' ? 'Dev → Test' : 'Test → Prod'} deployments{categoryFilter !== 'all' ? ` for ${categoryFilter}` : ''}.</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Module</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Source</TableHead>
                      <TableHead>Target</TableHead>
                      <TableHead>Delta Type</TableHead>
                      <TableHead>Artifacts</TableHead>
                      <TableHead>Risk</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredDeltas.map((delta, idx) => {
                      const mod = gidcService.getModules().find(m => m.id === delta.sourceModuleId || m.id === delta.sourceModuleId.replace('-test', ''));
                      return (
                        <TableRow key={idx}>
                          <TableCell className="font-medium">{mod?.name || delta.sourceModuleId}</TableCell>
                          <TableCell><Badge variant="outline">{mod?.category || '—'}</Badge></TableCell>
                          <TableCell>{getEnvBadge(delta.sourceEnvironment)}</TableCell>
                          <TableCell>{getEnvBadge(delta.targetEnvironment)}</TableCell>
                          <TableCell><Badge variant={delta.deltaType === 'new_module' ? 'default' : 'secondary'}>{delta.deltaType}</Badge></TableCell>
                          <TableCell>{delta.changedArtifacts.length}</TableCell>
                          <TableCell>{getRiskBadge(delta.riskLevel)}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button size="sm" variant="outline" onClick={() => handleValidate(delta.sourceModuleId, pipelineView === 'dev-to-test' ? 'test' : 'prod')} disabled={validating}>
                                <Shield className="w-4 h-4" />
                              </Button>
                              {pipelineView === 'dev-to-test' ? (
                                <Button size="sm" onClick={() => handlePromoteToTest(delta)} disabled={deploying}>
                                  <ArrowRight className="w-4 h-4 mr-1" /> To Test
                                </Button>
                              ) : (
                                <>
                                  <Button size="sm" onClick={() => handlePromoteToProd(delta)} disabled={deploying} className="bg-green-600 hover:bg-green-700">
                                    <Rocket className="w-4 h-4 mr-1" /> To Prod
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="destructive"
                                    onClick={() => {
                                      setReturnModuleId(delta.sourceModuleId);
                                      setReturnDialogOpen(true);
                                    }}
                                  >
                                    <ArrowLeft className="w-4 h-4 mr-1" /> Return
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {validationResults.length > 0 && (
            <Card className="mt-4">
              <CardHeader><CardTitle>Validation Results</CardTitle></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {validationResults.map((r, i) => (
                    <div key={i} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-2">
                        {r.status === 'passed' ? <CheckCircle className="w-5 h-5 text-green-500" /> : <XCircle className="w-5 h-5 text-red-500" />}
                        <span className="font-medium">{r.suiteName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={r.status === 'passed' ? 'default' : 'destructive'}>{r.status}</Badge>
                        {r.errorMessage && <span className="text-sm text-red-500">{r.errorMessage}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ==================== BUG FIX AUDIT TAB ==================== */}
        <TabsContent value="bug-fixes">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bug className="w-5 h-5 text-red-500" /> Bug Fix Audit Trail
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Tracks all bugs found during Test validation. Bugs are auto-logged when returning a module from Test → Dev.
              </p>
            </CardHeader>
            <CardContent>
              {bugFixes.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground flex flex-col items-center gap-2">
                  <CheckCircle className="w-12 h-12 text-green-500" />
                  <p>No bugs recorded. Clean deployment history!</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Module</TableHead>
                      <TableHead>Bug Description</TableHead>
                      <TableHead>Fix Description</TableHead>
                      <TableHead>Found In</TableHead>
                      <TableHead>Reported By</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bugFixes.map((bug) => (
                      <TableRow key={bug.id}>
                        <TableCell className="font-medium">{bug.moduleName}</TableCell>
                        <TableCell className="max-w-[200px] truncate" title={bug.bugDescription}>{bug.bugDescription}</TableCell>
                        <TableCell className="max-w-[200px] truncate" title={bug.fixDescription || ''}>{bug.fixDescription || '—'}</TableCell>
                        <TableCell>{getEnvBadge(bug.foundInEnvironment)}</TableCell>
                        <TableCell className="text-sm">{bug.reportedByEmail || '—'}</TableCell>
                        <TableCell>{getBugStatusBadge(bug.status)}</TableCell>
                        <TableCell className="text-sm">{new Date(bug.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {bug.status === 'open' && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setFixBugId(bug.id);
                                  setFixDialogOpen(true);
                                }}
                              >
                                Mark Fixed
                              </Button>
                            )}
                            {bug.status === 'fixed' && (
                              <Button size="sm" variant="outline" className="text-green-600" onClick={() => handleVerifyBug(bug.id)}>
                                Verify
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ==================== CODE SYNC TAB ==================== */}
        <TabsContent value="code-sync">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileCode className="w-5 h-5 text-blue-500" /> Code Synchronization
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Manual code sync from Dev to Prod. GIDC tracks manifest versions, but actual React component code must be synced manually.
              </p>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">Loading...</div>
              ) : codeSyncStatuses.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">No modules configured for code sync.</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Module</TableHead>
                      <TableHead>Dev Path</TableHead>
                      <TableHead>Prod Path</TableHead>
                      <TableHead>Last Synced</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {codeSyncStatuses.map((syncStatus) => (
                      <TableRow key={syncStatus.moduleId}>
                        <TableCell className="font-medium">{syncStatus.moduleName}</TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">{syncStatus.devPath}</TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">{syncStatus.prodPath}</TableCell>
                        <TableCell>
                          {syncStatus.lastSyncedAt ? (
                            <div className="text-sm">
                              <div>{new Date(syncStatus.lastSyncedAt).toLocaleDateString()}</div>
                              <div className="text-xs text-muted-foreground">{syncStatus.lastSyncedBy}</div>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">Never</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {syncStatus.syncRequired ? (
                            <Badge variant="destructive" className="flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3" /> Sync Required
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="flex items-center gap-1 text-green-600">
                              <CheckCircle className="w-3 h-3" /> In Sync
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Dialog open={codeSyncDialogOpen && selectedCodeSync?.moduleId === syncStatus.moduleId} onOpenChange={(open) => {
                            setCodeSyncDialogOpen(open);
                            if (open) setSelectedCodeSync(syncStatus);
                          }}>
                            <DialogTrigger asChild>
                              <Button size="sm" variant={syncStatus.syncRequired ? 'default' : 'outline'}>
                                <Code className="w-4 h-4 mr-1" /> Sync
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                              <DialogHeader>
                                <DialogTitle className="flex items-center gap-2">
                                  <Code className="w-5 h-5" /> Code Sync: {syncStatus.moduleName}
                                </DialogTitle>
                                <DialogDescription>
                                  Copy the prompt below and paste it into the Lovable chat to sync the code.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4">
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                  <div>
                                    <strong>Source (Dev):</strong>
                                    <div className="font-mono text-xs bg-muted p-2 rounded mt-1">{syncStatus.devPath}</div>
                                  </div>
                                  <div>
                                    <strong>Target (Prod):</strong>
                                    <div className="font-mono text-xs bg-muted p-2 rounded mt-1">{syncStatus.prodPath}</div>
                                  </div>
                                </div>
                                <div>
                                  <strong className="flex items-center gap-2 mb-2">
                                    Sync Prompt:
                                    <Button size="sm" variant="outline" onClick={() => handleCopyPrompt(syncStatus.syncPrompt)}>
                                      <Copy className="w-4 h-4 mr-1" /> Copy
                                    </Button>
                                  </strong>
                                  <pre className="bg-muted p-4 rounded text-xs whitespace-pre-wrap font-mono border">
                                    {syncStatus.syncPrompt}
                                  </pre>
                                </div>
                                <div className="bg-yellow-50 border border-yellow-200 rounded p-3 text-sm">
                                  <strong className="text-yellow-800">Important:</strong>
                                  <ol className="list-decimal list-inside mt-2 space-y-1 text-yellow-700">
                                    <li>Copy the prompt above</li>
                                    <li>Paste it into the Lovable chat</li>
                                    <li>Review and approve the changes</li>
                                    <li>Return here and click "Mark as Synced"</li>
                                  </ol>
                                </div>
                              </div>
                              <DialogFooter className="mt-4">
                                <Button variant="outline" onClick={() => setCodeSyncDialogOpen(false)}>Cancel</Button>
                                <Button onClick={() => handleMarkSynced(syncStatus)}>
                                  <CheckCircle className="w-4 h-4 mr-1" /> Mark as Synced
                                </Button>
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ==================== HISTORY TAB ==================== */}
        <TabsContent value="history">
          <Card>
            <CardHeader><CardTitle>Deployment History</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Source Module</TableHead>
                    <TableHead>Direction</TableHead>
                    <TableHead>Target Module</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Deployed</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((dep) => (
                    <TableRow key={dep.id}>
                      <TableCell className="text-sm">{dep.sourceModuleId}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {getEnvBadge(dep.sourceEnvironment)}
                          <ArrowRight className="w-3 h-3" />
                          {getEnvBadge(dep.targetEnvironment)}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{dep.targetModuleId}</TableCell>
                      <TableCell><Badge variant="outline">{dep.deltaType}</Badge></TableCell>
                      <TableCell>{getRiskBadge(dep.riskLevel)}</TableCell>
                      <TableCell>{getStatusBadge(dep.status)}</TableCell>
                      <TableCell className="text-sm">{new Date(dep.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        {dep.status === 'deployed' && (
                          <Button size="sm" variant="outline" onClick={() => handleRollback(dep.id)}>
                            <RotateCcw className="w-4 h-4 mr-1" /> Rollback
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ==================== ROLLBACKS TAB ==================== */}
        <TabsContent value="rollbacks">
          <Card>
            <CardHeader><CardTitle>Rollback History</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Module</TableHead>
                    <TableHead>Direction</TableHead>
                    <TableHead>Original Type</TableHead>
                    <TableHead>Risk</TableHead>
                    <TableHead>Rolled Back</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.filter(h => h.status === 'rolled_back').map((dep) => (
                    <TableRow key={dep.id}>
                      <TableCell>{dep.sourceModuleId}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          {getEnvBadge(dep.sourceEnvironment)}
                          <ArrowRight className="w-3 h-3" />
                          {getEnvBadge(dep.targetEnvironment)}
                        </div>
                      </TableCell>
                      <TableCell>{dep.deltaType}</TableCell>
                      <TableCell>{getRiskBadge(dep.riskLevel)}</TableCell>
                      <TableCell>{new Date(dep.createdAt).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* ==================== RETURN TO DEV DIALOG ==================== */}
      <Dialog open={returnDialogOpen} onOpenChange={setReturnDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <ArrowLeft className="w-5 h-5" /> Return to Dev
            </DialogTitle>
            <DialogDescription>
              Return module <strong>{returnModuleId}</strong> to Dev for bug fixing. A bug description is mandatory for the audit trail.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Bug Description (required)</label>
              <Textarea
                placeholder="Describe the bug found during testing..."
                value={returnBugDescription}
                onChange={(e) => setReturnBugDescription(e.target.value)}
                className="mt-1"
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReturnDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReturnToDev} disabled={!returnBugDescription.trim()}>
              <Bug className="w-4 h-4 mr-1" /> Log Bug & Return to Dev
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ==================== MARK BUG FIXED DIALOG ==================== */}
      <Dialog open={fixDialogOpen} onOpenChange={setFixDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark Bug as Fixed</DialogTitle>
            <DialogDescription>Describe the fix applied for this bug.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Fix Description (required)</label>
              <Textarea
                placeholder="Describe the fix that was applied..."
                value={fixDescription}
                onChange={(e) => setFixDescription(e.target.value)}
                className="mt-1"
                rows={4}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFixDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleMarkBugFixed} disabled={!fixDescription.trim()}>
              <CheckCircle className="w-4 h-4 mr-1" /> Mark Fixed
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AIDeploymentsPage;
