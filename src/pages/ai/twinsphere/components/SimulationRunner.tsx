import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { TwinSphereSectionPreamble } from "./TwinSphereSectionPreamble";
import { TwinSphereExportButton } from "./TwinSphereExportButton";
import { FlaskConical, Play, Clock, CheckCircle, Beaker, Pill, Dumbbell, Stethoscope, TrendingUp, X } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

// United Airlines colors
const UA_NAVY = "hsl(210, 100%, 13%)";
const UA_GOLD = "hsl(45, 50%, 52%)";

interface SimulationRunnerProps {
  patientId: string;
  modelId: string;
}

const simulationTypes = [
  { value: 'medication_change', label: 'Medication', description: 'Dosage adjustments', icon: Pill, color: 'text-blue-600' },
  { value: 'lifestyle', label: 'Lifestyle', description: 'Diet, exercise, sleep', icon: Dumbbell, color: 'text-green-600' },
  { value: 'intervention', label: 'Intervention', description: 'Procedures & treatments', icon: Stethoscope, color: 'text-purple-600' },
  { value: 'progression', label: 'Progression', description: 'Natural course', icon: TrendingUp, color: 'text-amber-600' },
];

const PREAMBLE = {
  title: "Understanding What-If Simulations",
  description: "What-If Simulations allow clinicians to model hypothetical scenarios before making treatment decisions. Using your personalized TwinSphere™ model, simulations predict how your physiology might respond to various changes.",
  details: "Simulation types include: Medication Changes — dosage adjustments for antihypertensives, statins, etc.; Lifestyle Modifications — exercise, diet, sleep, stress reduction; Clinical Interventions — procedures and treatments; Disease Progression — natural course without intervention. Results show predicted parameter changes with confidence levels. Simulations are for planning guidance only — always consult your care team for actual treatment decisions."
};

// Tab-specific preambles with detailed explanations
const TAB_PREAMBLES: Record<string, { title: string; description: string; outcomes: string[] }> = {
  medication_change: {
    title: "💊 Medication Change Simulation",
    description: "Model how adjusting medication dosages affects your organ systems. Predict physiological responses to antihypertensives, statins, insulin, diuretics, and other drug classes.",
    outcomes: [
      "Projected organ score changes (cardiovascular, metabolic, renal, hepatic)",
      "Time-to-effect curves showing when changes take effect",
      "Side-effect probability estimates",
      "Optimal dosing recommendations based on your physiology",
      "Confidence intervals for each prediction"
    ]
  },
  lifestyle: {
    title: "🏃 Lifestyle Modification Simulation",
    description: "Predict how changes in exercise, diet, sleep habits, stress reduction, or smoking cessation affect your health trajectory over time.",
    outcomes: [
      "Sustainability score — likelihood of maintaining the lifestyle change",
      "Projected improvements across cardiovascular, metabolic, and neurological systems",
      "Adaptation timeline — when benefits are expected to manifest",
      "Impact timeline showing gradual improvement curves",
      "Personalized recommendations for implementation"
    ]
  },
  intervention: {
    title: "🏥 Clinical Intervention Simulation",
    description: "Model outcomes of medical procedures, surgical interventions, therapeutic treatments, or intensive monitoring protocols before making clinical decisions.",
    outcomes: [
      "Immediate response curves — predicted effect within hours",
      "Complication risk percentage (2-4% typical for surgical)",
      "Long-term stabilization forecast",
      "Post-procedure care requirements",
      "Recovery trajectory with confidence bounds"
    ]
  },
  progression: {
    title: "📈 Natural Disease Progression Simulation",
    description: "Predict how your condition evolves without intervention — the \"do nothing\" scenario. Helps clinicians understand baseline deterioration to compare against treatment options.",
    outcomes: [
      "Predicted organ system decline trajectories over time",
      "Deterioration velocity — rate of change per system",
      "Risk inflection points — when decline accelerates",
      "Time-to-critical thresholds for each organ system",
      "Comparison baseline for treatment decision-making"
    ]
  }
};

