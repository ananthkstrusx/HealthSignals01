import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  FlaskConical, 
  Pill, 
  Dumbbell, 
  Sparkles, 
  AlertTriangle, 
  Clock, 
  Shield,
  TrendingUp,
  TrendingDown,
  Minus,
  Loader2,
  RefreshCw,
  Brain,
  X,
  Lock
} from 'lucide-react';
import { 
  useTherapySimulation, 
  MEDICATION_OPTIONS, 
  THERAPY_OPTIONS, 
  LIFESTYLE_OPTIONS,
  type TherapyType,
  type OrganImpact
} from '../../hooks/useTherapySimulation';
import { PLLM_SIMULATION_DISCLAIMER } from '../../types/pllmTypes';
import { ConfidenceIndicator } from '@/components/design-system/ConfidenceIndicator';
import { cn } from '@/lib/utils';
import { useMLAccess } from '@/hooks/useMLAccess';

// United Airlines colors
const UA_NAVY = "hsl(210, 100%, 13%)";
const UA_GOLD = "hsl(45, 50%, 52%)";

interface TherapySimulatorPanelProps {
  twinId: string;
}

const categories = [
  { id: 'medication' as const, label: 'Medication', icon: Pill, color: 'text-blue-600' },
  { id: 'therapy' as const, label: 'Therapy', icon: Sparkles, color: 'text-purple-600' },
  { id: 'lifestyle' as const, label: 'Lifestyle', icon: Dumbbell, color: 'text-green-600' },
  { id: 'custom' as const, label: 'Custom', icon: FlaskConical, color: 'text-amber-600' },
];

