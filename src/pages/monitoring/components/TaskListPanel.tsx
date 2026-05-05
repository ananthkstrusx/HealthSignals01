import React from 'react';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Clock, AlertTriangle, Plus, Check, ArrowUpRight } from 'lucide-react';
import { 
  CareTask, 
  getTaskTypeIcon, 
  getTaskTypeLabel, 
  getTaskStatusColor,
  getTaskPriorityColor 
} from '@/services/monitoring/careTasksService';
import { format, formatDistanceToNow, isAfter } from 'date-fns';

interface TaskListPanelProps {
  tasks: CareTask[];
  onTaskComplete: (taskId: string) => void;
  onTaskClick?: (task: CareTask) => void;
  onAddTask?: () => void;
  onViewAll?: () => void;
  isLoading?: boolean;
  maxDisplay?: number;
  className?: string;
}

export function TaskListPanel({
  tasks,
  onTaskComplete,
  onTaskClick,
  onAddTask,
  onViewAll,
  isLoading,
  maxDisplay = 5,
  className,
}: TaskListPanelProps) {
  // Sort tasks: overdue first, then by due time
  const sortedTasks = [...tasks].sort((a, b) => {
    // Overdue tasks first
    const aOverdue = a.status === 'overdue' || (a.status === 'pending' && isAfter(new Date(), new Date(a.due_time)));
    const bOverdue = b.status === 'overdue' || (b.status === 'pending' && isAfter(new Date(), new Date(b.due_time)));
    
    if (aOverdue && !bOverdue) return -1;
    if (!aOverdue && bOverdue) return 1;
    
    // Then by due time
    return new Date(a.due_time).getTime() - new Date(b.due_time).getTime();
  });

  const displayTasks = sortedTasks.slice(0, maxDisplay);
  const remainingCount = sortedTasks.length - maxDisplay;

  const getPriorityIndicator = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return '🔴';
      case 'high':
        return '🟠';
      case 'normal':
        return '🟡';
      case 'low':
        return '🟢';
      default:
        return '⚪';
    }
  };

  const isOverdue = (task: CareTask) => {
    return task.status === 'overdue' || 
           (task.status === 'pending' && isAfter(new Date(), new Date(task.due_time)));
  };

  return (
    <Card className={cn('', className)}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            PENDING TASKS
          </CardTitle>
          {onAddTask && (
            <Button variant="ghost" size="sm" onClick={onAddTask}>
              <Plus className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="p-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground">
            Loading tasks...
          </div>
        ) : displayTasks.length === 0 ? (
          <div className="text-center py-8 px-6 text-muted-foreground">
            <Check className="h-8 w-8 mx-auto mb-2 text-green-500" />
            <p>All tasks completed!</p>
          </div>
        ) : (
          <div className="px-6 pb-4">
            <div className="space-y-2">
              {displayTasks.map((task) => {
                const overdue = isOverdue(task);
                
                return (
                  <div
                    key={task.id}
                    className={cn(
                      'flex items-start gap-3 p-3 rounded-lg border transition-colors cursor-pointer hover:bg-muted/50',
                      getTaskPriorityColor(task.priority),
                      overdue && 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-800'
                    )}
                    onClick={() => onTaskClick?.(task)}
                  >
                    <Checkbox
                      checked={task.status === 'completed'}
                      onCheckedChange={() => onTaskComplete(task.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{getTaskTypeIcon(task.task_type)}</span>
                        <span className="font-medium text-sm truncate">{task.title}</span>
                        {overdue && (
                          <Badge variant="destructive" className="text-xs">
                            <AlertTriangle className="h-3 w-3 mr-1" />
                            Overdue
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        <span>
                          {format(new Date(task.due_time), 'h:mm a')}
                          {' • '}
                          {formatDistanceToNow(new Date(task.due_time), { addSuffix: true })}
                        </span>
                        <span>{getPriorityIndicator(task.priority)}</span>
                      </div>
                      {task.medication_info && (
                        <div className="text-xs text-muted-foreground mt-1">
                          💊 {task.medication_info.generic_name} {task.medication_dose}
                        </div>
                      )}
                      {task.assignee_profile && (
                        <div className="flex items-center gap-1 mt-2">
                          <Avatar className="h-4 w-4">
                            <AvatarFallback className="text-xs">
                              {task.assignee_profile.first_name?.charAt(0)}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs text-muted-foreground">
                            {task.assignee_profile.first_name}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* View All Link */}
            {(remainingCount > 0 || onViewAll) && (
              <div className="mt-4 pt-3 border-t">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-muted-foreground"
                  onClick={onViewAll}
                >
                  {remainingCount > 0
                    ? `View All Tasks (+${remainingCount} more)`
                    : 'View All Tasks'}
                  <ArrowUpRight className="h-4 w-4 ml-2" />
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
