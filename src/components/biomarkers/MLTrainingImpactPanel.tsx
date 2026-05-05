/**
 * ML Training Impact Panel
 * Displays the impact of synthetic data ML training on all biomarker parameters
 * Now integrated with real database data from synthetic pipeline runs
 * Includes the Synthetic Training Impact Analyzer for regulatory validation
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Heart, Activity, Zap, 
  TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle2,
  Brain, Beaker, FlaskConical, Atom, Sun, RefreshCw, Database, LayoutGrid, LucideIcon,
  FileCheck
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useMLTrainingImpact, ParameterImpact, CategoryImpact } from '@/hooks/ml-training/useMLTrainingImpact';
import { format } from 'date-fns';
import { SyntheticImpactAnalyzer } from '@/components/biomarkers/impact-analyzer';

type CategoryFilterId = 'all' | 'vitals' | 'metabolic' | 'renal' | 'electrolytes' | 'neuro' | 'circadian';

interface CategoryFilterConfig {
  id: CategoryFilterId;
  label: string;
  icon: LucideIcon;
  categoryName?: string;
}

const categoryFilters: CategoryFilterConfig[] = [
  { id: 'all', label: 'All', icon: LayoutGrid },
  { id: 'vitals', label: 'Vitals', icon: Heart, categoryName: 'Vitals' },
  { id: 'metabolic', label: 'Metabolic', icon: Beaker, categoryName: 'Metabolic' },
  { id: 'renal', label: 'Renal', icon: FlaskConical, categoryName: 'Renal' },
  { id: 'electrolytes', label: 'Electrolytes', icon: Atom, categoryName: 'Electrolytes' },
  { id: 'neuro', label: 'Neuro Risk', icon: Brain, categoryName: 'Neuro Risk' },
  { id: 'circadian', label: 'Circadian', icon: Sun, categoryName: 'Circadian' },
];

const ICON_MAP: Record<string, React.ReactNode> = {
  heart: <Heart className="h-5 w-5" />,
  beaker: <Beaker className="h-5 w-5" />,
  flask: <FlaskConical className="h-5 w-5" />,
  atom: <Atom className="h-5 w-5" />,
  brain: <Brain className="h-5 w-5" />,
  sun: <Sun className="h-5 w-5" />,
};

// Helper to get icon from category data
const getCategoryIcon = (iconType: string) => ICON_MAP[iconType] || <Brain className="h-5 w-5" />;

const ImpactIndicator: React.FC<{ value: number; type: 'improvement' | 'bias' }> = ({ value, type }) => {
  const isPositive = type === 'improvement' ? value > 0 : value > 0;
  
  return (
    <div className={cn(
      "flex items-center gap-1 text-sm font-medium",
      isPositive ? "text-green-600" : value < 0 ? "text-red-500" : "text-muted-foreground"
    )}>
      {value > 0 ? <TrendingUp className="h-3 w-3" /> : value < 0 ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
      <span>{value > 0 ? '+' : ''}{value.toFixed(1)}%</span>
    </div>
  );
};

const StatusBadge: React.FC<{ status: ParameterImpact['status'] }> = ({ status }) => {
  const config = {
    improved: { label: 'Improved', className: 'bg-green-100 text-green-700 border-green-200' },
    stable: { label: 'Stable', className: 'bg-blue-100 text-blue-700 border-blue-200' },
    'needs-attention': { label: 'Review', className: 'bg-amber-100 text-amber-700 border-amber-200' },
  };
  
  return (
    <Badge variant="outline" className={cn("text-xs", config[status].className)}>
      {config[status].label}
    </Badge>
  );
};

const ParameterRow: React.FC<{ param: ParameterImpact }> = ({ param }) => (
  <div className="grid grid-cols-12 gap-2 sm:gap-4 items-center py-3 border-b border-border/50 last:border-0 hover:bg-muted/30 transition-colors px-2 rounded">
    <div className="col-span-12 sm:col-span-3">
      <span className="font-medium text-sm">{param.name}</span>
    </div>
    <div className="col-span-6 sm:col-span-2">
      <div className="text-xs text-muted-foreground mb-1">Baseline → Post</div>
      <div className="flex items-center gap-1 text-xs sm:text-sm">
        <span className="text-muted-foreground">{param.baselineAccuracy.toFixed(1)}%</span>
        <span>→</span>
        <span className="font-semibold text-foreground">{param.postTrainingAccuracy.toFixed(1)}%</span>
      </div>
    </div>
    <div className="col-span-6 sm:col-span-2">
      <ImpactIndicator value={param.improvement} type="improvement" />
    </div>
    <div className="col-span-4 sm:col-span-1">
      <div className="text-xs text-muted-foreground">Conf.</div>
      <span className="text-sm font-medium text-green-600">+{(param.confidenceGain * 100).toFixed(0)}%</span>
    </div>
    <div className="col-span-4 sm:col-span-2">
      <div className="text-xs text-muted-foreground">Bias Δ</div>
      <ImpactIndicator value={param.biasReduction} type="bias" />
    </div>
    <div className="col-span-2 sm:col-span-1">
      <div className="text-xs text-muted-foreground">Samples</div>
      <span className="text-sm">{(param.syntheticSamples / 1000).toFixed(0)}k</span>
    </div>
    <div className="col-span-2 sm:col-span-1 flex justify-end">
      <StatusBadge status={param.status} />
    </div>
  </div>
);

const CategoryCard: React.FC<{ category: CategoryImpact }> = ({ category }) => (
  <Card className="border-border/60">
    <CardHeader className="pb-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <div className={cn("p-2 rounded-lg bg-muted", category.color)}>
            {getCategoryIcon(category.iconType)}
          </div>
          <div>
            <CardTitle className="text-lg">{category.category}</CardTitle>
            <CardDescription>{category.parameters.length} parameters tracked</CardDescription>
          </div>
        </div>
        <div className="text-right">
          <div className="text-xs text-muted-foreground uppercase tracking-wide">Overall Improvement</div>
          <div className="flex items-center gap-1 justify-end">
            <TrendingUp className="h-4 w-4 text-green-500" />
            <span className="text-2xl font-bold text-green-600">+{category.overallImprovement.toFixed(1)}%</span>
          </div>
        </div>
      </div>
    </CardHeader>
    <CardContent className="pt-0">
      <div className="bg-muted/30 rounded-lg p-3 overflow-x-auto">
        <div className="hidden sm:grid grid-cols-12 gap-4 text-xs text-muted-foreground uppercase tracking-wide pb-2 border-b border-border/50 px-2">
          <div className="col-span-3">Parameter</div>
          <div className="col-span-2">Accuracy</div>
          <div className="col-span-2">Improvement</div>
          <div className="col-span-1">Conf.</div>
          <div className="col-span-2">Bias</div>
          <div className="col-span-1">Samples</div>
          <div className="col-span-1 text-right">Status</div>
        </div>
        {category.parameters.map((param) => (
          <ParameterRow key={param.key} param={param} />
        ))}
      </div>
    </CardContent>
  </Card>
);

const SummaryStats: React.FC<{ data: CategoryImpact[] }> = ({ data }) => {
  const totalParams = data.reduce((acc, cat) => acc + cat.parameters.length, 0);
  const improvedCount = data.reduce((acc, cat) => acc + cat.parameters.filter(p => p.status === 'improved').length, 0);
  const avgImprovement = data.reduce((acc, cat) => acc + cat.overallImprovement, 0) / data.length;
  const totalSamples = data.reduce((acc, cat) => acc + cat.parameters.reduce((a, p) => a + p.syntheticSamples, 0), 0);
  
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
      <Card className="border-green-200 bg-green-50/50">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <TrendingUp className="h-6 w-6 sm:h-8 sm:w-8 text-green-600" />
            <div>
              <div className="text-xl sm:text-2xl font-bold text-green-700">+{avgImprovement.toFixed(1)}%</div>
              <div className="text-xs sm:text-sm text-green-600">Avg. Accuracy Gain</div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="border-blue-200 bg-blue-50/50">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <Activity className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
            <div>
              <div className="text-xl sm:text-2xl font-bold text-blue-700">{improvedCount}/{totalParams}</div>
              <div className="text-xs sm:text-sm text-blue-600">Params Improved</div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="border-purple-200 bg-purple-50/50">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <Brain className="h-6 w-6 sm:h-8 sm:w-8 text-purple-600" />
            <div>
              <div className="text-xl sm:text-2xl font-bold text-purple-700">{(totalSamples / 1000).toFixed(0)}k</div>
              <div className="text-xs sm:text-sm text-purple-600">Synthetic Samples</div>
            </div>
          </div>
        </CardContent>
      </Card>
      <Card className="border-amber-200 bg-amber-50/50">
        <CardContent className="p-3 sm:p-4">
          <div className="flex items-center gap-2 sm:gap-3">
            <Zap className="h-6 w-6 sm:h-8 sm:w-8 text-amber-600" />
            <div>
              <div className="text-xl sm:text-2xl font-bold text-amber-700">2.5%</div>
              <div className="text-xs sm:text-sm text-amber-600">Fairness Delta</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

type ViewMode = 'metrics' | 'analyzer';

const MLTrainingImpactPanel: React.FC = () => {
  const { impactData, loading, error, lastUpdated, hasRealData, totalSamples, refetch } = useMLTrainingImpact();
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilterId>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('metrics');
  
  // View mode toggle tiles
  const viewModes: { id: ViewMode; label: string; description: string; icon: LucideIcon }[] = [
    { id: 'metrics', label: 'Metrics', description: 'Parameter impact', icon: LayoutGrid },
    { id: 'analyzer', label: 'Impact Analyzer', description: 'Regulatory validation', icon: FileCheck },
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Brain className="h-6 w-6 text-indigo-600" />
              <div>
                <h3 className="font-semibold text-indigo-900">ML Training Impact Analysis</h3>
                <p className="text-sm text-indigo-700">Loading training data from database...</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24 rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-red-200 bg-red-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-red-600" />
            <div>
              <h3 className="font-semibold text-red-900">Error Loading Training Data</h3>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <Button variant="outline" size="sm" className="ml-auto" onClick={refetch}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!impactData.length) {
    return (
      <Card className="border-amber-200 bg-amber-50">
        <CardContent className="p-4">
          <div className="flex items-center gap-3">
            <Database className="h-6 w-6 text-amber-600" />
            <div>
              <h3 className="font-semibold text-amber-900">No Training Data Available</h3>
              <p className="text-sm text-amber-700">
                Run the Synthetic Pipeline to generate training data and see impact metrics.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Filter data based on selected category
  const filteredData = selectedCategory === 'all' 
    ? impactData 
    : impactData.filter(cat => {
        const filter = categoryFilters.find(f => f.id === selectedCategory);
        return filter?.categoryName && cat.category === filter.categoryName;
      });

  return (
    <div className="space-y-6">
      {/* View mode toggle - prominent at top */}
      <div className="grid grid-cols-2 gap-3">
        {viewModes.map((mode) => {
          const Icon = mode.icon;
          const isActive = viewMode === mode.id;
          
          return (
            <button
              key={mode.id}
              onClick={() => setViewMode(mode.id)}
              className={cn(
                'flex items-center gap-3 p-4 rounded-lg border-2 transition-all',
                'text-left touch-manipulation',
                'focus:outline-none focus:ring-2 focus:ring-indigo-400/50',
                isActive
                  ? 'bg-indigo-600 text-white border-indigo-700 shadow-md'
                  : 'bg-white dark:bg-card border-border hover:border-indigo-400'
              )}
            >
              <Icon className={cn('h-6 w-6', isActive ? 'text-white' : 'text-indigo-600')} />
              <div>
                <div className={cn('font-semibold', isActive ? 'text-white' : 'text-foreground')}>
                  {mode.label}
                </div>
                <div className={cn('text-sm', isActive ? 'text-white/80' : 'text-muted-foreground')}>
                  {mode.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Conditional rendering based on view mode */}
      {viewMode === 'analyzer' ? (
        <SyntheticImpactAnalyzer />
      ) : (
        <>
          <Card className="border-indigo-200 bg-gradient-to-r from-indigo-50 to-purple-50">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <Brain className="h-6 w-6 text-indigo-600" />
                <div className="flex-1">
                  <h3 className="font-semibold text-indigo-900">ML Training Impact Analysis</h3>
                  <p className="text-sm text-indigo-700">
                    Comprehensive view of synthetic data training effects on all biomarker parameters
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {hasRealData ? (
                    <Badge variant="outline" className="text-green-700 border-green-300 bg-green-50">
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Live Data
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50">
                      <AlertTriangle className="w-3 h-3 mr-1" />
                      Estimated
                    </Badge>
                  )}
                  {lastUpdated && (
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(lastUpdated), 'MMM d, h:mm a')}
                    </span>
                  )}
                  <Button variant="ghost" size="sm" onClick={refetch}>
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <SummaryStats data={impactData} />

          {/* Mobile-optimized category filter tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mb-4">
            {categoryFilters.map((cat) => {
              const Icon = cat.icon;
              const isActive = selectedCategory === cat.id;
              
              return (
                <button
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={cn(
                    'flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 transition-all',
                    'text-sm font-medium touch-manipulation',
                    'focus:outline-none focus:ring-2 focus:ring-indigo-400/50',
                    isActive
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-md'
                      : 'bg-muted/50 text-foreground border-border hover:border-indigo-400 hover:bg-muted'
                  )}
                >
                  <Icon className={cn('h-4 w-4', isActive ? 'text-white' : 'text-indigo-600')} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          {/* Filtered content */}
          <div className="space-y-4">
            {filteredData.map((category) => (
              <CategoryCard key={category.category} category={category} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default MLTrainingImpactPanel;
