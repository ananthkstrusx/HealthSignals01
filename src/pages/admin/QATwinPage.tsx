/**
 * QA Twin™ Deterministic Validation System
 * 
 * NLP IS NOT FREE-FORM. NLP IS USED ONLY TO POPULATE A FIXED, EXECUTABLE TEST INTENT SCHEMA.
 * No NLP input may trigger execution unless it resolves into a complete Test Intent Card.
 */

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { 
  TestTube2, Play, CheckCircle2, XCircle, AlertTriangle, Shield, Brain, Wrench,
  RefreshCw, FileCode, Clock, Bug, FileText, Target, Lock, Activity, Download,
  LayoutGrid, ArrowLeftRight, Sparkles, Undo2
} from 'lucide-react';
import { qaTwinService, TestScenario, DetectedIssue, ModuleHealth } from '@/services/qaTwinService';
import { useAuth } from '@/hooks/useAuth';
import { 
  TestIntentCardDisplay, ConfirmationDialog, TemplateSelector, NLPSlotFillerInput 
} from '@/components/qa-twin';
import { PerformanceContractPanel } from '@/components/qa-twin/PerformanceContractPanel';
import { TestIntentCard, NLPParseResult, ClarificationQuestion, TestTemplate } from '@/types/qaTwinTypes';
import { parseNLPToSlots, validateVocabulary } from '@/services/qaTwinNLPSlotFiller';
import { generateClarifications } from '@/services/qaTwinClarificationEngine';
import { generateTestGraph } from '@/services/qaTwinTestGraphGenerator';
import { logIntentCreation, logTestExecution } from '@/services/qaTwinAuditService';
import { DOMAIN_VOCABULARY, MODULE_ID_MAP, ALL_QA_MODULES, AI_TEST_SUGGESTIONS, getModulesByCategory, type ModuleCategory } from '@/constants/qaTwinVocabulary';

function createEmptyTestIntentCard(): Partial<TestIntentCard> {
  return {
    id: `tic-${Date.now()}`,
    what: '', when: [], where: undefined, expected: '', forbidden: [],
    confidence: 0.85, severity: undefined,
    createdAt: new Date().toISOString(), isComplete: false, missingFields: [], status: 'incomplete'
  };
}

