import { Activity, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function RespSessionsPanel() {
  // Mock session data - would come from database
  const sessions = [
    { id: '1', date: '2024-01-15 10:30', duration: 18, quality: 92, status: 'completed' },
    { id: '2', date: '2024-01-14 09:15', duration: 15, quality: 85, status: 'completed' },
    { id: '3', date: '2024-01-13 14:45', duration: 20, quality: 78, status: 'completed' },
    { id: '4', date: '2024-01-12 11:00', duration: 12, quality: 45, status: 'low_quality' },
  ];

  const getStatusBadge = (status: string, quality: number) => {
    if (status === 'low_quality' || quality < 60) {
      return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">Low Quality</Badge>;
    }
    return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">Completed</Badge>;
  };

  return (
    <div className="space-y-6">
      <Card className="bg-gradient-to-r from-blue-500/10 to-indigo-500/10 border-blue-500/20">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-blue-600" />
                Session History
              </CardTitle>
              <CardDescription>
                View your respiratory recording sessions and their status
              </CardDescription>
            </div>
            <Badge variant="outline">{sessions.length} Sessions</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {sessions.map((session) => (
              <Card key={session.id} className="hover:bg-muted/30 transition-colors">
                <CardContent className="p-4">
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      {session.quality >= 60 ? (
                        <CheckCircle className="h-5 w-5 text-green-500" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 text-yellow-500" />
                      )}
                      <div>
                        <p className="font-medium text-sm">{session.date}</p>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          {session.duration}s duration
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <p className="text-sm font-medium">{session.quality}%</p>
                        <p className="text-xs text-muted-foreground">Quality</p>
                      </div>
                      {getStatusBadge(session.status, session.quality)}
                      <Button variant="ghost" size="sm">View</Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}