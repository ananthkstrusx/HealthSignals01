import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plane, Users, AlertTriangle, CheckCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface CrewHealthProps {
  patientId: string;
}

interface CrewMember {
  id: string;
  name: string;
  role: string;
  status: 'fit' | 'caution' | 'grounded';
  fatigueScore: number;
}

const crewMembers: CrewMember[] = [
  { id: '1', name: 'Capt. Johnson', role: 'Pilot', status: 'fit', fatigueScore: 15 },
  { id: '2', name: 'FO Smith', role: 'First Officer', status: 'fit', fatigueScore: 22 },
  { id: '3', name: 'FA Williams', role: 'Cabin Crew', status: 'caution', fatigueScore: 45 },
  { id: '4', name: 'FA Davis', role: 'Cabin Crew', status: 'fit', fatigueScore: 18 },
];

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'caution':
      return <Badge variant="outline" className="bg-yellow-500/10 text-yellow-600">Caution</Badge>;
    case 'grounded':
      return <Badge variant="outline" className="bg-red-500/10 text-red-600">Grounded</Badge>;
    default:
      return <Badge variant="outline" className="bg-green-500/10 text-green-600">Fit</Badge>;
  }
};

export function CrewHealth({ patientId }: CrewHealthProps) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <div className="p-1.5 rounded-lg bg-sky-500/10">
            <Plane className="h-4 w-4 text-sky-500" />
          </div>
          Crew Health Monitor
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-lg bg-green-500/10">
              <div className="text-xl font-bold text-green-600">3</div>
              <div className="text-xs text-muted-foreground">Fit for Duty</div>
            </div>
            <div className="p-3 rounded-lg bg-yellow-500/10">
              <div className="text-xl font-bold text-yellow-600">1</div>
              <div className="text-xs text-muted-foreground">Caution</div>
            </div>
            <div className="p-3 rounded-lg bg-red-500/10">
              <div className="text-xl font-bold text-red-600">0</div>
              <div className="text-xs text-muted-foreground">Grounded</div>
            </div>
          </div>
          
          <div className="space-y-2">
            {crewMembers.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                <div className="flex items-center gap-2">
                  {member.status === 'fit' ? (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                  )}
                  <div>
                    <div className="text-sm font-medium">{member.name}</div>
                    <div className="text-xs text-muted-foreground">{member.role}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Fatigue: {member.fatigueScore}%
                  </span>
                  {getStatusBadge(member.status)}
                </div>
              </div>
            ))}
          </div>
          
          <div className="text-xs text-muted-foreground">
            Flight: FRC-2847 • Departure in 4h 20m
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