export function TherapySimulatorPanel({ twinId }: TherapySimulatorPanelProps) {
  const [activeTab, setActiveTab] = useState<TherapyType | null>(null);
  const [selectedItem, setSelectedItem] = useState<string>('');
  const [customQuery, setCustomQuery] = useState('');
  
  const { simulate, reset, isSimulating, result, error } = useTherapySimulation({ twinId });
  const { hasMLAccess } = useMLAccess();
  const isSuperUser = hasMLAccess;

  const handleSimulate = async () => {
    if (!selectedItem && activeTab !== 'custom') return;
    
    const therapyName = activeTab === 'custom' ? customQuery : selectedItem;
    if (!therapyName.trim()) return;

    await simulate(activeTab!, therapyName, activeTab === 'custom' ? undefined : customQuery || undefined);
  };

  const handleTileClick = (categoryId: TherapyType) => {
    if (activeTab === categoryId) {
      setActiveTab(null);
      setSelectedItem('');
      setCustomQuery('');
      reset();
    } else {
      setActiveTab(categoryId);
      setSelectedItem('');
      setCustomQuery('');
      reset();
    }
  };

  const getEffectivenessColor = (label: string) => {
    switch (label) {
      case 'Excellent': return 'text-emerald-500';
      case 'Good': return 'text-green-500';
      case 'Moderate': return 'text-amber-500';
      case 'Low': return 'text-red-500';
      default: return 'text-muted-foreground';
    }
  };

  const getImpactIcon = (impact: OrganImpact['impact']) => {
    switch (impact) {
      case 'positive': return <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />;
      case 'negative': return <TrendingDown className="h-3.5 w-3.5 text-red-500" />;
      default: return <Minus className="h-3.5 w-3.5 text-muted-foreground" />;
    }
  };

  const getImpactBg = (impact: OrganImpact['impact']) => {
    switch (impact) {
      case 'positive': return 'bg-emerald-500/10 border-emerald-500/20';
      case 'negative': return 'bg-red-500/10 border-red-500/20';
      default: return 'bg-muted/50 border-border';
    }
  };

  const getOptions = () => {
    switch (activeTab) {
      case 'medication': return MEDICATION_OPTIONS;
      case 'therapy': return THERAPY_OPTIONS;
      case 'lifestyle': return LIFESTYLE_OPTIONS;
      default: return [];
    }
  };

  const currentCategory = categories.find(c => c.id === activeTab);

  return (
    <Card className="border-2" style={{ borderColor: UA_NAVY }}>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <div className="p-1.5 rounded-lg" style={{ backgroundColor: UA_NAVY }}>
            <Brain className="h-4 w-4 text-white" />
          </div>
          <span style={{ color: UA_NAVY }}>AI Therapy Simulator</span>
          <Badge variant="outline" className="ml-auto text-xs">
            <FlaskConical className="h-3 w-3 mr-1" />
            Exploratory
          </Badge>
        </CardTitle>
        <CardDescription>
          Predict therapy/medication effectiveness using your twin's longitudinal health profile
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Super User Access Gate */}
        {!isSuperUser ? (
          <div className="p-6 border-2 border-dashed border-amber-300 bg-amber-50/50 rounded-xl text-center">
            <Lock className="h-8 w-8 mx-auto mb-3 text-amber-600" />
            <p className="text-sm font-medium text-amber-800">Restricted Access</p>
            <p className="text-xs text-amber-600 mt-1">
              This feature is restricted to authorized clinical administrators.
              Contact your system administrator for access.
            </p>
          </div>
        ) : (
          <>
            {/* Category Tiles */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {categories.map((category) => {
                const Icon = category.icon;
                const isSelected = activeTab === category.id;
                
                return (
                  <button
                    key={category.id}
                    onClick={() => handleTileClick(category.id)}
                    className={cn(
                      "relative flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all duration-200",
                      "hover:scale-[1.02] hover:shadow-lg",
                      isSelected 
                        ? "text-white shadow-lg" 
                        : "bg-white hover:border-[hsl(45,50%,52%)]"
                    )}
                    style={{
                      backgroundColor: isSelected ? UA_NAVY : undefined,
                      borderColor: isSelected ? UA_GOLD : UA_NAVY,
                    }}
                  >
                    {isSelected && (
                      <div 
                        className="absolute inset-x-0 bottom-0 h-1 rounded-b-lg"
                        style={{ backgroundColor: UA_GOLD }}
                      />
                    )}
                    <div 
                      className={cn(
                        "p-2 rounded-lg",
                        isSelected ? "bg-white/10" : "bg-[hsl(210,100%,13%)]/5"
                      )}
                    >
                      <Icon className={cn("h-5 w-5", isSelected ? "text-white" : category.color)} />
                    </div>
                    <span className={cn(
                      "font-semibold text-sm",
                      isSelected ? "text-white" : "text-[hsl(210,100%,13%)]"
                    )}>
                      {category.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Prompt when nothing selected */}
            {!activeTab && !result && (
              <div 
                className="text-center py-6 text-muted-foreground border-2 border-dashed rounded-xl"
                style={{ borderColor: UA_NAVY }}
              >
                <Sparkles className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">Select a category to configure your simulation</p>
              </div>
            )}

        {/* Configuration Panel */}
        {activeTab && currentCategory && (
          <div 
            className="p-4 rounded-xl border-2 bg-gradient-to-br from-slate-50 to-white animate-in slide-in-from-top-2 duration-200"
            style={{ borderColor: UA_GOLD }}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <currentCategory.icon className="h-5 w-5" style={{ color: UA_NAVY }} />
                <h4 className="font-semibold" style={{ color: UA_NAVY }}>
                  {currentCategory.label} Simulation
                </h4>
              </div>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => {
                  setActiveTab(null);
                  reset();
                }}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {activeTab !== 'custom' ? (
              <div className="space-y-3">
                <Select value={selectedItem} onValueChange={setSelectedItem}>
                  <SelectTrigger>
                    <SelectValue placeholder={`Select a ${currentCategory.label.toLowerCase()}...`} />
                  </SelectTrigger>
                  <SelectContent>
                    {getOptions().map(group => (
                      <SelectGroup key={group.category}>
                        <SelectLabel>{group.category}</SelectLabel>
                        {group.items.map(item => (
                          <SelectItem key={item.name} value={item.name}>
                            {item.name}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    ))}
                  </SelectContent>
                </Select>

                {/* Optional additional context */}
                {selectedItem && (
                  <Textarea
                    placeholder="Add additional context (optional)... e.g., 'I have mild kidney disease'"
                    value={customQuery}
                    onChange={(e) => setCustomQuery(e.target.value)}
                    className="min-h-[60px] text-sm"
                  />
                )}
              </div>
            ) : (
              <Textarea
                placeholder="Describe your 'What if' scenario... e.g., 'What if I started intermittent fasting and walked 30 minutes daily?'"
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                className="min-h-[80px]"
              />
            )}

            {/* Simulate Button */}
            <Button 
              onClick={handleSimulate}
              disabled={isSimulating || (!selectedItem && activeTab !== 'custom') || (activeTab === 'custom' && !customQuery.trim())}
              className="w-full mt-4 text-white"
              style={{ backgroundColor: UA_NAVY }}
            >
              {isSimulating ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Analyzing with AI...
                </>
              ) : (
                <>
                  <Brain className="h-4 w-4 mr-2" />
                  Simulate Effectiveness
                </>
              )}
            </Button>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3">
            <p className="text-sm text-destructive">{error}</p>
          </div>
        )}

        {/* Results Display */}
        {result && (
          <div 
            className="space-y-4 p-4 rounded-xl border-2"
            style={{ borderColor: UA_GOLD }}
          >
            {/* Effectiveness Score */}
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="text-sm text-muted-foreground">Predicted Effectiveness</div>
                <div className={`text-2xl font-bold ${getEffectivenessColor(result.prediction.effectiveness_label)}`}>
                  {result.prediction.effectiveness_label}
                </div>
              </div>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <ConfidenceIndicator 
                      value={result.prediction.effectiveness_score} 
                      size="lg"
                      showPercentage
                    />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Effectiveness Score: {result.prediction.effectiveness_score}%</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>

            {/* Timeline */}
            {result.prediction.expected_timeline && (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span className="text-muted-foreground">Expected Timeline:</span>
                <span className="font-medium">{result.prediction.expected_timeline}</span>
              </div>
            )}

            {/* Confidence */}
            <div className="flex items-center gap-2">
              <Badge variant={
                result.prediction.confidence_level === 'high' ? 'default' :
                result.prediction.confidence_level === 'medium' ? 'secondary' : 'outline'
              }>
                {result.prediction.confidence_level.charAt(0).toUpperCase() + result.prediction.confidence_level.slice(1)} Confidence
              </Badge>
              <span className="text-xs text-muted-foreground">
                Based on {result.context_summary.vitals_records} vitals, {result.context_summary.lab_records} lab results
              </span>
            </div>

            {/* Organ System Impacts */}
            {result.prediction.organ_system_impacts.length > 0 && (
              <div className="space-y-2">
                <div className="text-sm font-medium" style={{ color: UA_NAVY }}>Organ System Impacts</div>
                <div className="grid gap-2 grid-cols-2">
                  {result.prediction.organ_system_impacts.map((impact, idx) => (
                    <div 
                      key={idx}
                      className={`rounded-lg border p-2 ${getImpactBg(impact.impact)}`}
                    >
                      <div className="flex items-center gap-1.5">
                        {getImpactIcon(impact.impact)}
                        <span className="text-sm font-medium">{impact.system}</span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{impact.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Rationale */}
            <div className="rounded-lg bg-muted/50 p-3">
              <div className="text-sm font-medium mb-1" style={{ color: UA_NAVY }}>AI Rationale</div>
              <p className="text-sm text-muted-foreground">{result.prediction.rationale}</p>
            </div>

            {/* Considerations */}
            {result.prediction.considerations && result.prediction.considerations.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <AlertTriangle className="h-4 w-4 text-amber-500" />
                  Key Considerations
                </div>
                <ul className="list-disc list-inside space-y-1">
                  {result.prediction.considerations.map((consideration, idx) => (
                    <li key={idx} className="text-sm text-muted-foreground">{consideration}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Reset Button */}
            <Button 
              variant="outline" 
              onClick={reset} 
              className="w-full"
              style={{ borderColor: UA_NAVY, color: UA_NAVY }}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              New Simulation
            </Button>
          </div>
        )}
          </>
        )}
      </CardContent>

      <CardFooter className="pt-0">
        <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/30 rounded-lg p-2 w-full">
          <Shield className="h-4 w-4 mt-0.5 shrink-0" />
          <div>
            <span className="font-medium">Governance Notice:</span> {PLLM_SIMULATION_DISCLAIMER} Always consult a healthcare professional.
          </div>
        </div>
      </CardFooter>
    </Card>
  );
}
