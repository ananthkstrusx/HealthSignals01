import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Target, Plus, TrendingUp, Award, CheckCircle2, Circle, Calendar, Activity, Heart, Zap } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

interface HealthGoal {
  id: string;
  title: string;
  category: 'cardiovascular' | 'metabolic' | 'cognitive' | 'general';
  target: string;
  current: number;
  goal: number;
  unit: string;
  deadline: string;
  completed: boolean;
}

export const HealthGoalsTrackerTab: React.FC = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [goals, setGoals] = useState<HealthGoal[]>([
    {
      id: '1',
      title: 'Lower Resting Heart Rate',
      category: 'cardiovascular',
      target: 'Achieve resting heart rate below 70 BPM',
      current: 75,
      goal: 70,
      unit: 'BPM',
      deadline: '2025-12-31',
      completed: false
    },
    {
      id: '2',
      title: 'Improve HRV',
      category: 'cardiovascular',
      target: 'Increase HRV to above 50ms',
      current: 42,
      goal: 50,
      unit: 'ms',
      deadline: '2025-09-30',
      completed: false
    },
    {
      id: '3',
      title: 'Optimize Blood Pressure',
      category: 'cardiovascular',
      target: 'Maintain systolic BP below 120',
      current: 125,
      goal: 120,
      unit: 'mmHg',
      deadline: '2025-08-15',
      completed: false
    }
  ]);

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newGoal, setNewGoal] = useState({
    title: '',
    category: 'general' as HealthGoal['category'],
    target: '',
    current: 0,
    goal: 0,
    unit: '',
    deadline: ''
  });

  const addGoal = () => {
    if (!newGoal.title || !newGoal.target || newGoal.goal <= 0) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive"
      });
      return;
    }

    const goal: HealthGoal = {
      id: Date.now().toString(),
      ...newGoal,
      completed: false
    };

    setGoals([...goals, goal]);
    setIsDialogOpen(false);
    setNewGoal({
      title: '',
      category: 'general',
      target: '',
      current: 0,
      goal: 0,
      unit: '',
      deadline: ''
    });

    toast({
      title: "Goal Added",
      description: "Your new health goal has been created"
    });
  };

  const toggleGoalComplete = (goalId: string) => {
    setGoals(goals.map(goal => 
      goal.id === goalId ? { ...goal, completed: !goal.completed } : goal
    ));
  };

  const getProgress = (current: number, goal: number) => {
    return Math.min(Math.max((current / goal) * 100, 0), 100);
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'cardiovascular': return <Heart className="h-4 w-4" />;
      case 'metabolic': return <Zap className="h-4 w-4" />;
      case 'cognitive': return <Activity className="h-4 w-4" />;
      default: return <Target className="h-4 w-4" />;
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'cardiovascular': return 'bg-red-100 text-red-700 border-red-200';
      case 'metabolic': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'cognitive': return 'bg-purple-100 text-purple-700 border-purple-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const activeGoals = goals.filter(g => !g.completed);
  const completedGoals = goals.filter(g => g.completed);
  const completionRate = goals.length > 0 ? (completedGoals.length / goals.length) * 100 : 0;

  return (
    <div className="space-y-4 sm:space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold flex items-center gap-2 text-foreground">
            <Target className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
            Health Goals Tracker
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">
            Set and track your personalized health objectives
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="touch-manipulation min-h-[44px]">
              <Plus className="mr-2 h-4 w-4" />
              Add Goal
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create Health Goal</DialogTitle>
              <DialogDescription>
                Set a new health goal to track your progress
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Goal Title</label>
                <Input
                  placeholder="e.g., Lower Resting Heart Rate"
                  value={newGoal.title}
                  onChange={(e) => setNewGoal({ ...newGoal, title: e.target.value })}
                  className="touch-manipulation min-h-[44px]"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <Select value={newGoal.category} onValueChange={(value: any) => setNewGoal({ ...newGoal, category: value })}>
                  <SelectTrigger className="touch-manipulation min-h-[44px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="general">General</SelectItem>
                    <SelectItem value="cardiovascular">Cardiovascular</SelectItem>
                    <SelectItem value="metabolic">Metabolic</SelectItem>
                    <SelectItem value="cognitive">Cognitive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-medium">Target Description</label>
                <Input
                  placeholder="What do you want to achieve?"
                  value={newGoal.target}
                  onChange={(e) => setNewGoal({ ...newGoal, target: e.target.value })}
                  className="touch-manipulation min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Current Value</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={newGoal.current || ''}
                    onChange={(e) => setNewGoal({ ...newGoal, current: parseFloat(e.target.value) || 0 })}
                    className="touch-manipulation min-h-[44px]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Goal Value</label>
                  <Input
                    type="number"
                    placeholder="0"
                    value={newGoal.goal || ''}
                    onChange={(e) => setNewGoal({ ...newGoal, goal: parseFloat(e.target.value) || 0 })}
                    className="touch-manipulation min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Unit</label>
                  <Input
                    placeholder="e.g., BPM, kg, %"
                    value={newGoal.unit}
                    onChange={(e) => setNewGoal({ ...newGoal, unit: e.target.value })}
                    className="touch-manipulation min-h-[44px]"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Deadline</label>
                  <Input
                    type="date"
                    value={newGoal.deadline}
                    onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })}
                    className="touch-manipulation min-h-[44px]"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button onClick={addGoal} className="w-full sm:w-auto touch-manipulation min-h-[44px]">
                Create Goal
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Target className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold">{activeGoals.length}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Active Goals</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100">
                <CheckCircle2 className="h-5 w-5 text-green-600" />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold">{completedGoals.length}</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <Award className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-bold">{completionRate.toFixed(0)}%</p>
                <p className="text-xs sm:text-sm text-muted-foreground">Success Rate</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Goals */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Circle className="h-5 w-5 text-primary" />
            Active Goals
          </CardTitle>
          <CardDescription>Goals you're currently working towards</CardDescription>
        </CardHeader>
        <CardContent>
          {activeGoals.length === 0 ? (
            <div className="text-center py-8">
              <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-base font-medium">No active goals</p>
              <p className="text-sm text-muted-foreground mt-2">Create your first health goal to get started</p>
            </div>
          ) : (
            <ScrollArea className="h-[400px] pr-4">
              <div className="space-y-4">
                {activeGoals.map((goal) => (
                  <Card key={goal.id} className="border-2">
                    <CardContent className="p-4 sm:p-5">
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-sm sm:text-base mb-1">{goal.title}</h3>
                            <p className="text-xs sm:text-sm text-muted-foreground">{goal.target}</p>
                          </div>
                          <Badge variant="outline" className={`${getCategoryColor(goal.category)} whitespace-nowrap`}>
                            {getCategoryIcon(goal.category)}
                            <span className="ml-1 capitalize">{goal.category}</span>
                          </Badge>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-xs sm:text-sm">
                            <span className="font-medium">
                              {goal.current} {goal.unit}
                            </span>
                            <span className="text-muted-foreground">
                              Target: {goal.goal} {goal.unit}
                            </span>
                          </div>
                          <Progress value={getProgress(goal.current, goal.goal)} className="h-2" />
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            <span>Due: {new Date(goal.deadline).toLocaleDateString()}</span>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => toggleGoalComplete(goal.id)}
                            className="touch-manipulation"
                          >
                            <CheckCircle2 className="h-4 w-4 mr-1" />
                            Complete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      {/* Completed Goals */}
      {completedGoals.length > 0 && (
        <Card className="border-green-200 bg-green-50/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-green-700">
              <Award className="h-5 w-5" />
              Completed Goals
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {completedGoals.map((goal) => (
                <div key={goal.id} className="flex items-center justify-between p-3 bg-white rounded-lg border">
                  <div className="flex items-center gap-3">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium text-sm">{goal.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {goal.current} {goal.unit} / {goal.goal} {goal.unit}
                      </p>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => toggleGoalComplete(goal.id)}
                    className="touch-manipulation"
                  >
                    Reactivate
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