export function SimulationRunner({ patientId, modelId }: SimulationRunnerProps) {
  const [simulationType, setSimulationType] = useState<string | null>(null);
  const [durationHours, setDurationHours] = useState<number>(72);
  const [parameters, setParameters] = useState<Record<string, any>>({
    medication_type: 'antihypertensive',
    dosage_change: 10,
    target_system: 'cardiovascular',
  });
  
  const contentRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: simulations, isLoading } = useQuery({
    queryKey: ["twinsphere-simulations", patientId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("twinsphere_simulations")
        .select("*")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(5);
      
      if (error) throw error;
      return data;
    },
    enabled: !!patientId,
  });

  const runSimulationMutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("twinsphere-simulations", {
        body: {
          action: "run_simulation",
          patient_id: patientId,
          simulation_type: simulationType,
          parameters,
          duration_hours: durationHours,
        },
      });
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      toast({
        title: "Simulation Complete",
        description: `Computed in ${data.compute_time_ms}ms`,
      });
      queryClient.invalidateQueries({ queryKey: ["twinsphere-simulations", patientId] });
    },
    onError: (error: any) => {
      toast({
        title: "Simulation Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateParameters = (key: string, value: any) => {
    setParameters(prev => ({ ...prev, [key]: value }));
  };

  const handleTileClick = (typeValue: string) => {
    if (simulationType === typeValue) {
      setSimulationType(null);
    } else {
      setSimulationType(typeValue);
    }
  };

  const currentSimType = simulationTypes.find(t => t.value === simulationType);

  const renderParameterInputs = () => {
    switch (simulationType) {
      case 'medication_change':
        return (
          <>
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Medication Type</Label>
              <Select 
                value={parameters.medication_type || 'antihypertensive'} 
                onValueChange={(v) => updateParameters('medication_type', v)}
              >
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="antihypertensive">Antihypertensive</SelectItem>
                  <SelectItem value="anticoagulant">Anticoagulant</SelectItem>
                  <SelectItem value="hypoglycemic">Hypoglycemic</SelectItem>
                  <SelectItem value="statin">Statin</SelectItem>
                  <SelectItem value="diuretic">Diuretic</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Dosage Change (%)</Label>
              <div className="flex items-center gap-3 sm:gap-4">
                <Slider
                  value={[parameters.dosage_change || 0]}
                  onValueChange={([v]) => updateParameters('dosage_change', v)}
                  min={-50}
                  max={50}
                  step={5}
                  className="flex-1"
                />
                <span className="w-12 text-right font-mono text-sm">
                  {parameters.dosage_change > 0 ? '+' : ''}{parameters.dosage_change}%
                </span>
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Target System</Label>
              <Select 
                value={parameters.target_system || 'cardiovascular'} 
                onValueChange={(v) => updateParameters('target_system', v)}
              >
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cardiovascular">Cardiovascular</SelectItem>
                  <SelectItem value="metabolic">Metabolic</SelectItem>
                  <SelectItem value="renal">Renal</SelectItem>
                  <SelectItem value="hepatic">Hepatic</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        );
      
      case 'lifestyle':
        return (
          <>
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Lifestyle Factor</Label>
              <Select 
                value={parameters.lifestyle_factor || 'exercise'} 
                onValueChange={(v) => updateParameters('lifestyle_factor', v)}
              >
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="exercise">Exercise Increase</SelectItem>
                  <SelectItem value="diet">Dietary Changes</SelectItem>
                  <SelectItem value="sleep">Sleep Improvement</SelectItem>
                  <SelectItem value="stress_reduction">Stress Reduction</SelectItem>
                  <SelectItem value="smoking_cessation">Smoking Cessation</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Intensity (0-1)</Label>
              <div className="flex items-center gap-3 sm:gap-4">
                <Slider
                  value={[parameters.intensity || 0.5]}
                  onValueChange={([v]) => updateParameters('intensity', v)}
                  min={0.1}
                  max={1}
                  step={0.1}
                  className="flex-1"
                />
                <span className="w-12 text-right font-mono text-sm">
                  {(parameters.intensity || 0.5).toFixed(1)}
                </span>
              </div>
            </div>
          </>
        );

      case 'intervention':
        return (
          <>
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Intervention Type</Label>
              <Select 
                value={parameters.intervention_type || 'procedure'} 
                onValueChange={(v) => updateParameters('intervention_type', v)}
              >
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="procedure">Medical Procedure</SelectItem>
                  <SelectItem value="surgical">Surgical Intervention</SelectItem>
                  <SelectItem value="therapy">Therapeutic Treatment</SelectItem>
                  <SelectItem value="monitoring">Intensive Monitoring</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Urgency Level</Label>
              <Select 
                value={parameters.urgency || 'standard'} 
                onValueChange={(v) => updateParameters('urgency', v)}
              >
                <SelectTrigger className="min-h-[44px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low - Elective</SelectItem>
                  <SelectItem value="standard">Standard</SelectItem>
                  <SelectItem value="high">High - Urgent</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </>
        );

      case 'progression':
        return (
          <>
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Condition</Label>
              <Input 
                value={parameters.condition || ''} 
                onChange={(e) => updateParameters('condition', e.target.value)}
                placeholder="e.g., Hypertension, Diabetes"
                className="min-h-[44px]"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs sm:text-sm">Progression Rate</Label>
              <div className="flex items-center gap-3 sm:gap-4">
                <Slider
                  value={[parameters.progression_rate || 0.1]}
                  onValueChange={([v]) => updateParameters('progression_rate', v)}
                  min={0.05}
                  max={0.5}
                  step={0.05}
                  className="flex-1"
                />
                <span className="w-12 text-right font-mono text-sm">
                  {(parameters.progression_rate || 0.1).toFixed(2)}
                </span>
              </div>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Preamble */}
      <TwinSphereSectionPreamble
        title={PREAMBLE.title}
        description={PREAMBLE.description}
        details={PREAMBLE.details}
        icon={<Beaker className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
      />

      {/* Exportable Content */}
      <div ref={contentRef}>
        {/* Simulation Configuration */}
        <Card className="mb-4 sm:mb-6 border-2" style={{ borderColor: UA_NAVY }}>
          <CardHeader className="px-3 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <div className="p-1.5 rounded-lg" style={{ backgroundColor: UA_NAVY }}>
                    <FlaskConical className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                  </div>
                  <span style={{ color: UA_NAVY }}>Run Simulation</span>
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm">
                  Model "what-if" scenarios to predict health outcomes
                </CardDescription>
              </div>
              <TwinSphereExportButton
                sectionTitle="Simulations"
                contentRef={contentRef}
                fileName="twinsphere-simulations"
              />
            </div>
          </CardHeader>
          <CardContent className="space-y-4 sm:space-y-6 px-3 sm:px-6">
            {/* Simulation Type Tiles */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
              {simulationTypes.map(type => {
                const Icon = type.icon;
                const isSelected = simulationType === type.value;
                
                return (
                  <button
                    key={type.value}
                    onClick={() => handleTileClick(type.value)}
                    className={cn(
                      "relative flex flex-col items-center gap-2 p-3 sm:p-4 rounded-xl border-2 transition-all duration-200",
                      "hover:scale-[1.02] hover:shadow-lg min-h-[80px] sm:min-h-[100px]",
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
                      <Icon className={cn("h-4 w-4 sm:h-5 sm:w-5", isSelected ? "text-white" : type.color)} />
                    </div>
                    <div className="text-center">
                      <span className={cn(
                        "font-semibold text-xs sm:text-sm block",
                        isSelected ? "text-white" : "text-[hsl(210,100%,13%)]"
                      )}>
                        {type.label}
                      </span>
                      <span className={cn(
                        "text-[10px] sm:text-xs mt-0.5 hidden sm:block",
                        isSelected ? "text-white/70" : "text-muted-foreground"
                      )}>
                        {type.description}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Prompt when nothing selected */}
            {!simulationType && (
              <div 
                className="text-center py-6 text-muted-foreground border-2 border-dashed rounded-xl"
                style={{ borderColor: UA_NAVY }}
              >
                <FlaskConical className="h-8 w-8 mx-auto mb-2 opacity-40" />
                <p className="text-sm">Select a simulation type to configure parameters</p>
              </div>
            )}

            {/* Expanded Configuration Panel */}
            {simulationType && currentSimType && (
              <div 
                className="p-4 rounded-xl border-2 bg-gradient-to-br from-slate-50 to-white animate-in slide-in-from-top-2 duration-200"
                style={{ borderColor: UA_GOLD }}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <currentSimType.icon className="h-5 w-5" style={{ color: UA_NAVY }} />
                    <h4 className="font-semibold text-sm sm:text-base" style={{ color: UA_NAVY }}>
                      {currentSimType.label} Simulation
                    </h4>
                    <Badge variant="secondary" className="text-xs">{currentSimType.description}</Badge>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setSimulationType(null)}
                    className="h-8 w-8 p-0"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>

                {/* Tab-specific Preamble */}
                {TAB_PREAMBLES[simulationType] && (
                  <div className="p-3 rounded-lg bg-[hsl(210,100%,13%)]/5 border border-[hsl(210,100%,13%)]/20 space-y-2 mb-4">
                    <h4 className="font-semibold text-xs sm:text-sm" style={{ color: UA_NAVY }}>
                      {TAB_PREAMBLES[simulationType].title}
                    </h4>
                    <p className="text-xs text-muted-foreground">
                      {TAB_PREAMBLES[simulationType].description}
                    </p>
                    <div className="pt-2 border-t border-[hsl(210,100%,13%)]/10">
                      <p className="text-xs font-medium text-muted-foreground mb-1.5">Expected Outcomes:</p>
                      <ul className="space-y-1">
                        {TAB_PREAMBLES[simulationType].outcomes.slice(0, 3).map((outcome, idx) => (
                          <li key={idx} className="text-xs text-muted-foreground flex items-start gap-1.5">
                            <span style={{ color: UA_NAVY }} className="mt-0.5">•</span>
                            <span>{outcome}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Duration */}
                <div className="space-y-2 mb-4">
                  <Label className="text-xs sm:text-sm">Simulation Duration (hours)</Label>
                  <div className="flex items-center gap-3 sm:gap-4">
                    <Slider
                      value={[durationHours]}
                      onValueChange={([v]) => setDurationHours(v)}
                      min={12}
                      max={168}
                      step={12}
                      className="flex-1"
                    />
                    <span className="w-20 text-right font-mono text-xs sm:text-sm">
                      {durationHours}h ({(durationHours / 24).toFixed(1)}d)
                    </span>
                  </div>
                </div>

                {/* Parameter Inputs */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {renderParameterInputs()}
                </div>

                {/* Run Button */}
                <Button
                  onClick={() => runSimulationMutation.mutate()}
                  disabled={runSimulationMutation.isPending}
                  className="w-full text-white"
                  style={{ backgroundColor: UA_NAVY }}
                >
                  {runSimulationMutation.isPending ? (
                    <>
                      <Clock className="h-4 w-4 mr-2 animate-spin" />
                      Running Simulation...
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 mr-2" />
                      Run {currentSimType.label} Simulation
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Previous Simulations */}
        <Card className="border-2" style={{ borderColor: UA_NAVY }}>
          <CardHeader className="px-3 sm:px-6">
            <CardTitle className="text-sm sm:text-base" style={{ color: UA_NAVY }}>Recent Simulations</CardTitle>
          </CardHeader>
          <CardContent className="px-3 sm:px-6">
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-16 rounded-lg" />
                ))}
              </div>
            ) : !simulations?.length ? (
              <p className="text-sm text-muted-foreground text-center py-6">
                No simulations yet. Run your first simulation above.
              </p>
            ) : (
              <div className="space-y-3">
                {simulations.map((sim: any) => (
                  <div 
                    key={sim.id} 
                    className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg" style={{ backgroundColor: `${UA_NAVY}10` }}>
                        <CheckCircle className="h-4 w-4" style={{ color: UA_NAVY }} />
                      </div>
                      <div>
                        <p className="text-sm font-medium">
                          {simulationTypes.find(t => t.value === sim.simulation_type)?.label || sim.simulation_type}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {format(new Date(sim.created_at), 'MMM d, yyyy h:mm a')}
                        </p>
                      </div>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {sim.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
