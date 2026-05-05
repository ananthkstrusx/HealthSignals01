import React, { useState, lazy, Suspense } from 'react';
import { Shield, FileDown, Briefcase, TrendingUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { GovernanceTileNavigator } from './components/GovernanceTileNavigator';
import { useToast } from '@/hooks/use-toast';

const AIPurposeBoundariesPage = lazy(() => import('./AIPurposeBoundariesPage'));
const HumanOverridePage = lazy(() => import('./HumanOverridePage'));
const AccountabilityDashboardPage = lazy(() => import('./AccountabilityDashboardPage'));
const PostDeploymentPage = lazy(() => import('./PostDeploymentPage'));
const BiasAnalysisPage = lazy(() => import('./BiasAnalysisPage'));
const GroundTruthPage = lazy(() => import('./GroundTruthPage'));
const StressTestingPage = lazy(() => import('./StressTestingPage'));
const ModelRegistryPage = lazy(() => import('./ModelRegistryPage'));

const tileComponents: Record<string, React.LazyExoticComponent<React.FC>> = {
  'purpose': AIPurposeBoundariesPage,
  'override': HumanOverridePage,
  'accountability': AccountabilityDashboardPage,
  'post-deployment': PostDeploymentPage,
  'bias': BiasAnalysisPage,
  'ground-truth': GroundTruthPage,
  'stress': StressTestingPage,
  'registry': ModelRegistryPage,
};

const HealthAIGovernancePage: React.FC = () => {
  const { toast } = useToast();
  const [selectedTile, setSelectedTile] = useState<string | null>(null);

  const handleExport = (type: string) => {
    toast({ title: `Generating ${type}`, description: 'PDF export will be available shortly.' });
  };

  const SelectedComponent = selectedTile ? tileComponents[selectedTile] : null;

  return (
    <div className="space-y-6 p-4 md:p-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-[hsl(var(--united-navy))]">
          <Shield className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">Health AI Governance & Compliance</h1>
          <p className="text-sm text-muted-foreground">SAHI & BODH aligned · Human-in-the-loop by design</p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'SAHI Alignment', value: '94%', color: 'text-emerald-600' },
          { label: 'BODH Readiness', value: '87%', color: 'text-blue-600' },
          { label: 'Active Models', value: '6', color: 'text-[hsl(var(--united-navy))]' },
          { label: 'Overrides (30d)', value: '12', color: 'text-amber-600' },
        ].map((stat) => (
          <Card key={stat.label} className="border-[hsl(var(--united-navy)/0.15)]">
            <CardContent className="p-4 text-center">
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1">{stat.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tile Navigator */}
      <GovernanceTileNavigator selectedId={selectedTile} onSelect={setSelectedTile} />

      {/* Inline Content or Default Overview */}
      {SelectedComponent ? (
        <Suspense fallback={<div className="text-center py-8 text-muted-foreground">Loading module…</div>}>
          <SelectedComponent />
        </Suspense>
      ) : (
        <>
          {/* Export Actions */}
          <Card className="border-[hsl(var(--united-navy)/0.15)]">
            <CardContent className="p-4">
              <h3 className="text-sm font-semibold text-foreground mb-3">Export & Audit</h3>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => handleExport('Regulator Brief')}>
                  <FileDown className="mr-2 h-4 w-4" /> Regulator Brief (PDF)
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleExport('Due Diligence Pack')}>
                  <Briefcase className="mr-2 h-4 w-4" /> Institutional Due Diligence
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleExport('Investor Appendix')}>
                  <TrendingUp className="mr-2 h-4 w-4" /> Investor Appendix
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* SAHI / BODH Overview */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border-[hsl(var(--united-navy)/0.15)]">
              <CardContent className="p-4">
                <h3 className="font-semibold text-foreground mb-2">SAHI Alignment</h3>
                <ul className="text-sm text-muted-foreground space-y-1.5">
                  <li>✓ Ethical, transparent, accountable AI</li>
                  <li>✓ Human authority over all AI decisions</li>
                  <li>✓ Privacy-first and consent-aware</li>
                  <li>✓ Plain clinical language throughout</li>
                  <li>✓ Product-specific boundary declarations</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="border-[hsl(var(--united-navy)/0.15)]">
              <CardContent className="p-4">
                <h3 className="font-semibold text-foreground mb-2">BODH Benchmarking</h3>
                <ul className="text-sm text-muted-foreground space-y-1.5">
                  <li>✓ Real-world validation readiness</li>
                  <li>✓ Subpopulation performance analysis</li>
                  <li>✓ Ground truth documentation</li>
                  <li>✓ Stress & failure mode testing</li>
                  <li>✓ Model version traceability</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default HealthAIGovernancePage;