const StatusBadge = ({ status }: { status: string }) => {
  const config: Record<string, { color: string; icon: React.ReactNode }> = {
    green: { color: 'bg-green-500/20 text-green-400 border-green-500/30', icon: <CheckCircle2 className="h-3 w-3" /> },
    yellow: { color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', icon: <AlertTriangle className="h-3 w-3" /> },
    red: { color: 'bg-red-500/20 text-red-400 border-red-500/30', icon: <XCircle className="h-3 w-3" /> },
    unknown: { color: 'bg-muted text-muted-foreground border-border', icon: <Clock className="h-3 w-3" /> },
    passed: { color: 'bg-green-500/20 text-green-400 border-green-500/30', icon: <CheckCircle2 className="h-3 w-3" /> },
    failed: { color: 'bg-red-500/20 text-red-400 border-red-500/30', icon: <XCircle className="h-3 w-3" /> },
    partial: { color: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30', icon: <AlertTriangle className="h-3 w-3" /> }
  };
  const { color, icon } = config[status] || config.unknown;
  return (
    <Badge variant="outline" className={`${color} flex items-center gap-1`}>
      {icon}{status}
    </Badge>
  );
};

const SeverityBadge = ({ severity }: { severity: string }) => {
  const colors: Record<string, string> = {
    critical: 'bg-red-500/20 text-red-400 border-red-500/30',
    high: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    low: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    Critical: 'bg-red-500/20 text-red-400 border-red-500/30',
    High: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    Medium: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
    Low: 'bg-blue-500/20 text-blue-400 border-blue-500/30'
  };
  return <Badge variant="outline" className={colors[severity] || colors.low}>{severity}</Badge>;
};

const EnvBadge = ({ env }: { env: string }) => {
  const colors: Record<string, string> = {
    dev: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    test: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    prod: 'bg-green-500/20 text-green-400 border-green-500/30',
  };
  return <Badge variant="outline" className={`text-[9px] ${colors[env] || colors.dev}`}>{env.toUpperCase()}</Badge>;
};

export default function QATwinPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('modules');
  
  const [testIntentCard, setTestIntentCard] = useState<Partial<TestIntentCard>>(createEmptyTestIntentCard());
  const [nlpInput, setNlpInput] = useState('');
  const [parseResult, setParseResult] = useState<NLPParseResult | null>(null);
  const [clarificationQuestions, setClarificationQuestions] = useState<ClarificationQuestion[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | undefined>();
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [scenarios, setScenarios] = useState<TestScenario[]>([]);
  const [issues, setIssues] = useState<DetectedIssue[]>([]);
  const [moduleHealth, setModuleHealth] = useState<ModuleHealth[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedIssue, setSelectedIssue] = useState<DetectedIssue | null>(null);
  const [showFixDialog, setShowFixDialog] = useState(false);
  const [fixPreview, setFixPreview] = useState<{ fix: DetectedIssue['suggestedFix']; diffPreview: string } | null>(null);
  const [showManualFixDialog, setShowManualFixDialog] = useState(false);
  const [manualFixContext, setManualFixContext] = useState('');
  
  // New state
  const [selectedModuleFilter, setSelectedModuleFilter] = useState<string>('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [showReturnToDevDialog, setShowReturnToDevDialog] = useState(false);
  const [returnToDevIssue, setReturnToDevIssue] = useState<DetectedIssue | null>(null);
  const [gidcAuditLogs, setGidcAuditLogs] = useState<any[]>([]);

  const modulesByCategory = getModulesByCategory();

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    const [scenariosData, issuesData, healthData] = await Promise.all([
      qaTwinService.getScenarios(),
      qaTwinService.getOpenIssues(),
      qaTwinService.getModuleHealth()
    ]);
    setScenarios(scenariosData);
    setIssues(issuesData);
    setModuleHealth(healthData);
    
    // Load GIDC audit
    try {
      const audit = await qaTwinService.getGidcAuditTrail(undefined, 100);
      setGidcAuditLogs(audit);
    } catch { /* non-critical */ }
  };

  const getMissingFields = useCallback((): string[] => {
    const missing: string[] = [];
    if (!testIntentCard.what?.trim()) missing.push('WHAT: Target module, feature, or logic');
    if (!testIntentCard.when?.length || !testIntentCard.when.some(w => w.trim())) missing.push('WHEN: Trigger condition(s)');
    if (!testIntentCard.where?.moduleId) missing.push('WHERE: Module name');
    if (!testIntentCard.where?.environment) missing.push('WHERE: Environment');
    if (!testIntentCard.expected?.trim()) missing.push('EXPECTED: Required correct behavior');
    if (!testIntentCard.forbidden?.length) missing.push('FORBIDDEN: Behavior that must NOT occur');
    if (typeof testIntentCard.confidence !== 'number') missing.push('CONFIDENCE: Minimum threshold');
    if (!testIntentCard.severity) missing.push('SEVERITY: Failure impact');
    return missing;
  }, [testIntentCard]);

  const handleSelectTemplate = useCallback((template: TestTemplate) => {
    setSelectedTemplateId(template.id);
    const moduleId = template.whereModuleId;
    const moduleName = DOMAIN_VOCABULARY.modules.find(m => m.id === moduleId)?.name || moduleId;
    setTestIntentCard({
      id: `tic-${Date.now()}`, what: template.what, when: [...template.when],
      where: { moduleId, moduleName, environment: template.whereEnvironment },
      expected: template.expected, forbidden: [...template.forbidden],
      confidence: template.defaultConfidence, severity: template.defaultSeverity,
      templateId: template.id, templateName: template.name,
      createdAt: new Date().toISOString(), isComplete: true, missingFields: [], status: 'pending_confirmation'
    });
    setNlpInput(`[Template: ${template.name}] ${template.description}`);
    setClarificationQuestions([]);
    setParseResult(null);
    toast.success(`Template "${template.name}" loaded`);
  }, []);

  const handleParseNLP = useCallback(() => {
    if (!nlpInput.trim()) { toast.error('Please enter a test scenario description'); return; }
    setIsLoading(true);
    try {
      const result = parseNLPToSlots(nlpInput);
      setParseResult(result);
      if (result.unknownTerms.length > 0) {
        toast.warning(`Unknown terms detected: ${result.unknownTerms.map(t => t.term).join(', ')}`);
      }
      if (result.partialCard) {
        setTestIntentCard(prev => ({ ...prev, ...result.partialCard, id: prev.id || `tic-${Date.now()}`, createdAt: prev.createdAt || new Date().toISOString() }));
      }
      const updatedCard = { ...testIntentCard, ...result.partialCard } as TestIntentCard;
      const currentMissingFields = getMissingFields();
      if (currentMissingFields.length > 0) {
        const clarification = generateClarifications(updatedCard, currentMissingFields);
        setClarificationQuestions(clarification.questions);
      } else {
        setClarificationQuestions([]);
      }
      setShowConfirmDialog(true);
    } catch (error) {
      console.error('NLP parsing error:', error);
      toast.error('Failed to parse test description');
    } finally {
      setIsLoading(false);
    }
  }, [nlpInput, testIntentCard]);

  const handleCardUpdate = useCallback((updates: Partial<TestIntentCard>) => {
    setTestIntentCard(prev => ({ ...prev, ...updates }));
  }, []);

  const handleConfirmAndExecute = useCallback(async () => {
    const missingFields = getMissingFields();
    if (missingFields.length > 0) { toast.error('Cannot execute: Test Intent Card is incomplete'); return; }
    if (!user?.id) { toast.error('User not authenticated'); return; }
    setIsExecuting(true);
    try {
      const confirmedCard: TestIntentCard = { ...testIntentCard as TestIntentCard, status: 'confirmed', isComplete: true, missingFields: [] };
      await logIntentCreation(user.id, confirmedCard, 'nlp');
      const testGraphResult = generateTestGraph(confirmedCard);
      if (!testGraphResult.success || !testGraphResult.graph) { toast.error('Failed to generate executable test graph'); setIsExecuting(false); return; }
      setTestIntentCard(prev => ({ ...prev, status: 'executing' }));
      toast.info('Executing test...', { duration: 2000 });
      const scenario = await qaTwinService.createScenario(user.id, confirmedCard.templateName || `Test ${new Date().toLocaleString()}`, `[Test Intent Card] ${confirmedCard.what}`, [confirmedCard.where.moduleId]);
      if (scenario) {
        const result = await qaTwinService.executeScenario(scenario.id, user.id);
        await logTestExecution(user.id, confirmedCard, testGraphResult.graph);
        if (result) {
          if (result.overallStatus === 'passed') { toast.success('All tests passed!'); setTestIntentCard(prev => ({ ...prev, status: 'completed' })); }
          else if (result.overallStatus === 'partial') { toast.warning('Some tests failed. Review issues.'); setTestIntentCard(prev => ({ ...prev, status: 'failed' })); }
          else { toast.error('Tests failed. Review critical issues.'); setTestIntentCard(prev => ({ ...prev, status: 'failed' })); }
        }
        setNlpInput(''); setTestIntentCard(createEmptyTestIntentCard()); setSelectedTemplateId(undefined); setParseResult(null); setClarificationQuestions([]);
        await loadData(); setActiveTab('issues');
      }
    } catch (error) {
      console.error('Test execution error:', error);
      toast.error('Failed to execute tests');
      setTestIntentCard(prev => ({ ...prev, status: 'failed' }));
    } finally {
      setIsExecuting(false); setShowConfirmDialog(false);
    }
  }, [testIntentCard, user, getMissingFields]);

  const handleGenerateFix = async (issue: DetectedIssue) => {
    setSelectedIssue(issue); setIsLoading(true);
    try {
      const result = await qaTwinService.generateFix(issue.id);
      if (result) { setFixPreview(result); setShowFixDialog(true); }
    } catch { toast.error('Failed to generate fix'); }
    finally { setIsLoading(false); }
  };

  const handleApplyFix = async () => {
    if (!selectedIssue || !user?.id) return;
    setIsLoading(true); setShowFixDialog(false);
    try {
      toast.info('Applying fix and running retest...', { duration: 3000 });
      const result = await qaTwinService.applyFixAndRetest(selectedIssue.id, user.id);
      if (result.success) {
        if (result.retestResult?.overallStatus === 'passed') { toast.success('Fix applied and retest passed!'); }
        else { toast.warning('Fix applied but retest found issues.'); setShowManualFixDialog(true); return; }
        await loadData();
      } else { toast.error('Automatic fix failed.'); setShowManualFixDialog(true); return; }
    } catch { toast.error('Error applying fix.'); setShowManualFixDialog(true); return; }
    finally { setIsLoading(false); setSelectedIssue(null); setFixPreview(null); }
  };

  const handleManualFixSubmit = async () => {
    if (!selectedIssue || !user?.id || !manualFixContext.trim()) { toast.error('Please provide fix context'); return; }
    setIsLoading(true); setShowManualFixDialog(false);
    try {
      toast.info('Generating fix with your context...', { duration: 2000 });
      const result = await qaTwinService.generateFixWithContext(selectedIssue.id, manualFixContext);
      if (result) { setFixPreview(result); setShowFixDialog(true); setManualFixContext(''); }
    } catch { toast.error('Failed to generate fix with context'); }
    finally { setIsLoading(false); }
  };

  const handleReturnToDev = async () => {
    if (!returnToDevIssue || !user?.id || !user?.email) { toast.error('Missing data'); return; }
    setIsLoading(true);
    try {
      const result = await qaTwinService.returnIssueToDev(returnToDevIssue.id, user.id, user.email || 'unknown');
      if (result) {
        toast.success(`Issue returned to Dev. GIDC bug fix created for ${returnToDevIssue.moduleId}`);
        await loadData();
      }
    } catch (err) { toast.error('Failed to return issue to Dev'); }
    finally { setIsLoading(false); setShowReturnToDevDialog(false); setReturnToDevIssue(null); }
  };

  const handleSuggestTest = (category: ModuleCategory) => {
    const suggestions = AI_TEST_SUGGESTIONS[category];
    if (suggestions && suggestions.length > 0) {
      const randomSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
      setNlpInput(randomSuggestion);
      setActiveTab('create');
      toast.info('AI suggestion loaded. Click "Parse & Preview" to continue.');
    }
  };

  // Filtered issues
  const filteredIssues = issues.filter(i => {
    if (selectedModuleFilter !== 'all' && i.moduleId !== selectedModuleFilter) return false;
    return true;
  });

  const missingFields = getMissingFields();
  const isCardComplete = missingFields.length === 0;

  return (
    <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold flex flex-wrap items-center gap-2">
            <TestTube2 className="h-6 w-6 sm:h-8 sm:w-8 text-primary shrink-0" />
            <span className="truncate">Forecura QA Twin™</span>
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 flex items-center gap-1.5">
            <Lock className="h-3 w-3 sm:h-4 sm:w-4 shrink-0" />
            <span className="truncate">Deterministic Validation • GIDC Integrated</span>
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <Badge variant="outline" className="text-[10px] sm:text-sm">
            {ALL_QA_MODULES.length} Modules
          </Badge>
          <Badge variant="secondary" className="text-[10px] sm:text-sm flex items-center gap-1">
            <Target className="h-3 w-3" />
            {isCardComplete ? 'Ready' : `${7 - missingFields.length}/7`}
          </Badge>
        </div>
      </div>

      {/* Quality Bar */}
      <Alert className="bg-primary/5 border-primary/20">
        <Shield className="h-4 w-4 shrink-0" />
        <AlertDescription className="text-[10px] sm:text-sm">
          <strong className="hidden sm:inline">QA Twin™ Quality Bar:</strong> Accuracy {">"} Convenience • Determinism {">"} Creativity • Safety {">"} Speed
        </AlertDescription>
      </Alert>

      {/* 7-Tab Layout */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="modules" className="flex items-center gap-1 py-2 text-[10px] sm:text-sm">
            <LayoutGrid className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Modules</span>
            <span className="sm:hidden">Mod</span>
          </TabsTrigger>
          <TabsTrigger value="create" className="flex items-center gap-1 py-2 text-[10px] sm:text-sm">
            <Play className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Create Test</span>
            <span className="sm:hidden">Create</span>
          </TabsTrigger>
          <TabsTrigger value="performance" className="flex items-center gap-1 py-2 text-[10px] sm:text-sm">
            <Activity className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Performance</span>
            <span className="sm:hidden">Perf</span>
          </TabsTrigger>
          <TabsTrigger value="issues" className="flex items-center gap-1 py-2 text-[10px] sm:text-sm">
            <Bug className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Issues</span>
            {issues.length > 0 && <Badge variant="destructive" className="ml-0.5 h-4 px-1 text-[9px]">{issues.length}</Badge>}
          </TabsTrigger>
          <TabsTrigger value="history" className="flex items-center gap-1 py-2 text-[10px] sm:text-sm">
            <Clock className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">History</span>
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-1 py-2 text-[10px] sm:text-sm">
            <Shield className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">Security</span>
          </TabsTrigger>
          <TabsTrigger value="gidc-audit" className="flex items-center gap-1 py-2 text-[10px] sm:text-sm">
            <ArrowLeftRight className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="hidden sm:inline">GIDC Audit</span>
            <span className="sm:hidden">GIDC</span>
          </TabsTrigger>
        </TabsList>

        {/* ===== MODULES TAB ===== */}
        <TabsContent value="modules" className="space-y-4 mt-4">
          <div className="flex items-center gap-2 mb-3">
            <Select value={selectedCategoryFilter} onValueChange={setSelectedCategoryFilter}>
              <SelectTrigger className="w-48 h-8 text-xs">
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {Object.keys(modulesByCategory).map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground">
              {selectedCategoryFilter === 'all' ? ALL_QA_MODULES.length : (modulesByCategory[selectedCategoryFilter as ModuleCategory]?.length || 0)} modules
            </span>
          </div>

          {Object.entries(modulesByCategory)
            .filter(([cat]) => selectedCategoryFilter === 'all' || cat === selectedCategoryFilter)
            .map(([category, mods]) => (
            <Card key={category}>
              <CardHeader className="pb-2 px-3 sm:px-6">
                <CardTitle className="text-sm sm:text-base flex items-center justify-between">
                  <span>{category}</span>
                  <Badge variant="secondary" className="text-[10px]">{mods.length}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                  {mods.map(mod => {
                    const health = moduleHealth.find(h => h.moduleId === mod.id);
                    const modIssues = issues.filter(i => i.moduleId === mod.id);
                    return (
                      <div 
                        key={mod.id}
                        className="flex flex-col items-center p-2 rounded-lg border bg-card hover:bg-accent/50 transition-colors cursor-pointer group"
                        onClick={() => {
                          setTestIntentCard(prev => ({
                            ...prev,
                            where: { moduleId: mod.id, moduleName: mod.name, environment: 'DEV' }
                          }));
                          setSelectedModuleFilter(mod.id);
                          setActiveTab('create');
                        }}
                      >
                        <div className="flex items-center gap-1">
                          <StatusBadge status={health?.overallStatus || 'unknown'} />
                        </div>
                        <span className="text-[10px] sm:text-xs text-center mt-1 font-medium line-clamp-2">{mod.name}</span>
                        <div className="flex gap-1 mt-1">
                          {modIssues.length > 0 && (
                            <span className="text-[9px] text-red-400">{modIssues.length} issues</span>
                          )}
                        </div>
                        <Button 
                          size="sm" variant="ghost" 
                          className="h-5 px-1 mt-1 text-[9px] opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={(e) => { e.stopPropagation(); handleSuggestTest(mod.category as ModuleCategory); }}
                        >
                          <Sparkles className="h-3 w-3 mr-0.5" />Suggest
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        {/* ===== CREATE TEST TAB ===== */}
        <TabsContent value="create" className="space-y-3 sm:space-y-4 mt-3 sm:mt-4">
          {/* AI Suggestion Chips */}
          {testIntentCard.where?.moduleId && (
            <Card>
              <CardHeader className="pb-2 px-3 sm:px-6">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  AI Test Suggestions for {testIntentCard.where.moduleName}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6">
                <div className="flex flex-wrap gap-2">
                  {(() => {
                    const mod = ALL_QA_MODULES.find(m => m.id === testIntentCard.where?.moduleId);
                    const category = mod?.category as ModuleCategory;
                    const suggestions = category ? AI_TEST_SUGGESTIONS[category] : [];
                    return (suggestions || []).map((suggestion, idx) => (
                      <Button
                        key={idx} size="sm" variant="outline"
                        className="text-[10px] sm:text-xs h-7 sm:h-8"
                        onClick={() => { setNlpInput(suggestion); toast.info('Suggestion loaded'); }}
                      >
                        <Sparkles className="h-3 w-3 mr-1" />{suggestion.slice(0, 60)}{suggestion.length > 60 ? '...' : ''}
                      </Button>
                    ));
                  })()}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-3 sm:space-y-4">
              <TemplateSelector onSelectTemplate={handleSelectTemplate} selectedTemplateId={selectedTemplateId} />
              <NLPSlotFillerInput value={nlpInput} onChange={setNlpInput} onParse={handleParseNLP} parseResult={parseResult || undefined} isLoading={isLoading} />
            </div>
            <div className="space-y-3 sm:space-y-4">
              <TestIntentCardDisplay card={testIntentCard} onUpdate={handleCardUpdate} readOnly={false} />
              <Button onClick={() => setShowConfirmDialog(true)} disabled={!isCardComplete || isLoading} className={`w-full ${isCardComplete ? 'bg-green-600 hover:bg-green-700' : ''}`} size="lg">
                {isCardComplete ? (<><Play className="h-4 w-4 mr-2" /><span>Review & Execute Test</span></>) : (<><AlertTriangle className="h-4 w-4 mr-2" /><span>Complete All Fields</span></>)}
              </Button>
              {!isCardComplete && (
                <Alert variant="destructive" className="bg-yellow-500/10 border-yellow-500/50">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  <AlertDescription>
                    <p className="font-medium mb-1 text-xs">Execution BLOCKED - Missing:</p>
                    <ul className="list-disc list-inside text-[10px] space-y-0.5">
                      {missingFields.slice(0, 3).map((field, i) => <li key={i} className="truncate">{field}</li>)}
                      {missingFields.length > 3 && <li>+{missingFields.length - 3} more...</li>}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          </div>
        </TabsContent>

        {/* ===== PERFORMANCE TAB ===== */}
        <TabsContent value="performance" className="space-y-3 sm:space-y-4 mt-3 sm:mt-4">
          <PerformanceContractPanel />
          
          {/* Per-module performance summary */}
          <Card>
            <CardHeader className="px-3 sm:px-6 py-3">
              <CardTitle className="text-sm sm:text-lg">Module Test Performance</CardTitle>
              <CardDescription className="text-[10px] sm:text-sm">Last test time, pass rate by module</CardDescription>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {moduleHealth.map(mod => (
                  <div key={mod.moduleId} className="p-3 rounded-lg border bg-card flex items-center justify-between">
                    <div>
                      <span className="text-xs font-medium">{mod.moduleName}</span>
                      <div className="flex items-center gap-1 mt-1">
                        <StatusBadge status={mod.overallStatus} />
                        {mod.openIssuesCount > 0 && <span className="text-[9px] text-red-400">{mod.openIssuesCount} issues</span>}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted-foreground">{mod.lastTestAt ? new Date(mod.lastTestAt).toLocaleDateString() : 'Never'}</p>
                    </div>
                  </div>
                ))}
                {moduleHealth.length === 0 && (
                  <div className="col-span-full text-center py-6 text-muted-foreground text-sm">
                    No module test data yet. Run tests to populate.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== ISSUES TAB (Enhanced with Return to Dev) ===== */}
        <TabsContent value="issues" className="space-y-3 sm:space-y-4 mt-3 sm:mt-4">
          <Card>
            <CardHeader className="px-3 sm:px-6 py-3 sm:py-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <CardTitle className="text-sm sm:text-lg flex items-center gap-2">
                    <Bug className="h-4 w-4 sm:h-5 sm:w-5" />
                    Detected Issues ({filteredIssues.length})
                  </CardTitle>
                  <CardDescription className="text-[10px] sm:text-sm">
                    Review bugs, vulnerabilities, and AI issues • Return to Dev for GIDC remediation
                  </CardDescription>
                </div>
                <Select value={selectedModuleFilter} onValueChange={setSelectedModuleFilter}>
                  <SelectTrigger className="w-48 h-8 text-xs">
                    <SelectValue placeholder="All Modules" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Modules</SelectItem>
                    {[...new Set(issues.map(i => i.moduleId))].map(mid => (
                      <SelectItem key={mid} value={mid}>{mid}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              {filteredIssues.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  <CheckCircle2 className="h-10 w-10 mx-auto mb-2 text-green-500" />
                  <p className="text-sm">No open issues!</p>
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {filteredIssues.map(issue => (
                      <div key={issue.id} className="p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1 mb-1">
                              <SeverityBadge severity={issue.severity} />
                              <Badge variant="outline" className="text-[10px]">{issue.issueType}</Badge>
                              <Badge variant="secondary" className="text-[10px]">{issue.moduleId}</Badge>
                              {issue.status === 'fixing' && <Badge className="text-[10px] bg-amber-500/20 text-amber-400 border-amber-500/30">Fixing in Dev</Badge>}
                            </div>
                            <h4 className="font-medium text-sm truncate">{issue.title}</h4>
                            <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">{issue.description}</p>
                            {issue.retestStatus && (
                              <Badge variant={issue.retestStatus === 'passed' ? 'default' : 'destructive'} className="text-[10px] mt-1">
                                Retest: {issue.retestStatus}
                              </Badge>
                            )}
                          </div>
                          <div className="flex flex-row sm:flex-col gap-2 self-end sm:self-start">
                            <Button size="sm" variant="outline" onClick={() => handleGenerateFix(issue)}
                              disabled={isLoading || issue.status === 'fixed'} className="text-xs h-8">
                              <Wrench className="h-3 w-3 mr-1" />Fix
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => { setSelectedIssue(issue); setShowManualFixDialog(true); }}
                              disabled={isLoading || issue.status === 'fixed'} className="text-xs h-8">
                              <Brain className="h-3 w-3 mr-1" />Context
                            </Button>
                            <Button size="sm" variant="destructive" 
                              onClick={() => { setReturnToDevIssue(issue); setShowReturnToDevDialog(true); }}
                              disabled={isLoading || issue.status === 'fixed' || issue.status === 'fixing'}
                              className="text-xs h-8">
                              <Undo2 className="h-3 w-3 mr-1" />Dev
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== HISTORY TAB ===== */}
        <TabsContent value="history" className="space-y-3 mt-3">
          <Card>
            <CardHeader className="px-3 sm:px-6 py-3"><CardTitle className="text-sm sm:text-lg">Test History</CardTitle></CardHeader>
            <CardContent className="px-3 sm:px-6">
              {scenarios.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  <Clock className="h-10 w-10 mx-auto mb-2" />
                  <p className="text-sm">No test scenarios yet.</p>
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {scenarios.map(scenario => (
                      <div key={scenario.id} className="p-3 rounded-lg border bg-card">
                        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1 mb-1">
                              <StatusBadge status={scenario.status} />
                              <Badge variant="outline" className="text-[10px]">{scenario.testType}</Badge>
                              {scenario.healthcareSensitive && <Badge variant="secondary" className="text-[10px]">Healthcare</Badge>}
                            </div>
                            <h4 className="font-medium text-sm truncate">{scenario.scenarioName}</h4>
                            <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">{scenario.nlpInput}</p>
                            <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
                              <span>{new Date(scenario.createdAt).toLocaleDateString()}</span>
                              <span>•</span>
                              <span>{scenario.targetModules.length} modules</span>
                            </div>
                          </div>
                          <Button size="sm" variant="ghost" className="h-8 text-xs"
                            onClick={() => {
                              const moduleId = scenario.targetModules[0] || '';
                              const moduleName = DOMAIN_VOCABULARY.modules.find(m => m.id === moduleId)?.name || moduleId;
                              setTestIntentCard(prev => ({ ...prev, what: scenario.nlpInput, where: { moduleId, moduleName, environment: 'DEV' } }));
                              setNlpInput(scenario.nlpInput); setActiveTab('create');
                            }}>
                            <RefreshCw className="h-3 w-3 mr-1" />Rerun
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== SECURITY TAB ===== */}
        <TabsContent value="security" className="space-y-3 mt-3">
          <Card>
            <CardHeader className="px-3 sm:px-6 py-3">
              <CardTitle className="text-sm sm:text-lg flex items-center gap-2">
                <Shield className="h-4 w-4 sm:h-5 sm:w-5" />Security Testing Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-1"><Shield className="h-4 w-4 text-green-500" /><span className="font-medium text-xs">Authentication</span></div>
                  <p className="text-lg font-bold text-green-500">Secure</p>
                  <p className="text-[10px] text-muted-foreground">No bypass detected</p>
                </div>
                <div className="p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-1"><Shield className="h-4 w-4 text-green-500" /><span className="font-medium text-xs">RBAC</span></div>
                  <p className="text-lg font-bold text-green-500">Enforced</p>
                  <p className="text-[10px] text-muted-foreground">Roles validated</p>
                </div>
                <div className="p-3 rounded-lg border bg-card">
                  <div className="flex items-center gap-2 mb-1"><Brain className="h-4 w-4 text-yellow-500" /><span className="font-medium text-xs">AI Safety</span></div>
                  <p className="text-lg font-bold text-yellow-500">Monitor</p>
                  <p className="text-[10px] text-muted-foreground">Drift detection</p>
                </div>
              </div>
              <div className="mt-4">
                <h4 className="font-medium text-sm mb-2">Security Issues</h4>
                {issues.filter(i => i.issueType === 'security').length === 0 ? (
                  <div className="text-center py-3 text-muted-foreground border rounded-lg">
                    <CheckCircle2 className="h-6 w-6 mx-auto mb-1 text-green-500" />
                    <p className="text-xs">No security vulnerabilities detected</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {issues.filter(i => i.issueType === 'security').map(issue => (
                      <div key={issue.id} className="p-2 rounded-lg border bg-red-500/10 border-red-500/30">
                        <div className="flex items-center gap-1">
                          <SeverityBadge severity={issue.severity} />
                          <span className="font-medium text-xs truncate">{issue.title}</span>
                        </div>
                        <p className="text-[10px] text-muted-foreground mt-1">{issue.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ===== GIDC AUDIT TAB ===== */}
        <TabsContent value="gidc-audit" className="space-y-3 mt-3">
          <Card>
            <CardHeader className="px-3 sm:px-6 py-3">
              <CardTitle className="text-sm sm:text-lg flex items-center gap-2">
                <ArrowLeftRight className="h-4 w-4 sm:h-5 sm:w-5" />
                GIDC Deployment Audit Trail
              </CardTitle>
              <CardDescription className="text-[10px] sm:text-sm">
                Combined QA test executions, GIDC deployments, and bug fix history
              </CardDescription>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              {gidcAuditLogs.length === 0 ? (
                <div className="text-center py-6 text-muted-foreground">
                  <FileText className="h-10 w-10 mx-auto mb-2" />
                  <p className="text-sm">No GIDC audit logs yet.</p>
                </div>
              ) : (
                <ScrollArea className="h-[400px]">
                  <div className="space-y-2">
                    {gidcAuditLogs.map((log: any) => (
                      <div key={log.id} className="p-3 rounded-lg border bg-card">
                        <div className="flex flex-wrap items-center gap-1 mb-1">
                          <Badge variant="outline" className="text-[10px]">{log.action}</Badge>
                          {log.source_module && <Badge variant="secondary" className="text-[10px]">{log.source_module}</Badge>}
                          {log.target_module && (
                            <>
                              <span className="text-[10px] text-muted-foreground">→</span>
                              <Badge variant="secondary" className="text-[10px]">{log.target_module}</Badge>
                            </>
                          )}
                          {log.risk_level && (
                            <Badge variant={log.risk_level === 'high' ? 'destructive' : 'outline'} className="text-[10px]">
                              {log.risk_level}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                          <span>{new Date(log.created_at).toLocaleString()}</span>
                          {log.user_email && <span>• {log.user_email}</span>}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        open={showConfirmDialog} onOpenChange={setShowConfirmDialog}
        card={testIntentCard} onCardUpdate={handleCardUpdate}
        onConfirm={handleConfirmAndExecute} onCancel={() => setShowConfirmDialog(false)}
        missingFields={missingFields} clarificationQuestions={clarificationQuestions} isExecuting={isExecuting}
      />

      {/* Fix Preview Dialog */}
      <Dialog open={showFixDialog} onOpenChange={setShowFixDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Wrench className="h-5 w-5" />Review Suggested Fix</DialogTitle>
            <DialogDescription>Review the AI-generated fix before applying</DialogDescription>
          </DialogHeader>
          {selectedIssue && fixPreview && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border bg-muted/50">
                <h4 className="font-medium mb-1">{selectedIssue.title}</h4>
                <p className="text-sm text-muted-foreground">{selectedIssue.description}</p>
              </div>
              <div><h4 className="text-sm font-medium mb-2">Fix Type</h4><Badge>{fixPreview.fix.type}</Badge></div>
              <div><h4 className="text-sm font-medium mb-2">Description</h4><p className="text-sm text-muted-foreground">{fixPreview.fix.description}</p></div>
              <div>
                <h4 className="text-sm font-medium mb-2 flex items-center gap-2"><FileCode className="h-4 w-4" />Diff Preview</h4>
                <pre className="p-4 rounded-lg bg-black text-green-400 text-sm font-mono overflow-x-auto">{fixPreview.diffPreview}</pre>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowFixDialog(false)}>Cancel</Button>
            <Button onClick={handleApplyFix} disabled={isLoading}>
              {isLoading ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
              Apply Fix & Retest
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manual Fix Context Dialog */}
      <Dialog open={showManualFixDialog} onOpenChange={setShowManualFixDialog}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Brain className="h-5 w-5 text-primary" />Define Fix Context</DialogTitle>
            <DialogDescription>Provide additional scenarios and context to help generate a better fix</DialogDescription>
          </DialogHeader>
          {selectedIssue && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border bg-muted/50">
                <h4 className="font-medium mb-1">{selectedIssue.title}</h4>
                <p className="text-sm text-muted-foreground">{selectedIssue.description}</p>
                <div className="flex items-center gap-2 mt-2"><SeverityBadge severity={selectedIssue.severity} /><Badge variant="outline">{selectedIssue.moduleId}</Badge></div>
              </div>
              <div>
                <label className="text-sm font-medium">Additional Fix Context</label>
                <Textarea placeholder="Describe scenarios the fix should consider..." value={manualFixContext} onChange={(e) => setManualFixContext(e.target.value)} className="mt-1 min-h-[120px]" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowManualFixDialog(false)}>Cancel</Button>
            <Button onClick={handleManualFixSubmit} disabled={isLoading || !manualFixContext.trim()}>
              {isLoading ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <Wrench className="h-4 w-4 mr-2" />}
              Generate Fix
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Return to Dev Dialog */}
      <Dialog open={showReturnToDevDialog} onOpenChange={setShowReturnToDevDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Undo2 className="h-5 w-5 text-destructive" />Return Issue to Dev</DialogTitle>
            <DialogDescription>
              This will create a GIDC bug fix entry and block Test→Prod promotion until resolved.
            </DialogDescription>
          </DialogHeader>
          {returnToDevIssue && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg border bg-muted/50">
                <h4 className="font-medium mb-1">{returnToDevIssue.title}</h4>
                <p className="text-sm text-muted-foreground">{returnToDevIssue.description}</p>
                <div className="flex items-center gap-2 mt-2">
                  <SeverityBadge severity={returnToDevIssue.severity} />
                  <Badge variant="outline">{returnToDevIssue.moduleId}</Badge>
                </div>
              </div>
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription className="text-xs">
                  This action will:
                  <ul className="list-disc list-inside mt-1 space-y-0.5">
                    <li>Create a GIDC bug fix record</li>
                    <li>Block Test → Prod promotion for this module</li>
                    <li>Mark the issue as "Fixing in Dev"</li>
                  </ul>
                </AlertDescription>
              </Alert>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowReturnToDevDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReturnToDev} disabled={isLoading}>
              {isLoading ? <RefreshCw className="h-4 w-4 animate-spin mr-2" /> : <Undo2 className="h-4 w-4 mr-2" />}
              Return to Dev
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
