import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bell, Footprints, Droplets, Moon, Apple, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Nudge {
  id: string;
  icon: React.ElementType;
  title: string;
  description: string;
  points: number;
  completed: boolean;
}

interface NudgesPanelProps {
  patientId: string;
}

const nudges: Nudge[] = [
  { id: '1', icon: Footprints, title: 'Take a 10-minute walk', description: 'Great for your heart!', points: 20, completed: false },
  { id: '2', icon: Droplets, title: 'Drink a glass of water', description: 'Stay hydrated', points: 10, completed: true },
  { id: '3', icon: Moon, title: 'Wind down for sleep', description: 'Good rest helps BP', points: 15, completed: false },
  { id: '4', icon: Apple, title: 'Have a healthy snack', description: 'Fruits or vegetables', points: 15, completed: false },
];

export function NudgesPanel({ patientId }: NudgesPanelProps) {
  const totalPoints = nudges.filter(n => n.completed).reduce((acc, n) => acc + n.points, 0);
  
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center justify-between text-base">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-purple-500/10">
              <Bell className="h-4 w-4 text-purple-500" />
            </div>
            Behavioral Nudges
          </div>
          <Badge variant="secondary" className="bg-primary/10">
            {totalPoints} pts today
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {nudges.map((nudge) => (
            <div 
              key={nudge.id}
              className={`flex items-center justify-between p-3 rounded-lg border transition-colors ${
                nudge.completed ? 'bg-green-500/5 border-green-200' : 'bg-card hover:bg-muted/50'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-full ${nudge.completed ? 'bg-green-500/10' : 'bg-muted'}`}>
                  {nudge.completed ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <nudge.icon className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
                <div>
                  <div className={`text-sm font-medium ${nudge.completed ? 'line-through text-muted-foreground' : ''}`}>
                    {nudge.title}
                  </div>
                  <div className="text-xs text-muted-foreground">{nudge.description}</div>
                </div>
              </div>
              {!nudge.completed && (
                <Button variant="ghost" size="sm">
                  +{nudge.points} pts
                </Button>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
