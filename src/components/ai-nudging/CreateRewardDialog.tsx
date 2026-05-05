
import React from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { useQuery } from '@tanstack/react-query';
import { Gift, Trophy } from 'lucide-react';

const formSchema = z.object({
  organization_id: z.string().uuid('Please select a valid organization'),
  reward_type: z.enum(['badge', 'credit', 'financial', 'educational', 'recognition']),
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  value: z.number().nullable().optional(),
  trigger_condition: z.string().optional(),
  trigger_type: z.enum(['achievement', 'milestone', 'social_proof', 'competition']).default('achievement'),
  timing: z.enum(['immediate', 'delayed', 'variable']).default('immediate'),
  social_proof: z.boolean().default(false),
  motivation_type: z.enum(['intrinsic', 'extrinsic', 'mixed']).default('intrinsic'),
  reward_frequency: z.enum(['fixed', 'variable', 'intermittent']).default('variable'),
});

type FormValues = z.infer<typeof formSchema>;

interface CreateRewardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRewardCreated: () => void;
}

const CreateRewardDialog: React.FC<CreateRewardDialogProps> = ({
  open,
  onOpenChange,
  onRewardCreated
}) => {
  const { toast } = useToast();
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      reward_type: 'badge',
      title: '',
      description: '',
      value: null,
      trigger_condition: '',
      trigger_type: 'achievement',
      timing: 'immediate',
      social_proof: false,
      motivation_type: 'intrinsic',
      reward_frequency: 'variable',
    },
  });

  const { data: organizations = [] } = useQuery({
    queryKey: ['organizations-for-rewards'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('organizations')
        .select('id, name')
        .order('name', { ascending: true });
        
      if (error) {
        console.error('Error fetching organizations:', error);
        toast({
          variant: "destructive",
          title: "Error fetching organizations",
          description: error.message,
        });
        return [];
      }
      
      return data || [];
    },
    enabled: open
  });

  // Watch form values for behavioral effectiveness calculation
  const watchedValues = form.watch();

  const getBehavioralEffectiveness = () => {
    let score = 50; // Base score
    
    // Reward type effectiveness
    if (watchedValues.reward_type === 'recognition') score += 20;
    if (watchedValues.reward_type === 'badge') score += 15;
    if (watchedValues.reward_type === 'educational') score += 10;
    
    // Timing effectiveness
    if (watchedValues.timing === 'immediate') score += 15;
    if (watchedValues.timing === 'variable') score += 10;
    
    // Social proof boost
    if (watchedValues.social_proof) score += 15;
    
    // Motivation type
    if (watchedValues.motivation_type === 'intrinsic') score += 20;
    if (watchedValues.motivation_type === 'mixed') score += 10;
    
    // Frequency optimization
    if (watchedValues.reward_frequency === 'variable') score += 10;
    
    return Math.min(score, 100);
  };

  const onSubmit = async (values: FormValues) => {
    try {
      let triggerCondition = null;
      if (values.trigger_condition) {
        try {
          triggerCondition = JSON.parse(values.trigger_condition);
        } catch (e) {
          triggerCondition = { description: values.trigger_condition };
        }
      }
      
      const effectivenessScore = getBehavioralEffectiveness();
      
      const { error } = await supabase
        .from('team_rewards')
        .insert({
          organization_id: values.organization_id,
          reward_type: values.reward_type,
          title: values.title,
          description: values.description || null,
          value: values.value,
          trigger_condition: triggerCondition,
          behavioral_trigger: {
            type: values.trigger_type,
            timing: values.timing,
            social_proof: values.social_proof,
          },
          motivation_type: values.motivation_type,
          reward_frequency: values.reward_frequency,
          effectiveness_metrics: {
            engagement_score: effectivenessScore,
            completion_rate: 0,
          },
          status: 'pending',
        });
      
      if (error) throw error;
      
      toast({
        title: "Behavioral Reward Created",
        description: `Reward created with ${effectivenessScore}% predicted effectiveness`,
      });
      
      form.reset();
      onOpenChange(false);
      onRewardCreated();
    } catch (error: any) {
      console.error('Error creating reward:', error);
      toast({
        variant: "destructive",
        title: "Error creating reward",
        description: error.message,
      });
    }
  };

  const effectivenessScore = getBehavioralEffectiveness();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Gift className="h-5 w-5" />
            Create Behavioral Reward
          </DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="organization_id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Organization</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select an organization" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {organizations.map((org) => (
                        <SelectItem key={org.id} value={org.id}>
                          {org.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="reward_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reward Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select reward type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="recognition">Recognition</SelectItem>
                        <SelectItem value="badge">Badge</SelectItem>
                        <SelectItem value="educational">Educational</SelectItem>
                        <SelectItem value="credit">Credit</SelectItem>
                        <SelectItem value="financial">Financial</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="trigger_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Trigger Type</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select trigger" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="achievement">Achievement</SelectItem>
                        <SelectItem value="milestone">Milestone</SelectItem>
                        <SelectItem value="social_proof">Social Proof</SelectItem>
                        <SelectItem value="competition">Competition</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Reward title" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description (Optional)</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Enter reward description here..." 
                      className="min-h-[60px]"
                      {...field} 
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="timing"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Timing</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select timing" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="immediate">Immediate</SelectItem>
                        <SelectItem value="delayed">Delayed</SelectItem>
                        <SelectItem value="variable">Variable</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="motivation_type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Motivation</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select motivation" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="intrinsic">Intrinsic</SelectItem>
                        <SelectItem value="extrinsic">Extrinsic</SelectItem>
                        <SelectItem value="mixed">Mixed</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="reward_frequency"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Frequency</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select frequency" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="fixed">Fixed</SelectItem>
                        <SelectItem value="variable">Variable</SelectItem>
                        <SelectItem value="intermittent">Intermittent</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="social_proof"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Social Proof</FormLabel>
                    <div className="text-sm text-muted-foreground">
                      Enable public recognition to increase effectiveness
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {(watchedValues.reward_type === 'financial' || watchedValues.reward_type === 'credit') && (
              <FormField
                control={form.control}
                name="value"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Reward Value</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Reward value" 
                        type="number"
                        value={field.value === null ? '' : field.value}
                        onChange={(e) => {
                          const value = e.target.value === '' ? null : Number(e.target.value);
                          field.onChange(value);
                        }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name="trigger_condition"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Trigger Condition (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., 10 patients maintain healthy BP for 2+ weeks" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Behavioral Effectiveness Display */}
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-green-600" />
                  <span className="font-medium">Behavioral Effectiveness</span>
                </div>
                <Badge variant={effectivenessScore > 70 ? "default" : "secondary"}>
                  {effectivenessScore}%
                </Badge>
              </div>
              <p className="text-sm text-green-700 mt-2">
                {effectivenessScore > 80 && "Excellent reward design with high engagement potential"}
                {effectivenessScore > 60 && effectivenessScore <= 80 && "Good reward design with solid behavioral principles"}
                {effectivenessScore <= 60 && "Consider optimizing timing, social proof, or motivation type"}
              </p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit">Create Reward</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateRewardDialog;
