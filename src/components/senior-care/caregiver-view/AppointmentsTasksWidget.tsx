import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar, Clock, Video, CheckSquare } from 'lucide-react';
import { useSeniorTasks } from '@/hooks/useSeniorTasks';
import { format } from 'date-fns';

const getTypeColor = (type: string) => {
  switch (type) {
    case 'appointment':
      return 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300';
    case 'medication':
      return 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300';
    case 'activity':
      return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900 dark:text-emerald-300';
    case 'assessment':
      return 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300';
    default:
      return 'bg-slate-100 text-slate-700';
  }
};

interface AppointmentsTasksWidgetProps {
  patientId: string | null;
}

export const AppointmentsTasksWidget: React.FC<AppointmentsTasksWidgetProps> = ({ patientId }) => {
  const { tasks, completeTask, isLoading } = useSeniorTasks(patientId, true);

  const handleTaskComplete = (taskId: string) => {
    completeTask(taskId);
  };

  if (!patientId) {
    return (
      <Card className="border-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg md:text-xl flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <span>Today's Tasks</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Select a patient to view tasks</p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card className="border-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg md:text-xl flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <span>Today's Tasks</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading tasks...</p>
        </CardContent>
      </Card>
    );
  }

  if (!tasks || tasks.length === 0) {
    return (
      <Card className="border-2">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg md:text-xl flex items-center gap-2">
            <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <span>Today's Tasks</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No tasks scheduled for today</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-2">
      <CardHeader className="pb-3">
        <CardTitle className="text-base sm:text-lg md:text-xl flex items-center gap-2">
          <Calendar className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <span>Today's Tasks</span>
          <Badge variant="secondary" className="ml-auto">
            {tasks.filter(t => !t.completed).length} pending
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={`p-3 rounded-lg border-2 transition-all touch-manipulation ${
                task.completed
                  ? 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 opacity-60'
                  : 'bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-600 hover:border-primary/50'
              }`}
            >
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => !task.completed && handleTaskComplete(task.id)}
                  className="mt-1 h-5 w-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 touch-manipulation cursor-pointer"
                  disabled={task.completed}
                />
                <div className="flex-1 min-w-0">
                  <h4
                    className={`font-medium text-sm mb-1 ${
                      task.completed
                        ? 'line-through text-slate-500'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {task.title}
                  </h4>
                  {task.description && (
                    <p className="text-xs text-muted-foreground mb-2 line-clamp-2">
                      {task.description}
                    </p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge className={`${getTypeColor(task.task_type)} text-xs`}>
                      {task.task_type}
                    </Badge>
                    <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                      <Clock className="h-3 w-3 flex-shrink-0" />
                      <span>{format(new Date(task.scheduled_time), 'h:mm a')}</span>
                    </div>
                  </div>
                  {task.task_type === 'appointment' && !task.completed && (
                    <Button
                      size="sm"
                      variant="default"
                      className="mt-2 w-full h-8 text-xs touch-manipulation active:scale-95 transition-transform"
                    >
                      <Video className="h-3 w-3 mr-1" />
                      Join Call
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
